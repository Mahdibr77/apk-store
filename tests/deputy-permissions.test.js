'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
const admin = fs.readFileSync(path.join(root, 'public/admin.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'public/admin.html'), 'utf8');
const tabs = fs.readFileSync(path.join(root, 'public/admin-tabs.js'), 'utf8');

const permissions = ['backup', 'updater', 'smartUpdate', 'github', 'ops', 'devops'];

test('all new management capabilities are explicit deputy permissions and default-deny', () => {
  const definition = server.match(/const DEF_PERMS = \{([^}]+)\}/);
  assert.ok(definition, 'permission defaults must exist');
  for (const key of permissions) {
    assert.match(definition[1], new RegExp('\\b' + key + ': false\\b'), key + ' must default to false');
    assert.match(admin, new RegExp("\\['" + key + "',"), key + ' must be selectable in deputy editor');
    const id = 'p' + key[0].toUpperCase() + key.slice(1);
    assert.ok(html.includes('id="' + id + '"'), id + ' checkbox must exist');
  }
});

test('new management tabs are hidden unless their capability is granted', () => {
  for (const [key, panel] of [['backup', 'backupPanel'], ['updater', 'updaterPanel'], ['smartUpdate', 'smartUpdatePanel'], ['ops', 'opsPanel'], ['devops', 'devopsPanel']]) {
    assert.ok(admin.includes("$('" + panel + "').hidden = !can('" + key + "')"), panel + ' must follow permission');
  }
  assert.match(tabs, /return !t\[2\] \|\| !\$\(t\[2\]\)\.hidden/);
});

test('server enforces each sensitive feature permission independently', () => {
  const start = server.indexOf('function managerOnly(req, res, next)');
  const end = server.indexOf('\nconst need =', start);
  assert.ok(start >= 0 && end > start, 'feature authorization middleware must exist');
  const gate = server.slice(start, end);
  for (const [pathPrefix, key] of [
    ['/api/admin/backup', 'backup'],
    ['/api/admin/devops', 'devops'],
    ['/api/admin/ops', 'ops'],
    ['/api/admin/smart-update', 'smartUpdate'],
    ['/api/admin/github-auto-updates', 'smartUpdate'],
    ['/api/admin/update', 'updater']
  ]) {
    assert.ok(gate.includes(pathPrefix) && gate.includes("'" + key + "'"), pathPrefix + ' must be permission-gated');
  }
  assert.match(gate, /req\.user\.role === 'manager'/, 'manager retains full access');
  assert.match(gate, /res\.status\(403\)/, 'unauthorized deputies must be rejected server-side');
});

test('legacy permissions remain represented and are not silently granted new capabilities', () => {
  for (const key of ['upload', 'edit', 'delete', 'password', 'template', 'look', 'ads', 'support', 'users', 'texts', 'panel', 'dlbtn']) {
    assert.match(server.match(/const DEF_PERMS = \{([^}]+)\}/)[1], new RegExp('\\b' + key + ':'));
  }
});
