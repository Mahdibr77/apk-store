'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const { createAutomaticGithubUpdates } = require('../github-app-auto-updater');

test('scheduled scanner updates only configured apps with a newer stable release', async () => {
  const apps = [
    { id: 'a', name: 'App A', version: '1.0.0', ext: 'exe', githubSource: { repo: 'https://github.com/a/a', autoUpdate: true } },
    { id: 'b', name: 'App B', version: '2.0.0', ext: 'exe', githubSource: { repo: 'https://github.com/b/b', autoUpdate: true } },
    { id: 'c', name: 'App C', version: '1.0.0', ext: 'exe', githubSource: { repo: 'https://github.com/c/c', autoUpdate: false } }
  ];
  const bytes = Buffer.from('test apk binary');
  const digest = crypto.createHash('sha256').update(bytes).digest('hex');
  const updated = [];
  const fake = {
    parseGitHubRepo: value => value,
    getLatestRelease: async repo => ({ version: repo.includes('/a') ? '1.1.0' : '2.0.0', release: { assets: [{
      name: 'app.exe', size: bytes.length, digest: 'sha256:' + digest,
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
  assert.equal(result.apps[0].previousVersion, '1.0.0');
  assert.equal(result.apps[0].latestVersion, '1.1.0');
  assert.equal(result.failed, 0);
  assert.equal(result.checked, 2);
});

test('scanner refuses assets without a trustworthy SHA-256 digest', async () => {
  const apps = [{ id: 'a', name: 'App A', version: '1.0.0', ext: 'exe', githubSource: { repo: 'https://github.com/a/a' } }];
  const scanner = createAutomaticGithubUpdates({
    apps, maxBytes: 1000,
    updater: {
      parseGitHubRepo: value => value,
      getLatestRelease: async () => ({ version: '1.1.0', release: { assets: [{ name: 'app.exe', size: 10, digest: '' }] } }),
      compareVersions: () => -1,
      selectReleaseAsset: assets => assets[0]
    },
    replaceApp: async () => { throw new Error('must not replace'); }
  });
  const result = await scanner.runNow();
  assert.equal(result.failed, 1);
  assert.match(result.apps[0].message, /SHA-256/);
});


test('APK scanner selects matching ABI and verifies downloaded APK architecture', async () => {
  const bytes = Buffer.from('mock apk bytes');
  const digest = crypto.createHash('sha256').update(bytes).digest('hex');
  const apps = [{ id: 'apk1', name: 'VPN', version: '1.0.0', ext: 'apk', file: 'current.apk', githubSource: { repo: 'https://github.com/a/app' } }];
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'apk-scanner-test-'));
  const current = path.join(temp, 'current.apk');
  await fs.writeFile(current, Buffer.from('old apk'));
  let replaced = false;
  const fake = {
    parseGitHubRepo: value => value,
    getLatestRelease: async () => ({ version: '1.1.0', release: { assets: [{ name: 'app-arm64-v8a.apk', size: bytes.length, digest: 'sha256:' + digest }] } }),
    compareVersions: () => -1,
    inspectApkAbis: async file => file === current ? ['arm64-v8a'] : ['arm64-v8a'],
    selectApkAssetForAbis: (assets, abis) => { assert.deepEqual(abis, ['arm64-v8a']); return assets[0]; },
    sameAbiSet: (left, right) => left.join(',') === right.join(','),
    downloadReleaseAsset: async (_asset, destination) => { await fs.writeFile(destination, bytes); }
  };
  const scanner = createAutomaticGithubUpdates({
    apps, maxBytes: 1000, updater: fake, getAppFile: () => current, intervalMs: 3600000,
    replaceApp: async (_app, file) => { assert.equal((await fs.readFile(file)).toString(), bytes.toString()); replaced = true; }
  });
  try {
    const result = await scanner.runNow();
    assert.equal(replaced, true);
    assert.equal(result.updated, 1);
    assert.equal(result.apps[0].assetName, 'app-arm64-v8a.apk');
    assert.deepEqual(result.apps[0].architectures, ['arm64-v8a']);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test('APK scanner refuses a downloaded asset with a different ABI', async () => {
  const bytes = Buffer.from('wrong architecture');
  const digest = crypto.createHash('sha256').update(bytes).digest('hex');
  const apps = [{ id: 'apk2', name: 'VPN', version: '1.0.0', ext: 'apk', file: 'current.apk', githubSource: { repo: 'https://github.com/a/app' } }];
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'apk-scanner-mismatch-'));
  const current = path.join(temp, 'current.apk');
  await fs.writeFile(current, Buffer.from('old apk'));
  let replaced = false;
  const fake = {
    parseGitHubRepo: value => value,
    getLatestRelease: async () => ({ version: '1.1.0', release: { assets: [{ name: 'app-arm64-v8a.apk', size: bytes.length, digest: 'sha256:' + digest }] } }),
    compareVersions: () => -1,
    inspectApkAbis: async file => file === current ? ['arm64-v8a'] : ['armeabi-v7a'],
    selectApkAssetForAbis: assets => assets[0],
    sameAbiSet: (left, right) => left.join(',') === right.join(','),
    downloadReleaseAsset: async (_asset, destination) => { await fs.writeFile(destination, bytes); }
  };
  const scanner = createAutomaticGithubUpdates({
    apps, maxBytes: 1000, updater: fake, getAppFile: () => current, intervalMs: 3600000,
    replaceApp: async () => { replaced = true; }
  });
  try {
    const result = await scanner.runNow();
    assert.equal(replaced, false);
    assert.equal(result.failed, 1);
    assert.match(result.apps[0].message, /معماری APK دریافتی/);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test('does not retry rate-limit errors and forwards the GitHub token',async()=>{
 const apps=[{id:'limited',name:'Limited App',version:'1.0.0',ext:'exe',githubSource:{repo:'https://github.com/example/limited'}}];
 let calls=0,tokenSeen='';const rateError=new Error('GitHub API rate limited');rateError.rateLimited=true;rateError.status=403;
 const scanner=createAutomaticGithubUpdates({apps,maxBytes:1000,intervalMs:3600000,smartSettings:{enabled:true,mode:'hybrid',retryLimit:4,maxConcurrent:1},getGitHubToken:()=> 'test-github-token',updater:{parseGitHubRepo:value=>value,getLatestRelease:async(_repo,_fetch,_channel,opts)=>{calls++;tokenSeen=opts.token;throw rateError;}},replaceApp:async()=>{throw new Error('must not replace');}});
 const result=await scanner.runNow();assert.equal(calls,1);assert.equal(tokenSeen,'test-github-token');assert.equal(result.failed,1);assert.match(result.apps[0].message,/rate limited/);
});
