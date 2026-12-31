'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
const html = read('admin.html');
const admin = read('admin.js');
const css = read('admin.css');

test('operations center inherits the document language and direction', () => {
  assert.match(html, /<html lang="fa" dir="rtl">/);
  assert.match(html, /id="opsPanel" hidden/);
  assert.doesNotMatch(html, /<section[^>]*id="opsPanel"[^>]*\bdir=/);
  assert.match(html, /سلامت و امنیت فایل‌ها/);
  assert.match(html, /نتیجه بررسی فایل‌ها/);
  assert.match(html, /برنامه‌های پربازدید/);
});

test('responsive rules are reachable under the self-only style policy', () => {
  assert.doesNotMatch(html, /<style\b|\sstyle\s*=/i);
  assert.match(html, /<link rel="stylesheet" href="\/admin\.css\?v=\d+">/);
  assert.match(css, /\.ops-panel \*\s*\{[^}]*min-width:\s*0/);
  assert.match(css, /grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 760px\)[^{]*\{\s*\.ops-results[^}]*minmax\(0, 1fr\)/);
});

test('full SHA-256 wraps in a selectable isolated code block', () => {
  assert.match(admin, /hash\.setAttribute\('dir', 'ltr'\)/);
  assert.ok(admin.includes("opsNode('code', 'ops-hash', item.sha256)"));
  assert.match(css, /\.ops-hash\s*\{[^}]*unicode-bidi:\s*isolate[^}]*overflow-wrap:\s*anywhere/);
  assert.match(admin, /opsBytes\(item\.size\)/);
  assert.match(admin, /writeText\(hash\.textContent\)/);
});

test('scan data uses plain text nodes and names are isolated from translations', () => {
  const renderer = admin.slice(admin.indexOf('function isolatedText'), admin.indexOf('function show(ok)'));
  assert.ok(renderer.includes('isolatedText(item.name || item.id)'));
  assert.ok(renderer.includes("setAttribute('data-no-translate', '')"));
  assert.doesNotMatch(renderer, /innerHTML|insertAdjacentHTML/);
});
