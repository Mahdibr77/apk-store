'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
const admin = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.js'), 'utf8');

test('operations center uses a dedicated RTL Persian layout', () => {
  assert.match(html, /id="opsPanel" hidden dir="rtl"/);
  assert.match(html, /سلامت و امنیت فایل‌ها/);
  assert.match(html, /نتیجه بررسی فایل‌ها/);
  assert.match(html, /برنامه‌های پربازدید/);
});

test('responsive styles constrain cards and long bidirectional content', () => {
  assert.match(html, /\.ops-panel \*\\{box-sizing:border-box;min-width:0\\}/);
  assert.match(html, /overflow-wrap:anywhere/);
  assert.match(html, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(html, /@media\(max-width:480px\)/);
  assert.match(html, /\.ops-result small\[dir="ltr"\]/);
});

test('SHA-256 is rendered as isolated left-to-right text inside result cards', () => {
  assert.match(admin, /hash\.setAttribute\('dir', 'ltr'\)/);
  assert.match(admin, /ops-hash/);
  assert.match(admin, /opsBytes\(item\.size\)/);
});

test('scan results are created with safe text nodes, not interpolated HTML', () => {
  assert.match(admin, /opsNode\('article', 'ops-row'\)/);
  assert.match(admin, /opsNode\('strong', '', item\.name/);
});
