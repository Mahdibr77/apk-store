'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAutomaticGithubUpdates } = require('../github-app-auto-updater');

function mockUpdater() {
  return {
    parseGitHubRepo: value => ({ value }),
    getLatestRelease: async () => ({
      version: '1.1.0',
      release: { assets: [], html_url: 'https://github.com/example/app/releases/tag/v1.1.0' }
    }),
    compareVersions: (current, latest) => current === latest ? 0 : -1
  };
}

test('hybrid mode detects newer releases without replacing installed files', async () => {
  const app = { id: 'app-1', name: 'Example', version: '1.0.0', ext: 'exe', githubSource: { repo: 'https://github.com/example/app', autoUpdate: true, channel: 'stable' } };
  let replacements = 0;
  const engine = createAutomaticGithubUpdates({
    apps: [app],
    updater: mockUpdater(),
    maxBytes: 1024,
    replaceApp: async () => { replacements++; },
    persistApp: async () => {},
    smartSettings: { enabled: true, mode: 'hybrid', intervalMinutes: 60, channel: 'stable' }
  });
  const status = await engine.runNow();
  assert.equal(status.apps[0].state, 'update-available');
  assert.equal(status.apps[0].currentVersion, '1.0.0');
  assert.equal(status.apps[0].latestVersion, '1.1.0');
  assert.equal(replacements, 0);
});

test('disabled Smart Update Center refuses manual scans', async () => {
  const engine = createAutomaticGithubUpdates({
    apps: [],
    updater: mockUpdater(),
    maxBytes: 1024,
    replaceApp: async () => {},
    smartSettings: { enabled: false, mode: 'hybrid', intervalMinutes: 60, channel: 'stable' }
  });
  await assert.rejects(engine.runNow(), /غیرفعال است/);
  assert.equal(engine.getStatus().enabled, false);
});

test('manual mode disables scheduled execution and keeps an explicit scan interval', () => {
  const engine = createAutomaticGithubUpdates({
    apps: [],
    updater: mockUpdater(),
    maxBytes: 1024,
    replaceApp: async () => {},
    smartSettings: { enabled: true, mode: 'manual', intervalMinutes: 180, channel: 'beta' }
  });
  assert.equal(engine.getConfig().mode, 'manual');
  assert.equal(engine.getConfig().intervalMinutes, 180);
  assert.equal(engine.getConfig().channel, 'beta');
  engine.configure({ enabled: true, mode: 'hybrid', intervalMinutes: 30, channel: 'stable' });
  assert.equal(engine.getConfig().mode, 'hybrid');
  assert.equal(engine.getConfig().intervalMinutes, 30);
});

test('configured concurrency limits simultaneous release checks', async () => {
  let active = 0, maximum = 0;
  const mock = mockUpdater();
  mock.getLatestRelease = async () => {
    active++;
    maximum = Math.max(maximum, active);
    await new Promise(resolve => setTimeout(resolve, 15));
    active--;
    return { version: '1.1.0', release: { assets: [] } };
  };
  const apps = Array.from({ length: 5 }, (_, index) => ({
    id: 'app-' + index, name: 'App ' + index, version: '1.0.0', ext: 'exe',
    githubSource: { repo: 'https://github.com/example/app-' + index, autoUpdate: true, channel: 'stable' }
  }));
  const engine = createAutomaticGithubUpdates({
    apps, updater: mock, maxBytes: 1024, replaceApp: async () => {},
    persistApp: async () => {},
    smartSettings: { enabled: true, mode: 'hybrid', intervalMinutes: 60, maxConcurrent: 2 }
  });
  const status = await engine.runNow();
  assert.equal(status.checked, 5);
  assert.ok(maximum <= 2);
});

test('release metadata retries are bounded by the configured retry limit', async () => {
  let calls = 0;
  const mock = mockUpdater();
  mock.getLatestRelease = async () => {
    calls++;
    if (calls < 3) throw new Error('temporary GitHub failure');
    return { version: '1.0.0', release: { assets: [] } };
  };
  const app = { id: 'retry-app', name: 'Retry app', version: '1.0.0', ext: 'exe', githubSource: { repo: 'https://github.com/example/retry', autoUpdate: true, channel: 'stable' } };
  const engine = createAutomaticGithubUpdates({
    apps: [app], updater: mock, maxBytes: 1024, replaceApp: async () => {},
    persistApp: async () => {},
    smartSettings: { enabled: true, mode: 'hybrid', retryLimit: 2 }
  });
  const status = await engine.runNow();
  assert.equal(calls, 3);
  assert.equal(status.apps[0].state, 'up-to-date');
});
