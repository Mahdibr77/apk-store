'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs/promises');
const { createAutomaticGithubUpdates } = require('../github-app-auto-updater');

test('scheduled scanner updates only configured apps with a newer stable release', async () => {
  const apps = [
    { id: 'a', name: 'App A', version: '1.0.0', ext: 'apk', githubSource: { repo: 'https://github.com/a/a', autoUpdate: true } },
    { id: 'b', name: 'App B', version: '2.0.0', ext: 'apk', githubSource: { repo: 'https://github.com/b/b', autoUpdate: true } },
    { id: 'c', name: 'App C', version: '1.0.0', ext: 'apk', githubSource: { repo: 'https://github.com/c/c', autoUpdate: false } }
  ];
  const bytes = Buffer.from('test apk binary');
  const digest = crypto.createHash('sha256').update(bytes).digest('hex');
  const updated = [];
  const fake = {
    parseGitHubRepo: value => value,
    getLatestRelease: async repo => ({ version: repo.includes('/a') ? '1.1.0' : '2.0.0', release: { assets: [{
      name: 'app.apk', size: bytes.length, digest: 'sha256:' + digest,
      browser_download_url: 'https://github.com/example/app.apk'
    }] } }),
    compareVersions: (current, latest) => current < latest ? -1 : current > latest ? 1 : 0,
    selectReleaseAsset: assets => assets[0],
    downloadReleaseAsset: async (_asset, destination) => { await fs.writeFile(destination, bytes); return bytes.length; }
  };
  const scanner = createAutomaticGithubUpdates({
    apps, maxBytes: 1000, updater: fake, intervalMs: 3600000,
    replaceApp: async (app, file, version) => { assert.equal((await fs.readFile(file)).toString(), bytes.toString()); app.version = version; updated.push(app.id); },
    persistApp: async () => {}
  });
  const result = await scanner.runNow();
  assert.deepEqual(updated, ['a']);
  assert.equal(apps[0].version, '1.1.0');
  assert.equal(result.updated, 1);
  assert.equal(result.failed, 0);
  assert.equal(result.checked, 2);
});

test('scanner refuses assets without a trustworthy SHA-256 digest', async () => {
  const apps = [{ id: 'a', name: 'App A', version: '1.0.0', ext: 'apk', githubSource: { repo: 'https://github.com/a/a' } }];
  const scanner = createAutomaticGithubUpdates({
    apps, maxBytes: 1000,
    updater: {
      parseGitHubRepo: value => value,
      getLatestRelease: async () => ({ version: '1.1.0', release: { assets: [{ name: 'app.apk', size: 10, digest: '' }] } }),
      compareVersions: () => -1,
      selectReleaseAsset: assets => assets[0]
    },
    replaceApp: async () => { throw new Error('must not replace'); }
  });
  const result = await scanner.runNow();
  assert.equal(result.failed, 1);
  assert.match(result.apps[0].message, /SHA-256/);
});
