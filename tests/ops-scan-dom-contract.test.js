'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
const admin = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.js'), 'utf8');

test('every operations-panel element referenced by admin.js exists in admin.html', () => {
  const refs = [...admin.matchAll(/\$\('([^']+)'\)/g)].map(m => m[1]).filter(id => id.startsWith('ops'));
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const missing = [...new Set(refs)].filter(id => !ids.has(id));
  assert.deepEqual(missing, []);
});

test('scan progress counter exists beside percentage and is available to renderer', () => {
  assert.match(html, /id="opsScanCount"/);
  assert.match(admin, /\$\('opsScanCount'\)\.textContent/);
  assert.match(html, /id="opsScanPercent"/);
  assert.match(html, /id="opsProgressBar"/);
});

test('refreshes cached admin stylesheet after the scan markup fix', () => {
  assert.ok(html.includes('style.css?v=311'));
});
