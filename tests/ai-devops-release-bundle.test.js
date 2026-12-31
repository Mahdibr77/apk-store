'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'release.yml'), 'utf8');
const admin = fs.readFileSync(path.join(root, 'public', 'admin.js'), 'utf8');

test('npm test uses Node test discovery and does not depend on shell wildcard expansion', () => {
  assert.equal(pkg.scripts.test, 'node --test');
});

test('release ZIP includes the tests directory needed by the on-server DevOps agent', () => {
  assert.match(workflow, /README\\.fa\\.md public docs ops tests "\\$STAGE\\/"/);
  assert.match(workflow, /npm test/);
});

test('changing AI provider does not reload persisted settings and overwrite the current selection', () => {
  const handler = admin.match(/\$\('devopsProvider'\)\.onchange\s*=\s*function\s*\(\)\s*\{[\s\S]*?\n\s*\};/);
  assert.ok(handler, 'provider change handler must exist');
  assert.match(handler[0], /syncDevopsProviderFields\(\)/);
  assert.doesNotMatch(handler[0], /loadDevopsSettings\(\)/);
  assert.match(admin, /devopsProviderSettings\s*=\s*s\.providers\s*\|\|\s*\{\}/);
  assert.match(admin, /\$\('devopsProvider'\)\.value\s*=\s*s\.provider\s*\|\|\s*'openai'/);
});
