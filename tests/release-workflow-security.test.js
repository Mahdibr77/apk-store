'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const workflow = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'release.yml'), 'utf8');

test('release workflow passes dispatch version through an environment variable', () => {
  assert.match(workflow, /RELEASE_VERSION_INPUT:\s*\$\{\{\s*inputs\.version\s*\}\}/);
  assert.match(workflow, /VERSION="\$RELEASE_VERSION_INPUT"/);
  assert.doesNotMatch(workflow, /VERSION="\$\{\{\s*inputs\.version\s*\}\}"/);
  assert.match(workflow, /\[\[ "\$VERSION" =~ \^\[0-9\]/);
});
