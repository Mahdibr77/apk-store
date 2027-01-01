'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Readable } = require('stream');
const { parseGitHubRepo, compareVersions, selectReleaseAsset, inspectApkAbis, selectApkAssetForAbis, sameAbiSet, getLatestRelease, downloadReleaseAsset } = require('../github-app-updater');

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
  assert.equal(compareVersions('1.0.0garbage', '1.0.0'), null);
  assert.equal(compareVersions('01.0.0', '1.0.0'), null);
  assert.equal(compareVersions('1.0.0-01', '1.0.0'), null);
  assert.equal(compareVersions('1.0.0-rc..1', '1.0.0'), null);
  assert.equal(compareVersions('1.0.0+build.01', '1.0.0+build.02'), 0);
  assert.equal(compareVersions('999999999999999999999.0.0', '999999999999999999998.0.0'), 1);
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


function makeZipWithEntries(names) {
  const locals = [], centrals = [];
  let offset = 0;
  for (const name of names) {
    const fileName = Buffer.from(name);
    const local = Buffer.alloc(30 + fileName.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(0, 14);
    local.writeUInt32LE(0, 18);
    local.writeUInt32LE(0, 22);
    local.writeUInt16LE(fileName.length, 26);
    local.writeUInt16LE(0, 28);
    fileName.copy(local, 30);
    locals.push(local);
    const central = Buffer.alloc(46 + fileName.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(0, 16);
    central.writeUInt32LE(0, 20);
    central.writeUInt32LE(0, 24);
    central.writeUInt16LE(fileName.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    fileName.copy(central, 46);
    centrals.push(central);
    offset += local.length;
  }
  const centralData = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(names.length, 8);
  eocd.writeUInt16LE(names.length, 10);
  eocd.writeUInt32LE(centralData.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, centralData, eocd]);
}

test('inspects APK ABI folders from ZIP central directory', async () => {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'apk-abi-test-'));
  try {
    const file = path.join(dir, 'sample.apk');
    await fs.promises.writeFile(file, makeZipWithEntries([
      'AndroidManifest.xml',
      'lib/arm64-v8a/libapp.so',
      'lib/arm64-v8a/libother.so'
    ]));
    assert.deepEqual(await inspectApkAbis(file), ['arm64-v8a']);
    await fs.promises.writeFile(file, makeZipWithEntries([
      'lib/arm64-v8a/libapp.so',
      'lib/armeabi-v7a/libapp.so',
      'lib/x86/libapp.so'
    ]));
    assert.deepEqual(await inspectApkAbis(file), ['arm64-v8a', 'armeabi-v7a', 'x86']);
    await fs.promises.writeFile(file, makeZipWithEntries(['AndroidManifest.xml', 'resources.arsc']));
    assert.deepEqual(await inspectApkAbis(file), ['universal']);
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true });
  }
});

test('selects the exact APK architecture and excludes signature sidecars', () => {
  const assets = [
    { name: 'v2rayNG_arm64-v8a.apk', size: 10, browser_download_url: 'https://github.com/a/b/releases/v2rayNG_arm64-v8a.apk' },
    { name: 'v2rayNG_arm64-v8a.apk.sig', size: 2, browser_download_url: 'https://github.com/a/b/releases/v2rayNG_arm64-v8a.apk.sig' },
    { name: 'v2rayNG_armeabi-v7a.apk', size: 11, browser_download_url: 'https://github.com/a/b/releases/v2rayNG_armeabi-v7a.apk' },
    { name: 'v2rayNG_universal.apk', size: 30, browser_download_url: 'https://github.com/a/b/releases/v2rayNG_universal.apk' },
    { name: 'v2rayNG_x86.apk', size: 12, browser_download_url: 'https://github.com/a/b/releases/v2rayNG_x86.apk' }
  ];
  assert.equal(selectApkAssetForAbis(assets, ['universal']).name, 'v2rayNG_universal.apk');
  assert.equal(selectApkAssetForAbis(assets, ['arm64-v8a']).name, 'v2rayNG_arm64-v8a.apk');
  assert.equal(selectApkAssetForAbis(assets, ['armeabi-v7a']).name, 'v2rayNG_armeabi-v7a.apk');
  assert.equal(selectApkAssetForAbis(assets, ['arm64-v8a', 'armeabi-v7a', 'x86']).name, 'v2rayNG_universal.apk');
  assert.throws(() => selectApkAssetForAbis(assets, ['x86_64']), /پیدا نشد/);
  assert.equal(sameAbiSet(['x86', 'arm64-v8a'], ['arm64-v8a', 'x86']), true);
  assert.equal(sameAbiSet(['arm64-v8a'], ['armeabi-v7a']), false);
});


