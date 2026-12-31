'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const admin = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');

test('operations center endpoints are manager authenticated', () => {
  assert.match(server, /app\.get\('\/api\/admin\/ops\/summary', auth, managerOnly/);
  assert.match(server, /app\.post\('\/api\/admin\/ops\/scan', auth, managerOnly/);
  assert.match(server, /app\.get\('\/api\/admin\/ops\/notifications', auth, managerOnly/);
  assert.match(server, /app\.post\('\/api\/admin\/ops\/notifications\/read', auth, managerOnly/);
});

test('file audit checks stored file type and computes SHA-256', () => {
  assert.match(server, /await fsp\.lstat\(fp\)/);
  assert.match(server, /await magic\(fp\)/);
  assert.match(server, /await sha256\(fp\)/);
  assert.match(server, /st\.isSymbolicLink\(\)/);
});

test('operations center dashboard is wired to server metrics and scan', () => {
  assert.match(html, /id="opsPanel"/);
  assert.match(admin, /\/api\/admin\/ops\/summary/);
  assert.match(admin, /\/api\/admin\/ops\/scan/);
  assert.match(admin, /\/api\/admin\/ops\/notifications/);
});
