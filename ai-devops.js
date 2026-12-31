'use strict';

const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const { execFile, spawn } = require('node:child_process');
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
  const deploymentStatusFile = options.deploymentStatusFile || '/var/lib/apk-store-ai-deploy/status.json';
  const deployWorker = options.deployWorker || (args => execFileAsync('/usr/bin/sudo', ['/usr/local/sbin/apk-store-ai-deploy', '--start'], { timeout: 10000, maxBuffer: 64 * 1024 }));
  const settingsFile = path.join(dataDir, 'ai-devops-settings.enc.json');
  const settingsKey = crypto.scryptSync(String(options.secret || ''), 'apk-store-ai-devops-settings-v1', 32);
  const PROVIDERS = Object.freeze({
    openai: { label: 'OpenAI', model: 'gpt-6.3-astra' },
    anthropic: { label: 'Claude', model: 'claude-sonnet-4-5' },
    gemini: { label: 'Google Gemini', model: 'gemini-3.8-flash' }
  });
  let aiSettings = {
    enabled: false, provider: 'openai',
    providers: {
      openai: { model: PROVIDERS.openai.model, apiKey: '' },
      anthropic: { model: PROVIDERS.anthropic.model, apiKey: '' },
      gemini: { model: PROVIDERS.gemini.model, apiKey: '' }
    }
  };
  const runCommand = options.runCommand || null;
  const spawnCommand = options.spawnCommand || spawn;
  const fetchAI = options.fetch || fetch;
  const events = new EventEmitter();
  let controller = null;
  let running = false;
  let persistQueue = Promise.resolve();
  let state = {
    id: null, status: 'idle', phase: 'idle', progress: 0, current: '',
    startedAt: null, finishedAt: null, updatedAt: Date.now(),
    logs: [], checks: [], analysis: '', error: '', lastFailure: null, proposal: null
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

  function encryptSettings(value) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', settingsKey, iv);
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
    return { version: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: encrypted.toString('base64') };
  }
  function loadSettings() {
    try {
      const saved = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
      if (!saved || saved.version !== 1) throw new Error('unsupported settings version');
      const decipher = crypto.createDecipheriv('aes-256-gcm', settingsKey, Buffer.from(saved.iv, 'base64'));
      decipher.setAuthTag(Buffer.from(saved.tag, 'base64'));
      const plain = Buffer.concat([decipher.update(Buffer.from(saved.data, 'base64')), decipher.final()]).toString('utf8');
      const parsed = JSON.parse(plain);
      if (parsed && typeof parsed === 'object') {
        const migrated = {
          enabled: parsed.enabled === true,
          provider: PROVIDERS[parsed.provider] ? parsed.provider : 'openai',
          providers: {
            openai: { model: PROVIDERS.openai.model, apiKey: '' },
            anthropic: { model: PROVIDERS.anthropic.model, apiKey: '' },
            gemini: { model: PROVIDERS.gemini.model, apiKey: '' }
          }
        };
        if (parsed.providers && typeof parsed.providers === 'object') {
          for (const name of Object.keys(PROVIDERS)) {
            const savedProvider = parsed.providers[name];
            if (savedProvider && typeof savedProvider === 'object') {
              migrated.providers[name] = {
                model: typeof savedProvider.model === 'string' ? savedProvider.model : PROVIDERS[name].model,
                apiKey: typeof savedProvider.apiKey === 'string' ? savedProvider.apiKey : ''
              };
            }
          }
        }
        // Backward-compatible migration from the original single-OpenAI-key format.
        if (typeof parsed.apiKey === 'string' && typeof parsed.model === 'string') {
          migrated.providers.openai = { model: parsed.model || PROVIDERS.openai.model, apiKey: parsed.apiKey };
        }
        aiSettings = migrated;
      }
    } catch (_) { if (fs.existsSync(settingsFile)) console.error('AI DevOps settings could not be decrypted; AI remains disabled.'); }
  }
  loadSettings();
  async function persistSettings() {
    await fsp.mkdir(dataDir, { recursive: true, mode: 0o700 });
    const temp = settingsFile + '.tmp-' + process.pid;
    await fsp.writeFile(temp, JSON.stringify(encryptSettings(aiSettings)), { mode: 0o600 });
    await fsp.rename(temp, settingsFile);
    await fsp.chmod(settingsFile, 0o600).catch(() => {});
  }
  function activeProviderConfig() {
    const provider = PROVIDERS[aiSettings.provider] ? aiSettings.provider : 'openai';
    return aiSettings.providers[provider] || { model: PROVIDERS[provider].model, apiKey: '' };
  }
  function isAiConfigured() {
    const config = activeProviderConfig();
    return !!(aiSettings.enabled && config.apiKey && config.model);
  }
  function publicSettings() {
    const provider = PROVIDERS[aiSettings.provider] ? aiSettings.provider : 'openai';
    const selected = aiSettings.providers[provider] || { model: PROVIDERS[provider].model, apiKey: '' };
    const providers = {};
    for (const name of Object.keys(PROVIDERS)) {
      const config = aiSettings.providers[name] || {};
      providers[name] = {
        label: PROVIDERS[name].label,
        model: config.model || PROVIDERS[name].model,
        keyConfigured: !!config.apiKey,
        keyHint: config.apiKey ? 'کلید ذخیره شده' : 'کلیدی ذخیره نشده'
      };
    }
    return {
      enabled: aiSettings.enabled,
      provider,
      providers,
      model: selected.model || PROVIDERS[provider].model,
      configured: !!(selected.apiKey && selected.model),
      keyConfigured: !!selected.apiKey,
      keyHint: selected.apiKey ? 'کلید ذخیره شده' : 'کلیدی ذخیره نشده'
    };
  }
  async function saveSettings(input) {
    const body = input && typeof input === 'object' ? input : {};
    const provider = String(body.provider || aiSettings.provider || 'openai');
    if (!Object.prototype.hasOwnProperty.call(PROVIDERS, provider)) throw new Error('ارائه‌دهنده هوش مصنوعی معتبر نیست.');
    const enabled = body.enabled === true;
    const previous = aiSettings.providers[provider] || { model: PROVIDERS[provider].model, apiKey: '' };
    const model = String(body.model || previous.model || PROVIDERS[provider].model).trim().slice(0, 120);
    let apiKey = previous.apiKey || '';
    if (body.clearKey === true) apiKey = '';
    else if (typeof body.apiKey === 'string' && body.apiKey.trim()) apiKey = body.apiKey.trim().slice(0, 5000);
    if (typeof body.apiKey === 'string' && body.apiKey.trim().length > 5000) throw new Error('طول کلید API بیش از حد مجاز است.');
    if (enabled && (!apiKey || !model)) throw new Error('برای فعال‌سازی این Provider، کلید API و شناسه مدل را وارد کنید.');
    if (model && !/^[A-Za-z0-9._:-]{1,120}$/.test(model)) throw new Error('شناسه مدل معتبر نیست.');
    aiSettings = {
      enabled, provider,
      providers: { ...aiSettings.providers, [provider]: { model, apiKey } }
    };
    await persistSettings();
    log('info', enabled ? 'تنظیمات ' + PROVIDERS[provider].label + ' ذخیره و فعال شد.' : 'تنظیمات ' + PROVIDERS[provider].label + ' ذخیره شد؛ قابلیت‌های AI غیرفعال هستند.');
    return publicSettings();
  }
  async function callAI(input, maxOutputTokens = 12000) {
    if (!aiSettings.enabled) throw new Error('قابلیت هوش مصنوعی فعال نیست یا تنظیمات API کامل نشده است.');
    const provider = aiSettings.provider;
    const config = aiSettings.providers[provider];
    if (!PROVIDERS[provider] || !config || !config.apiKey || !config.model) throw new Error('کلید API یا شناسه مدل Provider انتخاب‌شده تنظیم نشده است.');
    let response, data, output = '';
    if (provider === 'openai') {
      response = await fetchAI('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + config.apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: config.model, max_output_tokens: maxOutputTokens, input }),
        signal: AbortSignal.timeout(120000)
      });
      if (!response.ok) throw new Error('OpenAI API پاسخ موفق نداد: HTTP ' + response.status);
      data = await response.json();
      output = data.output_text || (Array.isArray(data.output) ? data.output.flatMap(x => x.content || []).filter(x => x.type === 'output_text').map(x => x.text).join('\n') : '');
    } else if (provider === 'anthropic') {
      response = await fetchAI('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': config.apiKey, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: config.model, max_tokens: maxOutputTokens, messages: [{ role: 'user', content: input }] }),
        signal: AbortSignal.timeout(120000)
      });
      if (!response.ok) throw new Error('Anthropic API پاسخ موفق نداد: HTTP ' + response.status);
      data = await response.json();
      output = Array.isArray(data.content) ? data.content.filter(x => x.type === 'text').map(x => x.text).join('\n') : '';
    } else {
      const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(config.model) + ':generateContent';
      response = await fetchAI(endpoint, {
        method: 'POST',
        headers: { 'x-goog-api-key': config.apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: input }] }], generationConfig: { maxOutputTokens: maxOutputTokens } }),
        signal: AbortSignal.timeout(120000)
      });
      if (!response.ok) throw new Error('Gemini API پاسخ موفق نداد: HTTP ' + response.status);
      data = await response.json();
      output = Array.isArray(data.candidates) ? data.candidates.flatMap(candidate => candidate.content && Array.isArray(candidate.content.parts) ? candidate.content.parts : []).filter(part => typeof part.text === 'string').map(part => part.text).join('\n') : '';
    }
    if (!output) throw new Error('پاسخ متنی از Provider هوش مصنوعی دریافت نشد.');
    return output;
  }
  async function testConnection() {
    return { ok: true, provider: aiSettings.provider, message: redact(await callAI('Reply with exactly: AI DevOps connection OK.', 80)).slice(0, 200) };
  }
  function readDeploymentStatus() {
    try { return JSON.parse(fs.readFileSync(deploymentStatusFile, 'utf8')); } catch (_) { return null; }
  }
  function syncDeploymentState() {
    if (!state.proposal) return;
    const deployment = readDeploymentStatus();
    if (!deployment || deployment.proposalId !== state.proposal.id) return;
    state.deployment = deployment;
    if (deployment.state === 'success') {
      state.status = 'completed'; state.phase = 'completed'; state.progress = 100;
      state.current = deployment.message || 'استقرار با موفقیت انجام شد.';
      state.proposal.status = 'deployed';
    } else if (deployment.state === 'rolled-back' || deployment.state === 'rollback-failed') {
      state.status = deployment.state; state.phase = deployment.state; state.progress = 100;
      state.current = deployment.message || ''; state.proposal.status = deployment.state;
      state.error = deployment.message || '';
    } else if (deployment.state === 'running' || deployment.state === 'queued') {
      state.status = 'deploying'; state.phase = deployment.phase || 'deploying';
      state.progress = Number(deployment.progress) || 0;
      state.current = deployment.message || 'در حال استقرار و بررسی سلامت سرویس.';
      state.proposal.status = 'deploying';
    } else if (deployment.state === 'failed') {
      state.status = 'failed'; state.phase = 'failed';
      state.error = deployment.message || 'استقرار ناموفق بود.';
      state.proposal.status = 'awaiting-approval';
    }
  }
  function snapshot() {
    syncDeploymentState();
    const copy = JSON.parse(JSON.stringify({
      ...state,
      aiConfigured: isAiConfigured(),
      aiSettings: publicSettings(),
      releasePolicy: 'approval-required'
    }));
    if (copy.proposal && Array.isArray(copy.proposal.edits)) {
      copy.proposal.edits = copy.proposal.edits.map(edit => ({
        path: edit.path, diff: edit.diff, beforeHash: edit.beforeHash, afterHash: edit.afterHash
      }));
      if (state.deployment) copy.deployment = state.deployment;
    }
    return copy;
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
    const requiredWorkflow = path.join(destination, '.github', 'workflows', 'release.yml');
    if (!fs.existsSync(requiredWorkflow)) {
      throw new Error('فایل .github/workflows/release.yml در بسته نصب موجود نیست؛ بسته کامل نسخه جدید را نصب کنید.');
    }
    return count;
  }

  async function command(workspace, name, executable, args, timeout = 10 * 60 * 1000) {
    if (controller.signal.aborted) throw new Error('لغو عملیات توسط مدیر.');
    const startedAt = Date.now();
    const commandLine = [executable].concat(args).join(' ');
    log('info', 'شروع: ' + name, commandLine);
    const env = {
      PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
      HOME: process.env.HOME || os.homedir(),
      TMPDIR: os.tmpdir(),
      CI: 'true',
      npm_config_audit: 'false',
      npm_config_fund: 'false'
    };
    let stdout = '', stderr = '';
    const append = (kind, chunk) => {
      const value = String(chunk || '');
      if (!value) return;
      if (kind === 'stdout') stdout = (stdout + value).slice(-24000);
      else stderr = (stderr + value).slice(-24000);
      value.split(/\r?\n/).filter(Boolean).forEach(line => log('output', name, line.slice(-900)));
    };
    try {
      if (runCommand) {
        const result = await runCommand(executable, args, {
          cwd: workspace, env, timeout, maxBuffer: 8 * 1024 * 1024,
          signal: controller.signal, windowsHide: true
        });
        stdout = String(result.stdout || '');
        stderr = String(result.stderr || '');
        const output = [stdout, stderr].filter(Boolean).join('\n').trim();
        if (output) log('output', name + ' — خروجی', output.slice(-4000));
      } else {
        await new Promise((resolve, reject) => {
          let settled = false, timedOut = false;
          const child = spawnCommand(executable, args, {
            cwd: workspace, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']
          });
          const finish = (error) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            controller.signal.removeEventListener('abort', abort);
            if (error) {
              error.stdout = stdout;
              error.stderr = stderr;
              error.killed = timedOut;
              reject(error);
            } else resolve();
          };
          const abort = () => child.kill('SIGTERM');
          const timer = setTimeout(() => { timedOut = true; child.kill('SIGTERM'); }, timeout);
          controller.signal.addEventListener('abort', abort, { once: true });
          child.stdout.on('data', chunk => append('stdout', chunk.toString('utf8')));
          child.stderr.on('data', chunk => append('stderr', chunk.toString('utf8')));
          child.on('error', error => finish(error));
          child.on('close', (code, signal) => {
            if (controller.signal.aborted) {
              const error = new Error('عملیات متوقف شد.');
              error.name = 'AbortError'; error.signal = signal;
              return finish(error);
            }
            if (timedOut) return finish(new Error('زمان اجرای فرمان به پایان رسید.'));
            if (code !== 0) {
              const error = new Error('فرمان با کد خروج ' + code + (signal ? ' و سیگنال ' + signal : '') + ' پایان یافت.');
              error.code = code; error.signal = signal;
              return finish(error);
            }
            finish();
          });
        });
      }
      state.checks.push({ name, status: 'passed', at: Date.now(), durationMs: Date.now() - startedAt, summary: 'فرمان با کد خروج صفر تمام شد.' });
      log('success', 'موفق: ' + name + ' (' + (Date.now() - startedAt) + 'ms)');
      await persist();
      return { ok: true, output: redact([stdout, stderr].filter(Boolean).join('\n')).slice(-8000) };
    } catch (error) {
      const message = error.killed && !controller.signal.aborted ? 'زمان اجرای بررسی به پایان رسید.' :
        error.name === 'AbortError' || controller.signal.aborted ? 'عملیات متوقف شد.' :
        'فرمان ناموفق بود: ' + (error.message || 'unknown');
      const failure = {
        command: name, executable, args: args.map(x => String(x)),
        workingDirectory: path.relative(root, workspace) || '.', exitCode: Number.isInteger(error.code) ? error.code : null,
        signal: error.signal || null, durationMs: Date.now() - startedAt,
        stdout: redact(stdout || error.stdout || '').slice(-12000),
        stderr: redact(stderr || error.stderr || '').slice(-12000),
        message: redact(message), at: Date.now()
      };
      state.lastFailure = failure;
      state.checks.push({
        name, status: 'failed', at: Date.now(), durationMs: failure.durationMs,
        summary: redact(message), exitCode: failure.exitCode, signal: failure.signal
      });
      log('error', 'ناموفق: ' + name, [
        message,
        failure.exitCode !== null ? 'Exit code: ' + failure.exitCode : '',
        failure.signal ? 'Signal: ' + failure.signal : '',
        failure.stdout ? 'STDOUT:\n' + failure.stdout : '',
        failure.stderr ? 'STDERR:\n' + failure.stderr : ''
      ].filter(Boolean).join('\n').slice(-12000));
      await persist();
      const detailed = new Error(message);
      detailed.failure = failure;
      throw detailed;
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
    if (!isAiConfigured()) {
      log('info', 'AI غیرفعال است؛ بررسی‌ها و تست‌های معمول بدون سرویس هوش مصنوعی ادامه یافتند.');
      return '';
    }
    log('info', 'ارسال گزارش و خلاصه کد به مدل هوش مصنوعی برای تحلیل');
    const text = await callAI('You are a senior DevOps reviewer. Analyze this automated test report. Do not claim tests prove production safety. Return concise Persian findings with severity, evidence, and next action. Report only issues supported by the report.\\n\\n' + JSON.stringify(report), 12000);
    return redact(text).slice(0, 12000);
  }

  function safeRepairPath(relative) {
    if (typeof relative !== 'string' || relative.length > 180 || relative.includes('\\') || relative.startsWith('/')) return false;
    if (path.posix.normalize(relative) !== relative || relative.startsWith('../') || relative.includes('/../')) return false;
    const allowed = new Set([
      'server.js', 'ai-devops.js', 'github-app-updater.js', 'github-app-auto-updater.js',
      'backup-automation.js', 'external-file-downloader.js', 'icon-extract.js',
      'public/admin.js', 'public/admin.html', 'public/admin.css'
    ]);
    return allowed.has(relative);
  }
  function makeDiff(before, after) {
    const a = String(before).split('\n'), b = String(after).split('\n');
    if (a.length * b.length > 90000) return 'Diff is too large; inspect before/after source separately.';
    const dp = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) out.push(' ' + a[i++]), j++;
      else if (j < b.length && (i === a.length || dp[i][j + 1] >= dp[i + 1][j])) out.push('+' + b[j++]);
      else out.push('-' + a[i++]);
      if (out.length > 1200) { out.push('… Diff truncated.'); break; }
    }
    return out.join('\n');
  }
  async function generateRepair(request) {
    if (running) throw new Error('ابتدا عملیات جاری را تمام کنید.');
    syncDeploymentState();
    if (state.proposal && ['awaiting-approval', 'deploying', 'rollback-failed'].includes(state.proposal.status)) throw new Error('ابتدا اصلاحیه منتظر تأیید یا عملیات استقرار قبلی را تعیین تکلیف کن.');
    if (!aiSettings.enabled) throw new Error('ابتدا AI را در تنظیمات پنل فعال و اتصال را آزمایش کنید.');
    const prompt = String(request && request.prompt || '').trim().slice(0, 4000);
    if (!prompt) throw new Error('شرح باگ یا درخواست اصلاح الزامی است.');
    running = true; controller = new AbortController();
    const workspace = path.join(os.tmpdir(), 'apk-store-ai-repair-' + crypto.randomBytes(8).toString('hex'));
    state = { id: crypto.randomBytes(12).toString('hex'), status: 'running', phase: 'ai-analysis', progress: 5, current: 'آماده‌سازی محیط اصلاح ایزوله', startedAt: Date.now(), finishedAt: null, updatedAt: Date.now(), logs: [], checks: [], analysis: '', error: '', proposal: null };
    publish('started', snapshot());
    try {
      await fsp.mkdir(workspace, { recursive: true, mode: 0o700 });
      await copyWorkspace(workspace);
      await setPhase('ai-analysis', 18, 'تحلیل درخواست و فایل‌های مجاز پروژه');
      const files = await collectReviewContext(workspace);
      if (!files.length) throw new Error('فایل‌های مجاز پروژه برای تحلیل پیدا نشدند.');
      const input = [
        'You are a senior application engineer. Propose a minimal and safe source repair.',
        'Return ONLY JSON: {"summary":"Persian summary","edits":[{"path":"server.js","content":"complete replacement file content"}]}.',
        'Only edit existing runtime files from this exact allowlist: server.js, ai-devops.js, github-app-updater.js, github-app-auto-updater.js, backup-automation.js, external-file-downloader.js, icon-extract.js, public/admin.js, public/admin.html, public/admin.css. Never edit package manifests, credentials, tests, installer scripts, deployment workers or user data.',
        'Do not add dependencies. If no safe fix is supported, return an empty edits array.',
        'MANAGER REQUEST:\n' + prompt,
        'SOURCE FILES:\n' + JSON.stringify(files)
      ].join('\n\n');
      const raw = await callAI(input, 16000);
      let parsed;
      try { parsed = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); }
      catch (_) { throw new Error('پاسخ AI قالب JSON معتبر نداشت؛ هیچ فایلی تغییر نکرد.'); }
      if (!parsed || !Array.isArray(parsed.edits) || parsed.edits.length > 10) throw new Error('ساختار اصلاحیه AI معتبر نیست.');
      const edits = [];
      const editedPaths = new Set();
      for (const item of parsed.edits) {
        const relative = item && item.path;
        if (!safeRepairPath(relative) || typeof item.content !== 'string' || item.content.length > 250000 || editedPaths.has(relative)) throw new Error('اصلاحیه شامل مسیر تکراری، غیرمجاز یا محتوای بیش از حد است.');
        editedPaths.add(relative);
        const livePath = path.join(root, relative), stagedPath = path.join(workspace, relative);
        const stat = await fsp.lstat(livePath);
        if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('فایل هدف معتبر نیست: ' + relative);
        const before = await fsp.readFile(stagedPath, 'utf8'), after = item.content;
        if (before === after) continue;
        await fsp.writeFile(stagedPath, after, { mode: stat.mode & 0o755 });
        edits.push({ path: relative, before, after, beforeHash: crypto.createHash('sha256').update(before).digest('hex'), afterHash: crypto.createHash('sha256').update(after).digest('hex'), diff: makeDiff(before, after) });
      }
      if (!edits.length) throw new Error('AI اصلاحیه قابل اعمالی تولید نکرد؛ هیچ فایلی تغییر نکرد.');
      state.proposal = { id: crypto.randomBytes(12).toString('hex'), status: 'testing', summary: redact(parsed.summary || 'اصلاحیه پیشنهادی AI'), createdAt: Date.now(), edits };
      await persist();
      await setPhase('staging-tests', 35, 'اجرای تست‌ها روی اصلاحیه در محیط جداگانه');
      await command(workspace, 'npm ci (repair staging)', 'npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund']);
      await command(workspace, 'npm test (repair staging)', 'npm', ['test']);
      for (const edit of edits.filter(x => x.path.endsWith('.js'))) await command(workspace, 'node --check ' + edit.path, process.execPath, ['--check', edit.path], 30000);
      state.proposal.status = 'awaiting-approval'; state.proposal.testsPassed = true;
      state.status = 'awaiting-approval'; state.phase = 'awaiting-approval'; state.progress = 100;
      state.current = 'تست‌ها موفق بودند؛ منتظر تأیید مدیر برای انتشار'; state.finishedAt = Date.now();
      state.analysis = redact(parsed.summary || 'اصلاحیه آماده بازبینی است.');
      log('success', 'اصلاحیه در محیط ایزوله تست شد و برای تأیید مدیر آماده است.');
      publish('proposal-ready', snapshot());
      return snapshot();
    } catch (error) {
      state.status = controller && controller.signal.aborted ? 'canceled' : 'failed'; state.phase = state.status;
      state.error = redact(error.message); state.current = ''; state.finishedAt = Date.now();
      if (state.proposal) state.proposal.status = 'tests-failed';
      log('error', state.error); publish('failed', snapshot()); throw error;
    } finally {
      await fsp.rm(workspace, { recursive: true, force: true }).catch(() => {});
      controller = null; await persist().catch(() => {}); running = false;
    }
  }
  async function discardRepair(proposalId) {
    if (running) throw new Error('در زمان اجرای عملیات امکان رد اصلاحیه وجود ندارد.');
    syncDeploymentState();
    if (!state.proposal || state.proposal.id !== String(proposalId || '') || state.proposal.status !== 'awaiting-approval') throw new Error('اصلاحیه منتظر تأیید پیدا نشد.');
    state.proposal.status = 'rejected'; state.proposal.rejectedAt = Date.now();
    state.status = 'completed'; state.phase = 'rejected'; state.current = 'اصلاحیه توسط مدیر رد شد؛ هیچ فایل زنده‌ای تغییر نکرد.';
    log('warning', 'مدیر اصلاحیه پیشنهادی را رد کرد؛ فایل‌های پروژه دست‌نخورده ماندند.');
    publish('proposal-rejected', snapshot());
    await persist();
    return snapshot();
  }
  async function approveRepair(proposalId) {
    if (running) throw new Error('یک عملیات دیگر در حال اجراست.');
    syncDeploymentState();
    const proposal = state.proposal;
    if (!proposal || proposal.id !== String(proposalId || '') || proposal.status !== 'awaiting-approval' || proposal.testsPassed !== true) throw new Error('اصلاحیه معتبر و آماده انتشار برای تأیید پیدا نشد.');
    running = true; controller = new AbortController();
    state.status = 'running'; state.phase = 'backup';
    const backupDir = path.join(dataDir, 'ai-devops-backups', proposal.id);
    const written = [];
    try {
      const requiresRestart = proposal.edits.some(edit => !edit.path.startsWith('public/'));
      if (requiresRestart) {
        const queueRoot = path.join(dataDir, 'ai-devops-deploy', 'queue');
        const jobDir = path.join(queueRoot, proposal.id);
        await fsp.mkdir(path.join(jobDir, 'payload'), { recursive: true, mode: 0o700 });
        const manifestFiles = [];
        for (const edit of proposal.edits) {
          if (!safeRepairPath(edit.path)) throw new Error('مسیر فایل در زمان آماده‌سازی استقرار معتبر نیست.');
          const payloadPath = path.join(jobDir, 'payload', edit.path);
          await fsp.mkdir(path.dirname(payloadPath), { recursive: true, mode: 0o700 });
          await fsp.writeFile(payloadPath, edit.after, { flag: 'wx', mode: 0o600 });
          manifestFiles.push({ path: edit.path, sha256: crypto.createHash('sha256').update(edit.after).digest('hex') });
        }
        await fsp.writeFile(path.join(jobDir, 'manifest.json'), JSON.stringify({ proposalId: proposal.id, files: manifestFiles }), { flag: 'wx', mode: 0o600 });
        proposal.status = 'deploying';
        state.status = 'deploying'; state.phase = 'queued'; state.progress = 5;
        state.current = 'اصلاحیه تأیید شد؛ در صف استقرار کنترل‌شده و راه‌اندازی مجدد سرویس قرار گرفت.';
        await persist(); publish('deployment-queued', snapshot());
        try {
          await deployWorker({ proposalId: proposal.id });
        } catch (error) {
          await fsp.rm(jobDir, { recursive: true, force: true }).catch(() => {});
          proposal.status = 'awaiting-approval'; state.status = 'awaiting-approval';
          state.phase = 'awaiting-approval'; state.progress = 100;
          state.error = redact(error.message); state.current = 'راه‌انداز استقرار در دسترس نبود؛ اصلاحیه برای تصمیم مدیر حفظ شد.';
          await persist(); publish('deployment-launch-failed', snapshot());
          throw new Error('راه‌اندازی استقرار امن ناموفق بود: ' + redact(error.message));
        }
        state.current = 'درخواست استقرار به سرویس root-owned تحویل شد؛ نتیجه راه‌اندازی مجدد و تست سلامت در همین پنل نمایش داده می‌شود.';
        await persist(); publish('deployment-started', snapshot());
        return snapshot();
      }
      await fsp.mkdir(backupDir, { recursive: true, mode: 0o700 });
      await setPhase('backup', 15, 'تهیه نسخه پشتیبان از فایل‌های رابط کاربری');
      for (const edit of proposal.edits) {
        if (!safeRepairPath(edit.path)) throw new Error('مسیر فایل در زمان انتشار معتبر نیست.');
        const target = path.join(root, edit.path), stat = await fsp.lstat(target);
        if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('فایل هدف تغییر کرده یا معتبر نیست: ' + edit.path);
        const current = await fsp.readFile(target, 'utf8');
        if (crypto.createHash('sha256').update(current).digest('hex') !== edit.beforeHash) throw new Error('فایل از زمان تولید اصلاحیه تغییر کرده است؛ اصلاحیه جدید تولید کن: ' + edit.path);
        const backup = path.join(backupDir, edit.path); await fsp.mkdir(path.dirname(backup), { recursive: true, mode: 0o700 });
        await fsp.copyFile(target, backup); await fsp.chmod(backup, 0o600);
      }
      await setPhase('deploy', 35, 'اعمال اصلاحیه تأییدشده');
      for (const edit of proposal.edits) {
        const target = path.join(root, edit.path), stat = await fsp.stat(target);
        const temp = target + '.ai-devops-' + crypto.randomBytes(6).toString('hex') + '.tmp';
        await fsp.writeFile(temp, edit.after, { mode: stat.mode & 0o777, flag: 'wx' }); await fsp.rename(temp, target); written.push(edit);
      }
      await setPhase('post-deploy-tests', 65, 'اجرای تست‌های پس از انتشار');
      await command(root, 'npm test (post-deploy)', 'npm', ['test'], 10 * 60 * 1000);
      for (const edit of proposal.edits.filter(x => x.path.endsWith('.js'))) await command(root, 'node --check ' + edit.path, process.execPath, ['--check', edit.path], 30000);
      proposal.status = 'deployed'; proposal.deployedAt = Date.now(); proposal.backupPath = path.relative(root, backupDir);
      state.status = 'completed'; state.phase = 'completed'; state.progress = 100; state.current = 'اصلاحیه منتشر شد؛ نسخه پشتیبان حفظ شده است.'; state.finishedAt = Date.now();
      log('success', 'اصلاحیه تأییدشده منتشر شد و تست‌های پس از انتشار موفق بودند.'); publish('deployed', snapshot()); return snapshot();
    } catch (error) {
      if (!written.length) {
        proposal.status = 'awaiting-approval';
        state.status = 'failed'; state.phase = 'failed'; state.error = redact(error.message);
        state.current = 'استقرار آغاز نشد یا پیش از تغییر فایل‌ها متوقف شد؛ فایل‌های اصلی دست‌نخورده‌اند.';
        state.finishedAt = Date.now();
        log('error', state.current, error.message);
        publish('failed', snapshot());
        throw error;
      }
      log('error', 'انتشار ناموفق بود؛ بازگردانی خودکار آغاز می‌شود.', error.message);
      let rollbackFailed = false;
      for (const edit of written.reverse()) {
        try { const backup = path.join(backupDir, edit.path), target = path.join(root, edit.path); const temp = target + '.rollback-' + crypto.randomBytes(6).toString('hex') + '.tmp'; await fsp.copyFile(backup, temp); await fsp.rename(temp, target); }
        catch (rollbackError) { rollbackFailed = true; log('critical', 'بازگردانی خودکار فایل ناموفق بود: ' + edit.path, rollbackError.message); }
      }
      proposal.status = rollbackFailed ? 'rollback-failed' : 'rolled-back'; proposal.rollbackAt = Date.now();
      state.status = rollbackFailed ? 'rollback-failed' : 'rolled-back'; state.phase = state.status; state.error = redact(error.message);
      state.current = rollbackFailed ? 'انتشار شکست خورد و بازگردانی کامل نشد؛ بررسی دستی فوری لازم است.' : 'انتشار شکست خورد؛ بازگردانی خودکار انجام شد.';
      state.finishedAt = Date.now();
      publish(state.status, snapshot()); throw error;
    } finally { controller = null; await persist().catch(() => {}); running = false; }
  }
  async function run() {
    if (running) return;
    running = true;
    controller = new AbortController();
    const workspace = path.join(os.tmpdir(), 'apk-store-ai-devops-' + crypto.randomBytes(8).toString('hex'));
    state = {
      id: crypto.randomBytes(12).toString('hex'), status: 'running', phase: 'preparing', progress: 2,
      current: 'ساخت محیط ایزوله', startedAt: Date.now(), finishedAt: null, updatedAt: Date.now(),
      logs: [], checks: [], analysis: '', error: '', lastFailure: null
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
      for (const file of ['install.sh', 'uninstall.sh', 'ops/apk-store-update', 'ops/apk-store-ai-deploy', 'tests/install-security.sh', 'tests/uninstall.sh', 'tests/smoke.sh']) {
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
      await persist().catch(error => console.error('AI DevOps final state save failed:', error.message));
      running = false;
    }
  }

  function getDiagnosticReport() {
    const current = snapshot();
    const lines = [
      '# APK-Store AI DevOps Diagnostic Report',
      '',
      '- Run ID: ' + (current.id || 'n/a'),
      '- Status: ' + (current.status || 'n/a'),
      '- Phase: ' + (current.phase || 'n/a'),
      '- Progress: ' + (Number(current.progress) || 0) + '%',
      '- Started: ' + (current.startedAt ? new Date(current.startedAt).toISOString() : 'n/a'),
      '- Finished: ' + (current.finishedAt ? new Date(current.finishedAt).toISOString() : 'n/a'),
      '- Current step: ' + (current.current || 'n/a'),
      '- Error: ' + (current.error || 'none'),
      '',
      '## Checks'
    ];
    for (const check of current.checks || []) {
      lines.push('- [' + check.status + '] ' + check.name + ': ' + (check.summary || '') +
        (check.exitCode !== null && check.exitCode !== undefined ? ' (exit ' + check.exitCode + ')' : ''));
    }
    if (current.lastFailure) {
      const failure = current.lastFailure;
      const tapOutput = [failure.stdout || '', failure.stderr || ''].join('\n');
      const failedTests = Array.from(tapOutput.matchAll(/^\s*not ok \d+ - .+$/gm), match => match[0].trim());
      const tapSummary = tapOutput.split('\n').filter(line => /^\s*# (?:tests|pass|fail|cancelled|skipped|todo)\s+\d+\s*$/.test(line));
      const runtimeErrors = tapOutput.split('\n').filter(line => /^\s*# Error:|^\s*Error: ENOENT:|^\s*# Subtest:/.test(line)).slice(0, 40);
      lines.push('', '## Parsed test failures');
      if (failedTests.length) failedTests.forEach(item => lines.push('- ' + item));
      else lines.push('- No TAP `not ok` lines were found in captured output.');
      if (tapSummary.length) lines.push('', '### TAP summary', ...tapSummary);
      if (runtimeErrors.length) lines.push('', '### Runtime error context', ...runtimeErrors);
      lines.push('', '## Last failed command',
        '- Name: ' + failure.command,
        '- Executable: ' + failure.executable,
        '- Arguments: ' + JSON.stringify(failure.args),
        '- Working directory: ' + failure.workingDirectory,
        '- Exit code: ' + failure.exitCode,
        '- Signal: ' + failure.signal,
        '- Duration: ' + failure.durationMs + ' ms',
        '- Error: ' + failure.message,
        '', '### STDOUT', '---', failure.stdout || '(empty)', '---',
        '', '### STDERR', '---', failure.stderr || '(empty)', '---');
    }
    lines.push('', '## Agent logs');
    for (const item of (current.logs || []).slice().reverse()) {
      lines.push('- [' + new Date(item.at).toISOString() + '] [' + item.level + '] ' + item.message);
      if (item.detail) lines.push('  ' + item.detail);
    }
    lines.push('', '## AI analysis', current.analysis || '(not available)',
      '', '## Safety', 'This report excludes API keys, .env files, user data and uploaded files. It is diagnostic evidence, not proof of production safety.');
    return lines.join('\n').slice(0, 60000);
  }

  return {
    getStatus: snapshot,
    getDiagnosticReport,
    getSettings: publicSettings,
    saveSettings,
    testConnection,
    async clearHistory() {
      if (running || state.status === 'queued' || state.status === 'deploying') throw new Error('هنگام اجرای عملیات امکان پاک‌سازی گزارش وجود ندارد.');
      if (state.proposal && ['awaiting-approval', 'deploying'].includes(state.proposal.status)) throw new Error('ابتدا وضعیت اصلاحیه در انتظار تأیید را تعیین تکلیف کنید.');
      state.id = null;
      state.status = 'idle';
      state.phase = 'idle';
      state.progress = 0;
      state.current = '';
      state.startedAt = null;
      state.finishedAt = null;
      state.checks = [];
      state.logs = [];
      state.analysis = '';
      state.error = '';
      state.lastFailure = null;
      state.updatedAt = Date.now();
      await persist();
      publish('snapshot', snapshot());
      await persistQueue;
      return snapshot();
    },
    generateRepair,
    approveRepair,
    discardRepair,
    isRunning: () => running,
    start() {
      if (running || state.status === 'queued' || (state.proposal && state.proposal.status === 'awaiting-approval')) return { accepted: false, status: snapshot() };
      state.status = 'queued';
      state.phase = 'queued';
      state.progress = 0;
      state.current = 'در صف اجرا';
      state.error = '';
      state.analysis = '';
      state.checks = [];
      state.logs = [];
      state.lastFailure = null;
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
