import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const PORT = Number(process.env.AUTH_PORT || process.env.PORT || 4174);
const HOST = process.env.AUTH_HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
const IS_PROD = process.env.NODE_ENV === 'production';

const SESSION_COOKIE = 'g02_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const MAX_BODY_BYTES = 4096;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 30;

// HMAC signing secret for persistent, tamper-proof session cookies across restarts.
// Set SESSION_SECRET in production host environment variables (e.g. Render Secret).
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

if (IS_PROD && !process.env.SESSION_SECRET) {
  console.warn(
    '[auth] WARNING: SESSION_SECRET env var not set; sessions will reset on restart.',
  );
}

export const ALLOWED_CITIES = [
  'Vijayawada',
  'Bhimavaram',
  'Visakhapatnam (Vizag)',
  'Hyderabad',
  'Guntur',
  'Tirupati',
  'Rajahmundry',
  'Kakinada',
  'Nellore',
  'Warangal',
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
};

function loadUsers() {
  const envUserId = process.env.AUTH_USER_ID?.trim();
  const envSalt = process.env.AUTH_PASSWORD_SALT?.trim();
  const envHash = process.env.AUTH_PASSWORD_HASH?.trim();
  const envCitiesRaw = process.env.AUTH_AUTHORIZED_CITIES?.trim();

  if (envUserId && envSalt && envHash) {
    const authorizedCities = envCitiesRaw
      ? envCitiesRaw.split(',').map((c) => c.trim()).filter(Boolean)
      : ['Bhimavaram'];
    return [
      {
        userId: envUserId,
        salt: envSalt,
        scryptHash: envHash,
        scryptParams: { N: 16384, r: 8, p: 1, keylen: 64 },
        authorizedCities,
      },
    ];
  }

  const usersPath = path.join(__dirname, 'users.json');
  if (fs.existsSync(usersPath)) {
    const store = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
    return store.users ?? [];
  }

  console.error(
    '[auth] No user credentials configured. Set AUTH_USER_ID, AUTH_PASSWORD_SALT, AUTH_PASSWORD_HASH env vars (or provide local server/users.json).',
  );
  return [];
}

const usersById = new Map(loadUsers().map((u) => [String(u.userId), u]));

// Dummy hash parameters used when userId does not exist (timing-attack mitigation)
const DUMMY_SALT = crypto.randomBytes(16).toString('hex');
const DUMMY_HASH = crypto
  .scryptSync('invalid-placeholder', DUMMY_SALT, 64, { N: 16384, r: 8, p: 1 })
  .toString('hex');

const revokedJtis = new Map(); // jti -> expiresAt
const rateLimits = new Map(); // ip -> { count, resetAt }

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(str) {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64').toString('utf8');
}

