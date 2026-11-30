import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { request as httpRequest } from 'node:http';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateContent } from '../public/model.mjs';
const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let directory, child, base, code, cookie, version, content;
const password = 'Isolated-test-password-2026';
const defaultPassword = crypto.randomBytes(18).toString('base64url');
async function request(route, method = 'GET', data, auth = false, headers = {}) {
  const payload = data !== undefined ? JSON.stringify(data) : undefined;
  return new Promise((resolve, reject) => {
    const req = httpRequest(base + route, { method, agent: false, headers: { ...(payload !== undefined ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}), ...(auth ? { cookie } : {}), ...headers } }, res => {
      const chunks = []; res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => { const h = new Headers(); for (const [key, value] of Object.entries(res.headers)) for (const item of Array.isArray(value) ? value : [value]) if (item !== undefined) h.append(key, item); resolve(new Response(Buffer.concat(chunks), { status: res.statusCode, headers: h })); });
      res.on('error', reject);
    });
    req.on('error', error => reject(Error(`${method} ${route}: ${error.message}`))); req.setTimeout(10000, () => req.destroy(Error('Request timed out')));
    req.end(payload);
  });
}
async function launch() {
  const needsCode = !fs.existsSync(path.join(directory, 'data/admin.json'));
  child = spawn(process.execPath, ['server.mjs'], { cwd: directory, env: { ...process.env, ADMIN_INITIAL_PASSWORD: defaultPassword, PORT: '0', HOST: '127.0.0.1', COOKIE_SECURE: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    let output = '', errors = ''; const timer = setTimeout(() => reject(Error('Server startup timed out')), 10000);
    child.stderr.on('data', chunk => errors += chunk);
    child.stdout.on('data', chunk => { output += chunk; const url = output.match(/running at (http:\/\/[^\s]+)/); const match = output.match(/setup code: ([a-f0-9]+)/); if (url && (!needsCode || match)) { base = url[1]; if (match) code = match[1]; clearTimeout(timer); resolve(); } });
    child.on('error', reject); child.on('exit', code => { clearTimeout(timer); reject(Error(`Server exited: ${code}. ${errors}`)); });
  });
}
async function stop() { if (child && child.exitCode === null) { child.kill(); await new Promise(resolve => child.once('exit', resolve)); } }
before(async () => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'saffron-shield-test-'));
  fs.cpSync(path.join(source, 'public'), path.join(directory, 'public'), { recursive: true });
  fs.copyFileSync(path.join(source, 'server.mjs'), path.join(directory, 'server.mjs'));
  fs.copyFileSync(path.join(source, 'package.json'), path.join(directory, 'package.json'));
  fs.mkdirSync(path.join(directory, 'data')); fs.copyFileSync(path.join(source, 'data/content.json'), path.join(directory, 'data/content.json'));
  await launch();
});
after(async () => { await stop(); if (directory) fs.rmSync(directory, { recursive: true, force: true }); });

