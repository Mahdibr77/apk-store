'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateExternalUrl, isPublicAddress, safeFilename, normalizeExpectedSha256, createPinnedLookup } = require('../external-file-downloader');

test('accepts HTTPS public URLs and rejects unsafe URL forms', () => {
  assert.equal(validateExternalUrl('https://downloads.example.com/app.apk').hostname, 'downloads.example.com');
  for (const value of ['http://downloads.example.com/app.apk', 'https://user:pass@example.com/a.apk', 'https://localhost/a.apk', 'https://127.0.0.1/a.apk', 'https://example.com:8443/a.apk', 'file:///etc/passwd']) assert.throws(() => validateExternalUrl(value));
});
test('blocks private, loopback, link-local and reserved IP addresses', () => {
  for (const ip of ['127.0.0.1', '10.0.0.2', '172.16.0.1', '192.168.1.1', '169.254.1.1', '::1', 'fc00::1', 'fe80::1']) assert.equal(isPublicAddress(ip), false, ip);
  assert.equal(isPublicAddress('8.8.8.8'), true);
});
test('sanitizes downloaded filenames and validates optional SHA-256', () => {
  assert.equal(safeFilename('../../my app.apk'), 'my app.apk');
  assert.equal(normalizeExpectedSha256('a'.repeat(64)), 'a'.repeat(64));
  assert.equal(normalizeExpectedSha256(''), null);
  assert.throws(() => normalizeExpectedSha256('bad'));
});

test('uses selected extension when remote host returns an opaque download URL', () => {
  const { filenameFromResponse } = require('../external-file-downloader');
  assert.equal(filenameFromResponse({ headers: { 'content-disposition': 'attachment' } }, new URL('https://cdn.example.com/dl?id=123'), 'apk'), 'dl.apk');
  assert.equal(filenameFromResponse({ headers: { 'content-disposition': 'attachment; filename="latest"' } }, new URL('https://cdn.example.com/releases/latest'), 'exe'), 'latest.exe');
  assert.equal(filenameFromResponse({ headers: { 'content-disposition': 'attachment; filename="latest.zip"' } }, new URL('https://cdn.example.com/releases/latest'), 'apk'), 'latest.zip');
});

test('pinned DNS lookup supports Node.js all:true callback shape', () => {
  const lookup = createPinnedLookup({ address: '140.82.112.3', family: 4 });
  lookup('github.com', { all: true }, (error, records) => {
    assert.ifError(error);
    assert.deepEqual(records, [{ address: '140.82.112.3', family: 4 }]);
  });
});
test('pinned DNS lookup preserves the standard single-address callback shape', () => {
  const lookup = createPinnedLookup({ address: '140.82.112.3', family: 4 });
  lookup('github.com', { all: false }, (error, address, family) => {
    assert.ifError(error);
    assert.equal(address, '140.82.112.3');
    assert.equal(family, 4);
  });
});
test('pinned DNS lookup rejects missing or inconsistent IP records', () => {
  assert.throws(() => createPinnedLookup(undefined), /IP/);
  assert.throws(() => createPinnedLookup({ address: 'not-an-ip', family: 4 }), /IP/);
  assert.throws(() => createPinnedLookup({ address: '140.82.112.3', family: 6 }), /IP/);
});
