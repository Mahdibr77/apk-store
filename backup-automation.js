'use strict';

const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

const MIN_INTERVAL_SECONDS = 30;
const MAX_INTERVAL_SECONDS = 30 * 24 * 60 * 60;
const TELEGRAM_MAX_BYTES = 50 * 1024 * 1024;

function normalizeConfig(input, previous) {
  const src = input && typeof input === 'object' ? input : {};
  const old = previous && typeof previous === 'object' ? previous : {};
  const interval = Number(src.intervalSeconds === undefined ? old.intervalSeconds : src.intervalSeconds);
  const intervalSeconds = Number.isInteger(interval)
    ? Math.min(MAX_INTERVAL_SECONDS, Math.max(MIN_INTERVAL_SECONDS, interval))
    : (old.intervalSeconds || 86400);
  const url = String(src.remoteUrl === undefined ? old.remoteUrl || '' : src.remoteUrl).trim().slice(0, 500);
  let remoteUrl = '';
  if (url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('invalid');
      remoteUrl = parsed.href;
    } catch (_) {
      return { error: 'آدرس مقصد باید یک URL معتبر HTTPS باشد.' };
    }
  }
  const token = String(src.telegramToken === undefined ? old.telegramToken || '' : src.telegramToken).trim().slice(0, 200);
  const chatId = String(src.telegramChatId === undefined ? old.telegramChatId || '' : src.telegramChatId).trim().slice(0, 100);
  const remoteToken = String(src.remoteToken === undefined ? old.remoteToken || '' : src.remoteToken).trim().slice(0, 300);
  if ((token && !chatId) || (!token && chatId)) return { error: 'برای ارسال تلگرام، Bot Token و Chat ID را هر دو وارد کن.' };
  if (src.remoteEnabled === true && (!remoteUrl || !remoteToken)) return { error: 'برای انتقال مستقیم، آدرس HTTPS و کلید دسترسی مقصد الزامی است.' };
  if (src.telegramEnabled === true && (!token || !chatId)) return { error: 'برای ارسال تلگرام، Bot Token و Chat ID الزامی است.' };
  return {
    data: {
      enabled: src.enabled === undefined ? !!old.enabled : src.enabled === true,
      intervalSeconds,
      includeSite: src.includeSite === undefined ? old.includeSite !== false : src.includeSite === true,
      includeUploads: src.includeUploads === undefined ? old.includeUploads !== false : src.includeUploads === true,
      telegramEnabled: src.telegramEnabled === undefined ? !!old.telegramEnabled : src.telegramEnabled === true,
      remoteEnabled: src.remoteEnabled === undefined ? !!old.remoteEnabled : src.remoteEnabled === true,
      remoteUrl,
      telegramToken: token,
      telegramChatId: chatId,
      remoteToken
    }
  };
}

function nextRunAt(now, intervalSeconds) {
  return now + Math.max(MIN_INTERVAL_SECONDS, Math.min(MAX_INTERVAL_SECONDS, intervalSeconds)) * 1000;
}

