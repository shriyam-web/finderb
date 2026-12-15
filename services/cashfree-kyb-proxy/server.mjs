/**
 * Fixed-IP Cashfree Secure ID proxy for FinderB.
 * Vercel calls this box; Cashfree only sees this server's public IPv4.
 *
 * Env:
 *   PROXY_SHARED_SECRET          required — Vercel sends the same value
 *   CASHFREE_SECURE_ID_CLIENT_ID
 *   CASHFREE_SECURE_ID_CLIENT_SECRET
 *   CASHFREE_SECURE_ID_PUBLIC_KEY  PEM with \n or real newlines
 *   CASHFREE_SECURE_ID_ENV         production | sandbox
 *   PORT                           default 8787
 */
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { constants, publicEncrypt, timingSafeEqual } from 'node:crypto';

const PORT = Number(process.env.PORT || 8787);
const SHARED = (process.env.PROXY_SHARED_SECRET || '').trim();
const CLIENT_ID = (process.env.CASHFREE_SECURE_ID_CLIENT_ID || '').trim();
const CLIENT_SECRET = (process.env.CASHFREE_SECURE_ID_CLIENT_SECRET || '').trim();
const ENV = (process.env.CASHFREE_SECURE_ID_ENV || 'production').trim().toLowerCase();

function loadPublicKey() {
  const file = (process.env.CASHFREE_SECURE_ID_PUBLIC_KEY_FILE || '').trim();
  if (file) {
    return readFileSync(file, 'utf8').trim();
  }
  return (process.env.CASHFREE_SECURE_ID_PUBLIC_KEY || '').trim().replace(/\\n/g, '\n');
}

const PUBLIC_KEY = loadPublicKey();

const ALLOWED_POST = new Set(['/pan', '/udyam', '/gstin', '/cin', '/digilocker']);
const ALLOWED_GET = new Set(['/digilocker', '/digilocker/document/AADHAAR', '/digilocker/document/PAN']);

/** Simple in-memory rate limit: 120 Cashfree forwards / IP / hour. */
const RATE_LIMIT = 120;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const rateBuckets = new Map();

function rateLimited(ip) {
  const key = String(ip || 'unknown');
  const now = Date.now();
  let bucket = rateBuckets.get(key);
  if (!bucket || now - bucket.start >= RATE_WINDOW_MS) {
    bucket = { start: now, count: 0 };
    rateBuckets.set(key, bucket);
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT;
}

function baseUrl() {
  return ENV === 'production'
    ? 'https://api.cashfree.com/verification'
    : 'https://sandbox.cashfree.com/verification';
}

function signature() {
  if (!PUBLIC_KEY || !CLIENT_ID) return null;
  const payload = `${CLIENT_ID}.${Math.floor(Date.now() / 1000)}`;
  return publicEncrypt(
    {
      key: PUBLIC_KEY,
      padding: constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha1',
    },
    Buffer.from(payload),
  ).toString('base64');
}

function authOk(header) {
  if (!SHARED || !header) return false;
  const a = Buffer.from(String(header));
  const b = Buffer.from(SHARED);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 32_000) {
        reject(new Error('body_too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function normalizePath(path) {
  const raw = String(path || '');
  if (!raw.startsWith('/')) return '';
  return raw.split('?')[0];
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/health') {
      send(res, 200, { ok: true });
      return;
    }

    if (req.method !== 'POST') {
      send(res, 405, { code: 'method_not_allowed', message: 'POST only' });
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname !== '/verify') {
      send(res, 404, { code: 'not_found', message: 'Not found' });
      return;
    }

    if (!authOk(req.headers['x-finderb-proxy-secret'])) {
      send(res, 401, { code: 'unauthorized', message: 'Unauthorized' });
      return;
    }

    const clientIp =
      String(req.headers['x-forwarded-for'] || '')
        .split(',')[0]
        .trim() ||
      req.socket?.remoteAddress ||
      'unknown';
    if (rateLimited(clientIp)) {
      send(res, 429, { code: 'rate_limit', message: 'Too many verification calls from this IP.' });
      return;
    }

    if (!CLIENT_ID || !CLIENT_SECRET) {
      send(res, 503, { code: 'not_configured', message: 'Cashfree keys missing on proxy' });
      return;
    }

    const raw = await readBody(req);
    let parsed;
    try {
      parsed = JSON.parse(raw || '{}');
    } catch {
      send(res, 400, { code: 'bad_json', message: 'Invalid JSON' });
      return;
    }

    const method = String(parsed.method || 'POST').toUpperCase();
    const path = normalizePath(parsed.path);
    const body = parsed.body;
    const query = parsed.query && typeof parsed.query === 'object' ? parsed.query : null;

    if (method !== 'GET' && method !== 'POST') {
      send(res, 400, { code: 'bad_request', message: 'method must be GET or POST' });
      return;
    }
    if (method === 'POST' && (!ALLOWED_POST.has(path) || !body || typeof body !== 'object' || Array.isArray(body))) {
      send(res, 400, {
        code: 'bad_request',
        message: 'POST path must be /pan, /udyam, /gstin, /cin, or /digilocker',
      });
      return;
    }
    if (method === 'GET' && !ALLOWED_GET.has(path)) {
      send(res, 400, {
        code: 'bad_request',
        message: 'GET path must be /digilocker or /digilocker/document/AADHAAR|PAN',
      });
      return;
    }

    const upstreamUrl = new URL(`${baseUrl()}${path}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null || value === '') continue;
        upstreamUrl.searchParams.set(key, String(value));
      }
    }

    const sig = signature();
    const upstream = await fetch(upstreamUrl.toString(), {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': CLIENT_ID,
        'x-client-secret': CLIENT_SECRET,
        'x-api-version': '2023-12-18',
        ...(sig ? { 'x-cf-signature': sig } : {}),
      },
      body: method === 'POST' ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(40_000),
    });

    const text = await upstream.text();
    res.writeHead(upstream.status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    });
    res.end(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'proxy_error';
    send(res, 502, { code: 'proxy_error', message });
  }
});

if (!SHARED) {
  console.error('PROXY_SHARED_SECRET is required');
  process.exit(1);
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`cashfree-kyb-proxy listening on ${PORT} env=${ENV}`);
});
