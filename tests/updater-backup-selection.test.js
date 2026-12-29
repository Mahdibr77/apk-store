'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const script = path.join(__dirname, '..', 'ops', 'apk-store-backup.py');

test('updater backup selection includes only the selected data categories', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'apk-update-backup-'));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'apk-update-archive-'));
  try {
    fs.mkdirSync(path.join(root, 'data'));
    fs.mkdirSync(path.join(root, 'uploads'));
    fs.writeFileSync(path.join(root, 'server.js'), 'server');
    fs.writeFileSync(path.join(root, 'data', 'users.json'), '{}');
    fs.writeFileSync(path.join(root, 'uploads', 'app.apk'), 'apk');
    fs.writeFileSync(path.join(root, '.env'), 'SECRET=private');
    const status = path.join(out, 'status.json');
    const selection = path.join(out, 'selection.json');
    const archive = path.join(out, 'selected.tar.gz');
    fs.writeFileSync(selection, JSON.stringify({ code: true, data: true, uploads: false, env: false }));
    const run = spawnSync('python3', [script, root, archive, status, selection], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const list = spawnSync('tar', ['-tzf', archive], { encoding: 'utf8' });
    assert.equal(list.status, 0, list.stderr);
    assert.match(list.stdout, /server\.js/);
    assert.match(list.stdout, /data\/users\.json/);
    assert.doesNotMatch(list.stdout, /uploads\/app\.apk/);
    assert.doesNotMatch(list.stdout, /\.env/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('updater backup rejects an empty or malformed selection', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'apk-update-backup-invalid-'));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'apk-update-archive-invalid-'));
  try {
    const selection = path.join(out, 'selection.json');
    const archive = path.join(out, 'invalid.tar.gz');
    const status = path.join(out, 'status.json');
    fs.writeFileSync(selection, JSON.stringify({ code: false, data: false, uploads: false, env: false }));
    const run = spawnSync('python3', [script, root, archive, status, selection], { encoding: 'utf8' });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /at least one backup category/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(out, { recursive: true, force: true });
  }
});