function createBackupAutomation(options) {
  const root = options.root;
  const maxBytes = options.maxBytes;
  const getConfig = options.getConfig;
  const setConfig = options.setConfig;
  const onStatus = options.onStatus || function () {};
  let timer = null;
  let running = false;
  let status = { state: 'idle', progress: 0, message: '', startedAt: null, finishedAt: null, nextRunAt: null };

  function publish(patch) {
    status = Object.assign({}, status, patch);
    onStatus(Object.assign({}, status));
  }

  async function makeArchive(config) {
    const temp = await fsp.mkdtemp(path.join(os.tmpdir(), 'apk-store-auto-backup-'));
    const archive = path.join(temp, 'apk-store-' + new Date().toISOString().replace(/[:.]/g, '-') + '.tar.gz');
    const roots = [];
    if (config.includeSite) roots.push('data', '.env');
    if (config.includeUploads) roots.push('uploads');
    if (!roots.length) {
      await fsp.rm(temp, { recursive: true, force: true });
      throw new Error('حداقل یکی از بخش‌های سایت یا فایل‌های آپلودی باید انتخاب شود.');
    }
    const args = ['-czf', archive, '--exclude=uploads/partial', '--exclude=uploads/media-tmp', '--exclude=data/sessions.json', '--exclude=data/backups/received', '-C', root, ...roots];
    try {
      await execFileAsync('tar', args, { timeout: 30 * 60 * 1000, maxBuffer: 1024 * 1024 });
      const stat = await fsp.stat(archive);
      if (!stat.size || stat.size > maxBytes) throw new Error('حجم بکاپ از سقف مجاز بیشتر است.');
      return { temp, archive, size: stat.size };
    } catch (error) {
      await fsp.rm(temp, { recursive: true, force: true }).catch(() => {});
      throw error;
    }
  }

  async function sendTelegram(archive, config) {
    const stat = await fsp.stat(archive);
    if (stat.size > TELEGRAM_MAX_BYTES) throw new Error('حجم فایل برای ارسال با Bot API تلگرام بیش از ۵۰ مگابایت است.');
    const bytes = await fsp.readFile(archive);
    const form = new FormData();
    form.append('chat_id', config.telegramChatId);
    form.append('caption', 'APK Store backup · ' + new Date().toISOString());
    form.append('document', new Blob([bytes], { type: 'application/gzip' }), path.basename(archive));
    const response = await fetch('https://api.telegram.org/bot' + config.telegramToken + '/sendDocument', { method: 'POST', body: form, signal: AbortSignal.timeout(120000) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.ok !== true) throw new Error('ارسال بکاپ به تلگرام ناموفق بود: ' + String(payload.description || response.status).slice(0, 180));
    return true;
  }

  async function sendRemote(archive, config) {
    const stream = fs.createReadStream(archive);
    const response = await fetch(config.remoteUrl, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + config.remoteToken,
        'Content-Type': 'application/gzip',
        'X-Backup-Filename': path.basename(archive)
      },
      body: stream,
      duplex: 'half',
      signal: AbortSignal.timeout(30 * 60 * 1000)
    });
    if (!response.ok) throw new Error('انتقال به سرور مقصد ناموفق بود (HTTP ' + response.status + ').');
    return true;
  }

  async function run() {
    if (running) throw new Error('یک عملیات بکاپ هم‌اکنون در حال اجراست.');
    const config = getConfig();
    running = true;
    publish({ state: 'running', progress: 5, message: 'در حال ساخت آرشیو امن…', startedAt: Date.now(), finishedAt: null });
    let result;
    try {
      if (options.isBusy && options.isBusy()) throw new Error('تا پایان آپلودها یا بازیابی فعال صبر کن.');
      result = await makeArchive(config);
      publish({ progress: 55, message: 'آرشیو آماده شد؛ در حال انتقال…' });
      const destinations = [];
      if (config.telegramEnabled) destinations.push(['telegram', () => sendTelegram(result.archive, config)]);
      if (config.remoteEnabled) destinations.push(['remote', () => sendRemote(result.archive, config)]);
      if (!destinations.length) throw new Error('حداقل یک مقصد ارسال (تلگرام یا سرور دیگر) را فعال کن.');
      const errors = [];
      for (let i = 0; i < destinations.length; i++) {
        const [name, send] = destinations[i];
        try {
          await send();
          publish({ progress: 55 + Math.round((i + 1) / destinations.length * 40), message: name === 'telegram' ? 'ارسال تلگرام انجام شد.' : 'انتقال به سرور مقصد انجام شد.' });
        } catch (error) { errors.push(error.message); }
      }
      if (errors.length) throw new Error(errors.join(' | '));
      publish({ state: 'success', progress: 100, message: 'بکاپ ساخته و به مقصدهای انتخاب‌شده ارسال شد.', finishedAt: Date.now() });
      return { ok: true, size: result.size };
    } catch (error) {
      publish({ state: 'error', progress: 0, message: error.message || 'عملیات بکاپ ناموفق بود.', finishedAt: Date.now() });
      throw error;
    } finally {
      if (result) await fsp.rm(result.temp, { recursive: true, force: true }).catch(() => {});
      running = false;
      schedule();
    }
  }

  function schedule() {
    if (timer) clearTimeout(timer);
    timer = null;
    const config = getConfig();
    if (!config.enabled) { publish({ nextRunAt: null }); return; }
    const when = nextRunAt(Date.now(), config.intervalSeconds);
    publish({ nextRunAt: when });
    timer = setTimeout(() => {
      timer = null;
      run().catch(error => console.error('scheduled backup failed:', error.message));
    }, when - Date.now());
    if (timer.unref) timer.unref();
  }

  async function update(input) {
    const normalized = normalizeConfig(input, getConfig());
    if (normalized.error) return normalized;
    await setConfig(normalized.data);
    schedule();
    return { data: normalized.data };
  }

  schedule();
  return {
    run,
    update,
    schedule,
    getStatus: () => Object.assign({}, status),
    isRunning: () => running,
    stop: () => { if (timer) clearTimeout(timer); timer = null; }
  };
}

module.exports = { normalizeConfig, nextRunAt, createBackupAutomation };
