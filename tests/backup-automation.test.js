'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const { normalizeConfig, nextRunAt, createBackupAutomation } = require('../backup-automation');

test('normalizes daily wall-clock schedule and preserves omitted credentials', () => {
  const previous = {
    enabled: true, hour: 4, minute: 5, second: 6,
    telegramEnabled: true, telegramToken: '123:secret-token', telegramChatId: '-100123',
    remoteEnabled: false, remoteUrl: '', remoteToken: ''
  };
  const result = normalizeConfig({ hour: 8, minute: 9, second: 10, telegramEnabled: true }, previous);
  assert.equal(result.error, undefined);
  assert.deepEqual([result.data.hour, result.data.minute, result.data.second], [8, 9, 10]);
  assert.equal(result.data.telegramToken, previous.telegramToken);
  assert.equal(result.data.telegramChatId, previous.telegramChatId);
});

test('rejects invalid daily schedule values instead of silently accepting them', () => {
  assert.match(normalizeConfig({ hour: 24 }, {}).error, /زمان/);
  assert.match(normalizeConfig({ minute: -1 }, {}).error, /زمان/);
  assert.match(normalizeConfig({ second: 60 }, {}).error, /زمان/);
});

test('requires both Telegram credentials when Telegram delivery is enabled', () => {
  const result = normalizeConfig({ telegramEnabled: true }, {});
  assert.match(result.error, /Bot Token و Chat ID/);
});

test('requires HTTPS and a strong receiver token for direct transfer', () => {
  assert.match(normalizeConfig({ remoteEnabled: true, remoteUrl: 'http://example.com', remoteToken: 'x'.repeat(24) }, {}).error, /HTTPS/);
  assert.match(normalizeConfig({ remoteEnabled: true, remoteUrl: 'https://example.com/api/backup/receive' }, {}).error, /کلید دسترسی/);
});

test('validates and retains multiple HTTPS receiver servers without exposing their keys', () => {
  const secret = 'receiver-secret-key-0123456789';
  const first = normalizeConfig({ remoteServers: [{ id: 'secondary', name: 'Secondary', url: 'https://backup.example/api/backup/receive', token: secret, content: { code: true, data: false, uploads: true } }] }, {});
  assert.equal(first.error, undefined);
  assert.equal(first.data.remoteServers.length, 1);
  assert.equal(first.data.remoteServers[0].token, secret);
  const updated = normalizeConfig({ remoteServers: [{ id: 'secondary', name: 'Secondary', url: 'https://backup.example/api/backup/receive', content: { code: true, data: false, uploads: true } }] }, first.data);
  assert.equal(updated.error, undefined);
  assert.equal(updated.data.remoteServers[0].token, secret);
  assert.match(normalizeConfig({ remoteServers: [{ name: 'bad', url: 'http://example.com', token: secret }] }, {}).error, /HTTPS/);
});

test('computes next daily run using server local timezone and seconds', () => {
  const now = new Date(2026, 11, 29, 2, 0, 0, 0).getTime();
  const next = nextRunAt(now, 3, 4, 5);
  const target = new Date(next);
  assert.deepEqual([target.getHours(), target.getMinutes(), target.getSeconds()], [3, 4, 5]);
  assert.equal(nextRunAt(new Date(2026, 11, 29, 4, 0, 0).getTime(), 3, 4, 5),
    new Date(2026, 11, 30, 3, 4, 5).getTime());
});

