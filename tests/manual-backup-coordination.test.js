'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

test('manual backup takes an exclusive snapshot lock and rejects active mutations', () => {
  assert.match(source, /let manualBackupInProgress = false/);
  const route = source.slice(source.indexOf("app.get('/api/admin/backup'"), source.indexOf("app.post('/api/admin/backup/restore'"));
  assert.match(route, /manualBackupInProgress \|\| backupRestoreInProgress/);
  for (const lock of ['githubAutoUpdater.isRunning()', 'busy.size', 'githubImportLocks.size', 'externalImportLocks.size', 'githubJobLocks.size', 'appReplacementLocks.size']) {
    assert.ok(route.includes(lock), 'manual backup must check ' + lock);
  }
  assert.match(route, /manualBackupInProgress = true/);
  assert.match(route, /await makeBackupArchive\(archive\)/);
  assert.match(route, /manualBackupInProgress = false/);
});

test('application replacements and scheduled backups respect the manual snapshot lock', () => {
  assert.match(source, /if \(manualBackupInProgress \|\| backupRestoreInProgress \|\| backupAutomation\.isRunning\(\)\) throw new Error/);
  assert.match(source, /isBusy: \(\) => busy\.size > 0 \|\| manualBackupInProgress \|\| backupRestoreInProgress/);
});
