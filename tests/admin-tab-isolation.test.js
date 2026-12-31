'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tabs = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin-tabs.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');

test('updater is a dedicated admin tab and is not left visible across other tabs', () => {
  assert.match(tabs, /\['updater', '🔄 به‌روزرسانی', 'updaterPanel'\]/);
  assert.match(tabs, /tag\(\$\('updaterPanel'\), 'updater'\)/);
  assert.match(tabs, /'updaterPanel'/);
  assert.match(html, /id="updaterPanel" hidden/);
});

test('admin navigation hides every tagged section unless its category is active', () => {
  assert.match(tabs, /dash\.querySelectorAll\('\[data-tab\]'\)/);
  assert.match(tabs, /n\.classList\.toggle\('adm-off', n\.dataset\.tab\.split\(' '\)\.indexOf\(key\) < 0\)/);
  assert.match(tabs, /tag\(\$\('opsPanel'\), 'ops'\)/);
  assert.match(tabs, /tag\(\$\('backupPanel'\), 'backup'\)/);
});

test('mobile and desktop navigation share permissions and the same tab switch', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.css'), 'utf8');
  assert.ok(tabs.includes('if (!button.hidden) select.add('));
  assert.ok(tabs.includes('choose(select.value)'));
  assert.ok(tabs.includes('choose(t[0])'));
  assert.match(css, /\.adm-tabs\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /\.adm-mobile\s*\{\s*display: grid/);
  assert.ok(tabs.includes("new Event('ops-tab-close')"));
});