test('creates verified local backups without secrets and retains timestamped history', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'apk-backup-test-'));
  try {
    await fs.mkdir(path.join(root, 'public'));
    await fs.mkdir(path.join(root, 'data'));
    await fs.mkdir(path.join(root, 'uploads'));
    await fs.mkdir(path.join(root, 'node_modules'));
    await fs.writeFile(path.join(root, 'server.js'), 'module.exports = true;');
    await fs.writeFile(path.join(root, 'public', 'admin.html'), '<main>admin</main>');
    await fs.writeFile(path.join(root, 'data', 'settings.json'), '{}');
    await fs.writeFile(path.join(root, 'uploads', 'app.apk'), 'apk');
    await fs.writeFile(path.join(root, '.env'), 'SESSION_SECRET=do-not-export');
    await fs.writeFile(path.join(root, 'node_modules', 'huge.js'), 'not-in-backup');
    let config = normalizeConfig({ enabled: false, localEnabled: false, siteContent: { code: true, data: true, uploads: true } }, {}).data;
    const automation = createBackupAutomation({ root, maxBytes: 1024 * 1024, getConfig: () => config, setConfig: async next => { config = next; } });
    await automation.run({ localOnly: true });
    const backupPath = automation.getLocalPath('latest-backup.tar.gz');
    const { execFile } = require('child_process');
    const { promisify } = require('util');
    const exec = promisify(execFile);
    const listed = await exec('tar', ['-tzf', backupPath]);
    assert.match(listed.stdout, /server\.js/);
    assert.match(listed.stdout, /public\/admin\.html/);
    assert.match(listed.stdout, /data\/settings\.json/);
    assert.match(listed.stdout, /uploads\/app\.apk/);
    assert.doesNotMatch(listed.stdout, /\.env|node_modules/);
    config = Object.assign({}, config, { localEnabled: true });
    await automation.run();
    const files = await automation.listLocal();
    assert.equal(files.length, 2);
    assert.notEqual(files[0].filename, files[1].filename);
    assert.equal(automation.getStatus().state, 'success');
    assert.equal(automation.getStatus().backupPercent, 100);
    assert.ok((await fs.stat(automation.getLocalPath('latest-backup.tar.gz'))).size > 0);
    automation.stop();
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('saving backup settings only persists configuration and never starts a backup', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'apk-backup-settings-only-'));
  try {
    await fs.mkdir(path.join(root, 'data'), { recursive: true });
    await fs.writeFile(path.join(root, 'server.js'), 'source');
    let config = normalizeConfig({ enabled: false }, {}).data;
    const automation = createBackupAutomation({
      root, maxBytes: 1024 * 1024,
      getConfig: () => config,
      setConfig: async next => { config = next; }
    });
    const result = await automation.update({ enabled: false, hour: 4, minute: 15, second: 0 });
    assert.equal(result.error, undefined);
    assert.equal(config.hour, 4);
    assert.equal(automation.isRunning(), false);
    assert.equal(automation.getStatus().state, 'idle');
    const backupDir = path.join(root, 'data', 'backups');
    await assert.rejects(fs.access(backupDir), { code: 'ENOENT' });
    automation.stop();
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('deletes a selected local backup and refreshes the latest-backup alias safely', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'apk-backup-delete-'));
  try {
    await fs.mkdir(path.join(root, 'public'), { recursive: true });
    await fs.mkdir(path.join(root, 'data'), { recursive: true });
    await fs.writeFile(path.join(root, 'server.js'), 'source');
    let config = normalizeConfig({ enabled: false }, {}).data;
    const automation = createBackupAutomation({
      root, maxBytes: 1024 * 1024,
      getConfig: () => config,
      setConfig: async next => { config = next; }
    });
    await automation.run({ localOnly: true });
    await new Promise(resolve => setTimeout(resolve, 5));
    await fs.writeFile(path.join(root, 'server.js'), 'new source');
    await automation.run({ localOnly: true });
    const versions = await automation.listLocal();
    assert.equal(versions.length, 2);
    await automation.deleteLocal(versions[0].filename);
    const remaining = await automation.listLocal();
    assert.equal(remaining.length, 1);
    const { execFile } = require('child_process');
    const { promisify } = require('util');
    const exec = promisify(execFile);
    const aliasList = await exec('tar', ['-tzf', automation.getLocalPath('latest-backup.tar.gz')]);
    assert.match(aliasList.stdout, /server\\.js/);
    await assert.rejects(automation.deleteLocal('../' + remaining[0].filename), /نام فایل بکاپ معتبر نیست/);
    automation.stop();
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('creates portable tar paths accepted by transfer and restore; always excludes env and symlinks', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'apk-backup-portable-'));
  const out = await fs.mkdtemp(path.join(os.tmpdir(), 'apk-backup-portable-out-'));
  try {
    await fs.mkdir(path.join(root, 'public'), { recursive: true });
    await fs.mkdir(path.join(root, 'data'), { recursive: true });
    await fs.mkdir(path.join(root, 'uploads'), { recursive: true });
    await fs.writeFile(path.join(root, 'server.js'), 'ok');
    await fs.writeFile(path.join(root, '.env'), 'SECRET=must-never-archive');
    await fs.writeFile(path.join(root, 'data', 'settings.json'), '{}');
    await fs.writeFile(path.join(root, 'uploads', 'file.bin'), 'payload');
    await fs.symlink(path.join(root, 'server.js'), path.join(root, 'public', 'linked.js'));
    const archive = path.join(out, 'portable.tar.gz');
    const status = path.join(out, 'status.json');
    const selection = path.join(out, 'selection.json');
    await fs.writeFile(selection, JSON.stringify({ code: true, data: true, uploads: true, env: true }));
    const { execFile } = require('child_process');
    const { promisify } = require('util');
    const exec = promisify(execFile);
    await exec('python3', [path.join(__dirname, '..', 'ops', 'apk-store-backup.py'), root, archive, status, selection]);
    const listed = await exec('tar', ['-tzf', archive]);
    const names = listed.stdout.split('\n').filter(Boolean);
    assert.ok(names.includes('server.js'));
    assert.ok(names.includes('data/settings.json'));
    assert.ok(names.includes('uploads/file.bin'));
    assert.ok(names.every(name => !name.startsWith('./')));
    assert.doesNotMatch(listed.stdout, /\\.env|node_modules|linked\\.js/);
    await exec('tar', ['-xzf', archive, '-C', out]);
    assert.equal(await fs.readFile(path.join(out, 'server.js'), 'utf8'), 'ok');
  } finally {
    await fs.rm(root, { recursive: true, force: true });
    await fs.rm(out, { recursive: true, force: true });
  }
});