function signSessionToken(payload) {
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  return `${body}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  let payload;
  try {
    payload = JSON.parse(base64UrlDecode(body));
  } catch {
    return null;
  }

  if (!payload || typeof payload !== 'object') return null;
  if (!payload.userId || !payload.city || !payload.jti || !payload.exp) return null;
  if (Date.now() > payload.exp) return null;
  if (revokedJtis.has(payload.jti)) return null;

  return payload;
}

function securityHeaders() {
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };
  if (IS_PROD) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }
  return headers;
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...securityHeaders(),
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

function buildSessionCookie(req, token, maxAgeSec) {
  const isHttps =
    IS_PROD ||
    req.headers['x-forwarded-proto'] === 'https' ||
    Boolean(req.socket?.encrypted);
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttps) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function getActiveSession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  return { token, session: payload };
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_ATTEMPTS;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', reject);
  });
}

function verifyPasswordScrypt(password, user) {
  const salt = user?.salt ?? DUMMY_SALT;
  const expectedHex = user?.scryptHash ?? DUMMY_HASH;
  const params = user?.scryptParams ?? { N: 16384, r: 8, p: 1, keylen: 64 };
  const derived = crypto.scryptSync(password, salt, params.keylen ?? 64, {
    N: params.N ?? 16384,
    r: params.r ?? 8,
    p: params.p ?? 1,
  });
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function serveStatic(res, pathname) {
  if (!fs.existsSync(DIST_DIR)) {
    return sendJson(res, 503, { error: 'Frontend build not found. Run npm run build.' });
  }

  let safePath;
  try {
    safePath = decodeURIComponent(pathname);
  } catch {
    return sendJson(res, 400, { error: 'Bad request' });
  }

  const normalized = path.posix.normalize(safePath);
  const requested = path.resolve(DIST_DIR, `.${normalized}`);

  // Strict path traversal protection
  if (!requested.startsWith(DIST_DIR)) {
    return sendJson(res, 403, { error: 'Forbidden' });
  }

  let filePath = requested;
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  // SPA fallback for client routes (never expose missing asset files as HTML)
  if (!fs.existsSync(filePath)) {
    if (path.extname(normalized)) {
      return sendJson(res, 404, { error: 'Not found' });
    }
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    return sendJson(res, 404, { error: 'Not found' });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = normalized.startsWith('/assets/')
    ? 'public, max-age=31536000, immutable'
    : 'no-cache';

  const data = fs.readFileSync(filePath);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    ...securityHeaders(),
    'Content-Length': data.length,
  });
  res.end(data);
}

// Periodically purge expired revoked JTIs and stale rate-limit windows
setInterval(() => {
  const now = Date.now();
  for (const [jti, exp] of revokedJtis) {
    if (now > exp) revokedJtis.delete(jti);
  }
  for (const [ip, entry] of rateLimits) {
    if (now > entry.resetAt) rateLimits.delete(ip);
  }
}, 15 * 60 * 1000).unref();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const method = req.method || 'GET';

  if (method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok' });
  }

  if (method === 'GET' && url.pathname === '/api/auth/cities') {
    return sendJson(res, 200, { cities: ALLOWED_CITIES });
  }

  if (method === 'GET' && url.pathname === '/api/auth/me') {
    const active = getActiveSession(req);
    if (!active) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    return sendJson(res, 200, {
      user: {
        userId: active.session.userId,
        city: active.session.city,
      },
    });
  }

  if (method === 'POST' && url.pathname === '/api/auth/login') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local')
      .split(',')[0]
      .trim();

    if (isRateLimited(ip)) {
      return sendJson(res, 429, {
        error: 'Too many login attempts. Please wait a few minutes and try again.',
      });
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      if (err?.message === 'PAYLOAD_TOO_LARGE') {
        return sendJson(res, 413, { error: 'Request payload too large.' });
      }
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }

    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';

    if (!userId || !password) {
      return sendJson(res, 401, { error: 'Invalid User ID or Password.' });
    }

    const user = usersById.get(userId);
    const passwordValid = verifyPasswordScrypt(password, user);

    // Always verify credentials first to prevent revealing account/city rules
    if (!user || !passwordValid) {
      return sendJson(res, 401, { error: 'Invalid User ID or Password.' });
    }

    if (!city || !ALLOWED_CITIES.includes(city) || !user.authorizedCities.includes(city)) {
      return sendJson(res, 403, {
        error: 'Access denied. You are not authorized for this city.',
      });
    }

    // Revoke any previous session cookie on fresh login
    const prev = getActiveSession(req);
    if (prev) {
      revokedJtis.set(prev.session.jti, prev.session.exp);
    }

    const token = signSessionToken({
      userId: user.userId,
      city,
      jti: crypto.randomBytes(16).toString('hex'),
      exp: Date.now() + SESSION_TTL_MS,
    });

    return sendJson(
      res,
      200,
      { user: { userId: user.userId, city } },
      { 'Set-Cookie': buildSessionCookie(req, token, Math.floor(SESSION_TTL_MS / 1000)) },
    );
  }

  if (method === 'POST' && url.pathname === '/api/auth/logout') {
    const active = getActiveSession(req);
    if (active) {
      revokedJtis.set(active.session.jti, active.session.exp);
    }
    return sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': buildSessionCookie(req, '', 0) },
    );
  }

  if (url.pathname.startsWith('/api/')) {
    return sendJson(res, 404, { error: 'Not found' });
  }

  if (method === 'GET' || method === 'HEAD') {
    return serveStatic(res, url.pathname);
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
});

server.listen(PORT, HOST, () => {
  console.log(`G02 server listening on http://${HOST}:${PORT}`);
});
