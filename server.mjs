import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createGzip } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { validateContent } from './public/model.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(ROOT, 'data');
const PUBLIC = path.join(ROOT, 'public');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const sessions = new Map();
const limits = new Map();
const setupCode = crypto.randomBytes(12).toString('hex');
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD || crypto.randomBytes(18).toString('base64url');
fs.mkdirSync(DATA, { recursive: true });
const read = name => JSON.parse(fs.readFileSync(path.join(DATA, `${name}.json`), 'utf8'));
const exists = name => fs.existsSync(path.join(DATA, `${name}.json`));
const atomic = (name, data) => {
  const dest = path.join(DATA, `${name}.json`);
  fs.writeFileSync(`${dest}.tmp`, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(`${dest}.tmp`, dest);
};
const version = content => crypto.createHash('sha256').update(JSON.stringify(content)).digest('hex');
const hashPassword = (password, salt) => crypto.scryptSync(password, salt, 64).toString('hex');
function json(res, status, value, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(value));
}
function fail(status, message) { const err = Error(message); err.status = status; throw err; }
async function body(req, max = 524288) {
  let size = 0; const chunks = [];
  for await (const chunk of req) { size += chunk.length; if (size > max) fail(413, 'Request is too large.'); chunks.push(chunk); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { fail(400, 'Invalid JSON.'); }
}
function rate(req, type, count, window = 900000) {
  const key = `${type}:${req.socket.remoteAddress}`; const now = Date.now();
  let slot = limits.get(key);
  if (!slot || now > slot.until) { slot = { count: 0, until: now + window }; limits.set(key, slot); }
  if (++slot.count > count) fail(429, 'Too many attempts. Please try again later.');
}
function session(req) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)ss_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  const entry = sessions.get(token);
  if (!entry || entry.expires < Date.now()) { if (token) sessions.delete(token); return null; }
  return { ...entry, token };
}
function defaultLoginAvailable(req) {
  const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
  const localNames = ['127.0.0.1', 'localhost', '::1', '[::1]'];
  const hostname = new URL(`http://${req.headers.host || 'invalid'}`).hostname;
  return localNames.includes(host) && loopback.includes(req.socket.remoteAddress) && localNames.includes(hostname)
    && !['forwarded', 'x-forwarded-for', 'x-forwarded-host', 'x-real-ip'].some(key => req.headers[key] !== undefined);
}
function requireLocalDefaultLogin(req) { if (!defaultLoginAvailable(req)) fail(403, 'The temporary default password only works on localhost. Complete setup locally, or use the terminal setup code on a fresh installation.'); }
function requireAdmin(req, allowPasswordChange = false) {
  const entry = session(req); if (!entry) fail(401, 'Please sign in again.');
  if (read('admin').mustChangePassword) {
    requireLocalDefaultLogin(req);
    if (!allowPasswordChange) fail(403, 'Change the temporary default password before managing the website.');
  }
  return entry;
}
function newSession(req, res) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { expires: Date.now() + 8 * 3600000 });
  const secure = process.env.COOKIE_SECURE === 'true' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `ss_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure}`);
}
function verifyOrigin(req) {
  if (req.headers['sec-fetch-site'] === 'cross-site') fail(403, 'Cross-site request blocked.');
  if (req.headers.origin) {
    let origin; try { origin = new URL(req.headers.origin); } catch { fail(403, 'Invalid origin.'); }
    if (origin.host !== req.headers.host) fail(403, 'Cross-site request blocked.');
  }
  if (!req.headers['content-type']?.startsWith('application/json')) fail(415, 'Use application/json.');
}
function passwordCheck(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 200) fail(400, 'Choose a password between 12 and 200 characters.');
  if (password === DEFAULT_ADMIN_PASSWORD) fail(400, 'Choose a personal password different from the temporary default.');
}
function sameSecret(a, b) { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: http: data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const route = url.pathname;
    if (route.startsWith('/api/')) {
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) verifyOrigin(req);
      if (req.method === 'GET' && route === '/api/content') { const c = read('content'); return json(res, 200, { content: c, version: version(c) }); }
      if (req.method === 'GET' && route === '/api/auth') {
        const admin = exists('admin') ? read('admin') : null;
        const entry = session(req);
        return json(res, 200, { setupRequired: !admin && !defaultLoginAvailable(req), authenticated: !!entry, passwordChangeRequired: !!(entry && admin?.mustChangePassword), defaultLoginAvailable: (!admin || !!admin.mustChangePassword) && defaultLoginAvailable(req) });
      }
      if (req.method === 'POST' && route === '/api/setup') {
        rate(req, 'auth', 15);
        if (exists('admin')) fail(409, 'An administrator is already configured.');
        const b = await body(req, 4096);
        if (exists('admin')) fail(409, 'An administrator is already configured.');
        if (!sameSecret(b.code, setupCode)) fail(403, 'The setup code is incorrect. Find it in the server terminal.');
        passwordCheck(b.password);
        const salt = crypto.randomBytes(24).toString('hex');
        atomic('admin', { salt, hash: hashPassword(b.password, salt) }); newSession(req, res);
        return json(res, 201, { ok: true });
      }
      if (req.method === 'POST' && route === '/api/login') {
        rate(req, 'auth', 15);
        const b = await body(req, 4096); let admin = exists('admin') ? read('admin') : null;
        if (!admin) {
          requireLocalDefaultLogin(req);
          if (!sameSecret(b.password, DEFAULT_ADMIN_PASSWORD)) fail(401, 'Incorrect password.');
          const salt = crypto.randomBytes(24).toString('hex');
          admin = { salt, hash: hashPassword(DEFAULT_ADMIN_PASSWORD, salt), mustChangePassword: true };
          atomic('admin', admin);
        }
        if (admin.mustChangePassword) requireLocalDefaultLogin(req);
        if (typeof b.password !== 'string' || b.password.length > 200 || !sameSecret(hashPassword(b.password, admin.salt), admin.hash)) fail(401, 'Incorrect password.');
        newSession(req, res); return json(res, 200, { ok: true, passwordChangeRequired: !!admin.mustChangePassword });
      }
      if (req.method === 'POST' && route === '/api/logout') {
        const entry = session(req); if (entry) sessions.delete(entry.token);
        res.setHeader('Set-Cookie', 'ss_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'); return json(res, 200, { ok: true });
      }
      if (req.method === 'POST' && route === '/api/password') {
        requireAdmin(req, true); rate(req, 'password', 10); const b = await body(req, 4096); const admin = read('admin');
        if (typeof b.current !== 'string' || b.current.length > 200 || !sameSecret(hashPassword(b.current, admin.salt), admin.hash)) fail(403, 'Current password is incorrect.');
        if (typeof b.password === 'string' && b.password.length <= 200 && sameSecret(hashPassword(b.password, admin.salt), admin.hash)) fail(400, 'Choose a new password different from your current password.');
        passwordCheck(b.password); const salt = crypto.randomBytes(24).toString('hex');
        atomic('admin', { salt, hash: hashPassword(b.password, salt) }); sessions.clear(); newSession(req, res);
        return json(res, 200, { ok: true });
      }
      if (req.method === 'PUT' && route === '/api/content') {
        requireAdmin(req); const b = await body(req); const old = read('content');
        if (req.headers['if-match'] !== version(old)) fail(409, 'Content has changed in another window. Export your edits, then reload before saving.');
        try { validateContent(b); } catch (err) { fail(400, err.message); }
        fs.mkdirSync(path.join(DATA, 'backups'), { recursive: true });
        atomic(`backups/content-${Date.now()}`, old);
        const backups = fs.readdirSync(path.join(DATA, 'backups')).filter(f => /^content-\d+\.json$/.test(f)).sort().reverse();
        for (const f of backups.slice(10)) fs.unlinkSync(path.join(DATA, 'backups', f));
        atomic('content', b); return json(res, 200, { ok: true, version: version(b) });
      }
      if (req.method === 'POST' && route === '/api/inquiries') {
        rate(req, 'inquiry', 5); const b = await body(req, 16384);
        if (b.website) return json(res, 201, { ok: true });
        const rules = { name: 100, phone: 30, email: 200, service: 150, message: 3000 };
        const row = {};
        for (const [k, max] of Object.entries(rules)) {
          if (typeof b[k] !== 'string' || b[k].length > max) fail(400, `Please check the ${k} field.`);
          row[k] = b[k].trim();
        }
        if (!row.name || !/^\+?[\d ()-]{7,30}$/.test(row.phone) || row.message.length < 10) fail(400, 'Add your name, a valid phone number and at least 10 characters about your requirements.');
        if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) fail(400, 'Please enter a valid email address.');
        if (b.consent !== true) fail(400, 'Please agree to being contacted about this enquiry.');
        const rows = exists('inquiries') ? read('inquiries') : [];
        if (rows.length >= 10000) fail(503, 'Please call or message us directly.');
        rows.unshift({ id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: 'New', ...row });
        atomic('inquiries', rows); return json(res, 201, { ok: true });
      }
      if (req.method === 'GET' && route === '/api/inquiries') { requireAdmin(req); return json(res, 200, exists('inquiries') ? read('inquiries') : []); }
      if (['PATCH', 'DELETE'].includes(req.method) && route.startsWith('/api/inquiries/')) {
        requireAdmin(req); const id = route.slice('/api/inquiries/'.length); const rows = exists('inquiries') ? read('inquiries') : []; const i = rows.findIndex(x => x.id === id);
        if (i < 0) fail(404, 'Enquiry not found.');
        if (req.method === 'DELETE') rows.splice(i, 1);
        else { const b = await body(req, 4096); if (!['New', 'In progress', 'Closed'].includes(b.status)) fail(400, 'Invalid status.'); rows[i].status = b.status; }
        atomic('inquiries', rows); return json(res, 200, { ok: true });
      }
      fail(404, 'API endpoint not found.');
    }
    if (!['GET', 'HEAD'].includes(req.method)) fail(405, 'Method not allowed.');
    const alias = route === '/' ? '/index.html' : route === '/admin' || route === '/admin/' ? '/admin.html' : route;
    const file = path.resolve(PUBLIC, '.' + decodeURIComponent(alias));
    if (!file.startsWith(PUBLIC + path.sep) || !mime[path.extname(file)] || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Page not found</title><body style="font:18px system-ui;padding:10vw"><h1>Page not found.</h1><p>Let’s get you back to safety.</p><a href="/">Return to Saffron Shield</a></body></html>');
    }
    const compress = /\bgzip\b/.test(req.headers['accept-encoding'] || '') && ['.html', '.css', '.js', '.mjs', '.svg'].includes(path.extname(file));
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)], 'Cache-Control': 'no-cache', 'Vary': 'Accept-Encoding', ...(compress ? { 'Content-Encoding': 'gzip' } : {}) });
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(file);
    if (compress) stream.pipe(createGzip()).pipe(res); else stream.pipe(res);
  } catch (err) {
    if (!res.headersSent) json(res, err.status || 500, { error: err.status ? err.message : 'Something went wrong. Please try again or call us.' });
    else res.end();
    if (!err.status) console.error(err);
  }
});
server.on('error', err => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${port} is already in use. Stop the other server, or run with a different PORT.` : `Could not start the server: ${err.message}`);
  process.exitCode = 1;
});
setInterval(() => {
  const now = Date.now(); for (const [key, entry] of sessions) if (entry.expires < now) sessions.delete(key);
  for (const [key, entry] of limits) if (entry.until < now) limits.delete(key);
}, 60000).unref();
server.listen(port, host, () => {
  const activePort = server.address().port;
  console.log(`\nSaffron Shield is running at http://${host}:${activePort}\nAdmin panel: http://${host}:${activePort}/admin`);
  if (!exists('admin')) console.log(`\nTemporary local admin password: ${DEFAULT_ADMIN_PASSWORD}\nSign in at /admin on localhost, then choose your personal password.\nFirst-time admin setup code: ${setupCode}\nFor setup over a hosted connection, use this code to choose a personal password.\n`);
});
