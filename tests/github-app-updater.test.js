'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseGitHubRepo, compareVersions, selectReleaseAsset } = require('../github-app-updater');

test('accepts only canonical public GitHub repository URLs', () => {
  assert.deepEqual(parseGitHubRepo('https://github.com/Example/My-App.git'), { owner: 'Example', name: 'My-App', fullName: 'Example/My-App' });
  for (const value of ['http://github.com/a/b', 'https://evil.example/a/b', 'https://github.com/a/b/issues', 'https://user:pass@github.com/a/b']) {
    assert.throws(() => parseGitHubRepo(value));
  }
});

test('compares semantic release versions including prereleases', () => {
  assert.equal(compareVersions('1.2.3', '1.2.4'), -1);
  assert.equal(compareVersions('v2.0.0', '1.99.99'), 1);
  assert.equal(compareVersions('1.0.0-rc.1', '1.0.0'), -1);
  assert.equal(compareVersions('1.0.0', '1.0.0'), 0);
  assert.equal(compareVersions('latest', '1.0.0'), null);
});

test('selects a unique matching release asset and refuses ambiguity', () => {
  const assets = [
    { name: 'MyApp-arm64.apk', size: 123, browser_download_url: 'https://github.com/a/b/releases/download/v1/MyApp-arm64.apk' },
    { name: 'MyApp-x86.apk', size: 124, browser_download_url: 'https://github.com/a/b/releases/download/v1/MyApp-x86.apk' },
    { name: 'checksums.txt', size: 20, browser_download_url: 'https://github.com/a/b/releases/download/v1/checksums.txt' }
  ];
  assert.equal(selectReleaseAsset(assets, 'apk', 'arm64').name, 'MyApp-arm64.apk');
  assert.throws(() => selectReleaseAsset(assets, 'apk'), /چند فایل/);
  assert.throws(() => selectReleaseAsset(assets, 'exe'), /پیدا نشد/);
  assert.throws(() => selectReleaseAsset([{ name: 'x.apk', size: 1, browser_download_url: 'https://evil.example/x.apk' }], 'apk'));
  assert.throws(() => selectReleaseAsset([{ name: '../escape.apk', size: 1, browser_download_url: 'https://github.com/a/b/releases/download/v1/escape.apk' }], 'apk'), /پیدا نشد/);
});
