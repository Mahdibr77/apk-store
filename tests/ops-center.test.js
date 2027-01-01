'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const admin = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');

test('operations center endpoints use the granular ops permission gate', () => {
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


test('AI DevOps endpoints use the granular DevOps permission gate and expose live events', () => {
  assert.match(server, /app\.get\('\/api\/admin\/devops\/status', auth, managerOnly/);
  assert.match(server, /app\.post\('\/api\/admin\/devops\/run', auth, managerOnly/);
  assert.match(server, /app\.post\('\/api\/admin\/devops\/stop', auth, managerOnly/);
  assert.match(server, /app\.get\('\/api\/admin\/devops\/events', auth, managerOnly/);
  assert.match(server, /text\/event-stream/);
  assert.match(server, /aiDevops\.subscribe/);
});

test('AI DevOps control center is registered as a permission-controlled live admin tab', () => {
  const tabs = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin-tabs.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.css'), 'utf8');
  assert.match(html, /id="devopsPanel"/);
  assert.match(html, /id="devopsLogs"/);
  assert.match(admin, /\/api\/admin\/devops\/run/);
  assert.match(admin, /new EventSource\('\/api\/admin\/devops\/events'\)/);
  assert.match(admin, /devopsPanel'\)\.hidden = me\.role !== 'manager'/);
  assert.match(tabs, /\['devops'.*'devopsPanel'\]/);
  assert.match(css, /AI DevOps Control Center/);
});

test('AI settings and repair lifecycle endpoints are manager-only', () => {
  for (const route of [
    "app.get('/api/admin/devops/settings', auth, managerOnly",
    "app.put('/api/admin/devops/settings', auth, managerOnly",
    "app.post('/api/admin/devops/settings/test', auth, managerOnly",
    "app.post('/api/admin/devops/repair/generate', auth, managerOnly",
    "app.post('/api/admin/devops/repair/approve', auth, managerOnly",
    "app.post('/api/admin/devops/repair/discard', auth, managerOnly"
  ]) assert.ok(server.includes(route), route);
  assert.ok(admin.includes('devopsSaveSettings'));
  assert.ok(admin.includes('devopsGenerateRepair'));
  assert.ok(admin.includes('devopsApproveRepair'));
  assert.ok(admin.includes('devopsDiscardRepair'));
  assert.ok(html.includes('devopsApiKey'));
  assert.ok(html.includes('devopsDiffFiles'));
});
