/**
 * Deploy FinderB Cashfree KYC proxy on t4g.nano + Elastic IP (ap-southeast-2).
 * Loads secrets from repo .env.local (not committed).
 *
 *   node services/cashfree-kyb-proxy/deploy-ec2.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..', '..');
const PROFILE = process.env.AWS_PROFILE || 'finderb';
const REGION = process.env.AWS_REGION || 'ap-southeast-2';
const NAME = 'finderb-cashfree-kyb-proxy';
const PORT = 8787;

function loadEnvLocal() {
  const text = readFileSync(join(root, '.env.local'), 'utf8');
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 0) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return out;
}

function aws(args, { json = true } = {}) {
  const result = spawnSync(
    'aws',
    [...args, '--profile', PROFILE, '--region', REGION, ...(json ? ['--output', 'json'] : [])],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
  );
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `aws failed: ${args.join(' ')}`);
  }
  const out = (result.stdout || '').trim();
  if (!json) return out;
  if (!out || out === 'null') return null;
  return JSON.parse(out);
}

function awsText(args) {
  const result = spawnSync(
    'aws',
    [...args, '--profile', PROFILE, '--region', REGION, '--output', 'text'],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
  );
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `aws failed: ${args.join(' ')}`);
  }
  return (result.stdout || '').trim();
}

const env = loadEnvLocal();
const secret = env.CASHFREE_KYB_PROXY_SECRET;
const clientId = env.CASHFREE_SECURE_ID_CLIENT_ID;
const clientSecret = env.CASHFREE_SECURE_ID_CLIENT_SECRET;
const publicKey = env.CASHFREE_SECURE_ID_PUBLIC_KEY;
const cashEnv = env.CASHFREE_SECURE_ID_ENV || 'production';
if (!secret || !clientId || !clientSecret || !publicKey) {
  throw new Error('Missing Cashfree/proxy values in .env.local');
}

const serverSrc = readFileSync(join(__dirname, 'server.mjs'), 'utf8');
const pkgSrc = readFileSync(join(__dirname, 'package.json'), 'utf8');

function shellSingleQuote(value) {
  return `'${String(value).replace(/'/g, `'\"'\"'`)}'`;
}

const pemBody = publicKey.replace(/\\n/g, '\n').trim();

const userData = `#!/bin/bash
set -euo pipefail
dnf install -y nodejs
mkdir -p /opt/cashfree-kyb-proxy
cat > /opt/cashfree-kyb-proxy/server.mjs <<'SERVER'
${serverSrc}
SERVER
cat > /opt/cashfree-kyb-proxy/package.json <<'PKG'
${pkgSrc}
PKG
cat > /opt/cashfree-kyb-proxy/public.pem <<'PEM'
${pemBody}
PEM
cat > /etc/cashfree-kyb-proxy.env <<'ENV'
PORT=${PORT}
PROXY_SHARED_SECRET=${secret}
CASHFREE_SECURE_ID_CLIENT_ID=${clientId}
CASHFREE_SECURE_ID_CLIENT_SECRET=${clientSecret}
CASHFREE_SECURE_ID_PUBLIC_KEY_FILE=/opt/cashfree-kyb-proxy/public.pem
CASHFREE_SECURE_ID_ENV=${cashEnv}
ENV
cat > /etc/systemd/system/cashfree-kyb-proxy.service <<'UNIT'
[Unit]
Description=FinderB Cashfree KYC proxy
After=network.target

[Service]
Type=simple
EnvironmentFile=/etc/cashfree-kyb-proxy.env
WorkingDirectory=/opt/cashfree-kyb-proxy
ExecStart=/usr/bin/node /opt/cashfree-kyb-proxy/server.mjs
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now cashfree-kyb-proxy
`;

const deployStatePath = join(__dirname, '.deploy', 'last.json');
let existing = null;
try {
  existing = JSON.parse(readFileSync(deployStatePath, 'utf8'));
} catch {
  existing = null;
}

if (existing?.instanceId) {
  console.log('Terminating old instance', existing.instanceId);
  try {
    awsText(['ec2', 'terminate-instances', '--instance-ids', existing.instanceId]);
    spawnSync(
      'aws',
      [
        'ec2',
        'wait',
        'instance-terminated',
        '--instance-ids',
        existing.instanceId,
        '--profile',
        PROFILE,
        '--region',
        REGION,
      ],
      { stdio: 'inherit' },
    );
  } catch (error) {
    console.warn('terminate warning:', error instanceof Error ? error.message : error);
  }
}

console.log('Looking up AMI…');
const ami = awsText([
  'ec2',
  'describe-images',
  '--owners',
  'amazon',
  '--filters',
  'Name=name,Values=al2023-ami-2023*-arm64',
  'Name=state,Values=available',
  '--query',
  'sort_by(Images,&CreationDate)[-1].ImageId',
]);
console.log('AMI', ami);

let sgId = null;
try {
  sgId = awsText([
    'ec2',
    'describe-security-groups',
    '--filters',
    `Name=group-name,Values=${NAME}-sg`,
    '--query',
    'SecurityGroups[0].GroupId',
  ]);
  if (sgId === 'None') sgId = null;
} catch {
  sgId = null;
}

if (!sgId) {
  const vpcId = awsText([
    'ec2',
    'describe-vpcs',
    '--filters',
    'Name=isDefault,Values=true',
    '--query',
    'Vpcs[0].VpcId',
  ]);
  sgId = awsText([
    'ec2',
    'create-security-group',
    '--group-name',
    `${NAME}-sg`,
    '--description',
    'FinderB Cashfree KYC proxy',
    '--vpc-id',
    vpcId,
    '--query',
    'GroupId',
  ]);
  awsText([
    'ec2',
    'authorize-security-group-ingress',
    '--group-id',
    sgId,
    '--protocol',
    'tcp',
    '--port',
    String(PORT),
    '--cidr',
    '0.0.0.0/0',
  ]);
}
console.log('SG', sgId);

const userDataPath = join(__dirname, '.userdata.tmp.sh');
writeFileSync(userDataPath, userData, 'utf8');

console.log('Launching instance…');
const instanceId = awsText([
  'ec2',
  'run-instances',
  '--image-id',
  ami,
  '--instance-type',
  't4g.micro',
  '--security-group-ids',
  sgId,
  '--user-data',
  `file://${userDataPath}`,
  '--tag-specifications',
  `ResourceType=instance,Tags=[{Key=Name,Value=${NAME}}]`,
  '--query',
  'Instances[0].InstanceId',
]);
console.log('INSTANCE', instanceId);

console.log('Waiting for running…');
spawnSync(
  'aws',
  ['ec2', 'wait', 'instance-running', '--instance-ids', instanceId, '--profile', PROFILE, '--region', REGION],
  { stdio: 'inherit' },
);

let alloc = existing?.allocationId || '';
if (!alloc) {
  alloc = awsText(['ec2', 'allocate-address', '--domain', 'vpc', '--query', 'AllocationId']);
}
try {
  awsText(['ec2', 'associate-address', '--instance-id', instanceId, '--allocation-id', alloc]);
} catch (error) {
  console.warn('associate retry:', error instanceof Error ? error.message : error);
  awsText(['ec2', 'associate-address', '--instance-id', instanceId, '--allocation-id', alloc]);
}
const publicIp = awsText([
  'ec2',
  'describe-addresses',
  '--allocation-ids',
  alloc,
  '--query',
  'Addresses[0].PublicIp',
]);

const proxyUrl = `http://${publicIp}:${PORT}`;
const local = readFileSync(join(root, '.env.local'), 'utf8');
const next = local.includes('CASHFREE_KYB_PROXY_URL=')
  ? local.replace(/CASHFREE_KYB_PROXY_URL=.*/m, `CASHFREE_KYB_PROXY_URL=${proxyUrl}`)
  : `${local.trimEnd()}\nCASHFREE_KYB_PROXY_URL=${proxyUrl}\n`;
writeFileSync(join(root, '.env.local'), next, 'utf8');

mkdirSync(join(__dirname, '.deploy'), { recursive: true });
writeFileSync(
  deployStatePath,
  JSON.stringify({ instanceId, allocationId: alloc, publicIp, proxyUrl, region: REGION }, null, 2),
);

console.log('\nDONE');
console.log(`Elastic IP (Cashfree whitelist): ${publicIp}`);
console.log(`CASHFREE_KYB_PROXY_URL=${proxyUrl}`);
console.log('Vercel also needs CASHFREE_KYB_PROXY_SECRET (same as .env.local)');
void shellSingleQuote;
