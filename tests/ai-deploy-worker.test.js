'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const worker = fs.readFileSync(path.join(__dirname, '..', 'ops', 'apk-store-ai-deploy'), 'utf8');
const installer = fs.readFileSync(path.join(__dirname, '..', 'install.sh'), 'utf8');

test('AI deploy worker is a restricted root-owned one-command entry point', () => {
  assert.match(worker, /case "\$\{1:-\}" in[\s\S]*--start\) start_worker[\s\S]*--worker\) run_worker/);
  assert.match(installer, /install -o root -g root -m 0755 "\$DIR\/ops\/apk-store-ai-deploy" \/usr\/local\/sbin\/apk-store-ai-deploy/);
  assert.match(installer, /apkstore ALL=\(root\) NOPASSWD: \/usr\/local\/sbin\/apk-store-ai-deploy --start/);
});

test('AI deploy worker enforces an explicit runtime file allowlist and verifies payload hashes', () => {
  for (const file of ['server.js', 'ai-devops.js', 'github-app-updater.js', 'github-app-auto-updater.js', 'backup-automation.js', 'external-file-downloader.js', 'icon-extract.js', 'public/admin.js', 'public/admin.html', 'public/admin.css']) {
    assert.ok(worker.includes('"' + file + '"'), 'missing allowlisted file ' + file);
  }
  assert.match(worker, /O_NOFOLLOW/);
  assert.match(worker, /hashlib\.sha256\(data\)\.hexdigest\(\)!=digest/);
  assert.match(worker, /1 <= len\(files\) <= 10/);
  assert.match(worker, /st\.st_size > 2_000_000/);
  assert.doesNotMatch(worker, /"package\.json"|"package-lock\.json"|"install\.sh"|"uninstall\.sh"/);
});

test('AI deploy worker backs up before atomic install and performs restart, healthcheck and rollback', () => {
  assert.ok(worker.indexOf('PHASE=backup') < worker.indexOf('PHASE=installing'));
  assert.match(worker, /cp -p -- "\$DIR\/\$rel" "\$STATE\/backups\/\$JOB_ID\/\$rel"/);
  assert.match(worker, /mv -f -- "\$tmpfile" "\$target"/);
  assert.match(worker, /systemctl restart "\$SERVICE"/);
  assert.match(worker, /127\.0\.0\.1:\$PORT\/api\/apps/);
  assert.match(worker, /PHASE=rolled-back/);
  assert.match(worker, /PHASE=rollback-failed/);
  assert.match(worker, /runuser -u apkstore/);
});
