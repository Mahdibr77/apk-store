'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const { createAutomaticGithubUpdates } = require('../github-app-auto-updater');

test('manual cleanup removes only updater temp folders and preserves unrelated files', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'apk-store-cleanup-test-'));
  const stale = path.join(root, 'apk-store-github-update-stale');
  const unrelated = path.join(root, 'other-temp-data');
  await fs.mkdir(stale);
  await fs.mkdir(unrelated);
  await fs.writeFile(path.join(stale, 'payload.bin'), 'temporary payload');
  await fs.writeFile(path.join(unrelated, 'keep.txt'), 'keep');
  const engine = createAutomaticGithubUpdates({
    apps: [], tempRoot: root, maxBytes: 1024,
    updater: {}, replaceApp: async () => {},
    smartSettings: { enabled: true, mode: 'manual', cleanupEnabled: true, cleanupIntervalHours: 6, tempRetentionHours: 6 }
  });
  try {
    const result = await engine.cleanupNow();
    assert.equal(result.removed, 1);
    assert.ok(result.freedBytes >= Buffer.byteLength('temporary payload'));
    await assert.rejects(fs.access(stale));
    assert.equal(await fs.readFile(path.join(unrelated, 'keep.txt'), 'utf8'), 'keep');
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('cleanup configuration is bounded and retained in engine settings', () => {
  const engine = createAutomaticGithubUpdates({
    apps: [], maxBytes: 1024, updater: {}, replaceApp: async () => {},
    smartSettings: { enabled: true, mode: 'manual', cleanupEnabled: false, cleanupIntervalHours: 999, tempRetentionHours: 999 }
  });
  const config = engine.getConfig();
  assert.equal(config.cleanupEnabled, false);
  assert.equal(config.cleanupIntervalHours, 6);
  assert.equal(config.tempRetentionHours, 6);
});