test('selects only stable releases by default and beta releases when requested', async () => {
  const releases = [
    { tag_name: 'v3.0.0-beta.2', prerelease: true, draft: false, published_at: '2026-12-30T10:00:00Z', assets: [] },
    { tag_name: 'v2.9.0', prerelease: false, draft: false, published_at: '2026-12-20T10:00:00Z', assets: [] },
    { tag_name: 'v3.1.0-beta.1', prerelease: true, draft: false, published_at: '2026-12-31T10:00:00Z', assets: [] },
    { tag_name: 'v9.0.0-beta.9', prerelease: true, draft: true, published_at: '2026-12-31T11:00:00Z', assets: [] }
  ];
  const fakeFetch = async url => ({
    ok: true,
    json: async () => String(url).endsWith('/releases/latest') ? releases[1] : releases
  });
  const stable = await getLatestRelease('https://github.com/example/app', fakeFetch);
  assert.equal(stable.version, '2.9.0');
  const beta = await getLatestRelease('https://github.com/example/app', fakeFetch, 'beta');
  assert.equal(beta.version, '3.1.0-beta.1');
  assert.equal(beta.release.prerelease, true);
});

test('GitHub asset downloader reports monotonic byte progress while streaming', async t => {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'github-progress-test-'));
  t.after(() => fs.promises.rm(dir, { recursive: true, force: true }));
  const destination = path.join(dir, 'asset.apk');
  const chunks = [Buffer.from('first-'), Buffer.from('second-'), Buffer.from('third')];
  const expected = Buffer.concat(chunks);
  const asset = {
    size: expected.length,
    browser_download_url: 'https://github.com/example/app/releases/download/v1/asset.apk'
  };
  const fakeFetch = async () => ({
    ok: true,
    url: asset.browser_download_url,
    headers: new Headers({ 'content-length': String(expected.length) }),
    body: Readable.toWeb(Readable.from(chunks))
  });
  const progress = [];
  const received = await downloadReleaseAsset(asset, destination, 1024, fakeFetch, (done, total) => progress.push({ done, total }));
  assert.equal(received, expected.length);
  assert.deepEqual(await fs.promises.readFile(destination), expected);
  assert.ok(progress.length >= 1);
  assert.equal(progress.at(-1).done, expected.length);
  assert.equal(progress.at(-1).total, expected.length);
  for (let i = 1; i < progress.length; i++) assert.ok(progress[i].done >= progress[i - 1].done);
});

test('sends optional GitHub token only to release API',async()=>{
 let seen;const release={tag_name:'v4.2.0',prerelease:false,draft:false,assets:[]};
 const fake=async(url,opts)=>{seen={url,headers:opts.headers};return{ok:true,json:async()=>release};};
 const result=await getLatestRelease('https://github.com/Example/Token-Check',fake,'stable',{token:'github_pat_test_token'});
 assert.equal(result.version,'4.2.0');assert.equal(seen.headers.Authorization,'Bearer github_pat_test_token');
});
test('distinguishes permission-denied 403 from rate limiting',async()=>{
 const fake=async()=>({ok:false,status:403,headers:{get:()=> '42'},clone:()=>({json:async()=>({message:'Resource not accessible by integration'})})});
 await assert.rejects(getLatestRelease('https://github.com/Example/Permission-Check',fake,'beta'),/دسترسی API را رد کرد/);
});
test('rate-limit response activates shared cooldown and prevents repeated API requests',async()=>{
 let calls=0;const fake=async()=>{calls++;return{ok:false,status:403,headers:{get:n=>n.toLowerCase()==='x-ratelimit-remaining'?'0':n.toLowerCase()==='x-ratelimit-reset'?String(Math.floor(Date.now()/1000)+120):null},clone:()=>({json:async()=>({message:'API rate limit exceeded'})})};};
 await assert.rejects(getLatestRelease('https://github.com/Example/Rate-Limit-Check',fake,'beta'),e=>e.rateLimited===true&&e.status===403);assert.equal(calls,1);
 await assert.rejects(getLatestRelease('https://github.com/Example/Other-Rate-Limit-Check',fake,'beta'),e=>e.rateLimited===true&&e.status===429);assert.equal(calls,1);
});
