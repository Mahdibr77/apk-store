'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

test('GitHub app replacement never creates GitHub-specific backups', () => {
  const start = server.indexOf('async function replaceAppFromGithubUnlocked');
  const end = server.indexOf('async function replaceAppFromGithub(', start);
  assert.notEqual(start, -1, 'GitHub replacement implementation must exist');
  assert.notEqual(end, -1, 'GitHub replacement wrapper must exist');
  const implementation = server.slice(start, end);
  assert.doesNotMatch(implementation, /APP_UPDATE_BACKUP_DIR|github-app-backups|skipBackup|backupName|backupPath/);
  assert.match(implementation, /await fsp\.access\(oldPath\)/, 'the existing app file must still be validated before replacement');
});

test('site backup and restore implementation remains enabled', () => {
  assert.match(server, /backupAutomation/, 'site backup automation must remain wired into the server');
  assert.match(server, /manualBackupInProgress/, 'manual site backup coordination must remain available');
  assert.ok(fs.existsSync(path.join(root, 'backup-automation.js')), 'site backup automation module must remain present');
});
