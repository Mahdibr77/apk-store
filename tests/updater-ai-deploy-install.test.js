'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const updater = fs.readFileSync(path.join(__dirname, '..', 'ops', 'apk-store-update'), 'utf8');

test('stable release updater installs the AI deploy worker and restricted sudo rule', () => {
  assert.match(updater, /\[ -f "\$TMP\/package\/ops\/apk-store-ai-deploy" \]/);
  assert.match(updater, /install -o root -g root -m 0755 "\$DIR\/ops\/apk-store-ai-deploy" \/usr\/local\/sbin\/apk-store-ai-deploy/);
  assert.match(updater, /APK_STORE_DIR=%q\\n.*apk-store-ai-deployer\.conf/);
  assert.match(updater, /apkstore ALL=\(root\) NOPASSWD: \/usr\/local\/sbin\/apk-store-ai-deploy --start/);
  assert.match(updater, /visudo -cf \/etc\/sudoers\.d\/apk-store-updater/);
});
