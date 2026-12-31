'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const publicApp = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
const admin = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.js'), 'utf8');

test('ZIP is treated as an opaque downloadable artifact, never extracted', () => {
  assert.match(server, /zip:\s*\{\s*mime:\s*'application\/zip',\s*ok:\s*isZip\s*\}/);
  assert.match(server, /const storedFile = id \+ '\.' \+ input\.extension/);
  assert.match(server, /res\.download\(filePath, fname/);
  assert.match(publicApp, /\(a\.ext \|\| 'file'\)\.toUpperCase\(\)/);
  assert.match(publicApp, /l\.href = '\/download\/' \+ encodeURIComponent\(a\.id\)/);
  assert.doesNotMatch(server, /extractZip|unzipper|adm-zip|yauzl|yazl/);
});

test('ZIP validation accepts normal, empty and data-descriptor ZIP signatures', () => {
  const signature = server.match(/const isZip = b => ([^;]+);/);
  assert.ok(signature, 'ZIP signature validator must exist');
  const source = signature[1];
  assert.match(source, /b\[2\] === 3 && b\[3\] === 4/);
  assert.match(source, /b\[2\] === 5 && b\[3\] === 6/);
  assert.match(source, /b\[2\] === 7 && b\[3\] === 8/);
});
