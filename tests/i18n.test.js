'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'i18n.js'), 'utf8');

test('language translation uses exact phrases instead of unsafe partial word replacement', () => {
  assert.match(source, /Object\.prototype\.hasOwnProperty\.call\(fa, trimmed\)/);
  assert.doesNotMatch(source, /words\.forEach\s*\(/);
  assert.doesNotMatch(source, /out\.split\(/);
});

test('translation observer watches dynamic text, attributes, and added nodes', () => {
  assert.ok(source.includes('observer.observe(document.body, {'));
  assert.ok(source.includes('childList: true'));
  assert.ok(source.includes('subtree: true'));
  assert.ok(source.includes('attributes: true'));
  assert.match(source, /characterData:\s*true/);
  assert.match(source, /record.type === 'attributes' \|\| record.type === 'characterData'/);
  assert.match(source, /window\.requestAnimationFrame\(/);
  assert.match(source, /lastAppliedText/);
  assert.match(source, /lastAppliedAttr/);
  assert.match(source, /function exactPersian\(/);
  assert.match(source, /var enToFa = Object.create\(null\)/);
});

test('translation skips executable code, editable fields, and user-entered content', () => {
  assert.match(source, /script,style,pre,code,textarea,input,\[contenteditable="true"\],\[data-no-translate\]/);
  assert.match(source, /function isSkipped\(node\)/);
});

test('language preference remains per-browser and direction follows selected language', () => {
  assert.match(source, /localStorage\.setItem\(KEY/);
  assert.match(source, /document\.documentElement\.dir = english \? 'ltr' : 'rtl'/);
  assert.match(source, /document\.documentElement\.lang = english \? 'en' : 'fa'/);
});

test('dynamic translations are batched and processed in both selected languages', () => {
  assert.match(source, /pending\.add\(node\)/);
  assert.match(source, /batch\.forEach\(visit\)/);
  assert.match(source, /var next = english \? exactTranslate\(source\) : exactPersian\(source\)/);
});

test('updater backup choices have explicit English translations and dynamic progress translation', () => {
  for (const phrase of [
    'انتخاب محتوای نسخه پشتیبان',
    'کد برنامه و پنل',
    'اطلاعات و تنظیمات',
    'فایل‌های آپلودشده',
    'تنظیمات محرمانه سرور (.env)',
    'تهیه بکاپ انتخابی و نصب نسخه جدید'
  ]) assert.ok(source.includes(phrase), 'missing translation key: ' + phrase);
  assert.match(source, /Backup in progress/);
  assert.match(source, /Choose backup contents/);
});

test('direct URL publishing and replacement controls have complete English translations', () => {
  for (const phrase of [
    'انتشار از لینک مستقیم سایت دیگر',
    'جایگزینی از لینک مستقیم سایت دیگر',
    'لینک مستقیم دانلود (HTTPS)',
    'SHA-256 (اختیاری)',
    '۶۴ رقم هگزادسیمال',
    'فایل روی سرور دریافت می‌شود؛ لینک باید عمومی و مستقیم باشد و به صفحه وب یا فرم ورود نرسد.',
    'دریافت و انتشار از لینک مستقیم',
    'دریافت و جایگزینی از لینک',
    'سرور در حال دریافت و اعتبارسنجی فایل است…',
    'دریافت و منتشر شد.',
    'دریافت از لینک مستقیم ناموفق بود.'
  ]) assert.ok(source.includes("'" + phrase + "':"), 'missing translation key: ' + phrase);
});

test('scan navigation, results, errors and controls have English translations', () => {
  for (const phrase of ['🩺 سلامت و اسکن', 'سلامت و امنیت فایل‌ها', 'نتیجه بررسی فایل‌ها',
    'کپی SHA-256', 'فیلتر نتایج اسکن', 'در حال اسکن', 'تکمیل شد', 'اجرای دوباره اسکن',
    'مغایرت SHA-256: محتوای فایل با هش ثبت‌شده متفاوت است.']) {
    assert.ok(source.includes("'" + phrase + "':"), phrase);
  }
});



test('Persian translation dictionary has no duplicate keys', () => {
  const start = source.indexOf('var fa = {');
  const end = source.indexOf('\n  };', start);
  assert.ok(start >= 0 && end > start, 'translation dictionary bounds must exist');
  const block = source.slice(start, end);
  const keys = new Set();
  const duplicates = [];
  const pairs = block.matchAll(/'((?:\\.|[^'\\])*)'\s*:\s*'/g);
  for (const match of pairs) {
    if (keys.has(match[1])) duplicates.push(match[1]);
    keys.add(match[1]);
  }
  assert.deepEqual(duplicates, []);
});

test('restore sessions JSON is valid and interrupted GitHub jobs are recoverable', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.ok(server.includes("sessions.json'), '[]\\n'"));
  assert.ok(server.includes('اجرای قبلی با راه‌اندازی مجدد سرور متوقف شد'));
  assert.ok(server.includes('Object.prototype.hasOwnProperty.call(FILE_TYPES, e)'));
  assert.ok(server.includes('hadPreservedBackups'));
});

test('customer storefront content has English translations and locale-aware dates and numbers', () => {
  for (const phrase of [
    'فایل موردنظرت رو پیدا کن', 'دانلود سریع، امن و ساده', 'جستجوی نام فایل...',
    'همه‌ی انواع', 'چیزی پیدا نشد', 'عبارت جستجو یا فیلتر رو تغییر بده.',
    'نمایش SHA-256', 'دانلود فایل  ↓', 'تم: خودکار'
  ]) assert.ok(source.includes("'" + phrase + "':"), 'missing customer translation: ' + phrase);
  const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  assert.match(app, /document\.documentElement\.lang === 'en' \? 'en-US' : 'fa-IR'/);
  assert.match(app, /Intl\.DateTimeFormat\(document\.documentElement\.lang === 'en' \? 'en-US' : 'fa-IR'/);
});

test('storefront HTML does not render a literal escaped newline', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.doesNotMatch(html, /<link rel="stylesheet" href="\/fonts\.css">\\n/);
  assert.match(html, /<link rel="stylesheet" href="\/fonts\.css">\n<link rel="stylesheet" href="\/i18n\.css/);
});
