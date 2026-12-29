'use strict';

const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

const TELEGRAM_MAX_BYTES = 50 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 100000;
const EXCLUDED_ROOTS = new Set(['.env', 'node_modules', '.git', 'data', 'uploads', 'backups', 'backup-store']);

function cleanSelection(value, fallback) {
  const src = value && typeof value === 'object' ? value : {};
  return {
    code: src.code === undefined ? fallback.code !== false : src.code === true,
    data: src.data === undefined ? fallback.data !== false : src.data === true,
    uploads: src.uploads === undefined ? fallback.uploads !== false : src.uploads === true
  };
}

function normalizeConfig(input, previous) {
  const src = input && typeof input === 'object' ? input : {};
  const old = previous && typeof previous === 'object' ? previous : {};
  const hour = Number(src.hour === undefined ? old.hour : src.hour);
  const minute = Number(src.minute === undefined ? old.minute : src.minute);
  const second = Number(src.second === undefined ? old.second : src.second);
  const legacyInterval = Number(src.intervalSeconds === undefined ? old.intervalSeconds : src.intervalSeconds);
  if ((src.hour !== undefined && (!Number.isInteger(hour) || hour < 0 || hour > 23)) || (src.minute !== undefined && (!Number.isInteger(minute) || minute < 0 || minute > 59)) || (src.second !== undefined && (!Number.isInteger(second) || second < 0 || second > 59))) return { error: 'زمان بکاپ باید ساعت ۰ تا ۲۳، دقیقه و ثانیه ۰ تا ۵۹ باشد.' };
  const schedule = {
    hour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 3,
    minute: Number.isInteger(minute) && minute >= 0 && minute <= 59 ? minute : 0,
    second: Number.isInteger(second) && second >= 0 && second <= 59 ? second : 0
  };
  const url = String(src.remoteUrl === undefined ? old.remoteUrl || '' : src.remoteUrl).trim().slice(0, 500);
  let remoteUrl = '';
  if (url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.hash) throw new Error('invalid');
      remoteUrl = parsed.href;
    } catch (_) {
      return { error: 'آدرس مقصد باید یک URL معتبر HTTPS باشد.' };
    }
  }
  const token = String(src.telegramToken === undefined ? old.telegramToken || '' : src.telegramToken).trim().slice(0, 200);
  const chatId = String(src.telegramChatId === undefined ? old.telegramChatId || '' : src.telegramChatId).trim().slice(0, 100);
  const remoteToken = String(src.remoteToken === undefined ? old.remoteToken || '' : src.remoteToken).trim().slice(0, 300);
  const remoteServersInput = src.remoteServers === undefined ? old.remoteServers || [] : src.remoteServers;
  if (!Array.isArray(remoteServersInput) || remoteServersInput.length > 10) return { error: 'حداکثر ۱۰ سرور مقصد قابل ثبت است.' };
  const remoteServers = [];
  for (const item of remoteServersInput) {
    const name = String(item && item.name || '').trim().slice(0, 80);
    const serverUrl = String(item && item.url || '').trim().slice(0, 500);
    const prior = (old.remoteServers || []).find(server => server && String(server.id) === String(item && item.id || item && item.name));
    const serverToken = String(item && item.token || prior && prior.token || '').trim().slice(0, 300);
    let parsed;
    try { parsed = new URL(serverUrl); if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.hash) throw new Error('invalid'); }
    catch (_) { return { error: 'برای هر سرور ثبت‌شده، نام و آدرس HTTPS معتبر الزامی است.' }; }
    if (!name || serverToken.length < 24) return { error: 'نام سرور و کلید دریافت معتبر (حداقل ۲۴ کاراکتر) الزامی است.' };
    remoteServers.push({ id: String(item.id || name).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80), name, url: parsed.href, token: serverToken,
      content: cleanSelection(item.content, { code: true, data: true, uploads: true }) });
  }
  if ((token && !chatId) || (!token && chatId)) return { error: 'برای ارسال تلگرام، Bot Token و Chat ID را هر دو وارد کن.' };
  if (src.remoteEnabled === true && !remoteServers.length && (!remoteUrl || remoteToken.length < 24)) return { error: 'برای انتقال مستقیم، آدرس HTTPS و کلید دسترسی مقصد (حداقل ۲۴ کاراکتر) الزامی است.' };
  if (src.telegramEnabled === true && (!token || !chatId)) return { error: 'برای ارسال تلگرام، Bot Token و Chat ID الزامی است.' };

  const defaultSelection = { code: true, data: src.includeSite === undefined ? old.includeSite !== false : src.includeSite === true, uploads: src.includeUploads === undefined ? old.includeUploads !== false : src.includeUploads === true };
  const siteFallback = (src.includeSite !== undefined || src.includeUploads !== undefined) ? defaultSelection : (old.siteContent || defaultSelection);
  const siteContent = cleanSelection(src.siteContent, siteFallback);
  const telegramContent = cleanSelection(src.telegramContent, old.telegramContent || defaultSelection);
  const remoteContent = cleanSelection(src.remoteContent, old.remoteContent || defaultSelection);
  const any = selection => selection.code || selection.data || selection.uploads;
  if ((src.localEnabled === true || old.localEnabled === true) && !any(siteContent)) return { error: 'برای بکاپ روی سایت حداقل یک نوع محتوا انتخاب کن.' };
  if (src.telegramEnabled === true && !any(telegramContent)) return { error: 'برای تلگرام حداقل یک نوع محتوا انتخاب کن.' };
  if (src.remoteEnabled === true && !remoteServers.length && !any(remoteContent)) return { error: 'برای سرور مقصد حداقل یک نوع محتوا انتخاب کن.' };
  if (remoteServers.some(server => !any(server.content))) return { error: 'برای هر سرور مقصد حداقل یک نوع محتوا انتخاب کن.' };

  return {
    data: {
      enabled: src.enabled === undefined ? !!old.enabled : src.enabled === true,
      hour: schedule.hour, minute: schedule.minute, second: schedule.second,
      intervalSeconds: Number.isInteger(legacyInterval) ? legacyInterval : 86400,
      localEnabled: src.localEnabled === undefined ? old.localEnabled !== false : src.localEnabled === true,
      siteContent, telegramContent, remoteContent, remoteServers,
      telegramEnabled: src.telegramEnabled === undefined ? !!old.telegramEnabled : src.telegramEnabled === true,
      remoteEnabled: remoteServers.length > 0 || (!!remoteUrl && remoteToken.length >= 24 && (src.remoteEnabled === true || old.remoteEnabled === true)),
      remoteUrl, telegramToken: token, telegramChatId: chatId, remoteToken
    }
  };
}

