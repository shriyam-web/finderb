/**
 * Turn a Cashfree Secure ID .pem file into one env line for Vercel / .env.local.
 *
 * Usage:
 *   node scripts/format-cashfree-public-key.mjs path\to\public_key.pem
 *
 * Paste the printed value as CASHFREE_SECURE_ID_PUBLIC_KEY.
 * Do not commit the PEM or the env value.
 */
import fs from 'node:fs';

const path = process.argv[2];
if (!path) {
  console.error('Usage: node scripts/format-cashfree-public-key.mjs path/to/public_key.pem');
  process.exit(1);
}

const pem = fs.readFileSync(path, 'utf8').trim();
if (!pem.includes('BEGIN') || !pem.includes('PUBLIC KEY')) {
  console.error('That file does not look like a Cashfree public key PEM.');
  process.exit(1);
}

const oneLine = pem.replace(/\r\n/g, '\n').replace(/\n/g, '\\n');
console.log(oneLine);