test('complete content, authentication and enquiry lifecycle', async () => {
  let res = await request('/'); assert.equal(res.status, 200); assert.match(await res.text(), /Saffron Shield/); assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  res = await request('/api/content'); ({ content, version } = await res.json()); validateContent(content);
  assert.equal((await request('/data/content.json')).status, 404);
  assert.equal((await request('/data/admin.json')).status, 404);
  assert.equal((await request('/server.mjs')).status, 404);
  assert.equal((await request('/api/inquiries')).status, 401);
  assert.equal((await request('/api/content', 'PUT', content)).status, 401);
  assert.equal((await request('/api/setup', 'POST', { code: 'wrong', password })).status, 403);
  assert.equal((await request('/api/setup', 'POST', { code, password: 'short' })).status, 400);
  const initialAuth = await (await request('/api/auth')).json();
  assert.equal(initialAuth.setupRequired, false); assert.equal(initialAuth.defaultLoginAvailable, true);
  const remoteAuth = await (await request('/api/auth', 'GET', undefined, false, { Host: 'example.test' })).json();
  assert.equal(remoteAuth.setupRequired, true); assert.equal(remoteAuth.defaultLoginAvailable, false);
  assert.equal((await request('/api/login', 'POST', { password: defaultPassword }, false, { Host: 'example.test' })).status, 403);
  assert.equal((await request('/api/login', 'POST', { password: defaultPassword }, false, { 'X-Forwarded-For': '203.0.113.5' })).status, 403);
  assert.equal((await request('/api/login', 'POST', { password: 'wrong' })).status, 401);
  assert.equal(fs.existsSync(path.join(directory, 'data/admin.json')), false);
  res = await request('/api/login', 'POST', { password: defaultPassword }); assert.equal(res.status, 200);
  assert.equal((await res.json()).passwordChangeRequired, true);
  cookie = res.headers.get('set-cookie').split(';')[0]; assert.match(res.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  const limitedCookie = cookie;
  const pendingAuth = await (await request('/api/auth', 'GET', undefined, true)).json();
  assert.equal(pendingAuth.passwordChangeRequired, true);
  assert.equal((await request('/api/inquiries', 'GET', undefined, true)).status, 403);
  assert.equal((await request('/api/content', 'PUT', content, true, { 'If-Match': version })).status, 403);
  assert.equal((await request('/api/password', 'POST', { current: defaultPassword, password: defaultPassword }, true)).status, 400);
  assert.equal((await request('/api/password', 'POST', { current: defaultPassword, password }, true, { Host: 'example.test' })).status, 403);
  res = await request('/api/password', 'POST', { current: defaultPassword, password }, true); assert.equal(res.status, 200);
  cookie = res.headers.get('set-cookie').split(';')[0];
  assert.equal((await request('/api/inquiries', 'GET', undefined, false, { cookie: limitedCookie })).status, 401);
  assert.equal((await request('/api/login', 'POST', { password: defaultPassword })).status, 401);
  const adminData = JSON.parse(fs.readFileSync(path.join(directory, 'data/admin.json'))); assert.notEqual(adminData.hash, password); assert.equal(adminData.hash.length, 128); assert.equal(adminData.mustChangePassword, undefined);
  assert.equal((await request('/api/setup', 'POST', { code, password })).status, 409);
  assert.equal((await request('/api/login', 'POST', { password: 'wrong' })).status, 401);
  assert.equal((await request('/api/content', 'PUT', content, true, { 'If-Match': version, Origin: 'https://untrusted.test' })).status, 403);
  const invalid = structuredClone(content); invalid.hero.image = 'javascript:alert(1)';
  assert.equal((await request('/api/content', 'PUT', invalid, true, { 'If-Match': version })).status, 400);
  const updated = structuredClone(content); updated.hero.title = 'Test saved content';
  res = await request('/api/content', 'PUT', updated, true, { 'If-Match': version }); assert.equal(res.status, 200); const newVersion = (await res.json()).version;
  assert.notEqual(newVersion, version);
  assert.equal(JSON.parse(fs.readFileSync(path.join(directory, 'data/content.json'))).hero.title, 'Test saved content');
  assert.equal((await request('/api/content', 'PUT', content, true, { 'If-Match': version })).status, 409);
  assert.equal(fs.readdirSync(path.join(directory, 'data/backups')).length, 1);
  assert.equal((await request('/api/inquiries', 'POST', { name: 'A' })).status, 400);
  const inquiry = { name: 'Test visitor <script>', phone: '+91 816 997 7177', email: 'test@example.com', service: 'Fire safety assessments', message: 'Please assess our office fire safety equipment.', consent: true, website: '' };
  assert.equal((await request('/api/inquiries', 'POST', { ...inquiry, consent: false })).status, 400);
  res = await request('/api/inquiries', 'POST', inquiry); assert.equal(res.status, 201);
  res = await request('/api/inquiries', 'GET', undefined, true); const rows = await res.json(); assert.equal(rows.length, 1); assert.equal(rows[0].name, inquiry.name);
  assert.equal((await request(`/api/inquiries/${rows[0].id}`, 'PATCH', { status: 'In progress' }, true)).status, 200);
  assert.equal((await (await request('/api/inquiries', 'GET', undefined, true)).json())[0].status, 'In progress');
  assert.equal((await request(`/api/inquiries/${rows[0].id}`, 'DELETE', {}, true)).status, 200);
  assert.equal((await (await request('/api/inquiries', 'GET', undefined, true)).json()).length, 0);
  assert.equal((await request('/api/password', 'POST', { current: password, password: 'New-isolated-password-2026' }, true)).status, 200);
  assert.equal((await request('/api/inquiries', 'GET', undefined, true)).status, 401);
  assert.equal((await request('/api/login', 'POST', { password })).status, 401);
  res = await request('/api/login', 'POST', { password: 'New-isolated-password-2026' }); assert.equal(res.status, 200); cookie = res.headers.get('set-cookie').split(';')[0];
  assert.equal((await request('/api/logout', 'POST', {}, true)).status, 200);
  assert.equal((await request('/api/inquiries', 'GET', undefined, true)).status, 401);
});

test('retains existing administrator credentials after server restart', async () => {
  await stop(); await launch();
  assert.equal((await request('/api/login', 'POST', { password: defaultPassword })).status, 401);
  const res = await request('/api/login', 'POST', { password: 'New-isolated-password-2026' }); assert.equal(res.status, 200); assert.equal((await res.json()).passwordChangeRequired, false);
  assert.equal((await (await request('/api/auth')).json()).defaultLoginAvailable, false);
});

test('supports fresh hosted setup with the private terminal code', async () => {
  await stop();
  fs.unlinkSync(path.join(directory, 'data/admin.json'));
  await launch();
  const remoteHeaders = { Host: 'example.test' };
  assert.equal((await request('/api/setup', 'POST', { code: 'wrong', password }, false, remoteHeaders)).status, 403);
  assert.equal((await request('/api/setup', 'POST', { code, password: defaultPassword }, false, remoteHeaders)).status, 400);
  const res = await request('/api/setup', 'POST', { code, password }, false, remoteHeaders);
  assert.equal(res.status, 201);
  cookie = res.headers.get('set-cookie').split(';')[0];
  assert.equal((await request('/api/inquiries', 'GET', undefined, true, remoteHeaders)).status, 200);
});

test('rejects invalid schema and dangerous content settings', () => {
  const c = JSON.parse(fs.readFileSync(path.join(source, 'data/content.json')));
  for (const mutate of [x => x.brand.accent = 'red', x => x.services = [], x => x.brand.extra = 'oops', x => x.products[0].image = '/assets/../private.png', x => x.contact.whatsapp = 'invalid', x => x.seo.title = '']) {
    const sample = structuredClone(c); mutate(sample); assert.throws(() => validateContent(sample));
  }
});