function nextRunAt(now, hour, minute, second) {
  const target = new Date(now);
  target.setHours(hour, minute, second, 0);
  if (target.getTime() <= now) target.setDate(target.getDate() + 1);
  return target.getTime();
}

function createBackupAutomation(options) {
  const root = options.root;
  const maxBytes = options.maxBytes;
  const getConfig = options.getConfig;
  const setConfig = options.setConfig;
  const onStatus = options.onStatus || function () {};
  const backupDir = path.join(root, 'data', 'backups');
  let timer = null;
  let running = false;
  let status = { state: 'idle', progress: 0, message: '', startedAt: null, finishedAt: null, nextRunAt: null };

  function publish(patch) {
    status = Object.assign({}, status, patch);
    onStatus(Object.assign({}, status));
  }

  async function makeArchive(selection) {
    const temp = await fsp.mkdtemp(path.join(os.tmpdir(), 'apk-store-auto-backup-'));
    const archive = path.join(temp, 'apk-store-' + new Date().toISOString().replace(/[:.]/g, '-') + '.tar.gz');
    const entries = await fsp.readdir(root, { withFileTypes: true });
    const roots = [];
    if (selection.code) {
      for (const entry of entries) {
        if (EXCLUDED_ROOTS.has(entry.name) || entry.name.startsWith('.env') || entry.name === 'npm-debug.log') continue;
        roots.push(entry.name);
      }
    }
    if (selection.data) roots.push('data');
    if (selection.uploads) roots.push('uploads');
    if (!roots.length) {
      await fsp.rm(temp, { recursive: true, force: true });
      throw new Error('حداقل یکی از بخش‌های کد برنامه، اطلاعات یا فایل‌های آپلودی باید انتخاب شود.');
    }
    const args = ['-czf', archive, '--exclude=./node_modules', '--exclude=node_modules', '--exclude=./.env', '--exclude=.env',
      '--exclude=./data/backups', '--exclude=data/backups',
      '--exclude=./data/sessions.json', '--exclude=data/sessions.json',
      '--exclude=./uploads/partial', '--exclude=uploads/partial',
      '--exclude=./uploads/media-tmp', '--exclude=uploads/media-tmp',
      '-C', root, ...roots];
    try {
      await execFileAsync('tar', args, { timeout: 30 * 60 * 1000, maxBuffer: 1024 * 1024 });
      const stat = await fsp.stat(archive);
      if (!stat.size || stat.size > maxBytes) throw new Error('حجم بکاپ از سقف مجاز بیشتر است.');
      const listing = await execFileAsync('tar', ['-tzf', archive], { timeout: 3 * 60 * 1000, maxBuffer: 20 * 1024 * 1024 });
      const names = listing.stdout.split('\n').filter(Boolean);
      if (!names.length || names.length > MAX_ARCHIVE_ENTRIES) throw new Error('ساختار آرشیو بکاپ معتبر نیست.');
      if (names.some(name => name === '.env' || name.startsWith('.env/') || name.split('/').includes('node_modules'))) throw new Error('فایل محرمانه یا وابستگی حجیم به‌اشتباه وارد بکاپ شده است.');
      return { temp, archive, size: stat.size };
    } catch (error) {
      await fsp.rm(temp, { recursive: true, force: true }).catch(() => {});
      throw error;
    }
  }

  async function storeLocal(archive) {
    await fsp.mkdir(backupDir, { recursive: true, mode: 0o700 });
    const target = path.join(backupDir, 'latest-backup.tar.gz');
    const pending = target + '.part';
    await fsp.copyFile(archive, pending);
    await fsp.chmod(pending, 0o600);
    await fsp.rename(pending, target);
    const stat = await fsp.stat(target);
    return { filename: path.basename(target), size: stat.size };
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

  async function sendRemote(archive, destination) {
    const stream = fs.createReadStream(archive);
    const response = await fetch(destination.url, {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + destination.token, 'Content-Type': 'application/gzip', 'X-Backup-Filename': path.basename(archive) },
      body: stream, duplex: 'half', signal: AbortSignal.timeout(30 * 60 * 1000)
    });
    if (!response.ok) throw new Error('انتقال به سرور مقصد ناموفق بود (HTTP ' + response.status + ').');
    return true;
  }

  async function run() {
    if (running) throw new Error('یک عملیات بکاپ هم‌اکنون در حال اجراست.');
    const config = getConfig();
    running = true;
    publish({ state: 'running', progress: 2, message: 'در حال ساخت نسخه‌های پشتیبان مستقل…', startedAt: Date.now(), finishedAt: null });
    const results = [];
    const errors = [];
    const jobs = [];
    if (config.localEnabled !== false) jobs.push(['سایت', config.siteContent || { code: true, data: true, uploads: true }, 'local']);
    if (config.telegramEnabled) jobs.push(['تلگرام', config.telegramContent || { code: true, data: true, uploads: true }, 'telegram']);
    if (Array.isArray(config.remoteServers) && config.remoteServers.length) {
      for (const server of config.remoteServers) jobs.push([server.name || 'سرور مقصد', server.content || config.remoteContent || { code: true, data: true, uploads: true }, 'remote', server]);
    } else if (config.remoteEnabled) jobs.push(['سرور مقصد', config.remoteContent || { code: true, data: true, uploads: true }, 'remote', { url: config.remoteUrl, token: config.remoteToken }]);
    let completed = 0;
    try {
      if (options.isBusy && options.isBusy()) throw new Error('تا پایان آپلودها یا بازیابی فعال صبر کن.');
      if (!jobs.length) throw new Error('حداقل یک مقصد ذخیره‌سازی بکاپ را فعال کن.');
      for (const [label, selection, destination, remoteServer] of jobs) {
        let result;
        try {
          result = await makeArchive(selection);
          publish({ progress: Math.round(completed / jobs.length * 90) + 5, message: 'نسخه مستقل ' + label + ' آماده شد.' });
          if (destination === 'local') results.push(await storeLocal(result.archive));
          else if (destination === 'telegram') await sendTelegram(result.archive, config);
          else await sendRemote(result.archive, remoteServer);
          completed++;
          publish({ progress: Math.round(completed / jobs.length * 90) + 5, message: 'ذخیره‌سازی ' + label + ' با موفقیت انجام شد.' });
        } catch (error) { errors.push(label + ': ' + (error.message || 'خطا')); }
        finally { if (result) await fsp.rm(result.temp, { recursive: true, force: true }).catch(() => {}); }
      }
      if (errors.length) throw new Error(errors.join(' | '));
      publish({ state: 'success', progress: 100, message: 'بکاپ در تمام مقصدهای انتخاب‌شده ذخیره شد.', finishedAt: Date.now() });
      return { ok: true, results };
    } catch (error) {
      publish({ state: 'error', progress: 0, message: error.message || 'عملیات بکاپ ناموفق بود.', finishedAt: Date.now() });
      throw error;
    } finally {
      running = false;
      schedule();
    }
  }

  function schedule() {
    if (timer) clearTimeout(timer);
    timer = null;
    const config = getConfig();
    if (!config.enabled) { publish({ nextRunAt: null }); return; }
    const when = nextRunAt(Date.now(), Number(config.hour) || 0, Number(config.minute) || 0, Number(config.second) || 0);
    publish({ nextRunAt: when });
    timer = setTimeout(() => {
      timer = null;
      run().catch(error => console.error('scheduled backup failed:', error.message));
    }, Math.max(1000, when - Date.now()));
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
    run, update, schedule,
    getStatus: () => Object.assign({}, status),
    isRunning: () => running,
    listLocal: async () => {
      await fsp.mkdir(backupDir, { recursive: true, mode: 0o700 });
      const names = await fsp.readdir(backupDir, { withFileTypes: true });
      const files = [];
      for (const entry of names) {
        if (!entry.isFile() || entry.name.endsWith('.part') || !entry.name.endsWith('.tar.gz')) continue;
        const full = path.join(backupDir, entry.name);
        const stat = await fsp.stat(full);
        files.push({ filename: entry.name, size: stat.size, modifiedAt: stat.mtimeMs });
      }
      return files.sort((a, b) => b.modifiedAt - a.modifiedAt);
    },
    getLocalPath: filename => path.join(backupDir, path.basename(String(filename || 'latest-backup.tar.gz'))),
    stop: () => { if (timer) clearTimeout(timer); timer = null; }
  };
}

module.exports = { normalizeConfig, nextRunAt, createBackupAutomation };
