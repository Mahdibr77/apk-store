'use strict';

const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const updater = require('./github-app-updater');

function digestFile(file) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(file);
    stream.on('error', reject);
    stream.on('data', chunk => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

function normalizeConfig(input, fallbackInterval) {
  const value = input && typeof input === 'object' ? input : {};
  const allowedIntervals = [15, 30, 60, 180, 360, 720, 1440, 10080];
  const requested = Number(value.intervalMinutes);
  const intervalMinutes = allowedIntervals.includes(requested) ? requested : Math.round(fallbackInterval / 60000);
  return {
    enabled: value.enabled !== false,
    mode: ['manual', 'hybrid', 'auto'].includes(value.mode) ? value.mode : (input ? 'hybrid' : 'auto'),
    intervalMs: intervalMinutes * 60 * 1000,
    intervalMinutes,
    channel: value.channel === 'beta' ? 'beta' : 'stable',
    maxConcurrent: Math.max(1, Math.min(3, Number(value.maxConcurrent) || 1)),
    retryLimit: Math.max(0, Math.min(5, Number(value.retryLimit) || 2)),
    startupScan: value.startupScan !== false,
    cleanupEnabled: value.cleanupEnabled !== false,
    cleanupIntervalSeconds: Math.max(10, Math.min(31536000, Math.round(Number(value.cleanupIntervalSeconds) || ([1, 3, 6, 12, 24].includes(Number(value.cleanupIntervalHours)) ? Number(value.cleanupIntervalHours) * 3600 : 21600)))),
    tempRetentionSeconds: Math.max(10, Math.min(31536000, Math.round(Number(value.tempRetentionSeconds) || ([1, 6, 24, 168].includes(Number(value.tempRetentionHours)) ? Number(value.tempRetentionHours) * 3600 : 21600)))),
    cleanupIntervalHours: Math.max(10, Math.min(31536000, Math.round(Number(value.cleanupIntervalSeconds) || ([1, 3, 6, 12, 24].includes(Number(value.cleanupIntervalHours)) ? Number(value.cleanupIntervalHours) * 3600 : 21600)))) / 3600,
    tempRetentionHours: Math.max(10, Math.min(31536000, Math.round(Number(value.tempRetentionSeconds) || ([1, 6, 24, 168].includes(Number(value.tempRetentionHours)) ? Number(value.tempRetentionHours) * 3600 : 21600)))) / 3600,
  };
}

function createAutomaticGithubUpdates(options) {
  const apps = options.apps;
  const tempRoot = options.tempRoot || os.tmpdir();
  const github = options.updater || updater;
  const maxBytes = options.maxBytes;
  const replaceApp = options.replaceApp;
  const getAppFile = options.getAppFile;
  const getGitHubToken = typeof options.getGitHubToken === 'function' ? options.getGitHubToken : () => '';
  const persistApp = options.persistApp || (async () => {});
  const intervalMsDefault = Math.max(15 * 60 * 1000, Math.min(7 * 24 * 60 * 60 * 1000, Number(options.intervalMs) || 6 * 60 * 60 * 1000));
  let config = normalizeConfig(options.smartSettings, intervalMsDefault);
  const onStatus = options.onStatus || (() => {});
  const locks = new Set();
  let running = false;
  let timer = null;
  let cleanupTimer = null;
  const activeTempDirs = new Set();
  const state = {
    enabled: config.enabled,
    mode: config.mode,
    intervalMs: config.intervalMs,
    running: false,
    lastStartedAt: null,
    lastFinishedAt: null,
    nextRunAt: null,
    checked: 0,
    updated: 0,
    failed: 0,
    skipped: 0,
    apps: [],
    cleanup: { enabled: config.cleanupEnabled, intervalSeconds: config.cleanupIntervalSeconds, retentionSeconds: config.tempRetentionSeconds, lastRunAt: null, removed: 0, freedBytes: 0, errors: 0, running: false }
  };

  function publish(patch) {
    Object.assign(state, patch);
    onStatus(JSON.parse(JSON.stringify(state)));
  }


  async function directoryBytes(dir) {
    let total = 0;
    const entries = await fsp.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      const stat = await fsp.lstat(full);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) total += await directoryBytes(full);
      else if (stat.isFile()) total += stat.size;
    }
    return total;
  }

  async function cleanupTempFiles(force = false) {
    if (state.cleanup.running) return getStatus().cleanup;
    state.cleanup.running = true;
    let removed = 0, freedBytes = 0, errors = 0;
    const cutoff = Date.now() - config.tempRetentionSeconds * 1000;
    try {
      const entries = await fsp.readdir(tempRoot, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.name.startsWith('apk-store-github-update-') || !entry.isDirectory()) continue;
        const full = path.join(tempRoot, entry.name);
        if (activeTempDirs.has(full)) continue;
        try {
          const stat = await fsp.lstat(full);
          if (!stat.isDirectory() || stat.isSymbolicLink() || (!force && stat.mtimeMs > cutoff)) continue;
          const size = await directoryBytes(full);
          await fsp.rm(full, { recursive: true, force: false });
          removed++;
          freedBytes += size;
        } catch (error) { errors++; console.error('GitHub update temp cleanup:', error); }
      }
    } catch (error) { errors++; console.error('GitHub update temp cleanup scan:', error); }
    state.cleanup = Object.assign({}, state.cleanup, { enabled: config.cleanupEnabled, intervalSeconds: config.cleanupIntervalSeconds, retentionSeconds: config.tempRetentionSeconds, lastRunAt: new Date().toISOString(), removed, freedBytes, errors, running: false });
    publish({ cleanup: state.cleanup });
    return getStatus().cleanup;
  }

  function scheduleCleanup() {
    if (cleanupTimer) clearInterval(cleanupTimer);
    cleanupTimer = null;
    if (!config.cleanupEnabled) { state.cleanup.enabled = false; publish({ cleanup: state.cleanup }); return; }
    state.cleanup.enabled = true;
    cleanupTimer = setInterval(() => cleanupTempFiles(false).catch(error => console.error('GitHub update cleanup:', error)), config.cleanupIntervalSeconds * 1000);
    cleanupTimer.unref();
  }

  async function checkOne(app) {
    if (!app.githubSource || !app.githubSource.repo || app.githubSource.autoUpdate === false) {
      return { appId: app.id, name: app.name, state: 'skipped', message: 'به‌روزرسانی خودکار برای این برنامه فعال نیست.' };
    }
    if (locks.has(app.id)) return { appId: app.id, name: app.name, state: 'skipped', message: 'این برنامه در حال پردازش است.' };
    locks.add(app.id);
    let tempDir = null;
    try {
      const repo = github.parseGitHubRepo(app.githubSource.repo);
      let latest, releaseError;
      for (let attempt = 0; attempt <= config.retryLimit; attempt++) {
        try {
          latest = await github.getLatestRelease(repo, undefined, app.githubSource.channel || config.channel, { token: getGitHubToken() });
          releaseError = null;
          break;
        } catch (error) {
          releaseError = error;
          if (error && error.rateLimited) break;
          if (attempt < config.retryLimit) await new Promise(resolve => setTimeout(resolve, Math.min(30000, 1000 * (2 ** attempt))));
        }
      }
      if (releaseError) throw releaseError;
      const previousVersion = app.version;
      const comparison = github.compareVersions(previousVersion, latest.version);
      if (comparison === null) throw new Error('نسخه فعلی قابل مقایسه نیست؛ قالب نسخه باید مانند 1.2.3 باشد.');
      if (comparison >= 0) {
        app.githubLastCheckedAt = new Date().toISOString();
        app.githubLastError = '';
        await persistApp();
        return { appId: app.id, name: app.name, state: 'up-to-date', currentVersion: app.version, latestVersion: latest.version };
      }
      if (config.mode !== 'auto') {
        app.githubLastCheckedAt = new Date().toISOString();
        app.githubLastError = '';
        await persistApp();
        return { appId: app.id, name: app.name, state: 'update-available', currentVersion: previousVersion, latestVersion: latest.version, releaseUrl: latest.release && latest.release.html_url || '' };
      }
      let targetAbis = null;
      let asset;
      if (String(app.ext || '').toLowerCase() === 'apk') {
        if (typeof getAppFile !== 'function') throw new Error('مسیر فایل فعلی برای تشخیص معماری APK در دسترس نیست.');
        targetAbis = await github.inspectApkAbis(getAppFile(app));
        asset = github.selectApkAssetForAbis(latest.release.assets, targetAbis, app.githubSource.assetPattern);
      } else {
        asset = github.selectReleaseAsset(latest.release.assets, app.ext, app.githubSource.assetPattern);
      }
      if (!/^sha256:[a-f0-9]{64}$/i.test(String(asset.digest || ''))) throw new Error('انتشار GitHub برای فایل انتخاب‌شده SHA-256 معتبر ندارد.');
      if (Number(asset.size) > maxBytes) throw new Error('حجم فایل از سقف مجاز فروشگاه بیشتر است.');
      tempDir = await fsp.mkdtemp(path.join(tempRoot, 'apk-store-github-update-'));
      activeTempDirs.add(tempDir);
      const downloaded = path.join(tempDir, asset.name);
      await github.downloadReleaseAsset(asset, downloaded, maxBytes, undefined, undefined, { token: getGitHubToken() });
      const actualDigest = await digestFile(downloaded);
      const expectedDigest = String(asset.digest).slice(7).toLowerCase();
      if (actualDigest !== expectedDigest) throw new Error('تأیید SHA-256 فایل ناموفق بود.');
      if (targetAbis) {
        const downloadedAbis = await github.inspectApkAbis(downloaded);
        if (!github.sameAbiSet(targetAbis, downloadedAbis)) throw new Error('معماری APK دریافتی با معماری برنامه فعلی مطابقت ندارد؛ جایگزینی انجام نشد.');
      }
      await replaceApp(app, downloaded, latest.version, asset);
      app.githubLastCheckedAt = new Date().toISOString();
      app.githubLastUpdatedAt = app.githubLastCheckedAt;
      app.githubLastError = '';
      await persistApp();
      return { appId: app.id, name: app.name, state: 'updated', previousVersion, latestVersion: latest.version, assetName: asset.name, architectures: targetAbis };
    } catch (error) {
      app.githubLastCheckedAt = new Date().toISOString();
      app.githubLastError = String(error.message || 'خطای به‌روزرسانی').slice(0, 240);
      await persistApp().catch(() => {});
      return { appId: app.id, name: app.name, state: 'failed', message: app.githubLastError };
    } finally {
      locks.delete(app.id);
      if (tempDir) {
        try { await fsp.rm(tempDir, { recursive: true, force: true }); }
        catch (error) { console.error('Immediate GitHub update temp cleanup failed:', error); }
        finally { activeTempDirs.delete(tempDir); }
      }
    }
  }

  async function runNow() {
    if (!config.enabled) throw new Error('موتور به‌روزرسانی هوشمند غیرفعال است.');
    if (running) return JSON.parse(JSON.stringify(state));
    running = true;
    publish({ running: true, lastStartedAt: new Date().toISOString(), checked: 0, updated: 0, failed: 0, skipped: 0, apps: [] });
    try {
      const configured = apps.filter(app => app.githubSource && app.githubSource.repo && app.githubSource.autoUpdate !== false);
      const results = new Array(configured.length);
      let cursor = 0, completed = 0;
      async function worker() {
        while (true) {
          const index = cursor++;
          if (index >= configured.length) return;
          results[index] = await checkOne(configured[index]);
          completed++;
          const done = results.filter(Boolean);
          publish({
            checked: completed,
            updated: done.filter(x => x.state === 'updated').length,
            failed: done.filter(x => x.state === 'failed').length,
            skipped: done.filter(x => x.state === 'skipped').length,
            apps: done.slice(-100)
          });
        }
      }
      await Promise.all(Array.from({ length: Math.min(config.maxConcurrent, configured.length || 1) }, worker));
      publish({ lastFinishedAt: new Date().toISOString(), nextRunAt: config.mode === 'manual' || !config.enabled ? null : new Date(Date.now() + config.intervalMs).toISOString() });
      return JSON.parse(JSON.stringify(state));
    } finally {
      running = false;
      publish({ running: false });
    }
  }

  function start() {
    if (timer) clearInterval(timer);
    timer = null;
    scheduleCleanup();
    if (!config.enabled || config.mode === 'manual') {
      publish({ enabled: config.enabled, mode: config.mode, intervalMs: config.intervalMs, nextRunAt: null });
      return;
    }
    publish({ enabled: true, mode: config.mode, intervalMs: config.intervalMs, nextRunAt: new Date(Date.now() + config.intervalMs).toISOString() });
    timer = setInterval(() => { runNow().catch(error => console.error('GitHub automatic update scan:', error)); }, config.intervalMs);
    timer.unref();
    if (config.startupScan) {
      const warmup = setTimeout(() => { if (config.enabled && config.mode !== 'manual') runNow().catch(error => console.error('GitHub automatic update scan:', error)); }, 45000);
      warmup.unref();
    }
  }

  function getStatus() {
    return JSON.parse(JSON.stringify(state));
  }

  function configure(input) {
    config = normalizeConfig(input, intervalMsDefault);
    publish({ enabled: config.enabled, mode: config.mode, intervalMs: config.intervalMs, nextRunAt: null });
    if (timer) { clearInterval(timer); timer = null; }
    scheduleCleanup();
    if (config.enabled && config.mode !== 'manual') {
      timer = setInterval(() => { runNow().catch(error => console.error('GitHub automatic update scan:', error)); }, config.intervalMs);
      timer.unref();
      publish({ nextRunAt: new Date(Date.now() + config.intervalMs).toISOString() });
    }
    return getConfig();
  }

  function getConfig() { return Object.assign({}, config); }

  scheduleCleanup();
  return { start, runNow, getStatus, getConfig, configure, cleanupNow: () => cleanupTempFiles(true), isRunning: () => running };
}

module.exports = { createAutomaticGithubUpdates, digestFile };
