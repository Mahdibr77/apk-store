'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
const admin = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.js'), 'utf8');
const tabs = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin-tabs.js'), 'utf8');

test('scanner accepts the actual storage IDs and safely validates paths', () => {
  assert.ok(server.includes('filename !== path.basename(filename)'));
  assert.ok(server.includes("filename.includes('/')"));
  assert.ok(server.includes("filename.includes('\\\\')"));
  assert.ok(server.includes('path.resolve(APK_DIR, filename)'));
  assert.doesNotMatch(server, /\[a-f0-9\]\{24\}\\\.\[a-z0-9\]/);
});

test('scanner verifies file, size, type and stored SHA-256', () => {
  assert.match(server, /await fsp\.lstat\(fp\)/);
  assert.match(server, /st\.isSymbolicLink\(\)/);
  assert.match(server, /await magic\(fp\)/);
  assert.match(server, /await sha256\(fp\)/);
  assert.match(server, /storedHash !== digest/);
});

test('scan is a persisted server-side background job with progress endpoints', () => {
  assert.match(server, /ops-scan-state\.json/);
  assert.match(server, /app\.post\('\/api\/admin\/ops\/scan', auth, managerOnly/);
  assert.match(server, /app\.get\('\/api\/admin\/ops\/scan', auth, managerOnly/);
  assert.match(server, /opsScan\.progress = opsScan\.total/);
});

test('admin exposes a dedicated operations tab and live progress UI', () => {
  assert.match(tabs, /\['ops', '🩺 سلامت و اسکن', 'opsPanel'\]/);
  assert.match(tabs, /key === 'ops'/);
  assert.match(html, /id="opsProgressFill"/);
  assert.match(html, /id="opsScanDetails"/);
  assert.match(admin, /\/api\/admin\/ops\/scan/);
  assert.match(admin, /setTimeout\(pollOpsScan/);
});
