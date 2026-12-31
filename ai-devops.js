'use strict';

const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const execFileAsync = promisify(execFile);
const MAX_LOGS = 300;
const MAX_WORKSPACE_FILES = 5000;
const EXCLUDED = new Set(['.git', 'node_modules', 'data', 'uploads', 'coverage', 'dist', '.cache']);
const ROOT_FILES = new Set(['.gitignore', 'package.json', 'package-lock.json', 'server.js', 'install.sh', 'uninstall.sh', 'env.example']);

function redact(value) {
  return String(value || '')
    .replace(/(Bearer\s+)[A-Za-z0-9._~-]+/gi, '$1[REDACTED]')
    .replace(/((?:api[_-]?key|token|secret|password)\s*[=:]\s*)[^\s,;]+/gi, '$1[REDACTED]')
    .replace(/\bsk-[A-Za-z0-9_-]{12,}\b/g, '[REDACTED]')
    .slice(0, 1200);
}

function createAiDevops(options) {
  const root = path.resolve(options.root);
  const dataDir = path.resolve(options.dataDir);
  const stateFile = path.join(dataDir, 'ai-devops-state.json');
  const runCommand = options.runCommand || execFileAsync;
  const events = new EventEmitter();
  let controller = null;
  let running = false;
  let persistQueue = Promise.resolve();
  let state = {
    id: null, status: 'idle', phase: 'idle', progress: 0, current: '',
    startedAt: null, finishedAt: null, updatedAt: Date.now(),
    logs: [], checks: [], analysis: '', error: ''
  };

  try {
    const saved = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) state = { ...state, ...saved };
  } catch (_) {}
  if (state.status === 'running' || state.status === 'queued') {
    state.status = 'interrupted';
    state.phase = 'interrupted';
    state.current = '';
    state.error = 'اجرای قبلی با راه‌اندازی مجدد سرویس متوقف شد؛ بررسی را دوباره اجرا کنید.';
    state.finishedAt = Date.now();
    state.updatedAt = Date.now();
  }

  function snapshot() {
    return JSON.parse(JSON.stringify({
      ...state,
      aiConfigured: !!(process.env.AI_DEVOPS_API_KEY && process.env.AI_DEVOPS_MODEL),
      releasePolicy: 'approval-required'
    }));
  }

  function persist() {
    const write = persistQueue.catch(() => {}).then(async () => {
      await fsp.mkdir(dataDir, { recursive: true, mode: 0o700 });
      const temp = stateFile + '.tmp-' + process.pid;
      await fsp.writeFile(temp, JSON.stringify(state, null, 2), { mode: 0o600 });
      await fsp.rename(temp, stateFile);
    });
    persistQueue = write.catch(error => { console.error('AI DevOps state save failed:', error.message); });
    return write;
  }

  function publish(type, data) {
    state.updatedAt = Date.now();
    const payload = { type, at: Date.now(), data };
    events.emit('event', payload);
    persist().catch(error => console.error('AI DevOps state save failed:', error.message));
  }

  function log(level, message, detail) {
    const item = { id: crypto.randomBytes(8).toString('hex'), at: Date.now(), level, message: redact(message), detail: detail ? redact(detail) : '' };
    state.logs.unshift(item);
    if (state.logs.length > MAX_LOGS) state.logs.length = MAX_LOGS;
    publish('log', item);
  }

  async function setPhase(phase, progress, current, message) {
    state.phase = phase;
    state.progress = progress;
    state.current = current || '';
    if (message) log('info', message);
    publish('progress', { phase, progress, current: state.current, status: state.status });
    await persist();
  }

  async function copyWorkspace(destination) {
    let count = 0;
    async function walk(from, to, relative) {
      if (controller && controller.signal.aborted) throw new Error('لغو عملیات توسط مدیر.');
      const entries = await fsp.readdir(from, { withFileTypes: true });
      await fsp.mkdir(to, { recursive: true, mode: 0o700 });
      for (const entry of entries) {
        if (EXCLUDED.has(entry.name) || entry.name === '.env' || entry.name.startsWith('.env.') || entry.name.endsWith('.log') || entry.name.includes('.corrupt-')) continue;
        if (relative === '' && entry.name.startsWith('.') && entry.name !== '.github' && entry.name !== '.gitignore') continue;
        const source = path.join(from, entry.name);
        const target = path.join(to, entry.name);
        const stat = await fsp.lstat(source);
        if (stat.isSymbolicLink()) continue;
        if (stat.isDirectory()) {
          await walk(source, target, relative ? relative + '/' + entry.name : entry.name);
        } else if (stat.isFile()) {
          count++;
          if (count > MAX_WORKSPACE_FILES) throw new Error('تعداد فایل‌های پروژه از حد ایمن بررسی بیشتر است.');
          await fsp.copyFile(source, target, fs.constants.COPYFILE_EXCL);
          await fsp.chmod(target, stat.mode & 0o755);
        }
      }
    }
    await walk(root, destination, '');
    for (const required of ROOT_FILES) {
      if (!fs.existsSync(path.join(destination, required)) && fs.existsSync(path.join(root, required))) {
        const stat = await fsp.lstat(path.join(root, required));
        if (stat.isFile() && !stat.isSymbolicLink()) await fsp.copyFile(path.join(root, required), path.join(destination, required));
      }
    }
    return count;
  }

  async function command(workspace, name, executable, args, timeout = 10 * 60 * 1000) {
    if (controller.signal.aborted) throw new Error('لغو عملیات توسط مدیر.');
    log('info', 'شروع: ' + name, executable + ' ' + args.join(' '));
    const env = {
      PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
      HOME: process.env.HOME || os.homedir(),
      TMPDIR: os.tmpdir(),
      CI: 'true',
      npm_config_audit: 'false',
      npm_config_fund: 'false'
    };
    try {
      const result = await runCommand(executable, args, {
        cwd: workspace, env, timeout, maxBuffer: 4 * 1024 * 1024,
        signal: controller.signal, windowsHide: true
      });
      const output = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
      if (output) log('output', name + ' — خروجی', output.slice(-1000));
      state.checks.push({ name, status: 'passed', at: Date.now(), summary: 'فرمان با کد خروج صفر تمام شد.' });
      log('success', 'موفق: ' + name);
      await persist();
      return { ok: true, output: redact(output).slice(-4000) };
    } catch (error) {
      const output = [error.stdout, error.stderr].filter(Boolean).join('\n').trim();
      const message = error.killed ? 'زمان اجرای بررسی به پایان رسید.' : error.signal === 'SIGTERM' || error.name === 'AbortError' ? 'عملیات متوقف شد.' : 'فرمان ناموفق بود: ' + (error.message || 'unknown');
      state.checks.push({ name, status: 'failed', at: Date.now(), summary: redact(message) });
      log('error', 'ناموفق: ' + name, output.slice(-1000) || message);
      await persist();
      throw new Error(message);
    }
  }

  async function collectReviewContext(workspace) {
    const candidates = [
      'server.js', 'ai-devops.js', 'github-app-updater.js', 'github-app-auto-updater.js',
      'backup-automation.js', 'external-file-downloader.js', 'public/admin.js',
      'public/admin-tabs.js', 'public/admin.html', 'public/admin.css',
      'package.json', 'install.sh', 'uninstall.sh', 'ops/apk-store-update'
    ];
    let budget = 100000;
    const files = [];
    for (const relative of candidates) {
      if (budget <= 0) break;
      const full = path.join(workspace, relative);
      try {
        const stat = await fsp.lstat(full);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 200000) continue;
        const raw = await fsp.readFile(full, 'utf8');
        const text = redact(raw).slice(0, budget);
        if (text) {
          files.push({ path: relative, content: text });
          budget -= text.length;
        }
      } catch (_) {}
    }
    return files;
  }

  async function aiReview(report) {
    const key = process.env.AI_DEVOPS_API_KEY;
    const model = process.env.AI_DEVOPS_MODEL;
    if (!key || !model) {
      log('warning', 'تحلیل هوش مصنوعی اجرا نشد؛ AI_DEVOPS_API_KEY و AI_DEVOPS_MODEL در تنظیمات سرور تعریف نشده‌اند.');
      return '';
    }
    log('info', 'ارسال خلاصه نتایج به مدل هوش مصنوعی برای تحلیل');
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        input: 'You are a senior DevOps reviewer. Analyze this automated test report. Do not claim that tests prove production safety. Return concise Persian findings with severity, evidence, and next action. Do not suggest running destructive commands. Report only issues supported by the report.\n\n' + JSON.stringify(report)
      }),
      signal: AbortSignal.timeout(90000)
    });
    if (!response.ok) throw new Error('AI API پاسخ موفق نداد: HTTP ' + response.status);
    const data = await response.json();
    const text = data.output_text || (Array.isArray(data.output) ? data.output.flatMap(x => x.content || []).filter(x => x.type === 'output_text').map(x => x.text).join('\n') : '');
    if (!text) throw new Error('پاسخ متنی از API هوش مصنوعی دریافت نشد.');
    return redact(text).slice(0, 12000);
  }

  async function run() {
    if (running) return;
    running = true;
    controller = new AbortController();
    const workspace = path.join(os.tmpdir(), 'apk-store-ai-devops-' + crypto.randomBytes(8).toString('hex'));
    state = {
      id: crypto.randomBytes(12).toString('hex'), status: 'running', phase: 'preparing', progress: 2,
      current: 'ساخت محیط ایزوله', startedAt: Date.now(), finishedAt: null, updatedAt: Date.now(),
      logs: [], checks: [], analysis: '', error: ''
    };
    publish('started', snapshot());
    log('info', 'بررسی کامل AI DevOps آغاز شد؛ فایل‌های حساس و داده‌های کاربران وارد محیط تست نمی‌شوند.');
    try {
      await fsp.mkdir(workspace, { recursive: true, mode: 0o700 });
      const copied = await copyWorkspace(workspace);
      await setPhase('workspace', 12, 'کپی ایزوله پروژه', copied + ' فایل در محیط موقت کپی شد؛ فایل‌های داده، آپلود، .env و node_modules حذف شدند.');
      if (!fs.existsSync(path.join(workspace, 'package-lock.json'))) throw new Error('package-lock.json در پروژه پیدا نشد.');
      await setPhase('dependencies', 22, 'نصب وابستگی‌ها در محیط ایزوله');
      await command(workspace, 'npm ci (isolated)', 'npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund']);
      await setPhase('unit-tests', 48, 'اجرای تست‌های واحد');
      await command(workspace, 'npm test', 'npm', ['test']);
      await setPhase('syntax', 72, 'بررسی نحو JavaScript');
      const jsFiles = ['server.js', 'github-app-updater.js', 'github-app-auto-updater.js', 'backup-automation.js', 'external-file-downloader.js', 'public/admin.js', 'public/app.js', 'public/admin-tabs.js'];
      for (const file of jsFiles) {
        if (fs.existsSync(path.join(workspace, file))) await command(workspace, 'node --check ' + file, process.execPath, ['--check', file], 30000);
      }
      await setPhase('shell', 84, 'بررسی نحو اسکریپت‌های Shell');
      for (const file of ['install.sh', 'uninstall.sh', 'ops/apk-store-update', 'tests/install-security.sh', 'tests/uninstall.sh', 'tests/smoke.sh']) {
        if (fs.existsSync(path.join(workspace, file))) await command(workspace, 'bash -n ' + file, 'bash', ['-n', file], 30000);
      }
      await setPhase('ai-review', 92, 'تحلیل گزارش تست‌ها');
      const report = { checks: state.checks, sourceContext: await collectReviewContext(workspace), completedAt: Date.now(), project: 'apk-store', mode: 'isolated-read-only-diagnostics' };
      try { state.analysis = await aiReview(report); }
      catch (error) { state.analysis = 'تحلیل هوش مصنوعی انجام نشد: ' + redact(error.message); log('warning', state.analysis); }
      state.status = 'completed';
      state.phase = 'completed';
      state.progress = 100;
      state.current = '';
      state.finishedAt = Date.now();
      log('success', 'بررسی خودکار پایان یافت. این اجرا فقط تشخیصی بود و هیچ فایل زنده‌ای را تغییر نداد.');
      publish('completed', snapshot());
    } catch (error) {
      const canceled = controller && controller.signal.aborted;
      state.status = canceled ? 'canceled' : 'failed';
      state.phase = canceled ? 'canceled' : 'failed';
      state.current = '';
      state.error = redact(error.message || 'خطای ناشناخته');
      state.finishedAt = Date.now();
      log(canceled ? 'warning' : 'error', state.error);
      publish(canceled ? 'canceled' : 'failed', snapshot());
    } finally {
      await fsp.rm(workspace, { recursive: true, force: true }).catch(() => {});
      controller = null;
      running = false;
      await persist().catch(error => console.error('AI DevOps final state save failed:', error.message));
    }
  }

  return {
    getStatus: snapshot,
    isRunning: () => running,
    start() {
      if (running || state.status === 'queued') return { accepted: false, status: snapshot() };
      state.status = 'queued';
      state.phase = 'queued';
      state.progress = 0;
      state.current = 'در صف اجرا';
      state.error = '';
      state.analysis = '';
      state.checks = [];
      state.logs = [];
      state.startedAt = Date.now();
      state.finishedAt = null;
      publish('queued', snapshot());
      setImmediate(() => run().catch(error => console.error('AI DevOps runner error:', error.message)));
      return { accepted: true, status: snapshot() };
    },
    stop() {
      if (!running || !controller) return false;
      controller.abort();
      return true;
    },
    subscribe(listener) {
      events.on('event', listener);
      return () => events.off('event', listener);
    }
  };
}

module.exports = { createAiDevops };
