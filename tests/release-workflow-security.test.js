'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'release.yml'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));

test('manual release uses the repository package version without asking for input', () => {
  assert.match(workflow, /workflow_dispatch:\s*\n\s*push:/);
  assert.doesNotMatch(workflow, /inputs:\s*\n\s*version:/);
  assert.match(workflow, /VERSION="\$\(node -p "require\('\.\/package\.json'\)\.version"\)"/);
  assert.match(workflow, /TAG="v\$VERSION"/);
});

test('package and lockfile versions are synchronized for the next release', () => {
  assert.match(pkg.version, /^[0-9]+\.[0-9]+\.[0-9]+(?:[-+][0-9A-Za-z.-]+)?$/);
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
});


test('release ZIP includes the hidden GitHub workflow required by isolated DevOps tests', () => {
  assert.match(workflow, /cp -a[^\n]*\.github[^\n]*\$STAGE\//);
  assert.match(workflow, /\.github\/workflows\/release\.yml/);
});
