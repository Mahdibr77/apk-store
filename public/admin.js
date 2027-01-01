(function () {
  var $ = function (i) { return document.getElementById(i); };
  var CHUNK = 2 * 1024 * 1024;
  var allowed = null; // تا رسیدن تنظیمات سرور، محدودیتی در مرورگر اعمال نمی‌شود (سرور خودش بررسی می‌کند)
  var nf = new Intl.NumberFormat('fa-IR');
  var fmt = function (b) { return b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var PERMS = [['upload', 'آپلود فایل'], ['edit', 'ویرایش فایل'], ['delete', 'حذف فایل'], ['password', 'رمز دانلود'], ['template', 'قالب سایت'], ['look', 'ظاهر، لوگو و فونت'], ['ads', 'تبلیغات و بنر'], ['support', 'پشتیبانی'], ['users', 'مدیریت معاون‌ها'], ['texts', 'ویرایش متن‌ها'], ['panel', 'قالب و لوگوی پنل'], ['dlbtn', 'دکمه‌ی دانلود'], ['backup', 'مدیریت بکاپ و بازیابی'], ['updater', 'به‌روزرسانی خود APK-Store'], ['smartUpdate', 'به‌روزرسانی هوشمند تنظیمات و زمان‌بندی'], ['github', 'بررسی و انتشار برنامه‌ها از GitHub'], ['ops', 'سلامت سرور، اسکن و اعلان‌ها'], ['devops', 'AI DevOps، تست و اصلاحیه‌ها']];
  var permBox = function (k) { return document.getElementById('p' + k.charAt(0).toUpperCase() + k.slice(1)); };
  var can = function (k) { return !!me && (me.role === 'manager' || !!(me.perms && me.perms[k])); };
  var me = null, resumeTarget = null, udMode = null, edApp = null, pdApp = null, githubAutoTimer = null;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  // پیام شناور و واضح برای نتیجه عملیات ذخیره‌سازی
  var saveToastTimer = null;
  function saveToast(message, ok) {
    var box = document.getElementById('saveToast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'saveToast';
      box.className = 'save-toast';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    box.className = 'save-toast ' + (ok ? 'success' : 'failure');
    box.textContent = (ok ? '✓  ' : '!  ') + message;
    box.classList.add('show');
    if (saveToastTimer) clearTimeout(saveToastTimer);
    saveToastTimer = setTimeout(function () { box.classList.remove('show'); }, 4200);
  }

  function api(method, url, body) {
    return fetch(url, { method: method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401 && url !== '/api/admin/login') show(false);
          if (!r.ok) { var e = new Error(j.error || 'خطا'); e.status = r.status; throw e; }
          return j;
        });
      });
  }
  // ---------- مرکز عملیات ----------
  function opsBytes(value) {
    var n = Number(value) || 0;
    if (n >= 1073741824) return (n / 1073741824).toFixed(1) + ' GB';
    if (n >= 1048576) return (n / 1048576).toFixed(0) + ' MB';
    if (n < 1024) return n + ' B';
    return Math.round(n / 1024) + ' KB';
  }
  function opsNode(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function isolatedText(value, dir) {
    var node = opsNode('bdi', '', value);
    node.dir = dir || 'auto';
    node.setAttribute('data-no-translate', '');
    return node;
  }
  function opsNumber(value) {
    return nf.format(Number(value) || 0);
  }
  function renderOpsSummary(s) {
    var metrics = $('opsMetrics');
    metrics.replaceChildren();
    var disk = opsNode('span');
    if (s.disk) {
      disk.append(opsNode('span', '', opsNumber(s.disk.usedPercent) + '٪ استفاده'), ' · ',
        isolatedText(opsBytes(s.disk.freeBytes), 'ltr'), ' ', opsNode('span', '', 'آزاد'));
    } else disk.textContent = 'نامشخص';
    var items = [
      ['وضعیت سرویس', 'فعال · ' + opsNumber(Math.floor(s.service.uptimeSeconds / 3600)) + ' ساعت'],
      ['برنامه‌ها', opsNumber(s.catalog.apps)],
      ['مجموع دانلودها', opsNumber(s.catalog.totalDownloads)],
      ['فضای دیسک', disk],
      ['حافظه آزاد', isolatedText(opsBytes(s.service.freeMemory), 'ltr')],
      ['آپلود فعال', opsNumber(s.uploads.active)],
      ['کارهای فعال GitHub', opsNumber(s.github.activeJobs.length)],
      ['خطاهای GitHub', opsNumber(s.github.failedJobs.length)]
    ];
    items.forEach(function (item) {
      var card = opsNode('article', 'ops-metric');
      var value = opsNode('strong');
      value.append(item[1]);
      card.append(opsNode('span', 'meta', item[0]), value);
      metrics.appendChild(card);
    });
    var top = $('opsTopApps');
    top.replaceChildren();
    if (!s.catalog.topApps.length) top.appendChild(opsNode('p', 'meta', 'هنوز برنامه‌ای ثبت نشده است.'));
    s.catalog.topApps.forEach(function (app) {
      var row = opsNode('article', 'ops-row');
      var name = opsNode('strong');
      name.appendChild(isolatedText(app.name));
      row.append(name, opsNode('span', 'meta', opsNumber(app.downloads) + ' دانلود'));
      top.appendChild(row);
    });
  }
  function renderOpsNotifications(data) {
    var box = $('opsNotifications'), items = data.items || [];
    box.replaceChildren();
    $('opsRead').disabled = !data.unread;
    if (!items.length) box.appendChild(opsNode('p', 'meta', 'اعلانی ثبت نشده است.'));
    items.slice(0, 30).forEach(function (event) {
      var row = opsNode('article', 'ops-row ops-event ' + (event.severity || 'info'));
      row.classList.toggle('is-read', !!event.readAt);
      var time = opsNode('time', 'meta');
      var date = new Date(event.at);
      if (Number.isFinite(date.getTime())) time.dateTime = date.toISOString();
      time.dir = 'auto';
      row.append(opsNode('strong', '', event.title), opsNode('p', 'meta', event.detail || ''), time);
      box.appendChild(row);
    });
    formatOpsTimes();
  }
  function formatOpsTimes() {
    var locale = document.documentElement.lang === 'en' ? 'en-US' : 'fa-IR';
    $('opsNotifications').querySelectorAll('time[datetime]').forEach(function (time) {
      time.textContent = new Date(time.dateTime).toLocaleString(locale);
    });
  }
  document.addEventListener('apk-store:languagechange', formatOpsTimes);

  function copyOpsHash(hash) {
    function manual() {
      var selection = window.getSelection(), range = document.createRange();
      range.selectNodeContents(hash);
      selection.removeAllRanges();
      selection.addRange(range);
      saveToast('کد را انتخاب کردم. آن را دستی کپی کنید.', false);
    }
    if (!navigator.clipboard || !navigator.clipboard.writeText) return manual();
    navigator.clipboard.writeText(hash.textContent).then(function () {
      saveToast('کد SHA-256 کپی شد.', true);
    }, manual);
  }
  function opsResultCard(item) {
    var row = opsNode('article', 'ops-row');
    var status = item.status === 'ok' || item.status === 'warning' ? item.status : 'error';
    row.dataset.status = status;
    var detail = opsNode('div', 'ops-result');
    var head = opsNode('div', 'ops-file-head');
    var name = opsNode('strong');
    if (item.name || item.id) name.appendChild(isolatedText(item.name || item.id));
    else name.textContent = 'برنامه بدون نام';
    var label = status === 'ok' ? 'سالم' : status === 'warning' ? 'هشدار' : 'خطا';
    head.append(name, opsNode('span', 'ops-result-badge', label));
    detail.appendChild(head);
    var message = opsNode('small', status === 'ok' ? '' : 'ops-issue', item.message || '');
    // Always surface problems. Keep the repeated success text with the full digest.
    if (item.message && (status !== 'ok' || !item.sha256)) detail.appendChild(message);
    var size = isolatedText(opsBytes(item.size), 'ltr');
    size.className = 'ops-size';
    if (item.sha256) {
      var digest = opsNode('details', 'ops-digest');
      var summary = opsNode('summary');
      if (item.size != null) summary.appendChild(size);
      summary.appendChild(isolatedText('SHA-256', 'ltr'));
      digest.appendChild(summary);
      if (item.message && status === 'ok') digest.appendChild(message);
      var hash = opsNode('code', 'ops-hash', item.sha256);
      hash.setAttribute('dir', 'ltr');
      var copy = opsNode('button', 'btn sec sm', 'کپی SHA-256');
      copy.type = 'button';
      copy.onclick = function () { copyOpsHash(hash); };
      digest.append(hash, copy);
      detail.appendChild(digest);
    } else if (item.size != null) {
      detail.appendChild(size);
    }
    row.appendChild(detail);
    return row;
  }

  var opsFilter = 'all', opsScanId = null, opsRows = [];
  var opsFilters = $('opsPanel').querySelectorAll('.ops-scan-stats button');
  function filterOpsResults() {
    var visible = 0;
    opsFilters.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.status === opsFilter));
    });
    opsRows.forEach(function (row) {
      row.hidden = opsFilter !== 'all' && row.dataset.status !== opsFilter;
      if (!row.hidden) visible++;
    });
    $('opsEmpty').hidden = visible > 0;
    if (!visible) $('opsEmpty').textContent = opsRows.length ? 'در این دسته فایلی نیست.' : 'نتیجه‌ای برای نمایش وجود ندارد.';
  }
  opsFilters.forEach(function (button) {
    button.onclick = function () {
      opsFilter = button.dataset.status;
      filterOpsResults();
    };
  });

  function renderOpsScan(scan) {
    var progress = Math.max(0, Math.min(100, Number(scan.progress) || 0));
    var busy = scan.state === 'running' || scan.state === 'queued';
    $('opsScanPercent').textContent = opsNumber(progress) + '٪';
    $('opsScanCount').textContent = opsNumber(scan.scanned) + ' از ' + opsNumber(scan.total) + ' فایل';
    $('opsProgressFill').style.width = progress + '%';
    $('opsProgressBar').setAttribute('aria-valuenow', String(progress));
    $('opsProgressBar').dataset.state = scan.state;
    $('opsScanState').dataset.state = scan.state;
    $('opsScanState').textContent = scan.state === 'running' ? 'در حال اسکن' : scan.state === 'queued' ? 'در صف اجرا' : scan.state === 'completed' ? 'تکمیل شد' : scan.state === 'failed' ? 'ناموفق' : 'آماده';
    var live = $('opsScanLive');
    if (busy && scan.current) {
      live.replaceChildren(opsNode('span', '', 'در حال بررسی'), ' ', isolatedText(scan.current), ' — ', opsNode('span', '', scan.message || ''));
    } else {
      live.textContent = scan.message || 'هنوز اسکن اجرا نشده است.';
    }
    $('opsLiveDot').className = busy ? 'running' : scan.state === 'completed' ? 'done' : '';
    var results = Array.isArray(scan.results) ? scan.results : [];
    var box = $('opsScanDetails');
    // Results are append-only for a scan ID. Keep any open digests and keyboard focus.
    if (!scan.id || opsScanId !== scan.id || results.length < opsRows.length) {
      opsScanId = scan.id;
      opsFilter = 'all';
      opsRows = [];
      box.replaceChildren();
    }
    for (var i = opsRows.length; i < results.length; i++) {
      var row = opsResultCard(results[i]);
      opsRows.push(row);
      box.appendChild(row);
    }
    $('opsAll').textContent = opsNumber(results.length);
    $('opsOk').textContent = opsNumber(results.filter(function (x) { return x.status === 'ok'; }).length);
    $('opsWarn').textContent = opsNumber(results.filter(function (x) { return x.status === 'warning'; }).length);
    $('opsErr').textContent = opsNumber(results.filter(function (x) { return x.status === 'error'; }).length);
    filterOpsResults();
    $('opsScan').disabled = busy;
    $('opsScan').textContent = busy ? 'اسکن در حال اجرا…' : scan.state === 'completed' ? 'اجرای دوباره اسکن' : 'شروع اسکن کامل';
  }

  var opsPollTimer, opsRequest = 0, opsOverview = 0, opsStarting = false;
  function opsActive() {
    return me && me.role === 'manager' && !$('dash').hidden && $('dash').dataset.activeTab === 'ops';
  }
  function loadOpsCenter() {
    var request = ++opsOverview;
    var refresh = $('opsRefresh');
    refresh.disabled = true;
    return Promise.all([
      api('GET', '/api/admin/ops/summary').then(function (s) {
        if (opsActive() && request === opsOverview) renderOpsSummary(s);
      }),
      api('GET', '/api/admin/ops/notifications').then(function (data) {
        if (opsActive() && request === opsOverview) renderOpsNotifications(data);
      })
    ]).catch(function (error) {
      if (opsActive() && request === opsOverview) saveToast('دریافت وضعیت عملیات ناموفق بود. ' + error.message, false);
    }).finally(function () { if (request === opsOverview && !opsStarting) refresh.disabled = false; });
  }
  function pollOpsScan() {
    if (!opsActive()) return;
    clearTimeout(opsPollTimer);
    var request = ++opsRequest;
    api('GET', '/api/admin/ops/scan').then(function (scan) {
      if (!opsActive() || request !== opsRequest) return;
      var wasBusy = $('opsScanState').dataset.state === 'running' || $('opsScanState').dataset.state === 'queued';
      renderOpsScan(scan);
      if (scan.state === 'running' || scan.state === 'queued') {
        opsPollTimer = setTimeout(pollOpsScan, 900);
      } else if (wasBusy) loadOpsCenter();
    }).catch(function (e) {
      if (!opsActive() || request !== opsRequest) return;
      $('opsScanLive').textContent = 'دریافت وضعیت اسکن ناموفق بود. ' + e.message;
      if (e.status !== 403 && e.status !== 401) opsPollTimer = setTimeout(pollOpsScan, 2500);
    });
  }
  function startOpsScan() {
    if (!opsActive() || $('opsScan').disabled || opsStarting) return;
    opsStarting = true;
    var request = ++opsRequest;
    clearTimeout(opsPollTimer);
    $('opsScan').disabled = true;
    $('opsRefresh').disabled = true;
    $('opsScanLive').textContent = 'درخواست شروع اسکن به سرور ارسال می‌شود…';
    api('POST', '/api/admin/ops/scan', {}).then(function (scan) {
      if (!opsActive() || request !== opsRequest) return;
      renderOpsScan(scan);
      pollOpsScan();
    }).catch(function (e) {
      if (!opsActive() || request !== opsRequest) return;
      $('opsScanLive').textContent = 'شروع اسکن ناموفق بود. ' + e.message;
      $('opsScan').disabled = false;
    }).finally(function () {
      opsStarting = false;
      if (opsActive()) $('opsRefresh').disabled = false;
    });
  }
  function refreshOpsPanel() {
    if (!opsActive()) return;
    loadOpsCenter();
    pollOpsScan();
  }
  $('opsScan').onclick = startOpsScan;
  $('opsRefresh').onclick = refreshOpsPanel;
  window.addEventListener('ops-tab-open', refreshOpsPanel);
  window.addEventListener('ops-tab-close', function () {
    clearTimeout(opsPollTimer);
    opsRequest++;
    opsOverview++;
  });

  $('opsRead').onclick = function () {
    $('opsRead').disabled = true;
    api('POST', '/api/admin/ops/notifications/read', {}).then(function () {
      if (opsActive()) loadOpsCenter();
    }).catch(function (e) { $('opsRead').disabled = false; saveToast(e.message, false); });
  };

  var devopsSource = null, devopsFallbackTimer = null;
  function devopsActive() {
    return me && me.role === 'manager' && !$('dash').hidden && $('dash').dataset.activeTab === 'devops';
  }
  function devopsLabel(status) {
    return ({ idle: 'آماده', queued: 'در صف', running: 'در حال اجرا', deploying: 'در حال انتشار و راه‌اندازی مجدد', completed: 'تکمیل شد', failed: 'ناموفق', canceled: 'متوقف شد', interrupted: 'متوقف‌شده با ری‌استارت', 'rolled-back': 'بازگردانی شد', 'rollback-failed': 'خطای بازگردانی' })[status] || status || 'نامشخص';
  }
  function renderDevops(data) {
    if (!data || !devopsActive()) return;
    var busy = data.status === 'running' || data.status === 'queued' || data.status === 'deploying';
    $('devopsStatus').textContent = devopsLabel(data.status);
    $('devopsAgentState').textContent = devopsLabel(data.status);
    $('devopsAgentState').dataset.state = busy ? 'running' : data.status;
    $('devopsApiState').textContent = data.aiConfigured ? 'AI API آماده' : 'API تنظیم نشده';
    $('devopsApiState').dataset.state = data.aiConfigured ? 'success' : 'warning';
    $('devopsProgressText').textContent = (Number(data.progress) || 0) + '٪';
    $('devopsProgress').setAttribute('aria-valuenow', String(Number(data.progress) || 0));
    $('devopsProgressFill').style.width = Math.max(0, Math.min(100, Number(data.progress) || 0)) + '%';
    $('devopsPhase').textContent = data.phase || '—';
    $('devopsCurrent').textContent = data.current || data.error || (data.status === 'completed' ? 'بررسی کامل شد.' : 'آماده اجرا');
    $('devopsRun').disabled = busy;
    $('devopsStop').disabled = data.status !== 'running' && data.status !== 'queued';
    var checks = Array.isArray(data.checks) ? data.checks : [];
    $('devopsPassed').textContent = checks.filter(function (x) { return x.status === 'passed'; }).length;
    $('devopsFailed').textContent = checks.filter(function (x) { return x.status === 'failed'; }).length;
    $('devopsChecks').replaceChildren();
    if (!checks.length) $('devopsChecks').appendChild(el('p', 'meta', 'هنوز بررسی‌ای اجرا نشده است.'));
    checks.slice().reverse().forEach(function (item) {
      var row = el('div', 'devops-check');
      var title = el('strong', '', item.name || 'بررسی');
      var status = el('span', 'ops-state', item.status === 'passed' ? 'موفق' : 'ناموفق');
      status.dataset.state = item.status;
      var summary = el('small', '', item.summary || '');
      row.append(title, status, summary);
      $('devopsChecks').appendChild(row);
    });
    $('devopsAnalysis').textContent = data.analysis || (data.aiConfigured
      ? 'پس از پایان بررسی، تحلیل هوش مصنوعی اینجا نمایش داده می‌شود.'
      : 'برای فعال شدن تحلیل و اصلاح هوشمند، AI را در تنظیمات همین پنل فعال کن. بدون API، بررسی‌ها و تست‌های معمول فعال می‌مانند.');
    $('devopsLogs').replaceChildren();
    (Array.isArray(data.logs) ? data.logs : []).slice(0, 100).forEach(appendDevopsLog);
    renderDevopsProposal(data.proposal, busy);
  }
  function appendDevopsLog(item) {
    if (!item || !$('devopsLogs')) return;
    var row = el('div', 'devops-log ' + (item.level || 'info'));
    var time = el('time', '', item.at ? new Date(item.at).toLocaleTimeString() : '');
    var message = el('span', '', item.message || '');
    row.append(time, message);
    if (item.detail) row.appendChild(el('small', '', item.detail));
    $('devopsLogs').prepend(row);
    while ($('devopsLogs').children.length > 120) $('devopsLogs').lastElementChild.remove();
  }
  function handleDevopsEvent(event) {
    if (!devopsActive()) return;
    var payload;
    try { payload = JSON.parse(event.data); } catch (_) { return; }
    if (payload.type === 'snapshot' || payload.type === 'started' || payload.type === 'completed' || payload.type === 'failed' || payload.type === 'canceled' || payload.type === 'cleared') {
      renderDevops(payload.data);
    } else if (payload.type === 'log') {
      appendDevopsLog(payload.data);
    } else if (payload.type === 'progress') {
      var d = payload.data || {};
      $('devopsProgressText').textContent = (Number(d.progress) || 0) + '٪';
      $('devopsProgress').setAttribute('aria-valuenow', String(Number(d.progress) || 0));
      $('devopsProgressFill').style.width = Math.max(0, Math.min(100, Number(d.progress) || 0)) + '%';
      $('devopsPhase').textContent = d.phase || '—';
      $('devopsCurrent').textContent = d.current || '';
    }
  }
  function loadDevopsStatus() {
    if (!devopsActive()) return;
    api('GET', '/api/admin/devops/status').then(renderDevops).catch(function (e) {
      if (devopsActive()) $('devopsCurrent').textContent = 'دریافت وضعیت Agent ناموفق بود: ' + e.message;
    });
  }
  function connectDevopsStream() {
    if (!devopsActive()) return;
    if (devopsSource) devopsSource.close();
    if (typeof EventSource !== 'function') {
      $('devopsLiveBadge').textContent = 'Polling';
      devopsFallbackTimer = setTimeout(function () {
        loadDevopsStatus();
        if (devopsActive()) connectDevopsStream();
      }, 2500);
      return;
    }
    devopsSource = new EventSource('/api/admin/devops/events');
    devopsSource.addEventListener('update', handleDevopsEvent);
    devopsSource.onopen = function () { if (devopsActive()) $('devopsLiveBadge').textContent = 'Live'; };
    devopsSource.onerror = function () {
      $('devopsLiveBadge').textContent = 'اتصال مجدد…';
      if (devopsSource) devopsSource.close();
      devopsSource = null;
      clearTimeout(devopsFallbackTimer);
      devopsFallbackTimer = setTimeout(function () {
        loadDevopsStatus();
        if (devopsActive()) connectDevopsStream();
      }, 3000);
    };
  }
  var devopsProviderSettings = {};
  function syncDevopsProviderFields() {
    var provider = $('devopsProvider').value || 'openai';
    var config = devopsProviderSettings[provider] || {};
    var defaults = {
      openai: { model: 'gpt-6.3-astra', help: 'کلید OpenAI برای Responses API استفاده می‌شود.' },
      anthropic: { model: 'claude-sonnet-4-5', help: 'کلید Anthropic برای Claude Messages API استفاده می‌شود.' },
      gemini: { model: 'gemini-3.8-flash', help: 'کلید Google AI Studio برای Gemini API استفاده می‌شود.' }
    };
    var selected = defaults[provider] || defaults.openai;
    $('devopsModel').value = config.model || selected.model;
    $('devopsModel').placeholder = 'مثلاً ' + selected.model;
    $('devopsProviderHelp').textContent = selected.help;
    $('devopsKeyHint').textContent = config.keyConfigured ? (config.keyHint || 'کلید ذخیره شده') : 'کلیدی ذخیره نشده';
  }
  function loadDevopsSettings() {
    if (!devopsActive()) return;
    api('GET', '/api/admin/devops/settings').then(function (s) {
      $('devopsAiEnabled').checked = !!s.enabled;
      devopsProviderSettings = s.providers || {};
      $('devopsProvider').value = s.provider || 'openai';
      syncDevopsProviderFields();
      $('devopsSettingsState').textContent = s.enabled && s.configured ? 'فعال' : 'غیرفعال';
      $('devopsSettingsState').dataset.state = s.enabled && s.configured ? 'success' : 'warning';
      $('devopsApiState').textContent = s.enabled && s.configured ? 'AI API آماده' : 'AI اختیاری / غیرفعال';
      $('devopsApiState').dataset.state = s.enabled && s.configured ? 'success' : 'warning';
    }).catch(function (e) { $('devopsSettingsMessage').textContent = 'دریافت تنظیمات ناموفق بود: ' + e.message; });
  }
  function renderDevopsProposal(proposal, busy) {
    var panel = $('devopsProposal');
    if (!proposal) { panel.hidden = true; return; }
    window.__devopsCurrentProposal = proposal;
    panel.hidden = false;
    $('devopsProposalState').textContent = proposal.status || 'نامشخص';
    $('devopsProposalSummary').textContent = proposal.summary || '';
    $('devopsDiffFiles').replaceChildren();
    (Array.isArray(proposal.edits) ? proposal.edits : []).forEach(function (edit) {
      var card = el('section', 'devops-diff-file');
      var head = el('strong', '', edit.path || 'فایل');
      var pre = el('pre', 'devops-diff');
      pre.textContent = edit.diff || '';
      card.append(head, pre);
      $('devopsDiffFiles').appendChild(card);
    });
    var ready = proposal.status === 'awaiting-approval' && proposal.testsPassed === true && !busy;
    $('devopsApproveRepair').disabled = !ready;
    $('devopsDiscardRepair').disabled = !ready;
    $('devopsApprovalMessage').textContent = ready ? 'تست‌های محیط جداگانه موفق بوده‌اند؛ انتشار نیازمند تأیید توست.' :
      proposal.status === 'deployed' ? 'اصلاحیه منتشر شده است.' :
      proposal.status === 'rolled-back' ? 'انتشار ناموفق بود و فایل‌ها بازگردانی شدند.' :
      proposal.status === 'rollback-failed' ? 'هشدار: بازگردانی کامل نشد؛ فایل‌ها باید فوراً بررسی شوند.' :
      proposal.status === 'rejected' ? 'اصلاحیه توسط مدیر رد شد و فایل‌های اصلی تغییر نکردند.' :
      proposal.status === 'deploying' ? 'اصلاحیه تأیید شد؛ سرویس در حال راه‌اندازی مجدد و اجرای تست سلامت است.' :
      'این اصلاحیه در حال بررسی یا غیرقابل انتشار است.';
  }
  function openDevopsPanel() {
    if (!devopsActive()) return;
    loadDevopsStatus();
    loadDevopsSettings();
    connectDevopsStream();
  }
  $('devopsRun').onclick = function () {
    if (!devopsActive() || $('devopsRun').disabled) return;
    $('devopsRun').disabled = true;
    api('POST', '/api/admin/devops/run', {}).then(renderDevops).catch(function (e) {
      $('devopsCurrent').textContent = 'شروع بررسی ناموفق بود: ' + e.message;
      $('devopsRun').disabled = false;
    });
  };
  $('devopsStop').onclick = function () {
    $('devopsStop').disabled = true;
    api('POST', '/api/admin/devops/stop', {}).then(loadDevopsStatus).catch(function (e) {
      $('devopsStop').disabled = false;
      saveToast(e.message, false);
    });
  };
  $('devopsRefresh').onclick = loadDevopsStatus;
  function fetchDevopsReport() {
    return api('GET', '/api/admin/devops/report').then(function (result) {
      if (!result || typeof result.report !== 'string' || !result.report) throw new Error('گزارش تشخیصی خالی است.');
      return result.report;
    });
  }
  $('devopsClearReport').onclick = function () {
    if (!devopsActive() || !window.confirm('همه گزارش‌های ذخیره‌شده اجرای AI DevOps، خروجی‌ها و آمار تست پاک شوند؟ این کار بکاپ‌ها، تنظیمات API و فایل‌های سایت را حذف نمی‌کند.')) return;
    var button = this;
    button.disabled = true;
    $('devopsReportMessage').textContent = 'در حال پاک‌سازی گزارش‌ها…';
    api('POST', '/api/admin/devops/report/clear', {}).then(function (result) {
      renderDevops(result.status);
      $('devopsReportMessage').textContent = 'گزارش‌های اجرای قبلی پاک شدند. اکنون می‌توانی بررسی تازه را اجرا کنی.';
    }).catch(function (error) {
      $('devopsReportMessage').textContent = 'پاک‌سازی ناموفق بود: ' + error.message;
    }).finally(function () { button.disabled = false; });
  };
  $('devopsCopyReport').onclick = function () {
    var button = this;
    button.disabled = true;
    $('devopsReportMessage').textContent = 'در حال آماده‌سازی گزارش…';
    fetchDevopsReport().then(function (report) {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(report);
      var area = document.createElement('textarea');
      area.value = report; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.appendChild(area); area.select();
      var copied = document.execCommand('copy'); area.remove();
      if (!copied) throw new Error('مرورگر اجازه کپی خودکار نداد؛ از دانلود گزارش استفاده کن.');
    }).then(function () {
      $('devopsReportMessage').textContent = 'گزارش کامل کپی شد؛ می‌توانی آن را برای ChatGPT ارسال کنی.';
    }).catch(function (error) {
      $('devopsReportMessage').textContent = 'کپی گزارش ناموفق بود: ' + error.message;
    }).finally(function () { button.disabled = false; });
  };
  $('devopsDownloadReport').onclick = function () {
    var button = this;
    button.disabled = true;
    $('devopsReportMessage').textContent = 'در حال آماده‌سازی فایل گزارش…';
    fetchDevopsReport().then(function (report) {
      var blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url; link.download = 'apk-store-ai-devops-diagnostic.md';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      $('devopsReportMessage').textContent = 'گزارش تشخیصی دانلود شد.';
    }).catch(function (error) {
      $('devopsReportMessage').textContent = 'دانلود گزارش ناموفق بود: ' + error.message;
    }).finally(function () { button.disabled = false; });
  };

  $('devopsProvider').onchange = function () {
    $('devopsApiKey').value = '';
    syncDevopsProviderFields();
  };
  $('devopsSaveSettings').onclick = function () {
    var body = { enabled: $('devopsAiEnabled').checked, provider: $('devopsProvider').value, model: $('devopsModel').value.trim(), apiKey: $('devopsApiKey').value };
    $('devopsSaveSettings').disabled = true;
    api('PUT', '/api/admin/devops/settings', body).then(function (s) {
      $('devopsApiKey').value = '';
      $('devopsSettingsMessage').textContent = s.configured ? 'تنظیمات با موفقیت ذخیره شد.' : 'تنظیمات ذخیره شد؛ AI غیرفعال است.';
      loadDevopsSettings(); loadDevopsStatus();
    }).catch(function (e) { $('devopsSettingsMessage').textContent = e.message; })
      .finally(function () { $('devopsSaveSettings').disabled = false; });
  };
  $('devopsTestSettings').onclick = function () {
    $('devopsTestSettings').disabled = true;
    $('devopsSettingsMessage').textContent = 'در حال آزمایش اتصال…';
    api('POST', '/api/admin/devops/settings/test', {}).then(function (r) {
      $('devopsSettingsMessage').textContent = 'اتصال موفق: ' + r.message;
    }).catch(function (e) { $('devopsSettingsMessage').textContent = 'اتصال ناموفق: ' + e.message; })
      .finally(function () { $('devopsTestSettings').disabled = false; });
  };
  $('devopsClearKey').onclick = function () {
    if (!window.confirm('کلید API ذخیره‌شده حذف و AI غیرفعال شود؟')) return;
    api('PUT', '/api/admin/devops/settings', { enabled: false, provider: $('devopsProvider').value, clearKey: true }).then(function () {
      $('devopsApiKey').value = ''; $('devopsSettingsMessage').textContent = 'کلید API حذف شد.';
      loadDevopsSettings(); loadDevopsStatus();
    }).catch(function (e) { $('devopsSettingsMessage').textContent = e.message; });
  };
  $('devopsGenerateRepair').onclick = function () {
    var prompt = $('devopsRepairPrompt').value.trim();
    if (!prompt) { $('devopsRepairMessage').textContent = 'ابتدا شرح باگ را بنویس.'; return; }
    $('devopsGenerateRepair').disabled = true;
    $('devopsRepairMessage').textContent = 'در حال تولید اصلاحیه و اجرای تست‌ها در محیط جداگانه…';
    api('POST', '/api/admin/devops/repair/generate', { prompt: prompt }).then(function (data) {
      renderDevops(data); $('devopsRepairMessage').textContent = 'فرایند تولید و تست تمام شد؛ نتیجه را در Diff بررسی کن.';
    }).catch(function (e) { $('devopsRepairMessage').textContent = 'فرایند ناموفق: ' + e.message; loadDevopsStatus(); })
      .finally(function () { $('devopsGenerateRepair').disabled = false; });
  };
  $('devopsDiscardRepair').onclick = function () {
    var proposal = window.__devopsCurrentProposal;
    if (!proposal || !proposal.id || !window.confirm('این اصلاحیه رد شود؟ هیچ فایلی در پروژه تغییر نخواهد کرد.')) return;
    $('devopsDiscardRepair').disabled = true;
    api('POST', '/api/admin/devops/repair/discard', { proposalId: proposal.id }).then(function (data) {
      renderDevops(data); $('devopsApprovalMessage').textContent = 'اصلاحیه رد شد و فایل‌های اصلی دست‌نخورده ماندند.';
    }).catch(function (e) { $('devopsApprovalMessage').textContent = e.message; })
      .finally(function () { $('devopsDiscardRepair').disabled = false; loadDevopsStatus(); });
  };
  $('devopsApproveRepair').onclick = function () {
    if (!window.confirm('آیا Diff را بررسی کرده‌ای و انتشار این اصلاحیه را تأیید می‌کنی؟ قبل از انتشار بکاپ گرفته می‌شود.')) return;
    var proposal = window.__devopsCurrentProposal;
    if (!proposal || !proposal.id) { $('devopsApprovalMessage').textContent = 'شناسه اصلاحیه در دسترس نیست؛ تازه‌سازی کن.'; return; }
    $('devopsApproveRepair').disabled = true;
    $('devopsDiscardRepair').disabled = true;
    $('devopsApprovalMessage').textContent = 'در حال تهیه بکاپ، انتشار و اجرای تست‌های نهایی…';
    api('POST', '/api/admin/devops/repair/approve', { proposalId: proposal.id }).then(function (data) {
      renderDevops(data); $('devopsApprovalMessage').textContent = data.status === 'deploying' ? 'درخواست استقرار ثبت شد؛ نتیجه راه‌اندازی مجدد و تست سلامت به‌صورت خودکار به‌روزرسانی می‌شود.' : (data.status === 'completed' ? 'انتشار با موفقیت انجام شد.' : 'وضعیت استقرار: ' + devopsLabel(data.status));
    }).catch(function (e) {
      $('devopsApprovalMessage').textContent = e.message; loadDevopsStatus();
    }).finally(function () { loadDevopsStatus(); });
  };
  window.addEventListener('devops-tab-open', openDevopsPanel);
  window.addEventListener('devops-tab-close', function () {
    if (devopsSource) devopsSource.close();
    devopsSource = null;
    clearTimeout(devopsFallbackTimer);
  });

  function show(ok) {
    $('dash').hidden = !ok; $('loginBox').hidden = ok;
    if (!ok) { me = null; return; }
    $('who').replaceChildren(isolatedText(me.username), ' — ', el('span', '', me.role === 'manager' ? 'مدیر' : 'معاون'));
    var sp = ['template', 'look', 'ads', 'support'].filter(can);
    $('usersPanel').hidden = !can('users');
    $('backupPanel').hidden = !can('backup');
    if ($('newGithubSettings')) $('newGithubSettings').hidden = me.role !== 'manager';
    if ($('newDirectSection')) $('newDirectSection').hidden = me.role !== 'manager';
    if ($('edGithubSettings')) $('edGithubSettings').hidden = me.role !== 'manager';
    $('updaterPanel').hidden = !can('updater');
    $('smartUpdatePanel').hidden = !can('smartUpdate');
    if (can('updater')) loadUpdaterStatus();
    if (can('backup')) loadBackupAutomation();
    if (can('smartUpdate') || can('github')) loadGithubAutoStatus();
    $('settingsPanel').dataset.perms = sp.join(' ');
    $('settingsPanel').hidden = !sp.length;
    $('bannersPanel').hidden = !can('ads');
    $('resetSettings').hidden = sp.length < 4;
    if (sp.length) loadSettings();
    if (can('ads')) loadBanners();
    $('upPanel').hidden = !can('upload');
    $('pwBox').hidden = !can('password');
    if (!can('upload')) $('pendPanel').hidden = true;
    api('GET', '/api/admin/config').then(function (c) { allowed = c.all ? null : c.exts; maxBytes = Number(c.maxBytes) || 0; $('extHint').textContent = c.all ? '(همه‌ی فرمت‌ها)' : '(' + c.exts.join(' · ') + ')'; }).catch(function () {});
    $('opsPanel').hidden = !can('ops');
    $('devopsPanel').hidden = !can('devops');

    loadApps(); if (can('upload')) loadPending(); if (can('users')) loadUsers();
  }
  function enter() { return api('GET', '/api/admin/me').then(function (m) { me = m; show(true); resumeAuthPaused(); }); }
  function initSetup() {
    return fetch('/api/admin/setup-status', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('وضعیت راه‌اندازی دریافت نشد.'); return r.json();
    }).then(function (s) {
      $('setupFields').hidden = !s.setupRequired; $('loginFields').hidden = !!s.setupRequired;
      if (s.setupRequired) $('setupUser').focus();
    }).catch(function () { $('setupFields').hidden = true; $('loginFields').hidden = false; });
  }
  $('setupBtn').onclick = function () {
    var username = $('setupUser').value.trim(), password = $('setupPass').value, repeat = $('setupPass2').value;
    $('setupMsg').textContent = '';
    if (!/^[A-Za-z0-9_.-]{3,32}$/.test(username)) { $('setupMsg').textContent = 'نام کاربری باید ۳ تا ۳۲ کاراکتر انگلیسی، عدد یا . _ - باشد.'; return; }
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) { $('setupMsg').textContent = 'رمز باید حداقل ۸ کاراکتر و حداکثر ۷۲ بایت باشد.'; return; }
    if (password !== repeat) { $('setupMsg').textContent = 'تکرار رمز عبور با رمز اصلی یکسان نیست.'; return; }
    $('setupBtn').disabled = true;
    api('POST', '/api/admin/setup-manager', { username: username, password: password })
      .then(function () { $('setupPass').value = ''; $('setupPass2').value = ''; return enter(); })
      .catch(function (e) { $('setupMsg').textContent = e.message; })
      .finally(function () { $('setupBtn').disabled = false; });
  };

  // ---------- مرکز بررسی و نصب نسخه ---------- 
  var updaterTimer = null;
  var checkedLatestVersion = '';
  var updateAvailable = false;
  var updateRequestPending = false;
  var updateRequestStartedAt = 0;

  function setCurrentAppVersion(version) {
    if (version && version !== 'نامشخص') {
      $('updateCurrentVersion').textContent = version;
      $('updateCompareCurrent').textContent = version;
    } else if (!$('updateCurrentVersion').textContent || $('updateCurrentVersion').textContent === 'در حال دریافت…') {
      $('updateCurrentVersion').textContent = 'نامشخص';
    }
  }

  function showUpdaterResult(data) {
    var card = $('updateLatestCard');
    card.hidden = false;
    card.dataset.state = data.updateAvailable ? 'available' : (data.error ? 'error' : 'current');
    $('updateLatestVersion').textContent = data.latestVersion || 'دریافت نشد';
    $('updateCompareCurrent').textContent = data.currentVersion || $('updateCurrentVersion').textContent || '—';
    $('updateCompareLatest').textContent = data.latestVersion || '—';
    $('updateLatestBadge').textContent = data.error ? 'خطا در بررسی' : data.updateAvailable ? 'نسخه جدید موجود است' : data.installedNewer ? 'نسخه نصب‌شده جدیدتر است' : 'به‌روز هستید';
    $('updateLatestMessage').textContent = data.error || (data.updateAvailable
      ? 'نسخه جدیدتر منتشر شده است. با تأیید شما، نصب مستقیم آغاز می‌شود؛ بکاپ خودکار در فرآیند به‌روزرسانی اجرا نمی‌شود.'
      : data.installedNewer
        ? 'نسخه نصب‌شده از آخرین انتشار رسمی جدیدتر است؛ نیازی به نصب نیست.'
        : 'نسخه نصب‌شده شما آخرین نسخه پایدار منتشرشده است.');
    $('updateReleaseLink').href = data.releaseUrl || 'https://github.com/Mahdibr77/apk-store/releases/latest';
    $('updateCheckTime').textContent = data.checkedAt ? 'آخرین بررسی: ' + new Date(data.checkedAt).toLocaleString() : '';
    checkedLatestVersion = data.latestVersion || '';
    updateAvailable = !!data.updateAvailable;
  }

  function paintUpdaterStatus(st) {
    var labels = { idle: 'آماده', running: 'در حال اجرا', busy: 'در حال اجرا', success: 'موفق', 'up-to-date': 'به‌روز', failed: 'ناموفق' };
    if (st.currentVersion) setCurrentAppVersion(st.currentVersion);
    else if (st.fromVersion) setCurrentAppVersion(st.fromVersion);

    $('updateProgressTrack').hidden = st.state !== 'running' && st.state !== 'busy';
    $('updateProgress').style.width = Math.max(0, Math.min(100, Number(st.progress) || 0)) + '%';
    var updateRunning = st.state === 'running' || st.state === 'busy';
    var statusIsFresh = st.updatedAt && Date.parse(st.updatedAt) >= updateRequestStartedAt - 1000;
    // Ignore terminal responses fetched before the latest user-triggered run.
    // This prevents a delayed poll containing an older "success" record from
    // overwriting the queued/running status of the current update.
    if (updateRequestStartedAt && !statusIsFresh && ['success', 'failed', 'up-to-date'].indexOf(st.state) !== -1) return;
    if (updateRequestPending && (updateRunning || (statusIsFresh && ['success', 'failed', 'up-to-date'].indexOf(st.state) !== -1))) updateRequestPending = false;
    $('updateCheck').disabled = updateRunning || updateRequestPending;
    $('updateRefresh').disabled = updateRunning || updateRequestPending;
    $('updateCheck').innerHTML = updateRunning || updateRequestPending
      ? '<span aria-hidden="true">↻</span> در حال انجام بروزرسانی…'
      : '<span aria-hidden="true">↻</span> بررسی نسخه جدید';
    $('updateStatus').textContent = (labels[st.state] || st.state || 'نامشخص') + ' · ' + (st.message || '');
    if (st.state === 'success') {
      var targetVersion = st.toVersion || st.version || '';
      var actualVersion = st.currentVersion || '';
      // A success record without a target version is legacy/stale data, not proof of installation.
      // Never compare an incomplete historical status to the latest release and call it successful.
      if (!targetVersion) {
        $('updateStatus').textContent = 'نتیجه قبلی اطلاعات نسخه مقصد را ندارد و قابل تأیید نیست. برای نصب، یک بررسی و اجرای تازه انجام دهید.';
        $('updateLatestBadge').textContent = 'نتیجه قدیمی یا ناقص';
        $('updateLatestMessage').textContent = 'نسخه فعلی سرور ' + (actualVersion || 'نامشخص') + ' است؛ نصب نسخه جدید هنوز تأیید نشده است.';
        $('updateLatestCard').dataset.state = 'warning';
        $('updateLatestCard').hidden = false;
        updateAvailable = !!checkedLatestVersion && !!actualVersion && actualVersion !== checkedLatestVersion;
      } else if (checkedLatestVersion && actualVersion === checkedLatestVersion && targetVersion === checkedLatestVersion) {
        setCurrentAppVersion(actualVersion);
        $('updateCompareLatest').textContent = checkedLatestVersion;
        $('updateLatestVersion').textContent = checkedLatestVersion;
        $('updateLatestBadge').textContent = 'به‌روز هستید';
        $('updateLatestMessage').textContent = 'نسخه نصب‌شده با آخرین انتشار رسمی یکسان است.';
        $('updateLatestCard').dataset.state = 'current';
        $('updateLatestCard').hidden = false;
        $('updateStatus').textContent = 'بررسی کامل شد؛ برنامه به‌روز است.';
        updateAvailable = false;
      } else {
        var verified = !!targetVersion && !!actualVersion && actualVersion === targetVersion;
        if (verified) {
          setCurrentAppVersion(actualVersion);
          $('updateCompareLatest').textContent = actualVersion;
          $('updateLatestVersion').textContent = actualVersion;
          $('updateLatestBadge').textContent = 'نصب و تأیید شد';
          $('updateLatestMessage').textContent = 'نسخه واقعی در حال اجرا با نسخه مقصد یکسان است.';
          $('updateLatestCard').dataset.state = 'current';
          $('updateLatestCard').hidden = false;
          updateAvailable = false;
        } else {
          $('updateStatus').textContent = 'تأیید نصب انجام نشد: نسخه واقعی سرور با نسخه مقصد مطابقت ندارد. نسخه نصب‌شده: ' + (actualVersion || 'نامشخص') + '؛ نسخه مقصد: ' + (targetVersion || 'نامشخص');
          $('updateLatestBadge').textContent = 'نیازمند بررسی';
          $('updateLatestMessage').textContent = 'موفقیت نصب فقط با تطبیق نسخه واقعی سرور و نسخه مقصد تأیید می‌شود.';
          $('updateLatestCard').dataset.state = 'error';
          $('updateLatestCard').hidden = false;
          updateAvailable = !!targetVersion && !!actualVersion && actualVersion !== targetVersion;
        }
      }
    }
    if (st.updatedAt) $('updateStatus').textContent += ' · ' + new Date(st.updatedAt).toLocaleString();
  }

  function loadGithubAutoStatus() {
    function refresh() {
      if (!me || me.role !== 'manager') return;
      api('GET', '/api/admin/github-auto-updates/status').then(function (st) {
        var box = $('githubAutoStatus');
        if (!box) return;
        var next = st.nextRunAt ? new Date(st.nextRunAt).toLocaleString() : 'پس از راه‌اندازی';
        var last = st.lastFinishedAt ? new Date(st.lastFinishedAt).toLocaleString() : 'هنوز اجرا نشده';
        box.textContent = 'بررسی خودکار GitHub: ' + (st.running ? 'در حال اجرا' : 'فعال') +
          ' · بررسی‌شده: ' + nf.format(st.checked || 0) +
          ' · به‌روزرسانی موفق: ' + nf.format(st.updated || 0) +
          ' · خطا: ' + nf.format(st.failed || 0) +
          ' · آخرین اجرا: ' + last + ' · اجرای بعدی: ' + next;
        box.dataset.state = st.failed ? 'warning' : 'success';
      }).catch(function (error) {
        var box = $('githubAutoStatus');
        if (box) { box.textContent = 'وضعیت بررسی خودکار دریافت نشد: ' + (error.message || 'خطای ارتباط'); box.dataset.state = 'error'; }
      });
    }
    refresh();
    if (!githubAutoTimer) githubAutoTimer = setInterval(refresh, 60000);
  }

  function pollUpdaterStatus() {
    if (!me || me.role !== 'manager' || $('updaterPanel').hidden) return;
    api('GET', '/api/admin/update/status').then(paintUpdaterStatus).catch(function () {});
  }
  function loadUpdaterStatus() {
    pollUpdaterStatus();
    if (!updaterTimer) updaterTimer = setInterval(pollUpdaterStatus, 2000);
  }

  $('updateRefresh').onclick = function () {
    if (!$('updateCheck').disabled) $('updateCheck').click();
  };

  $('updateCheck').onclick = function () {
    var button = this;
    if (button.disabled) return;
    updateRequestPending = true;
    updateRequestStartedAt = Date.now();
    button.disabled = true;
    $('updateRefresh').disabled = true;
    $('updateRefresh').classList.add('is-loading');
    button.innerHTML = '<span aria-hidden="true">↻</span> در حال بررسی نسخه رسمی…';
    $('updateStatus').textContent = 'در حال دریافت آخرین انتشار پایدار از GitHub…';

    api('GET', '/api/admin/update/check').then(function (result) {
      setCurrentAppVersion(result.currentVersion);
      showUpdaterResult(result);
      if (!result.updateAvailable) {
        $('updateStatus').textContent = result.installedNewer
          ? 'بررسی کامل شد؛ نسخه نصب‌شده از آخرین انتشار رسمی جدیدتر است.'
          : 'بررسی کامل شد؛ برنامه به‌روز است.';
        return null;
      }
      if (!result.latestVersion) throw new Error('شماره نسخه جدید از مخزن رسمی دریافت نشد.');
      if (!confirm('نسخه ' + result.latestVersion + ' نصب شود؟ در فرآیند به‌روزرسانی هیچ بکاپ خودکاری گرفته نمی‌شود. اگر به بکاپ نیاز داری، قبل از ادامه از بخش بکاپ دستی بگیر.')) return null;
      $('updateStatus').textContent = 'درخواست نصب مستقیم نسخه ' + result.latestVersion + ' ارسال می‌شود؛ بکاپ خودکار غیرفعال است…';
      return api('POST', '/api/admin/update', {}).then(function (response) {
        $('updateStatus').textContent = response.message || 'درخواست نصب ثبت شد؛ دریافت و نصب نسخه جدید در حال اجراست…';
        pollUpdaterStatus();
      });
    }).catch(function (error) {
      $('updateStatus').textContent = error.message || 'بررسی یا شروع به‌روزرسانی ناموفق بود.';
    }).finally(function () {
      updateRequestPending = false;
      $('updateRefresh').classList.remove('is-loading');
      $('updateRefresh').disabled = false;
      button.innerHTML = '<span aria-hidden="true">↻</span> بررسی و بروزرسانی';
      
    });
  };

  // ---------- مرکز تنظیمات مستقل به‌روزرسانی هوشمند ----------
  var smartUpdatePollTimer = null;
  function smartUpdateActive() {
    return !!me && me.role === 'manager' && !$('dash').hidden && $('dash').dataset.activeTab === 'smart';
  }
  function smartUpdateText(fa, en) { return document.documentElement.lang === 'en' ? en : fa; }
  function renderSmartUpdateStatus(status) {
    var box = $('smartUpdateSummary');
    if (!box) return;
    var state = status.running ? smartUpdateText('در حال بررسی', 'Scanning') : status.enabled ? smartUpdateText('فعال', 'Enabled') : smartUpdateText('متوقف', 'Paused');
    var mode = status.mode === 'auto' ? 'Automatic' : status.mode === 'manual' ? 'Manual' : 'Hybrid';
    if (document.documentElement.lang !== 'en') mode = status.mode === 'auto' ? 'خودکار' : status.mode === 'manual' ? 'دستی' : 'نیمه‌خودکار';
    var locale = document.documentElement.lang === 'en' ? 'en-US' : 'fa-IR';
    var number = function (value) { return new Intl.NumberFormat(locale).format(Number(value) || 0); };
    box.textContent = smartUpdateText('وضعیت موتور: ', 'Engine: ') + state +
      smartUpdateText(' · حالت: ', ' · Mode: ') + mode +
      smartUpdateText(' · بررسی‌شده: ', ' · Checked: ') + number(status.checked) +
      smartUpdateText(' · نسخه جدید: ', ' · Updates found: ') + number((status.apps || []).filter(function (x) { return x.state === 'update-available'; }).length) +
      smartUpdateText(' · نصب موفق: ', ' · Installed: ') + number(status.updated) +
      smartUpdateText(' · خطا: ', ' · Errors: ') + number(status.failed) +
      (status.nextRunAt ? smartUpdateText(' · بررسی بعدی: ', ' · Next check: ') + new Date(status.nextRunAt).toLocaleString(locale) : '');
    box.dataset.state = status.failed ? 'warning' : status.running ? 'running' : status.enabled ? 'success' : 'idle';
    var results = $('smartUpdateResults');
    results.replaceChildren();
    var items = Array.isArray(status.apps) ? status.apps : [];
    if (!items.length) {
      results.appendChild(opsNode('p', 'meta', status.lastFinishedAt ? smartUpdateText('در آخرین بررسی برنامه‌ای برای نمایش وجود نداشت.', 'No app results in the last scan.') : smartUpdateText('هنوز بررسی‌ای اجرا نشده است.', 'No scan has been run yet.')));
    }
    items.slice().reverse().forEach(function (item) {
      var row = opsNode('article', 'ops-row');
      var stateText = item.state === 'updated' ? smartUpdateText('به‌روزرسانی شد', 'Updated') : item.state === 'update-available' ? smartUpdateText('نسخه جدید موجود است', 'Update available') : item.state === 'up-to-date' ? smartUpdateText('به‌روز است', 'Up to date') : item.state === 'failed' ? smartUpdateText('خطا', 'Failed') : smartUpdateText('رد شد', 'Skipped');
      var title = opsNode('strong', '', (item.name || item.appId || 'برنامه') + ' · ' + stateText);
      var detail = item.message || (item.currentVersion && item.latestVersion ? item.currentVersion + ' ← ' + item.latestVersion : '');
      row.append(title, opsNode('p', 'meta', detail));
      results.appendChild(row);
    });
    $('smartUpdateRun').disabled = !!status.running;
    $('smartUpdateRun').textContent = status.running ? 'بررسی در حال اجرا…' : 'بررسی نسخه‌ها اکنون';
  }
  function renderSmartCleanupStatus(c) {
    var locale = document.documentElement.lang === 'en' ? 'en-US' : 'fa-IR';
    var fmt = function (n) { return new Intl.NumberFormat(locale).format(Number(n) || 0); };
    var when = c.lastRunAt ? new Date(c.lastRunAt).toLocaleString(locale) : smartUpdateText('هنوز اجرا نشده', 'Not run yet');
    var bytes = Number(c.freedBytes) || 0;
    var size = bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(2) + ' MB' : bytes >= 1024 ? (bytes / 1024).toFixed(1) + ' KB' : fmt(bytes) + ' B';
    $('smartCleanupStatus').textContent = smartUpdateText('آخرین اجرا: ', 'Last run: ') + when + smartUpdateText(' · پوشه‌های حذف‌شده: ', ' · Folders removed: ') + fmt(c.removed) + smartUpdateText(' · فضای آزادشده: ', ' · Space freed: ') + size + smartUpdateText(' · خطاها: ', ' · Errors: ') + fmt(c.errors) + (c.running ? smartUpdateText(' · در حال اجرا', ' · Running') : '');
  }
  function setSmartDuration(valueId, unitId, seconds) {
    var value = Math.max(10, Number(seconds) || 21600);
    var units = [86400, 3600, 60, 1];
    var chosen = units.find(function (unit) { return value % unit === 0; }) || 1;
    $(unitId).value = String(chosen);
    $(valueId).value = String(value / chosen);
  }
  function readSmartDuration(valueId, unitId) {
    var value = Number($(valueId).value), unit = Number($(unitId).value);
    if (!Number.isFinite(value) || value < 1 || !Number.isFinite(unit)) throw new Error('مقدار زمان‌بندی معتبر نیست.');
    var seconds = Math.round(value * unit);
    if (!Number.isSafeInteger(seconds) || seconds < 10 || seconds > 31536000) throw new Error('زمان باید بین ۱۰ ثانیه تا ۳۶۵ روز باشد.');
    return seconds;
  }
  function smartUpdateSettingsPayload() {
    return { enabled: $('smartUpdateEnabled').checked, mode: $('smartUpdateMode').value, intervalMinutes: Number($('smartUpdateInterval').value), channel: $('smartUpdateChannel').value, maxConcurrent: Number($('smartUpdateConcurrency').value), retryLimit: Number($('smartUpdateRetries').value), startupScan: $('smartUpdateStartupScan').checked, cleanupEnabled: $('smartCleanupEnabled').checked, cleanupIntervalSeconds: readSmartDuration('smartCleanupIntervalValue', 'smartCleanupIntervalUnit'), tempRetentionSeconds: readSmartDuration('smartTempRetentionValue', 'smartTempRetentionUnit') };
  }
  function loadSmartGithubTokenStatus() {
    api('GET','/api/admin/smart-update/github-token').then(function(data){
      var configured=!!data.configured;
      $('smartGithubTokenState').textContent=configured?'توکن فعال است':'بدون توکن · حالت پیش‌فرض';
      $('smartGithubTokenState').classList.toggle('is-active',configured);
      $('smartGithubTokenRemove').disabled=!configured;
    }).catch(function(error){$('smartGithubTokenState').textContent='وضعیت نامشخص';$('smartGithubTokenMessage').textContent=error.message;});
  }
  $('smartGithubTokenToggle').onclick=function(){var field=$('smartGithubToken');field.type=field.type==='password'?'text':'password';this.textContent=field.type==='password'?'نمایش':'پنهان';};
  $('smartGithubTokenSave').onclick=function(){
    var button=this,token=$('smartGithubToken').value.trim();if(!token){$('smartGithubTokenMessage').textContent='ابتدا توکن را وارد کنید.';return;}
    button.disabled=true;$('smartGithubTokenMessage').textContent='در حال ذخیره امن توکن…';
    api('PUT','/api/admin/smart-update/github-token',{token:token}).then(function(){
      $('smartGithubToken').value='';$('smartGithubToken').type='password';$('smartGithubTokenToggle').textContent='نمایش';
      $('smartGithubTokenMessage').textContent='توکن به‌صورت امن روی سرور ذخیره شد.';loadSmartGithubTokenStatus();saveToast('اتصال امن GitHub ذخیره شد.',true);
    }).catch(function(error){$('smartGithubTokenMessage').textContent='ذخیره توکن ناموفق بود: '+error.message;}).finally(function(){button.disabled=false;});
  };
  $('smartGithubTokenRemove').onclick=function(){
    var button=this;if(button.disabled||!window.confirm('توکن GitHub از سرور حذف شود؟'))return;button.disabled=true;
    api('DELETE','/api/admin/smart-update/github-token').then(function(){$('smartGithubTokenMessage').textContent='توکن حذف شد؛ سیستم بدون توکن و با سهمیه عمومی GitHub ادامه می‌دهد.';loadSmartGithubTokenStatus();saveToast('توکن GitHub حذف شد.',true);}).catch(function(error){$('smartGithubTokenMessage').textContent='حذف توکن ناموفق بود: '+error.message;}).finally(function(){button.disabled=false;});
  };
  function loadSmartUpdateSettings() {
    if (!smartUpdateActive()) return;
    loadSmartGithubTokenStatus();
    api('GET', '/api/admin/smart-update/settings').then(function (data) {
      if (!smartUpdateActive()) return;
      var s = data.settings || {};
      $('smartUpdateEnabled').checked = s.enabled !== false;
      $('smartUpdateMode').value = ['manual', 'hybrid', 'auto'].indexOf(s.mode) > -1 ? s.mode : 'hybrid';
      $('smartUpdateInterval').value = String(s.intervalMinutes || 60);
      $('smartUpdateChannel').value = s.channel === 'beta' ? 'beta' : 'stable';
      $('smartUpdateConcurrency').value = String(s.maxConcurrent || 1);
      $('smartUpdateRetries').value = String(s.retryLimit == null ? 2 : s.retryLimit);
      $('smartUpdateStartupScan').checked = s.startupScan !== false;
      $('smartCleanupEnabled').checked = s.cleanupEnabled !== false;
      setSmartDuration('smartCleanupIntervalValue', 'smartCleanupIntervalUnit', s.cleanupIntervalSeconds || ((s.cleanupIntervalHours || 6) * 3600));
      setSmartDuration('smartTempRetentionValue', 'smartTempRetentionUnit', s.tempRetentionSeconds || ((s.tempRetentionHours || 6) * 3600));
      renderSmartCleanupStatus((data.status || {}).cleanup || {});
      renderSmartUpdateStatus(data.status || {});
    }).catch(function (error) {
      $('smartUpdateMessage').textContent = 'دریافت تنظیمات ناموفق بود: ' + error.message;
    });
  }
  $('smartUpdateSave').onclick = function () {
    var button = this;
    if (button.disabled) return;
    button.disabled = true;
    $('smartUpdateMessage').textContent = 'در حال ذخیره تنظیمات…';
    var payload;
    try { payload = smartUpdateSettingsPayload(); } catch (error) { $('smartUpdateMessage').textContent = error.message; button.disabled = false; return; }
    api('PUT', '/api/admin/smart-update/settings', payload).then(function (data) {
      $('smartUpdateMessage').textContent = smartUpdateText('تنظیمات با موفقیت ذخیره و روی موتور اعمال شد.', 'Settings saved and applied successfully.');
      renderSmartUpdateStatus(data.status || {});
      saveToast('تنظیمات به‌روزرسانی هوشمند ذخیره شد.', true);
    }).catch(function (error) {
      $('smartUpdateMessage').textContent = 'ذخیره تنظیمات ناموفق بود: ' + error.message;
      saveToast('ذخیره تنظیمات ناموفق بود.', false);
    }).finally(function () { button.disabled = false; });
  };
  $('smartCleanupSave').onclick = function () {
    var button = this;
    if (button.disabled) return;
    var payload;
    try { payload = smartUpdateSettingsPayload(); } catch (error) { $('smartCleanupMessage').textContent = error.message; return; }
    button.disabled = true;
    $('smartCleanupMessage').textContent = 'در حال ذخیره و اعمال تنظیمات…';
    api('PUT', '/api/admin/smart-update/settings', payload).then(function (data) {
      renderSmartCleanupStatus((data.status || {}).cleanup || {});
      $('smartCleanupMessage').textContent = 'تنظیمات ذخیره و روی موتور اعمال شد.';
      saveToast('تنظیمات پاک‌سازی ذخیره و اعمال شد.', true);
    }).catch(function (error) {
      $('smartCleanupMessage').textContent = 'ذخیره ناموفق بود: ' + error.message;
      saveToast('ذخیره تنظیمات پاک‌سازی ناموفق بود.', false);
    }).finally(function () { button.disabled = false; });
  };
  $('smartCleanupNow').onclick = function () {
    var button = this;
    if (button.disabled) return;
    button.disabled = true;
    $('smartCleanupStatus').textContent = smartUpdateText('در حال پاک‌سازی فایل‌های موقت…', 'Cleaning temporary files…');
    api('POST', '/api/admin/smart-update/cleanup', {}).then(function (data) {
      renderSmartCleanupStatus(data.cleanup || {});
      $('smartUpdateMessage').textContent = smartUpdateText('پاک‌سازی دستی انجام شد.', 'Manual cleanup completed.');
    }).catch(function (error) {
      $('smartCleanupStatus').textContent = smartUpdateText('پاک‌سازی ناموفق بود: ', 'Cleanup failed: ') + error.message;
    }).finally(function () { button.disabled = false; });
  };
  $('smartUpdateRun').onclick = function () {
    var button = this;
    if (button.disabled) return;
    button.disabled = true;
    $('smartUpdateMessage').textContent = 'درخواست بررسی نسخه‌ها ارسال شد…';
    api('POST', '/api/admin/github-auto-updates/run', {}).then(function (data) {
      $('smartUpdateMessage').textContent = data.message || 'بررسی در صف اجرا قرار گرفت.';
      smartUpdatePollTimer = setTimeout(pollSmartUpdateStatus, 700);
    }).catch(function (error) {
      $('smartUpdateMessage').textContent = 'شروع بررسی ناموفق بود: ' + error.message;
      button.disabled = false;
    });
  };
  function pollSmartUpdateStatus() {
    if (!smartUpdateActive()) return;
    api('GET', '/api/admin/github-auto-updates/status').then(function (status) {
      if (!smartUpdateActive()) return;
      renderSmartUpdateStatus(status);
      if (status.running) smartUpdatePollTimer = setTimeout(pollSmartUpdateStatus, 1200);
    }).catch(function () {
      if (smartUpdateActive()) smartUpdatePollTimer = setTimeout(pollSmartUpdateStatus, 4000);
    });
  }
  window.addEventListener('smart-update-tab-open', function () {
    loadSmartUpdateSettings();
    clearTimeout(smartUpdatePollTimer);
    pollSmartUpdateStatus();
  });
  document.addEventListener('apk-store:languagechange', function () { if (smartUpdateActive()) pollSmartUpdateStatus(); });
  window.addEventListener('smart-update-tab-close', function () {
    clearTimeout(smartUpdatePollTimer);
    smartUpdatePollTimer = null;
  });

  // ---------- ورود ----------
  $('loginBtn').onclick = function () {
    api('POST', '/api/admin/login', { username: $('lu').value, password: $('lp').value })
      .then(function () { $('lp').value = ''; $('lmsg').textContent = ''; return enter(); })
      .catch(function (e) { $('lmsg').textContent = e.message; });
  };
  $('lp').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('loginBtn').click(); });
  $('logout').onclick = function () {
    if (uploads.some(function (u) { return busyState(u.state); }) && !confirm('آپلودهای در حال انجام متوقف می‌شوند (بعداً از «آپلودهای نیمه‌تمام» ادامه می‌دهی). خارج می‌شوی؟')) return;
    api('POST', '/api/admin/logout').then(function () { dropAllLocal(); show(false); });
  };

  // ---------- بکاپ کامل و بازیابی (فقط مدیر اصلی) ----------
  $('backupDownload').onclick = function (event) {
    event.preventDefault();
    var button = this;
    if (button.getAttribute('aria-busy') === 'true') return;
    button.setAttribute('aria-busy', 'true');
    $('backupMsg').className = 'msg';
    $('backupMsg').textContent = 'در حال تهیه و اعتبارسنجی بکاپ کامل؛ پیشرفت زنده در بخش وضعیت بکاپ نمایش داده می‌شود...';
    api('POST', '/api/admin/backup/download', {}).then(function (result) {
      $('backupMsg').className = 'msg ok';
      $('backupMsg').textContent = 'بکاپ با موفقیت ساخته و بررسی شد؛ دانلود آغاز می‌شود.';
      var link = document.createElement('a');
      link.href = result.url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      loadBackupVersions();
    }).catch(function (error) {
      $('backupMsg').className = 'msg err';
      $('backupMsg').textContent = error.message || 'ساخت بکاپ ناموفق بود.';
    }).finally(function () { button.removeAttribute('aria-busy'); });
  };
  $('backupFile').addEventListener('change', function () {
    var f = this.files && this.files[0];
    $('backupRestore').disabled = !f;
    $('backupFileInfo').textContent = f ? f.name + ' · ' + fmt(f.size) : 'فایل بکاپ انتخاب نشده است.';
    $('backupMsg').textContent = '';
  });
  $('backupRestore').onclick = function () {
    var f = $('backupFile').files && $('backupFile').files[0];
    if (!f || !me || me.role !== 'manager') return;
    if (!confirm('هشدار: تمام اطلاعات فعلی برنامه با اطلاعات داخل این بکاپ جایگزین می‌شود. قبل از ادامه مطمئنی؟')) return;
    var b = $('backupRestore'); b.disabled = true;
    $('backupMsg').className = 'msg'; $('backupMsg').textContent = 'در حال بررسی و بازیابی بکاپ؛ صفحه را نبند...';
    fetch('/api/admin/backup/restore', { method: 'POST', headers: { 'Content-Type': 'application/gzip' }, body: f, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'بازیابی ناموفق بود.'); return j; }); })
      .then(function (j) {
        $('backupMsg').className = 'msg ok';
        $('backupMsg').textContent = (j.message || 'بازیابی انجام شد.') + ' تا چند لحظه دیگر صفحه تازه می‌شود.';
        $('backupFile').value = '';
        $('backupFileInfo').textContent = 'فایل بکاپ انتخاب نشده است.';
        setTimeout(function () { window.location.reload(); }, 6000);
      })
      .catch(function (e) { $('backupMsg').className = 'msg err'; $('backupMsg').textContent = e.message; b.disabled = false; });
  };

  function loadBackupVersions() {
    Promise.all([
      api('GET', '/api/admin/backup/versions'),
      api('GET', '/api/admin/backup/received')
    ]).then(function (results) {
      var host = $('backupVersions'); host.innerHTML = '';
      var local = results[0].backups || [], received = results[1].backups || [];
      function addHeading(label) { var group = document.createElement('div'); group.className = 'backup-version-group'; var h = document.createElement('strong'); h.className = 'backup-version-heading'; h.textContent = label; group.appendChild(h); host.appendChild(group); return group; }
      function addRow(item, isReceived, group) {
        var row = document.createElement('div'); row.className = 'backup-version-row';
        var info = document.createElement('span'); info.className = 'backup-version-info';
        info.textContent = item.filename + ' · ' + fmt(item.size) + ' · ' + new Date(item.modifiedAt).toLocaleString();
        var download = document.createElement('a'); download.className = 'btn sec sm';
        download.href = '/api/admin/backup/' + (isReceived ? 'received/' : 'versions/') + encodeURIComponent(item.filename);
        download.textContent = 'دریافت فایل';
        row.appendChild(info); row.appendChild(download);
        if (isReceived) {
          var restore = document.createElement('button'); restore.type = 'button'; restore.className = 'btn danger sm'; restore.textContent = 'بازیابی روی این سرور';
          restore.onclick = function () {
            if (!confirm('اطلاعات و کد فعلی این سرور با بکاپ دریافتی جایگزین می‌شود. قبل از ادامه، نسخه فعلی به‌صورت خودکار ذخیره خواهد شد. ادامه می‌دهی؟')) return;
            restore.disabled = true;
            $('backupMsg').className = 'msg'; $('backupMsg').textContent = 'در حال دریافت و بازیابی بکاپ…';
            fetch('/api/admin/backup/received/' + encodeURIComponent(item.filename), { credentials: 'same-origin' })
              .then(function (response) { if (!response.ok) throw new Error('دریافت بکاپ ناموفق بود.'); return response.blob(); })
              .then(function (blob) { return fetch('/api/admin/backup/restore', { method: 'POST', headers: { 'Content-Type': 'application/gzip' }, body: blob, credentials: 'same-origin' }); })
              .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.error || 'بازیابی ناموفق بود.'); return data; }); })
              .then(function (data) { $('backupMsg').className = 'msg ok'; $('backupMsg').textContent = data.message || 'بازیابی انجام شد؛ سرور در حال راه‌اندازی مجدد است.'; setTimeout(function () { window.location.reload(); }, 6000); })
              .catch(function (error) { $('backupMsg').className = 'msg err'; $('backupMsg').textContent = error.message; restore.disabled = false; });
          };
          row.appendChild(restore);
        }
        var remove = document.createElement('button');
        remove.type = 'button'; remove.className = 'btn danger sm'; remove.textContent = 'حذف بکاپ';
        remove.setAttribute('aria-label', 'حذف بکاپ ' + item.filename);
        remove.onclick = function () {
          if (!confirm('بکاپ «' + item.filename + '» برای همیشه حذف شود؟ این کار قابل بازگشت نیست.')) return;
          remove.disabled = true;
          api('DELETE', '/api/admin/backup/' + (isReceived ? 'received/' : 'versions/') + encodeURIComponent(item.filename), {})
            .then(function () {
              $('backupMsg').className = 'msg ok';
              $('backupMsg').textContent = 'بکاپ انتخاب‌شده حذف شد.';
              loadBackupVersions();
            })
            .catch(function (error) {
              $('backupMsg').className = 'msg err';
              $('backupMsg').textContent = error.message || 'حذف بکاپ ناموفق بود.';
              remove.disabled = false;
            });
        };
        row.appendChild(remove);
        (group || host).appendChild(row);
      }
      var localGroup = addHeading('بکاپ‌های محلی');
      if (local.length) local.forEach(function (item) { addRow(item, false, localGroup); });
      else { var empty = document.createElement('p'); empty.className = 'backup-empty'; empty.textContent = 'هنوز بکاپ محلی ذخیره نشده است.'; localGroup.appendChild(empty); }
      var receivedGroup = addHeading('بکاپ‌های دریافت‌شده از سرور مبدأ');
      if (received.length) received.forEach(function (item) { addRow(item, true, receivedGroup); });
      else { var noReceived = document.createElement('p'); noReceived.className = 'backup-empty'; noReceived.textContent = 'هنوز بکاپی از سرور دیگری دریافت نشده است.'; receivedGroup.appendChild(noReceived); }
    }).catch(function () { $('backupVersions').textContent = 'فهرست نسخه‌های ذخیره‌شده دریافت نشد.'; });
  }
  $('backupReceiverKey').onclick = function () {
    var button = this; button.disabled = true;
    api('POST', '/api/admin/backup/receiver-key', {}).then(function (result) {
      $('backupReceiverKeyValue').className = 'msg ok';
      $('backupReceiverKeyValue').textContent = result.key + ' · ' + result.message;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(result.key).catch(function () {});
    }).catch(function (e) {
      $('backupReceiverKeyValue').className = 'msg err'; $('backupReceiverKeyValue').textContent = e.message;
    }).finally(function () { button.disabled = false; });
  };

  // ---------- بکاپ زمان‌بندی‌شده و انتقال ----------
  var backupStatusTimer = null, backupRemoteServers = [];
  function paintBackupRemoteServers() {
    var host = $('backupRemoteServers'); if (!host) return;
    host.innerHTML = '';
    if (!backupRemoteServers.length) { host.textContent = 'هنوز سروری ثبت نشده است.'; return; }
    backupRemoteServers.forEach(function (server, index) {
      var row = document.createElement('div'); row.className = 'backup-remote-row';
      var label = document.createElement('span');
      label.textContent = server.name + ' · ' + server.url + (server.keyConfigured || server.token ? ' · کلید ثبت شده' : ' · کلید ثبت نشده');
      var remove = document.createElement('button'); remove.type = 'button'; remove.className = 'btn danger sm'; remove.textContent = 'حذف';
      remove.onclick = function () { backupRemoteServers.splice(index, 1); paintBackupRemoteServers(); };
      row.appendChild(label); row.appendChild(remove); host.appendChild(row);
    });
  }
  $('backupRemoteAdd').onclick = function () {
    var name = $('backupRemoteName').value.trim(), url = $('backupRemoteUrl').value.trim(), token = $('backupRemoteToken').value.trim();
    if (!name || !url || token.length < 24) { $('backupAutoMsg').className = 'msg err'; $('backupAutoMsg').textContent = 'نام، دامنه HTTPS و کلید دریافت معتبر مقصد را وارد کن.'; return; }
    if (!/^https:\/\//i.test(url)) { $('backupAutoMsg').className = 'msg err'; $('backupAutoMsg').textContent = 'آدرس مقصد باید HTTPS باشد.'; return; }
    backupRemoteServers.push({ id: name, name: name, url: url, token: token,
      content: { code: $('backupRemoteCode').checked, data: $('backupRemoteData').checked, uploads: $('backupRemoteUploads').checked } });
    $('backupRemoteName').value = ''; $('backupRemoteUrl').value = ''; $('backupRemoteToken').value = '';
    paintBackupRemoteServers();
  };
  function paintBackupStatus(st) {
    if (!st) return;
    var names = { idle: 'آماده', running: 'در حال اجرا', success: 'موفق', error: 'ناموفق' };
    var line = (names[st.state] || st.state || 'نامشخص') + ' · ' + (st.message || '');
    if (st.state === 'running' && st.backupTotalBytes > 0) line += ' · ' + nf.format(Number(st.backupPercent) || 0) + '٪ · ' + fmt(Number(st.backupBytes) || 0) + ' از ' + fmt(Number(st.backupTotalBytes) || 0);
    if (st.nextRunAt) line += ' · اجرای بعدی: ' + new Date(st.nextRunAt).toLocaleString();
    $('backupAutoStatus').textContent = line;
    $('backupAutoProgress').style.width = Math.max(0, Math.min(100, Number(st.progress) || 0)) + '%';
  }
  function pollBackupStatus() {
    if (!me || me.role !== 'manager' || !$('backupPanel') || $('backupPanel').hidden) return;
    api('GET', '/api/admin/backup/automation/status').then(paintBackupStatus).catch(function () {});
  }
  function loadBackupAutomation(skipListRefresh) {
    api('GET', '/api/admin/backup/automation').then(function (c) {
      $('backupAutoEnabled').checked = !!c.enabled;
      $('backupHour').value = Number.isInteger(c.hour) ? c.hour : 3;
      $('backupMinute').value = Number.isInteger(c.minute) ? c.minute : 0;
      $('backupSecond').value = Number.isInteger(c.second) ? c.second : 0;
      $('backupLocalEnabled').checked = c.localEnabled !== false;
      var site = c.siteContent || { code: true, data: true, uploads: true };
      var telegram = c.telegramContent || { code: true, data: true, uploads: true };
      $('backupSiteCode').checked = site.code !== false;
      $('backupSiteData').checked = site.data !== false;
      $('backupSiteUploads').checked = site.uploads !== false;
      $('backupTelegramCode').checked = telegram.code !== false;
      $('backupTelegramData').checked = telegram.data !== false;
      $('backupTelegramUploads').checked = telegram.uploads !== false;
      $('backupTelegramEnabled').checked = !!c.telegramEnabled;
      backupRemoteServers = (c.remoteServers || []).map(function (server) { return Object.assign({}, server); });
      paintBackupRemoteServers();
      $('backupTelegramToken').placeholder = c.telegramConfigured ? 'توکن ثبت شده است؛ برای حفظ آن خالی بگذار' : 'توکن ربات تلگرام';
      $('backupRemoteToken').placeholder = c.remoteConfigured ? 'کلید ثبت شده است؛ برای حفظ آن خالی بگذار' : 'کلید مشترک حداقل ۲۴ کاراکتر';
      if (!skipListRefresh) $('backupAutoMsg').textContent = '';
      pollBackupStatus(); if (!skipListRefresh) loadBackupVersions();
      if (!backupStatusTimer) backupStatusTimer = setInterval(pollBackupStatus, 1500);
    }).catch(function (e) { $('backupAutoMsg').className = 'msg err'; $('backupAutoMsg').textContent = e.message; saveToast('ذخیره تنظیمات بکاپ انجام نشد: ' + e.message, false); });
  }
  $('backupAutoSave').onclick = function () {
    var body = { enabled: $('backupAutoEnabled').checked,
      hour: Number($('backupHour').value), minute: Number($('backupMinute').value), second: Number($('backupSecond').value),
      localEnabled: $('backupLocalEnabled').checked,
      siteContent: { code: $('backupSiteCode').checked, data: $('backupSiteData').checked, uploads: $('backupSiteUploads').checked },
      telegramContent: { code: $('backupTelegramCode').checked, data: $('backupTelegramData').checked, uploads: $('backupTelegramUploads').checked },
      remoteServers: backupRemoteServers.map(function (server) { return { id: server.id, name: server.name, url: server.url, token: server.token || '', content: server.content || { code: true, data: true, uploads: true } }; }) };
    var tg = $('backupTelegramToken').value.trim(), chat = $('backupTelegramChatId').value.trim();
    if (tg) body.telegramToken = tg; if (chat) body.telegramChatId = chat;
    var b = $('backupAutoSave'); b.disabled = true;
    api('PUT', '/api/admin/backup/automation', body).then(function () {
      $('backupTelegramToken').value = ''; $('backupTelegramChatId').value = ''; backupRemoteServers.forEach(function (server) { delete server.token; });
      $('backupAutoMsg').className = 'msg ok'; $('backupAutoMsg').textContent = 'تنظیمات بکاپ ذخیره شد.'; saveToast('تنظیمات بکاپ با موفقیت ذخیره شد؛ هیچ بکاپی اجرا نشد.', true); loadBackupAutomation(true);
    }).catch(function (e) { $('backupAutoMsg').className = 'msg err'; $('backupAutoMsg').textContent = e.message; })
      .finally(function () { b.disabled = false; });
  };
  $('backupAutoRun').onclick = function () {
    var b = $('backupAutoRun'); b.disabled = true;
    api('POST', '/api/admin/backup/automation/run', {}).then(function () {
      $('backupAutoMsg').className = 'msg'; $('backupAutoMsg').textContent = 'عملیات بکاپ شروع شد؛ وضعیت و پیشرفت به‌صورت زنده به‌روزرسانی می‌شود.'; pollBackupStatus();
    }).catch(function (e) { $('backupAutoMsg').className = 'msg err'; $('backupAutoMsg').textContent = e.message; })
      .finally(function () { b.disabled = false; });
  };

  // ---------- مدیریت آپلودها: همزمان، قابل توقف/ادامه، و ادامه‌ی خودکار بعد از قطع اتصال ----------
  var uploads = [], creating = false, maxBytes = 0, paintT = null, wl = null, wlBusy = false;
  var MAX_PARALLEL = 3, MIN_CHUNK = 256 * 1024;
  var STATE_TEXT = { queued: 'در صف', uploading: 'در حال آپلود', waiting: 'منتظر اتصال', paused: 'متوقف شده', finishing: 'در حال بررسی و انتشار' };

  function msg(text, ok) { var m = $('umsg'); m.className = 'msg ' + (ok ? 'ok' : 'err'); m.textContent = text; }
  function fmtEta(s) {
    if (!isFinite(s) || s < 0) return '';
    s = Math.round(s);
    if (s < 60) return nf.format(Math.max(1, s)) + ' ثانیه';
    if (s < 3600) return nf.format(Math.round(s / 60)) + ' دقیقه';
    var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
    if (m === 60) { h++; m = 0; }
    return nf.format(h) + ' ساعت' + (m ? ' و ' + nf.format(m) + ' دقیقه' : '');
  }
  function iso(t) { return '\u2066' + t + '\u2069'; } // جلوگیری از به‌هم‌ریختن اعداد انگلیسی در متن راست‌به‌چپ
  function busyState(st) { return st === 'queued' || st === 'uploading' || st === 'waiting' || st === 'finishing'; }

  // --- کارت زنده‌ی هر آپلود ---
  function buildCard(u) {
    var c = el('div', 'active'), top = el('div', 'rowb'), bar = el('div', 'prog'), acts = el('div', 'acts wrap2 mt');
    u.nName = el('strong', ''); u.nPct = el('span', 'pct', '۰٪');
    top.appendChild(u.nName); top.appendChild(u.nPct);
    u.nBar = document.createElement('i'); bar.appendChild(u.nBar);
    u.nInfo = el('div', 'meta');
    u.bPause = el('button', 'btn sec sm', '⏸ توقف');
    u.bResume = el('button', 'btn sm', '▶ ادامه');
    u.bRetry = el('button', 'btn sec sm', '↻ تلاش مجدد همین الان');
    u.bCancel = el('button', 'btn danger sm', '✖ لغو کامل');
    [u.bPause, u.bResume, u.bRetry, u.bCancel].forEach(function (b) { b.type = 'button'; acts.appendChild(b); });
    u.bPause.onclick = function () { pause(u); };
    u.bResume.onclick = function () { resume(u); };
    u.bRetry.onclick = function () { if (u.wake) u.wake(); };
    u.bCancel.onclick = function () { cancelUpload(u); };
    c.appendChild(top); c.appendChild(bar); c.appendChild(u.nInfo); c.appendChild(acts);
    u.card = c; $('queue').appendChild(c);
  }
  function infoText(u) {
    var done = Math.min(u.done, u.total);
    var info = iso(fmt(done)) + ' از ' + iso(fmt(u.total));
    if (u.state === 'uploading' && u.speed > 0) {
      info += ' · ' + iso(fmt(u.speed) + '/s');
      var eta = fmtEta((u.total - done) / u.speed); if (eta) info += ' · ' + eta + ' مانده';
    }
    info += ' · ' + (STATE_TEXT[u.state] || '');
    if (u.t0) { var sec = Math.round((Date.now() - u.t0) / 1000); info += ' · زمان: ' + nf.format(Math.floor(sec / 60)) + ':' + (sec % 60 < 10 ? '۰' : '') + nf.format(sec % 60); }
    if (u.note) info += ' · ' + u.note;
    return info;
  }
  function paintCard(u) {
    var done = Math.min(u.done, u.total), p = u.total ? Math.floor(done / u.total * 100) : 0;
    u.nName.textContent = (u.replace ? 'جایگزینی: ' : '') + u.name + ' — ' + u.filename;
    u.nPct.textContent = nf.format(p) + '٪';
    u.nBar.style.width = p + '%';
    var left = u.state === 'uploading' && u.speed > 0 ? fmtEta((u.total - done) / u.speed) : '';
    var sec = u.t0 ? Math.round((Date.now() - u.t0) / 1000) : 0;
    cells(u.nInfo, [['ارسال‌شده', fmt(done)], ['کل حجم', fmt(u.total)], ['سرعت', u.state === 'uploading' && u.speed > 0 ? fmt(u.speed) + '/s' : '—'],
      ['باقی‌مانده', left || '—'], ['زمان گذشته', nf.format(Math.floor(sec / 60)) + ':' + (sec % 60 < 10 ? '۰' : '') + nf.format(sec % 60)]],
      (STATE_TEXT[u.state] || '') + (u.note ? ' · ' + u.note : ''));
    u.card.className = 'active is-' + u.state + (u.err ? ' is-error' : '');
    u.bPause.hidden = !(u.state === 'queued' || u.state === 'uploading' || u.state === 'waiting');
    u.bResume.hidden = u.state !== 'paused';
    u.bRetry.hidden = u.state !== 'waiting';
    u.bCancel.hidden = u.state === 'finishing';
  }
  function touch(u) { u.dirty = true; if (!paintT) paintT = setTimeout(flush, 100); }
  function flush() { paintT = null; uploads.forEach(function (u) { if (u.dirty) { u.dirty = false; paintCard(u); } }); summary(); }
  // هر مقدار در خانه‌ی خودش؛ status خط وضعیت زیر خانه‌هاست
  function cells(box, list, status) {
    box.textContent = ''; box.className = 'lx-info';
    list.forEach(function (p) {
      var c = el('div', 'lx-cell'), v = el('b', '', p[1]); v.dir = 'auto';
      c.appendChild(el('span', '', p[0])); c.appendChild(v); box.appendChild(c);
    });
    if (status) box.appendChild(el('div', 'lx-status', status));
  }
  // خلاصه‌ی زنده‌ی همه‌ی آپلودها
  function summary() {
    var box = $('upSum'), done = 0, total = 0, speed = 0, active = 0;
    uploads.forEach(function (u) { done += Math.min(u.done, u.total); total += u.total; if (u.state === 'uploading') { speed += u.speed; active++; } });
    box.hidden = !uploads.length;
    if (!uploads.length) return;
    cells(box, [['فایل‌ها', nf.format(uploads.length)], ['پیشرفت کل', nf.format(total ? Math.floor(done / total * 100) : 0) + '٪'], ['سرعت کل', active && speed > 0 ? fmt(speed) + '/s' : '—']]);
    box.classList.add('up-sum');
  }
  // زمان و خلاصه حتی وقتی تکه‌ای در راه است هر ثانیه تازه می‌شوند
  setInterval(function () { uploads.forEach(function (u) { if (u.state === 'uploading') touch(u); }); }, 1000);
  // با انتخاب فایل، مشخصاتش نشان داده می‌شود و اگر نام خالی باشد پر می‌شود
  $('apk').addEventListener('change', function () {
    var f = this.files[0], note = $('pickInfo');
    note.textContent = f ? '📦 ' + f.name + ' · ' + iso(fmt(f.size)) : '';
    if (f && !$('n').value.trim()) $('n').value = f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').slice(0, 80);
  });
  function setState(u, st, note) { u.state = st; u.note = note || ''; touch(u); wakeSync(); }

  // جلوگیری از خوابیدن صفحه‌ی گوشی در حین آپلود (اگر مرورگر پشتیبانی کند)
  function wakeSync() {
    if (!('wakeLock' in navigator)) return;
    var need = uploads.some(function (u) { return u.state === 'uploading' || u.state === 'waiting' || u.state === 'queued'; });
    if (need && !wl && !wlBusy && document.visibilityState === 'visible') {
      wlBusy = true;
      navigator.wakeLock.request('screen').then(function (l) { wl = l; l.addEventListener('release', function () { wl = null; }); }).catch(function () {}).then(function () { wlBusy = false; });
    } else if (!need && wl) { var l = wl; wl = null; l.release().catch(function () {}); }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') wakeSync(); });

  // --- سرعت (میانگین ۶ ثانیه‌ی اخیر) ---
  function sample(u, done) {
    var now = Date.now(); u.samples.push([now, done]);
    while (u.samples.length > 2 && now - u.samples[0][0] > 6000) u.samples.shift();
    var a = u.samples[0], b = u.samples[u.samples.length - 1], dt = (b[0] - a[0]) / 1000;
    if (dt >= 1) u.speed = Math.max(0, (b[1] - a[1]) / dt);
  }

  // --- ارسال یک تکه ---
  function sendChunk(u, id, blob, offset) {
    return new Promise(function (resolve) {
      var x = new XMLHttpRequest(); u.xhr = x;
      x.open('PUT', '/api/admin/uploads/' + encodeURIComponent(u.sid) + '/chunk?offset=' + offset);
      x.setRequestHeader('Content-Type', 'application/octet-stream');
      x.timeout = 120000;
      x.upload.onprogress = function (e) {
        if (u.runId !== id || u.xhr !== x) return;
        u.done = offset + Math.min(e.loaded, blob.size); sample(u, u.done); touch(u);
      };
      x.onload = function () { var j = {}; try { j = JSON.parse(x.responseText); } catch (_) {} resolve({ status: x.status, json: j }); };
      x.onerror = function () { resolve({ status: 0 }); };
      x.ontimeout = function () { resolve({ status: 0 }); };
      x.onabort = function () { resolve({ status: -1 }); };
      x.send(blob);
    });
  }

  // --- توقف‌های کنترل‌شده ---
  function halt(u) { u.runId++; if (u.xhr) { try { u.xhr.abort(); } catch (_) {} } if (u.wake) u.wake(); }
  function stopWith(u, text) { halt(u); u.err = true; setState(u, 'paused', text); schedule(); }
  function authPause(u) { halt(u); u.authPaused = true; if (me) show(false); setState(u, 'paused', 'نشست منقضی شد؛ دوباره وارد شوید تا خودکار ادامه پیدا کند'); schedule(); }
  function removeUpload(u) {
    halt(u);
    var i = uploads.indexOf(u); if (i > -1) uploads.splice(i, 1);
    if (u.card && u.card.parentNode) u.card.parentNode.removeChild(u.card);
    wakeSync(); schedule();
  }
  function dropped(u, text) { removeUpload(u); msg(text, false); loadPending(); }
  function completed(u) { var n = u.name, rp = u.replace; u.finished = true; removeUpload(u); msg('✅ «' + n + (rp ? '» با موفقیت جایگزین شد.' : '» با موفقیت منتشر شد.'), true); loadApps(); loadPending(); }

  // انتظار قبل از تلاش دوباره؛ با برگشتن اینترنت (رویداد online) یا دکمه‌ی «تلاش مجدد» فوراً ادامه می‌دهد
  function retryWait(u, id, why) {
    return new Promise(function (resolve) {
      if (u.runId !== id) return resolve(false);
      u.fails++;
      if (u.fails > 40 && navigator.onLine !== false) { stopWith(u, why + '؛ بعد از چند بار تلاش وصل نشد. «ادامه» را بزنید.'); return resolve(false); }
      var left = Math.min(30, Math.round(2 * Math.pow(1.5, Math.min(u.fails, 8))));
      u.samples = []; u.speed = 0; setState(u, 'waiting', why);
      var finished = false;
      function end() {
        if (finished) return; finished = true;
        clearTimeout(u.timer); u.timer = null; u.wake = null;
        if (u.runId === id && u.state === 'waiting') { setState(u, 'uploading', ''); resolve(true); } else resolve(false);
      }
      u.wake = end;
      (function tick() {
        if (finished) return;
        if (u.runId !== id || u.state !== 'waiting' || left <= 0) return end();
        u.note = (navigator.onLine === false ? 'اینترنت قطع است' : why) + ' — تلاش بعدی تا ' + nf.format(left) + ' ثانیه';
        touch(u); left--; u.timer = setTimeout(tick, 1000);
      })();
    });
  }

  // دریافت میزان واقعی دریافت‌شده از سرور
  async function syncOffset(u, id) {
    while (u.runId === id) {
      try {
        var s = await api('GET', '/api/admin/uploads/' + encodeURIComponent(u.sid));
        if (u.runId !== id) return false;
        u.offset = s.received; u.done = s.received; return true;
      } catch (e) {
        if (u.runId !== id) return false;
        if (e.status === 401) { authPause(u); return false; }
        if (e.status === 404) { dropped(u, 'این آپلود روی سرور پیدا نشد (لغو یا پاک شده است).'); return false; }
        if (e.status && e.status < 500 && e.status !== 429) { stopWith(u, e.message); return false; }
        if (!(await retryWait(u, id, 'اتصال برقرار نیست'))) return false;
      }
    }
    return false;
  }

  async function isPublished(sid) {
    try { var r = await fetch('/api/apps', { credentials: 'same-origin' }); if (!r.ok) return false; var l = await r.json(); return Array.isArray(l) && l.some(function (a) { return a.id === sid; }); }
    catch (_) { return false; }
  }

  async function finishUpload(u, id) {
    setState(u, 'finishing', '');
    for (var i = 0; i < 120 && u.runId === id; i++) {
      try { await api('POST', '/api/admin/uploads/' + encodeURIComponent(u.sid) + '/finish'); if (u.runId === id) completed(u); return; }
      catch (e) {
        if (u.runId !== id) return;
        if (e.status === 401) return authPause(u);
        if (e.status === 404) { if (await isPublished(u.sid)) return completed(u); return dropped(u, 'آپلود روی سرور پیدا نشد.'); }
        if (!e.status || e.status === 409 || e.status === 502 || e.status === 503 || e.status === 504) {
          await sleep(3000); if (u.runId !== id) return;
          if (await isPublished(u.sid)) return completed(u);
          continue;
        }
        var exists = true; try { await api('GET', '/api/admin/uploads/' + encodeURIComponent(u.sid)); } catch (_) { exists = false; }
        if (u.runId !== id) return;
        if (!exists) return dropped(u, e.message);
        return stopWith(u, e.message);
      }
    }
    if (u.runId === id) stopWith(u, 'انتشار فایل بیش از حد طول کشید؛ بعداً «ادامه» را بزنید.');
  }

  async function run(u) {
    var id = ++u.runId;
    u.t0 = u.t0 || Date.now();
    u.fails = 0; u.hard = 0; u.c409 = 0; u.samples = []; u.speed = 0; u.err = false;
    setState(u, 'uploading', '');
    var live = function () { return u.runId === id; };
    if (!(await syncOffset(u, id))) return;
    while (live() && u.offset < u.total) {
      var size = Math.min(u.chunk, u.total - u.offset);
      var r = await sendChunk(u, id, u.file.slice(u.offset, u.offset + size), u.offset);
      if (!live()) return;
      var j = r.json || {};
      if (r.status === 200 && Number.isInteger(j.offset)) {
        u.offset = j.offset; u.done = u.offset; sample(u, u.done);
        u.fails = 0; u.hard = 0; u.c409 = 0; u.chunk = Math.min(u.chunkCap, u.chunk * 2); touch(u); continue;
      }
      if (r.status === 401) return authPause(u);
      if (r.status === 409) {
        if (++u.c409 > 40) return stopWith(u, 'همگام‌سازی با سرور ناموفق بود. «ادامه» را بزنید.');
        await sleep(j.error === 'busy' ? 800 : 150); if (!live()) return;
        if (!(await syncOffset(u, id))) return;
        continue;
      }
      if (r.status === 413 && u.chunk > MIN_CHUNK) { u.chunk = Math.max(MIN_CHUNK, Math.floor(u.chunk / 2)); u.chunkCap = u.chunk; continue; }
      if (r.status === 0 || r.status === 408 || r.status === 429 || r.status >= 500) {
        u.chunk = Math.max(MIN_CHUNK, Math.floor(u.chunk / 2));
        if (r.status >= 500 && r.status !== 502 && r.status !== 503 && r.status !== 504 && ++u.hard > 5) return stopWith(u, j.error || 'خطای سرور');
        if (!(await retryWait(u, id, r.status === 0 ? 'اتصال قطع شد' : 'خطای سرور (' + nf.format(r.status) + ')'))) return;
        continue;
      }
      if (r.status === 404) return dropped(u, j.error || 'آپلود روی سرور پیدا نشد.');
      return stopWith(u, j.error || ('خطا (' + nf.format(r.status) + ')'));
    }
    if (!live()) return;
    await finishUpload(u, id);
  }

  function schedule() {
    var running = uploads.filter(function (u) { return u.state === 'uploading' || u.state === 'waiting'; }).length;
    uploads.slice().forEach(function (u) {
      if (u.state === 'queued' && running < MAX_PARALLEL) {
        running++;
        run(u).catch(function (e) { stopWith(u, (e && e.message) || 'خطای غیرمنتظره'); });
      }
    });
    wakeSync();
  }

  function pause(u) {
    if (!(u.state === 'queued' || u.state === 'uploading' || u.state === 'waiting')) return;
    halt(u); u.err = false; setState(u, 'paused', ''); schedule();
  }
  function resume(u) {
    if (u.state !== 'paused') return;
    u.authPaused = false; u.err = false; setState(u, 'queued', ''); schedule();
  }
  async function cancelUpload(u) {
    if (u.state === 'finishing' || !confirm('آپلود «' + u.name + '» کاملاً لغو و فایل نیمه‌کاره حذف شود؟')) return;
    var sid = u.sid; removeUpload(u);
    try { await api('DELETE', '/api/admin/uploads/' + encodeURIComponent(sid)); } catch (_) {}
    msg('آپلود لغو شد.', true); loadPending();
  }
  function addUpload(o) {
    var u = { sid: o.sid, replace: !!o.replace, appId: o.appId || null, file: o.file, name: o.name, filename: o.filename, total: o.total, offset: o.offset || 0, done: o.offset || 0,
      state: 'paused', note: '', runId: 0, fails: 0, hard: 0, c409: 0, chunk: CHUNK, chunkCap: CHUNK, samples: [], speed: 0,
      xhr: null, timer: null, wake: null, err: false, authPaused: false, dirty: true };
    uploads.push(u); buildCard(u); touch(u); return u;
  }
  function resumeAuthPaused() { uploads.slice().forEach(function (u) { if (u.authPaused && u.state === 'paused') resume(u); }); }
  function dropAllLocal() { uploads.slice().forEach(removeUpload); }

  window.addEventListener('online', function () { uploads.forEach(function (u) { if (u.wake) u.wake(); }); });
  window.addEventListener('beforeunload', function (e) {
    if (uploads.some(function (u) { return busyState(u.state); })) { e.preventDefault(); e.returnValue = ''; }
  });

  $('start').onclick = async function () {
    if (creating) return;
    msg('', false);
    $('pickInfo').textContent = '';
    var f = $('apk').files[0], ic = $('icon').files[0], name = $('n').value.trim(), ver = $('v').value.trim();
    if (!name) return msg('نام را وارد کنید.', false);
    if (!f) return msg('فایل را انتخاب کنید.', false);
    if (!f.size) return msg('این فایل خالی است.', false);
    if (maxBytes && f.size > maxBytes) return msg('حجم فایل بیشتر از حد مجاز (' + fmt(maxBytes) + ') است.', false);
    var fx = (f.name.split('.').pop() || '').toLowerCase();
    if (!fx || f.name.indexOf('.') < 0) return msg('فایل باید پسوند داشته باشد (مثلاً .zip).', false);
    if (allowed && allowed.indexOf(fx) < 0) return msg('این نوع فایل مجاز نیست. مجاز: ' + allowed.join(', '), false);
    if (can('password') && $('pw').value && $('pw').value.length < 4) return msg('رمز دانلود باید حداقل ۴ کاراکتر باشد.', false);
    if (ic && ic.size > 2 * 1024 * 1024) return msg('آیکون باید حداکثر ۲ مگابایت باشد.', false);
    creating = true; $('start').disabled = true;
    try {
      var githubRepo = $('newGithubRepo').value.trim(), githubPattern = $('newGithubPattern').value.trim();
      var githubSource = githubRepo ? { repo: githubRepo, assetPattern: githubPattern, channel: $('newGithubChannel').value, autoUpdate: $('newGithubAuto').checked } : null;
      var s = await api('POST', '/api/admin/uploads', { name: name, version: ver, desc: $('d').value, filename: f.name, total: f.size, password: can('password') ? $('pw').value : '', githubSource: githubSource });
      if (ic) {
        var r;
        try { r = await window.liveFetch('/api/admin/uploads/' + s.id + '/icon', { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: ic, credentials: 'same-origin' }); }
        catch (e) { await api('DELETE', '/api/admin/uploads/' + s.id).catch(function () {}); throw e; }
        if (!r.ok) { var j = await r.json().catch(function () { return {}; }); await api('DELETE', '/api/admin/uploads/' + s.id).catch(function () {}); throw new Error(j.error || 'خطا در آیکون'); }
      }
      // کادر رمز خالی می‌شود؛ رمز را نشان می‌دهیم تا گم نشود
      var usedPw = can('password') ? $('pw').value : '';
      $('pwNote').className = 'msg ok'; $('pwNote').textContent = usedPw ? 'رمز «' + name + '»: \u2068' + usedPw + '\u2069 — همین حالا یادداشتش کن.' : '';
      var u = addUpload({ sid: s.id, file: f, name: name, filename: f.name, total: f.size });
      ['n', 'v', 'd', 'pw', 'apk', 'icon', 'newGithubRepo', 'newGithubPattern', 'newGithubExt'].forEach(function (k) { $(k).value = ''; });
      $('newGithubAuto').checked = true;
      $('newGithubChannel').value = 'stable';
      resume(u); loadPending();
    } catch (e) { msg(e instanceof TypeError ? 'اتصال به سرور برقرار نشد.' : e.message, false); }
    finally { creating = false; $('start').disabled = false; }
  };

  function renderGithubJobProgress(panelId, state) {
    var panel = $(panelId);
    if (!panel || !state) return;
    panel.hidden = false;
    panel.classList.toggle('is-failed', state.state === 'failed');
    panel.classList.toggle('is-complete', state.state === 'completed');
    var pct = Math.max(0, Math.min(100, Number(state.progress) || 0));
    panel.querySelector('.github-live-percent').textContent = nf.format(pct) + '٪';
    panel.querySelector('.github-live-track i').style.width = pct + '%';
    panel.querySelector('.github-live-message').textContent = state.message || 'در حال پردازش…';
    var meta = [];
    if (state.assetName) meta.push(state.assetName);
    if (state.total > 0) meta.push(fmt(state.downloaded || 0) + ' از ' + fmt(state.total));
    if (state.version) meta.push('نسخه ' + state.version);
    panel.querySelector('.github-live-meta').textContent = meta.join(' · ');
    var order = ['checking', 'downloading', 'verifying', 'installing', 'publishing', 'complete'];
    var active = order.indexOf(state.phase);
    panel.querySelectorAll('.github-live-steps li').forEach(function (item) {
      var index = order.indexOf(item.getAttribute('data-phase'));
      item.classList.toggle('is-done', state.state === 'completed' || (active >= 0 && index >= 0 && index < active));
      item.classList.toggle('is-current', state.state === 'running' && item.getAttribute('data-phase') === state.phase);
      item.classList.toggle('is-error', state.state === 'failed' && item.getAttribute('data-phase') === state.phase);
    });
  }
  async function waitForGithubJob(endpoint, jobId, panelId) {
    var state, failures = 0;
    while (true) {
      try {
        state = await api('GET', endpoint + '/' + encodeURIComponent(jobId));
        failures = 0;
        renderGithubJobProgress(panelId, state);
        if (state.state === 'completed' || state.state === 'failed') return state;
      } catch (error) {
        failures++;
        if (failures >= 8) throw error;
        var panel = $(panelId);
        if (panel) panel.querySelector('.github-live-message').textContent = 'ارتباط موقتاً قطع شد؛ تلاش مجدد برای دریافت وضعیت…';
      }
      await new Promise(function (resolve) { setTimeout(resolve, 800); });
    }
  }

  // Publish a new app from GitHub with durable server-side live progress.
  var creatingGithubApp = false;
  $('newGithubPublish').onclick = async function () {
    if (creatingGithubApp) return;
    var name = $('n').value.trim(), repo = $('newGithubRepo').value.trim();
    var extension = $('newGithubExt').value.trim().replace(/^\./, '').toLowerCase();
    var pattern = $('newGithubPattern').value.trim();
    if (!name) return msg('نام برنامه را وارد کنید.', false);
    if (!repo) return msg('آدرس مخزن GitHub را وارد کنید.', false);
    if (!extension || !/^[a-z0-9]{1,15}$/.test(extension)) return msg('پسوند فایل را مانند apk یا exe وارد کنید.', false);
    if (can('password') && $('pw').value && $('pw').value.length < 4) return msg('رمز دانلود باید حداقل ۴ کاراکتر باشد.', false);
    creatingGithubApp = true;
    var button = $('newGithubPublish');
    button.disabled = true;
    $('newGithubPublishStatus').className = 'msg';
    $('newGithubPublishStatus').textContent = 'درخواست ثبت شد؛ عملیات روی سرور آغاز می‌شود…';
    $('newGithubProgress').hidden = false;
    renderGithubJobProgress('newGithubProgress', { state: 'queued', phase: 'queued', progress: 0, message: 'در انتظار شروع عملیات روی سرور…' });
    try {
      var job = await api('POST', '/api/admin/apps/from-github/jobs', {
        name: name, desc: $('d').value, repo: repo, assetPattern: pattern,
        extension: extension, channel: $('newGithubChannel').value,
        autoUpdate: $('newGithubAuto').checked, password: can('password') ? $('pw').value : ''
      });
      var result = await waitForGithubJob('/api/admin/github/import-jobs', job.id, 'newGithubProgress');
      if (result.state === 'failed') throw new Error(result.message || 'دریافت و انتشار از GitHub ناموفق بود.');
      $('newGithubPublishStatus').className = 'msg ok';
      $('newGithubPublishStatus').textContent = 'برنامه «' + result.name + '» با نسخه ' + result.version + ' از GitHub دریافت و منتشر شد.';
      ['n', 'v', 'd', 'pw', 'newGithubRepo', 'newGithubPattern', 'newGithubExt'].forEach(function (id) { $(id).value = ''; });
      $('newGithubAuto').checked = true; $('newGithubChannel').value = 'stable';
      $('pwNote').textContent = '';
      await loadApps();
    } catch (error) {
      $('newGithubPublishStatus').className = 'msg err';
      $('newGithubPublishStatus').textContent = error.message || 'دریافت و انتشار از GitHub ناموفق بود.';
    } finally {
      creatingGithubApp = false;
      button.disabled = false;
    }
  };

  // انتشار فایل جدید از لینک مستقیم HTTPS؛ فایل از سرور دریافت می‌شود
  var creatingRemoteApp = false;
  $('newDirectPublish').onclick = async function () {
    if (creatingRemoteApp) return;
    var name = $('n').value.trim(), url = $('newDirectUrl').value.trim();
    var version = $('v').value.trim(), extension = $('newDirectExt').value.trim().replace(/^\./, '').toLowerCase();
    if (!name) return msg('نام برنامه را وارد کنید.', false);
    if (!version) return msg('نسخه برنامه را وارد کنید.', false);
    if (!extension) return msg('پسوند فایل را وارد کنید.', false);
    if (!url) return msg('لینک مستقیم دانلود را وارد کنید.', false);
    creatingRemoteApp = true; $('newDirectPublish').disabled = true;
    $('newDirectStatus').className = 'msg'; $('newDirectStatus').textContent = 'سرور در حال دریافت و اعتبارسنجی فایل است…';
    try {
      var result = await api('POST', '/api/admin/apps/from-url', {
        name: name, version: version, desc: $('d').value, extension: extension,
        url: url, sha256: $('newDirectSha256').value.trim(), password: can('password') ? $('pw').value : ''
      });
      $('newDirectStatus').className = 'msg ok';
      $('newDirectStatus').textContent = 'برنامه «' + result.name + '» با نسخه ' + result.version + ' دریافت و منتشر شد.';
      ['n', 'v', 'd', 'pw', 'newDirectUrl', 'newDirectExt', 'newDirectSha256'].forEach(function (id) { $(id).value = ''; });
      await loadApps();
    } catch (error) {
      $('newDirectStatus').className = 'msg err'; $('newDirectStatus').textContent = error.message || 'دریافت از لینک مستقیم ناموفق بود.';
    } finally { creatingRemoteApp = false; $('newDirectPublish').disabled = false; }
  };

  function loadPending() {
    if (!can('upload')) return;
    api('GET', '/api/admin/uploads').then(function (list) {
      list = list.filter(function (s) { return !uploads.some(function (u) { return u.sid === s.id; }); });
      $('pendPanel').hidden = !list.length;
      var box = $('pend'); box.textContent = '';
      list.forEach(function (s) {
        var r = el('div', 'row'), g = el('div', 'grow');
        g.appendChild(el('strong', '', (s.replace ? '🔄 جایگزینی: ' : '') + (s.name + ' ' + (s.version || '')).trim()));
        var p = Math.floor(s.received / s.total * 100);
        g.appendChild(el('div', 'meta', s.filename + ' · ' + nf.format(p) + '٪ (' + iso(fmt(s.received)) + ' از ' + iso(fmt(s.total)) + ')' + (me && me.role === 'manager' ? ' · توسط ' + s.owner : '')));
        var acts = el('div', 'acts');
        var go = el('button', 'btn sm', '▶ ادامه (انتخاب همان فایل)');
        go.onclick = function () { resumeTarget = s; $('resumeFile').value = ''; $('resumeFile').click(); };
        var del = el('button', 'btn danger sm', 'لغو');
        del.onclick = function () { if (confirm('این آپلود نیمه‌تمام حذف شود؟')) api('DELETE', '/api/admin/uploads/' + s.id).then(loadPending).catch(function (e) { alert(e.message); }); };
        acts.appendChild(go); acts.appendChild(del);
        r.appendChild(g); r.appendChild(acts); box.appendChild(r);
      });
    }).catch(function () {});
  }
  $('resumeFile').onchange = function () {
    var f = this.files[0], s = resumeTarget; if (!f || !s) return;
    if (uploads.some(function (u) { return u.sid === s.id; })) return;
    if (f.size !== s.total) return alert('این فایل با فایل اصلی یکی نیست (حجم اصلی: ' + fmt(s.total) + '). همان فایل قبلی را انتخاب کنید.');
    if (f.name !== s.filename && !confirm('نام این فایل («' + f.name + '») با فایل اصلی («' + s.filename + '») فرق دارد. مطمئنی همان فایل است؟')) return;
    var u = addUpload({ sid: s.id, replace: s.replace, appId: s.replaceId || null, file: f, name: s.name, filename: s.filename, total: s.total, offset: s.received });
    resume(u); loadPending();
    if (s.replace && edApp && s.replaceId === edApp.id && $('ed').open) watchReplace(u);
  };

  // ---------- برنامه‌ها ----------
  // ---------- دیالوگ ویرایش + جایگزینی فایل ----------
  var replacing = false, edU = null, edWatch = null, edPicked = null, edPend = null, edSaving = false;

  function edMsgSet(text, ok) { var m = $('edMsg'); m.textContent = text || ''; m.hidden = !text; m.className = 'ed-msg' + (ok ? ' ok' : ''); }
  function pickError(f) {
    if (!f.size) return 'این فایل خالی است.';
    if (maxBytes && f.size > maxBytes) return 'حجم فایل بیشتر از حد مجاز (' + fmt(maxBytes) + ') است.';
    var fx = (f.name.split('.').pop() || '').toLowerCase();
    if (!fx || f.name.indexOf('.') < 0) return 'فایل باید پسوند داشته باشد (مثلاً .zip).';
    if (allowed && allowed.indexOf(fx) < 0) return 'این نوع فایل مجاز نیست. مجاز: ' + allowed.join(', ');
    return '';
  }
  function stopWatch() { if (edWatch) { clearInterval(edWatch); edWatch = null; } }

  // همه‌ی ظاهر دیالوگ از روی وضعیت (فایل انتخاب‌شده / آپلود در حال انجام / آپلود نیمه‌تمام) ساخته می‌شود
  function syncEd() {
    var u = edU, canPick = !u && !edPend && !replacing;
    $('edPick').hidden = !canPick;
    $('edPendBox').hidden = !(edPend && !u);
    $('edProg').hidden = !u;
    $('edDrop').hidden = !!edPicked;
    $('edNew').hidden = !edPicked;
    ['edName', 'edVer', 'edDesc'].forEach(function (id) { $(id).disabled = !!u || replacing || edSaving; });
    if (edPend && !u) {
      var pp = edPend.total ? Math.floor(edPend.received / edPend.total * 100) : 0;
      $('edPendInfo').textContent = iso(edPend.filename) + ' · ' + nf.format(pp) + '٪ (' + iso(fmt(edPend.received)) + ' از ' + iso(fmt(edPend.total)) + ')';
    }
    var label = 'ذخیره تغییرات', dis = false, busy = false, pct = 0;
    if (u) {
      var done = Math.min(u.done, u.total); pct = u.total ? Math.floor(done / u.total * 100) : 0;
      if (u.finished) { label = '✅ جایگزین شد'; dis = true; busy = true; pct = 100; }
      else if (u.state === 'paused') label = '▶ ادامه‌ی آپلود (' + nf.format(pct) + '٪)';
      else if (u.state === 'finishing') { label = 'در حال بررسی و انتشار…'; dis = true; busy = true; pct = 100; }
      else if (u.state === 'waiting') { label = 'منتظر اتصال… ' + nf.format(pct) + '٪'; dis = true; busy = true; }
      else if (u.state === 'queued') { label = 'در صف آپلود…'; dis = true; busy = true; }
      else { label = 'در حال آپلود… ' + nf.format(pct) + '٪'; dis = true; busy = true; }
      paintEdProg(u);
    } else if (replacing) { label = 'در حال آماده‌سازی…'; dis = true; busy = true; }
    else if (edSaving) { label = 'در حال ذخیره…'; dis = true; busy = true; }
    else if (edPicked) label = '⬆ آپلود و جایگزینی';
    $('edSaveT').textContent = label;
    $('edSave').disabled = dis;
    $('edSave').classList.toggle('is-busy', busy);
    $('edSave').classList.toggle('is-upload', !!edPicked && !u);
    $('edSave').style.setProperty('--p', busy ? pct + '%' : '0%');
  }
  function paintEdProg(u) {
    var done = Math.min(u.done, u.total), p = u.total ? Math.floor(done / u.total * 100) : 0;
    $('edPName').textContent = u.filename; $('edPct').textContent = nf.format(p) + '٪'; $('edBar').style.width = p + '%';
    $('edInfo').textContent = infoText(u);
    $('edProg').className = 'ed-prog is-' + u.state + (u.err ? ' is-error' : '');
    $('edPPause').hidden = !(u.state === 'queued' || u.state === 'uploading' || u.state === 'waiting');
    $('edPResume').hidden = u.state !== 'paused';
    $('edPCancel').hidden = u.state === 'finishing' || !!u.finished;
  }

  function openEd(a) {
    edApp = a; edPicked = null; edPend = null; replacing = false; edSaving = false; stopWatch(); edU = null;
    $('edTitle').textContent = 'ویرایش «' + a.name + '»';
    $('edName').value = a.name || ''; $('edVer').value = a.version || ''; $('edDesc').value = a.desc || '';
    $('edFile').value = ''; $('edIcon').value = ''; $('edWarn').hidden = true;
    $('edCur').textContent = 'فایل فعلی: ' + (a.ext || 'file').toUpperCase() + ' · ' + iso(fmt(a.size)) + ' · ' + nf.format(a.downloads || 0) + ' دانلود';
    $('edRemoteUrl').value = ''; $('edRemoteSha256').value = ''; $('edRemoteApply').disabled = false;
    $('edGithubRepo').value = '';
    $('edGithubPattern').value = '';
    $('edGithubAuto').checked = true;
    $('edGithubChannel').value = 'stable';
    $('edGithubStatus').textContent = 'در حال دریافت تنظیمات منبع…';
    $('edGithubCheck').disabled = !can('upload') || !can('edit');
    $('edGithubSave').disabled = !can('edit');
    $('edReplace').hidden = !can('upload');
    edMsgSet('');
    var live = uploads.filter(function (u) { return u.replace && u.appId === a.id && !u.finished; })[0];
    syncEd();
    $('ed').showModal();
    if (me && me.role === 'manager') api('GET', '/api/admin/apps/' + a.id + '/github/source').then(function (data) {
      if (edApp !== a || !$('ed').open) return;
      $('edGithubRepo').value = data.githubSource && data.githubSource.repo || '';
      $('edGithubPattern').value = data.githubSource && data.githubSource.assetPattern || '';
      $('edGithubAuto').checked = !data.githubSource || data.githubSource.autoUpdate !== false;
      $('edGithubChannel').value = data.githubSource && data.githubSource.channel === 'beta' ? 'beta' : 'stable';
      $('edGithubStatus').textContent = '';
    }).catch(function (error) { $('edGithubStatus').textContent = error.message; });
    if (live) watchReplace(live); else if (can('upload')) findPend(a);
  }
  // آیا برای این برنامه یک جایگزینی نیمه‌تمام (مثلاً بعد از رفرش صفحه) روی سرور مانده است؟
  async function findPend(a) {
    try {
      var list = await api('GET', '/api/admin/uploads');
      if (edApp !== a || !$('ed').open || edU) return;
      edPend = list.filter(function (s) { return s.replace && s.replaceId === a.id && !uploads.some(function (u) { return u.sid === s.id; }); })[0] || null;
      syncEd();
    } catch (_) {}
  }
  function closeEd() { $('ed').close(); }
  $('edCancel').onclick = closeEd; $('edX').onclick = closeEd;
  $('ed').addEventListener('close', function () {
    var u = edU; stopWatch();
    if (u && uploads.indexOf(u) > -1 && !u.finished) msg('آپلود جایگزینی در پس‌زمینه ادامه دارد؛ پیشرفتش را در «صف آپلود» بالای صفحه ببین.', true);
  });

  // انتخاب فایل (با کلیک یا کشیدن و رها کردن)
  function setPicked(f) {
    edPicked = null; edMsgSet(''); $('edWarn').hidden = true;
    if (f) {
      var er = pickError(f);
      if (er) { $('edFile').value = ''; edMsgSet(er); }
      else {
        edPicked = f;
        $('edNewName').textContent = f.name; $('edNewMeta').textContent = iso(fmt(f.size));
        var nx = (f.name.split('.').pop() || '').toLowerCase(), cx = edApp && (edApp.ext || '').toLowerCase();
        if (cx && nx !== cx) { $('edWarn').textContent = '⚠️ پسوند فایل جدید (.' + nx + ') با فایل فعلی (.' + cx + ') فرق دارد؛ نوع فایل در سایت هم تغییر می‌کند.'; $('edWarn').hidden = false; }
      }
    } else { $('edFile').value = ''; }
    syncEd();
  }
  $('edFile').addEventListener('change', function () { setPicked($('edFile').files[0] || null); });
  $('edClear').onclick = function () { setPicked(null); };
  (function () {
    var dz = $('edDrop'), dlg = $('ed');
    ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('drag'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('drag'); }); });
    // رها کردن فایل بیرون از کادر نباید مرورگر را به خود فایل ببرد
    ['dragover', 'drop'].forEach(function (ev) { dlg.addEventListener(ev, function (e) { e.preventDefault(); }); });
    dz.addEventListener('drop', function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f) return;
      try { var dt = new DataTransfer(); dt.items.add(f); $('edFile').files = dt.files; } catch (_) {}
      setPicked(f);
    });
  })();

  // دکمه‌ی اصلی: بسته به وضعیت یکی از این کارها را می‌کند
  $('edSave').onclick = function () {
    if (!edApp) return;
    if (edU) { if (edU.state === 'paused') resume(edU); return; }
    if (edPicked && can('upload')) return startReplace();
    saveMeta();
  };
  function saveMeta() {
    var name = $('edName').value.trim();
    if (!name) { edMsgSet('نام الزامی است.'); $('edName').focus(); return; }
    edMsgSet(''); edSaving = true; syncEd();
    var app = edApp;
    api('PUT', '/api/admin/apps/' + app.id, { name: name, version: $('edVer').value.trim(), desc: $('edDesc').value })
      .then(function () { edSaving = false; saveToast('اطلاعات فایل با موفقیت ذخیره شد.', true); if (edApp === app && $('ed').open) $('ed').close(); loadApps(); })
      .catch(function (e) { edSaving = false; edMsgSet(e instanceof TypeError ? 'اتصال به سرور برقرار نشد.' : e.message); syncEd(); });
  }

  // آپلود نیمه‌تمامِ قبلیِ همین برنامه
  $('edPendResume').onclick = function () { if (edPend) { resumeTarget = edPend; $('resumeFile').value = ''; $('resumeFile').click(); } };
  $('edPendCancel').onclick = function () {
    if (!edPend || !confirm('جایگزینی نیمه‌تمام قبلی حذف شود تا با فایل جدید شروع کنی؟')) return;
    var s = edPend;
    api('DELETE', '/api/admin/uploads/' + s.id).then(function () { edPend = null; loadPending(); syncEd(); edMsgSet('جایگزینی قبلی لغو شد؛ حالا فایل جدید را انتخاب کن.', true); })
      .catch(function (e) { edMsgSet(e.message); });
  };

  // کنترل آپلود در حال انجام (داخل همین دیالوگ)
  $('edPPause').onclick = function () { if (edU) { pause(edU); syncEd(); } };
  $('edPResume').onclick = function () { if (edU) { resume(edU); syncEd(); } };
  $('edPCancel').onclick = function () { if (edU) cancelUpload(edU); };

  function watchReplace(u) {
    stopWatch(); edU = u; edPend = null; edPicked = null; $('edFile').value = ''; $('edWarn').hidden = true; edMsgSet('');
    syncEd();
    try { $('edProg').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) {}
    edWatch = setInterval(function () {
      if (u.finished) {
        stopWatch(); syncEd(); $('edBar').style.width = '100%'; $('edPct').textContent = '۱۰۰٪';
        $('edInfo').textContent = '✅ فایل با موفقیت جایگزین شد.'; edMsgSet('✅ فایل با موفقیت جایگزین شد.', true);
        setTimeout(function () { if (edU === u && $('ed').open) $('ed').close(); }, 1400);
        return;
      }
      if (uploads.indexOf(u) < 0) { stopWatch(); edU = null; syncEd(); edMsgSet('آپلود لغو شد یا روی سرور پیدا نشد.'); return; }
      syncEd();
    }, 250);
  }

  async function startReplace() {
    if (replacing || edU || !edApp || !edPicked) return;
    var f = edPicked, app = edApp, name = $('edName').value.trim(), ic = $('edIcon').files[0];
    edMsgSet('');
    if (!name) { edMsgSet('نام الزامی است.'); $('edName').focus(); return; }
    var er = pickError(f); if (er) return edMsgSet(er);
    if (ic && ic.size > 2 * 1024 * 1024) return edMsgSet('آیکون باید حداکثر ۲ مگابایت باشد.');
    replacing = true; syncEd();
    try {
      var s = await api('POST', '/api/admin/uploads', { name: name, version: $('edVer').value.trim(), desc: $('edDesc').value, filename: f.name, total: f.size, replaceId: app.id });
      if (ic) {
        var r;
        try { r = await window.liveFetch('/api/admin/uploads/' + s.id + '/icon', { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: ic, credentials: 'same-origin' }); }
        catch (e) { await api('DELETE', '/api/admin/uploads/' + s.id).catch(function () {}); throw e; }
        if (!r.ok) { var j = await r.json().catch(function () { return {}; }); await api('DELETE', '/api/admin/uploads/' + s.id).catch(function () {}); throw new Error(j.error || 'خطا در آیکون'); }
      }
      var u = addUpload({ sid: s.id, replace: true, appId: app.id, file: f, name: name, filename: f.name, total: f.size });
      resume(u); loadPending();
      if (edApp === app && $('ed').open) watchReplace(u);
    } catch (e) {
      if (edApp !== app || !$('ed').open) return;
      edMsgSet(e instanceof TypeError ? 'اتصال به سرور برقرار نشد.' : e.message);
      if (e.status === 409) await findPend(app);   // همین الان نشان می‌دهیم کدام جایگزینی نیمه‌تمام جلوی کار را گرفته
    } finally { replacing = false; if ($('ed').open) syncEd(); }
  }

  // GitHub source configuration and one-click release replacement
  $('edGithubSave').onclick = async function () {
    if (!edApp || !can('edit')) return;
    var repo = $('edGithubRepo').value.trim(), pattern = $('edGithubPattern').value.trim();
    $('edGithubSave').disabled = true;
    try {
      var updated = await api('PUT', '/api/admin/apps/' + edApp.id, {
        name: $('edName').value.trim(), version: $('edVer').value.trim(), desc: $('edDesc').value,
        githubSource: repo ? { repo: repo, assetPattern: pattern, channel: $('edGithubChannel').value, autoUpdate: $('edGithubAuto').checked } : null
      });
      edApp.githubSource = updated.githubSource || (repo ? { repo: repo, assetPattern: pattern, channel: $('edGithubChannel').value } : null);
      $('edGithubStatus').textContent = repo ? 'منبع GitHub ذخیره شد.' : 'منبع GitHub حذف شد.';
      saveToast('منبع GitHub ذخیره شد.', true);
      loadApps();
    } catch (error) { $('edGithubStatus').textContent = error.message || 'ذخیره منبع ناموفق بود.'; }
    finally { $('edGithubSave').disabled = false; }
  };
  $('edRemoteApply').onclick = async function () {
    if (!edApp || !can('upload') || replacing || edU) return;
    var app = edApp, url = $('edRemoteUrl').value.trim(), version = $('edVer').value.trim();
    if (!url) { $('edGithubStatus').textContent = 'لینک مستقیم دانلود را وارد کنید.'; return; }
    if (!version) { $('edGithubStatus').textContent = 'نسخه جدید را در فیلد نسخه وارد کنید.'; return; }
    $('edRemoteApply').disabled = true;
    $('edGithubStatus').textContent = 'سرور در حال دریافت فایل و بررسی سلامت آن است؛ فایل فعلی تا پایان بررسی در دسترس می‌ماند…';
    try {
      var updated = await api('POST', '/api/admin/apps/' + app.id + '/url/update', {
        name: $('edName').value.trim(), version: version, desc: $('edDesc').value,
        url: url, sha256: $('edRemoteSha256').value.trim()
      });
      $('edGithubStatus').textContent = 'فایل با موفقیت جایگزین شد؛ نسخه ' + updated.version + '.';
      loadApps();
    } catch (error) {
      $('edGithubStatus').textContent = error.message || 'جایگزینی از لینک مستقیم ناموفق بود.';
    } finally { $('edRemoteApply').disabled = false; }
  };

  $('edGithubCheck').onclick = async function () {
    if (!edApp || !can('edit') || !can('upload') || replacing || edU) return;
    var app = edApp;
    $('edGithubCheck').disabled = true;
    $('edGithubStatus').textContent = 'در حال بررسی آخرین انتشار GitHub…';
    try {
      var repo = $('edGithubRepo').value.trim(), pattern = $('edGithubPattern').value.trim();
      if (!repo) throw new Error('ابتدا آدرس مخزن GitHub را وارد و ذخیره کنید.');
      await api('PUT', '/api/admin/apps/' + app.id, {
        name: $('edName').value.trim(), version: $('edVer').value.trim(), desc: $('edDesc').value,
        githubSource: { repo: repo, assetPattern: pattern, channel: $('edGithubChannel').value, autoUpdate: $('edGithubAuto').checked }
      });
      var check = await api('GET', '/api/admin/apps/' + app.id + '/github/check');
      if (!check.updateAvailable) {
        $('edGithubStatus').textContent = check.upToDate
          ? 'این برنامه به‌روز است (' + check.currentVersion + ').'
          : 'نسخه فعلی از آخرین انتشار جدیدتر است.';
        return;
      }
      $('edGithubStatus').textContent = 'نسخه ' + check.latestVersion + ' موجود است: ' + check.assetName + ' (' + fmt(check.assetSize) + ').' + (check.architectures && check.architectures.length ? ' معماری تشخیص‌داده‌شده: ' + check.architectures.join(', ') : '');
      if (!confirm('نسخه ' + check.latestVersion + ' برای «' + app.name + '» دریافت و جایگزین شود؟ فایل فعلی تا تکمیل و اعتبارسنجی فایل جدید در دسترس می‌ماند.')) return;
      $('edGithubStatus').textContent = 'درخواست به‌روزرسانی به سرور ارسال شد؛ انتقال فایل به اینترنت مرورگر وابسته نیست…';
      $('edGithubProgress').hidden = false;
      renderGithubJobProgress('edGithubProgress', { state: 'queued', phase: 'queued', progress: 0, message: 'در انتظار شروع دریافت و جایگزینی روی سرور…' });
      var job = await api('POST', '/api/admin/apps/' + app.id + '/github/update-jobs', {});
      var state = await waitForGithubJob('/api/admin/github/update-jobs', job.id, 'edGithubProgress');
      if (state.state === 'failed') throw new Error(state.message || 'به‌روزرسانی روی سرور ناموفق بود.');
      $('edVer').value = state.version || check.latestVersion;
      $('edGithubStatus').textContent = state.message || 'به‌روزرسانی روی سرور کامل شد.';
      loadApps();
    } catch (error) {
      $('edGithubStatus').textContent = error.message || 'به‌روزرسانی برنامه ناموفق بود.';
    } finally { $('edGithubCheck').disabled = false; }
  };

  function loadApps() {
    fetch('/api/apps').then(function (r) { if (!r.ok) throw new Error('خطا در دریافت لیست فایل‌ها'); return r.json(); }).then(function (list) {
      var box = $('rows'); box.textContent = '';
      if (!list.length) box.appendChild(el('div', 'meta', 'هنوز برنامه‌ای منتشر نشده است.'));
      list.forEach(function (a) {
        var r = el('div', 'row'), ic;
        if (a.icon) { ic = el('img', 'ic'); ic.src = a.icon; ic.alt = ''; if (a.iconBg) ic.style.backgroundColor = a.iconBg; } else ic = el('div', 'ic', a.name.charAt(0).toUpperCase());
        var g = el('div', 'grow'); g.appendChild(el('strong', '', a.name));
        // هر مشخصه در خانه‌ی خودش با عنوان، تا قاطی نشود
        var info = el('div', 'fm-info');
        [['نوع', (a.ext || 'file').toUpperCase()], ['نسخه', a.version || '—'], ['حجم', fmt(a.size)], ['دانلود', nf.format(a.downloads)], ['رمز', a.locked ? '🔒 دارد' : 'ندارد']].forEach(function (p) {
          var c = el('div', 'fm-cell'), v = el('b', '', p[1]); v.dir = 'auto';
          c.appendChild(el('span', '', p[0])); c.appendChild(v); info.appendChild(c);
        });
        var acts = el('div', 'acts');
        if (can('edit')) {
          var ed = el('button', 'btn sec sm', 'ویرایش');
          ed.onclick = function () { openEd(a); };
          acts.appendChild(ed);
        }
        if (can('password')) { var pb = el('button', 'btn sec sm', a.locked ? '🔒 تغییر/حذف رمز' : '🔓 گذاشتن رمز'); pb.onclick = function () { openPd(a); }; acts.appendChild(pb); }
        if (can('delete')) {
          var del = el('button', 'btn danger sm', 'حذف');
          del.onclick = function () { if (confirm('«' + a.name + '» و فایل آن برای همیشه حذف شود؟')) api('DELETE', '/api/admin/apps/' + a.id).then(loadApps).catch(function (e) { alert(e.message); }); };
          acts.appendChild(del);
        }
        r.classList.add('fm-row'); r.appendChild(ic); r.appendChild(g); r.appendChild(info); r.appendChild(acts); box.appendChild(r);
      });
    }).catch(function (e) { $('rows').textContent = e.message; });
  }

  // ---------- کاربران (فقط مدیر) ----------
  function loadUsers() {
    api('GET', '/api/admin/users').then(function (list) {
      var box = $('urows'); box.textContent = '';
      list.forEach(function (u) {
        var r = el('div', 'row'), g = el('div', 'grow');
        var t = el('strong', '', u.username); g.appendChild(t);
        g.appendChild(el('span', 'badge' + (u.role === 'manager' ? ' m' : ''), u.role === 'manager' ? 'مدیر' : 'معاون'));
        if (me && u.id === me.id) g.appendChild(el('span', 'badge', 'شما'));
        if (u.role !== 'manager') {
          var pm = el('div', 'perms'); pm.appendChild(el('strong', '', 'دسترسی:'));
          PERMS.forEach(function (pk) {
            var lb = el('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!(u.perms && u.perms[pk[0]]); cb.disabled = !can(pk[0]) || u.id === me.id;
            cb.onchange = function () {
              var np = Object.assign({}, u.perms); np[pk[0]] = cb.checked;
              api('PUT', '/api/admin/users/' + u.id, { perms: np }).then(function (r) { u.perms = r.perms; })
                .catch(function (e) { cb.checked = !cb.checked; alert(e.message); });
            };
            lb.appendChild(cb); lb.appendChild(document.createTextNode(pk[1])); pm.appendChild(lb);
          });
          r.appendChild(g); r.appendChild(pm);
        } else r.appendChild(g);
        var acts = el('div', 'acts');
        var ed = el('button', 'btn sec sm', 'تغییر نام کاربری / رمز');
        ed.onclick = function () { openUD({ type: 'edit', user: u }); };
        acts.appendChild(ed);
        if (u.role !== 'manager') {
          var del = el('button', 'btn danger sm', 'حذف');
          del.onclick = function () { if (confirm('معاون «' + u.username + '» حذف شود؟')) api('DELETE', '/api/admin/users/' + u.id).then(loadUsers).catch(function (e) { alert(e.message); }); };
          acts.appendChild(del);
        }
        r.appendChild(acts); box.appendChild(r);
      });
    }).catch(function () {});
  }
  function openUD(mode) {
    udMode = mode;
    $('udTitle').textContent = mode.type === 'add' ? 'افزودن معاون' : 'ویرایش «' + mode.user.username + '»';
    $('uu').value = mode.type === 'add' ? '' : mode.user.username; $('up2').value = '';
    $('upl').textContent = mode.type === 'add' ? 'رمز عبور (حداقل ۸ کاراکتر)' : 'رمز جدید (خالی = بدون تغییر)';
    $('udPerms').hidden = mode.type === 'edit' && mode.user.role === 'manager';
    var perms = mode.type === 'add' ? { upload: true, edit: true, delete: false, password: false } : (mode.user.perms || {});
    PERMS.forEach(function (p) { var c = permBox(p[0]); c.checked = !!perms[p[0]]; c.disabled = !can(p[0]); });
    $('pAll').checked = false;
    $('pAll').onchange = function () { var on = this.checked; PERMS.forEach(function (p) { var c = permBox(p[0]); if (!c.disabled) c.checked = on; }); };
    $('udMsg').textContent = ''; $('up2').type = 'password'; $('up2Note').textContent = ''; $('ud').showModal();
  }
  $('addDep').onclick = function () { openUD({ type: 'add' }); };
  $('udCancel').onclick = function () { $('ud').close(); };
  $('udSave').onclick = function () {
    var body = { username: $('uu').value.trim() }, pw = $('up2').value;
    if (pw || udMode.type === 'add') body.password = pw;
    if (udMode.type === 'add' || udMode.user.role !== 'manager') { body.perms = {}; PERMS.forEach(function (p) { body.perms[p[0]] = permBox(p[0]).checked; }); }
    var req = udMode.type === 'add' ? api('POST', '/api/admin/users', body) : api('PUT', '/api/admin/users/' + udMode.user.id, body);
    req.then(function (u) {
      $('ud').close();
      if (udMode.type === 'edit' && me && u.id === me.id) { me.username = u.username; $('who').textContent = me.username + ' — مدیر'; }
      loadUsers();
    }).catch(function (e) { $('udMsg').textContent = e.message; });
  };

  // ---------- تنظیمات ظاهر، پشتیبانی تلگرام و تبلیغات (فقط مدیر اصلی) ----------
  var settingKeys = [
    'siteName','tagline','footer','panelVersion','theme','logoImage','logoSymbol','logoFit','primary','secondary','background','surface','text','muted',
    'wallpaper','wallpaperOpacity','wallpaperBlur','blur','radius','density','glass','font','contentWidth','cardStyle','motion','shadow','template',
    'supportEnabled','supportTelegram','supportLabel','supportPosition',
    'adEnabled','adDuration','adCloseMode','adFrequency','adTitle','adText','adImage','adBtnText','adLink','adNewTab'
  ];
  function readSettingsForm() {
    var out = {};
    settingKeys.forEach(function (k) {
      var id = 's' + k.charAt(0).toUpperCase() + k.slice(1), node = $(id);
      if (!node) return;
      out[k] = node.type === 'checkbox' ? node.checked : ((node.type === 'range' || node.type === 'number') ? Number(node.value) : node.value);
    });
    return out;
  }
  function fillSettingsForm(s) {
    settingKeys.forEach(function (k) {
      var id = 's' + k.charAt(0).toUpperCase() + k.slice(1), node = $(id);
      if (!node || s[k] === undefined) return;
      if (node.type === 'checkbox') node.checked = !!s[k];
      else node.value = s[k];
    });
    paintLogo();
    if (typeof s.panelVersion === 'string') window.dispatchEvent(new CustomEvent('panel-version', { detail: s.panelVersion }));
    $('sBlurVal').textContent = $('sBlur').value;
    $('sWallpaperOpacityVal').textContent = $('sWallpaperOpacity').value;
    $('sWallpaperBlurVal').textContent = $('sWallpaperBlur').value;
    $('sRadiusVal').textContent = $('sRadius').value;
    $('sContentWidthVal').textContent = $('sContentWidth').value;
  }
  // ---------- گالری قالب‌ها ----------
  function tplThumb(t) {
    var p = t.preset, w = el('div', 'tpl-thumb'), mk = function (cls, st) { var d = el('div', cls); Object.keys(st || {}).forEach(function (k) { d.style[k] = st[k]; }); return d; };
    w.style.background = p.background; w.style.color = p.text;
    var line = 'color-mix(in srgb,' + p.text + ' 14%,transparent)', grad = 'linear-gradient(135deg,' + p.primary + ',' + p.secondary + ')', rad = Math.max(3, Math.round(p.radius / 3.2)) + 'px';
    if (t.fx === 'aurora') w.style.background = 'radial-gradient(60% 70% at 20% 20%,' + p.primary + '99,transparent),radial-gradient(60% 70% at 85% 15%,' + p.secondary + '88,transparent),' + p.background;
    if (t.fx === 'neon') w.style.boxShadow = 'inset 0 0 30px ' + p.primary + '22';
    var head = mk('th-head'); head.appendChild(mk('th-dot', { background: t.fx === 'line' ? p.text : grad }));
    head.appendChild(mk('th-line', { width: '34%', background: p.text })); w.appendChild(head);
    w.appendChild(mk('th-title', { background: t.fx === 'aurora' ? 'linear-gradient(90deg,' + p.text + ',' + p.secondary + ')' : p.text, boxShadow: t.fx === 'brutal' ? '2px 2px 0 ' + p.secondary : (t.fx === 'neon' ? '0 0 8px ' + p.primary : 'none') }));
    var count = t.layout === 'list' ? 3 : (t.layout === 'bento' ? 5 : 3), body = mk('th-body ' + t.layout);
    for (var i = 0; i < count; i++) {
      var tile = mk('th-tile', { borderRadius: rad });
      if (t.fx === 'glass') { tile.style.background = 'color-mix(in srgb,' + p.surface + ' 88%,transparent)'; tile.style.border = '1px solid ' + line; }
      else if (t.fx === 'flat') { tile.style.borderBottom = '1px solid ' + line; tile.style.borderRadius = '0'; }
      else if (t.fx === 'line') { tile.style.borderBottom = '1px solid ' + p.text; tile.style.borderRadius = '0'; }
      else if (t.fx === 'elev') { tile.style.background = p.surface; tile.style.boxShadow = '0 1px 3px rgba(0,0,0,.28)'; tile.style.borderRadius = '9px'; }
      else if (t.fx === 'neon') { tile.style.border = '1px solid ' + p.primary + 'aa'; tile.style.boxShadow = '0 0 8px ' + p.primary + '55'; tile.style.background = p.surface; }
      else if (t.fx === 'aurora') { tile.style.background = 'rgba(255,255,255,.10)'; tile.style.border = '1px solid rgba(255,255,255,.2)'; }
      else if (t.fx === 'brutal') { tile.style.background = i % 3 === 0 ? p.secondary + '88' : p.surface; tile.style.border = '2px solid ' + p.text; tile.style.boxShadow = '3px 3px 0 ' + p.text; tile.style.borderRadius = '6px'; }
      else if (t.fx === 'tiles') {
        tile.style.background = i === 0 ? 'linear-gradient(145deg,' + p.primary + 'aa,' + p.secondary + '88)' : (i % 2 ? p.primary + '33' : p.secondary + '30'); tile.style.border = '0';
        if (i === 0) { tile.style.gridColumn = 'span 2'; tile.style.gridRow = 'span 2'; } else if (i === 3) tile.style.gridColumn = 'span 2';
      }
      tile.appendChild(mk('th-ic', { background: t.fx === 'line' ? p.text : grad, borderRadius: t.fx === 'flat' ? '35%' : (t.fx === 'brutal' ? '4px' : '5px') }));
      var bars = mk('th-bars'); bars.appendChild(mk('th-line', { background: p.text, width: '80%' })); bars.appendChild(mk('th-line', { background: p.muted, width: '55%' })); tile.appendChild(bars);
      if (t.layout === 'list') tile.appendChild(mk('th-pill', { background: t.fx === 'line' ? 'transparent' : p.primary + '44', border: t.fx === 'line' ? '1px solid ' + p.text : '0' }));
      body.appendChild(tile);
    }
    w.appendChild(body); return w;
  }
  // پیش‌نمایش قالب داخل قاب گوشی
  function phonePreview(t) {
    var sizes = [['آیفون', 390, 844], ['اندروید', 360, 800], ['آیفون کوچک', 375, 667]], now = sizes[0];
    var dlg = el('dialog', 'phone-dlg'), bar = el('div', 'phone-bar'), screen = el('div', 'phone-screen'), frame = el('iframe');
    frame.title = 'پیش‌نمایش موبایل قالب ' + t.name; frame.src = '/?tplpreview=' + t.key;
    function fit() {
      var k = Math.min(1, (window.innerWidth - 50) / now[1], (window.innerHeight - 170) / now[2]);
      frame.style.width = now[1] + 'px'; frame.style.height = now[2] + 'px'; frame.style.transform = 'scale(' + k + ')';
      screen.style.width = now[1] * k + 'px'; screen.style.height = now[2] * k + 'px';
    }
    sizes.forEach(function (s) {
      var b = el('button', 'btn sm ' + (s === now ? 'primary' : 'sec'), s[0]); b.type = 'button';
      b.onclick = function () {
        now = s; fit();
        Array.from(bar.children).forEach(function (x) { if (x !== close) x.className = 'btn sm ' + (x === b ? 'primary' : 'sec'); });
      };
      bar.appendChild(b);
    });
    var close = el('button', 'btn sm danger', '✕ بستن'); close.type = 'button'; close.onclick = function () { dlg.close(); }; bar.appendChild(close);
    screen.appendChild(frame); dlg.append(bar, el('strong', '', t.name), screen); document.body.appendChild(dlg);
    window.addEventListener('resize', fit);
    dlg.onclose = function () { window.removeEventListener('resize', fit); dlg.remove(); };
    fit(); dlg.showModal();
  }
  function renderTplGallery() {
    var box = $('tplGallery'), cur = $('sTemplate').value || 'classic'; box.textContent = '';
    window.SiteTemplates.list.forEach(function (t) {
      var c = el('div', 'tpl-card' + (t.key === cur ? ' on' : '')), acts = el('div', 'acts');
      c.appendChild(tplThumb(t));
      var h = el('h4', '', t.emoji + ' ' + t.name); h.appendChild(document.createTextNode(' ')); h.appendChild(el('span', 'tpl-on', '✓ انتخاب‌شده'));
      c.appendChild(h); c.appendChild(el('div', 'tpl-tags', t.tags)); c.appendChild(el('p', '', t.desc));
      var use = el('button', 'btn sm', t.key === cur ? 'اعمال دوباره‌ی رنگ‌های قالب' : '✔ انتخاب این قالب'); use.type = 'button';
      use.onclick = function () { applyTemplate(t.key); };
      var pv = el('a', 'btn sec sm', '👁 پیش‌نمایش'); pv.href = '/?tplpreview=' + t.key; pv.target = '_blank'; pv.rel = 'noopener';
      var mob = el('button', 'btn sec sm', '📱 موبایل'); mob.type = 'button';
      mob.onclick = function () { phonePreview(t); };
      acts.appendChild(use); acts.appendChild(pv); acts.appendChild(mob); c.appendChild(acts); box.appendChild(c);
    });
  }
  function applyTemplate(key) {
    var t = window.SiteTemplates.get(key); if (!t) return;
    fillSettingsForm(Object.assign({}, t.preset, { template: key }));
    $('sTemplate').value = key; renderTplGallery();
    var m = $('tplMsg'); m.className = 'msg ok'; m.textContent = 'قالب «' + t.name + '» روی فرم اعمال شد. برای فعال شدن برای مشتری‌ها «ذخیره تنظیمات» را بزن (رنگ‌ها و گوشه‌ها را همین پایین می‌توانی تغییر بدهی).';
  }

  // ---------- فونت فارسی: انتخاب + کتابخانه‌ی فونت‌های آپلودشده ----------
  var fontList = [];
  var BUILTIN_FONTS = [
    ['vazirmatn', 'وزیرمتن (پیش‌فرض)', 'Vazirmatn, Vazir, Tahoma, Arial, sans-serif'], ['tahoma', 'Tahoma', 'Tahoma, Arial, sans-serif'],
    ['system', 'فونت خود دستگاه', 'system-ui, -apple-system, "Segoe UI", sans-serif'], ['sahel', 'ساحل (Sahel)', 'Sahel, "Sahel FD", Tahoma, sans-serif'],
    ['shabnam', 'شبنم (Shabnam)', 'Shabnam, "Shabnam FD", Tahoma, sans-serif'], ['samim', 'صمیم (Samim)', 'Samim, "Samim FD", Tahoma, sans-serif'],
    ['yekan', 'یکان (Yekan)', 'Yekan, "Yekan Bakh", IRANYekan, Tahoma, sans-serif'], ['iransans', 'ایران‌سنس (IRANSans)', 'IRANSans, "IRANSans Web", "Iran Sans", Tahoma, sans-serif'],
    ['nazanin', 'بی‌نازنین (B Nazanin)', '"B Nazanin", BNazanin, Tahoma, serif'], ['noto-sans-arabic', 'Noto Sans Arabic', '"Noto Sans Arabic", Tahoma, sans-serif'],
    ['noto-naskh', 'Noto Naskh Arabic', '"Noto Naskh Arabic", Tahoma, serif'], ['segoe', 'Segoe UI', '"Segoe UI", Tahoma, sans-serif']
  ];
  function fontCss(v) {
    if (v && v.indexOf('custom:') === 0) return '"UF-' + v.slice(7).replace(/[^a-zA-Z0-9]/g, '') + '", Tahoma, Arial, sans-serif';
    for (var i = 0; i < BUILTIN_FONTS.length; i++) if (BUILTIN_FONTS[i][0] === v) return BUILTIN_FONTS[i][2];
    return BUILTIN_FONTS[0][2];
  }
  function rebuildFontSelect(selected) {
    var sel = $('sFont'), cur = selected !== undefined ? selected : sel.value;
    sel.textContent = '';
    if (fontList.length) {
      var g = document.createElement('optgroup'); g.label = 'فونت‌های آپلودشده (روی همه‌ی دستگاه‌ها کار می‌کند)';
      fontList.forEach(function (f) { var o = el('option', '', f.name + (f.variable ? ' (متغیر)' : '')); o.value = 'custom:' + f.id; o.style.fontFamily = fontCss(o.value); g.appendChild(o); });
      sel.appendChild(g);
    }
    var g2 = document.createElement('optgroup'); g2.label = 'فونت‌های داخلی (فقط اگر روی دستگاه کاربر نصب باشند)';
    BUILTIN_FONTS.forEach(function (b) { var o = el('option', '', b[1]); o.value = b[0]; o.style.fontFamily = b[2]; g2.appendChild(o); });
    sel.appendChild(g2);
    sel.value = cur; if (sel.value !== cur) sel.value = 'vazirmatn';
    previewFont();
  }
  function previewFont() { $('fontPrev').style.fontFamily = fontCss($('sFont').value); }
  $('sFont').addEventListener('change', previewFont);
  function renderFontList() {
    var box = $('fontList'); box.textContent = '';
    if (!fontList.length) { box.appendChild(el('div', 'meta', 'هنوز فونتی آپلود نکرده‌ای. فونت‌های «داخلی» فقط روی دستگاه‌هایی که آن فونت را دارند دیده می‌شوند.')); return; }
    fontList.forEach(function (f) {
      var r = el('div', 'font-row'), g = el('div', 'grow'), nm = el('strong', '', f.name), sm = el('div', 'font-sample', 'نمونه: این یک متن فارسی است ۱۲۳۴۵۶۷۸۹۰');
      nm.style.fontFamily = fontCss('custom:' + f.id); sm.style.fontFamily = fontCss('custom:' + f.id);
      g.appendChild(nm); g.appendChild(sm); g.appendChild(el('div', 'meta', iso(f.ext.toUpperCase()) + ' · ' + iso(fmt(f.size)) + (f.variable ? ' · فونت متغیر (چندوزنی)' : ' · تک‌وزن')));
      var acts = el('div', 'acts'), use = el('button', 'btn sm', '✔ انتخاب'), del = el('button', 'btn danger sm', 'حذف');
      use.type = 'button'; del.type = 'button';
      use.onclick = function () { $('sFont').value = 'custom:' + f.id; previewFont(); fontMsg('«' + f.name + '» انتخاب شد؛ برای اعمال روی سایت «ذخیره تنظیمات» را بزن.', true); };
      del.onclick = function () {
        if (!confirm('فونت «' + f.name + '» حذف شود؟ اگر الان فونت سایت است، به فونت پیش‌فرض برمی‌گردد.')) return;
        api('DELETE', '/api/admin/fonts/' + f.id).then(function () { return loadFonts(); }).then(function () { fontMsg('فونت حذف شد.', true); loadSettings(); }).catch(function (e) { fontMsg(e.message, false); });
      };
      acts.appendChild(use); acts.appendChild(del); r.appendChild(g); r.appendChild(acts); box.appendChild(r);
    });
  }
  function fontMsg(t, ok) { var m = $('fontMsg'); m.className = 'msg ' + (ok ? 'ok' : 'err'); m.textContent = t; }
  function loadFonts() { return api('GET', '/api/admin/fonts').then(function (l) { fontList = l; renderFontList(); rebuildFontSelect(); }); }
  $('fontUploadBtn').onclick = function () {
    var f = $('fontFile').files[0], name = $('fontName').value.trim();
    if (!f) return fontMsg('اول فایل فونت را انتخاب کن (WOFF2، WOFF، TTF یا OTF).', false);
    if (!/\.(woff2|woff|ttf|otf)$/i.test(f.name)) return fontMsg('فقط فایل WOFF2، WOFF، TTF یا OTF قبول می‌شود.', false);
    if (f.size > 8 * 1024 * 1024) return fontMsg('حجم فونت نباید بیشتر از ۸ مگابایت باشد.', false);
    if (!name) name = f.name.replace(/\.[^.]+$/, '');
    var b = $('fontUploadBtn'); b.disabled = true; fontMsg('در حال آپلود فونت...', true);
    window.liveFetch('/api/admin/fonts?name=' + encodeURIComponent(name), { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: f, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'آپلود فونت ناموفق بود.'); return j; }); })
      .then(function (j) {
        $('fontFile').value = ''; $('fontName').value = '';
        return loadFonts().then(function () { $('sFont').value = 'custom:' + j.id; previewFont(); fontMsg('فونت «' + j.name + '» آپلود و انتخاب شد؛ برای اعمال روی سایت «ذخیره تنظیمات» را بزن.', true); });
      })
      .catch(function (e) { fontMsg(e instanceof TypeError ? 'اتصال به سرور برقرار نشد.' : e.message, false); })
      .finally(function () { b.disabled = false; });
  };
  function loadSettings() {
    Promise.all([api('GET', '/api/admin/fonts').catch(function () { return []; }), api('GET', '/api/admin/settings')]).then(function (r) {
      fontList = r[0]; fillSettingsForm(r[1]); renderFontList(); rebuildFontSelect(r[1].font); renderTplGallery();
    }).catch(function (e) { $('settingsMsg').textContent = e.message; });
  }
  ['sBlur','sWallpaperOpacity','sWallpaperBlur','sRadius','sContentWidth'].forEach(function (id) { $(id).addEventListener('input', function () { $(id + 'Val').textContent = this.value; }); });

  function uploadImage(fileInputId, btnId, msgId, targetInputId, endpoint, fieldKey, successText) {
    var file = $(fileInputId).files[0];
    if (!file) { $(msgId).className = 'msg err'; $(msgId).textContent = 'اول یک تصویر انتخاب کن.'; return; }
    if (file.size > 15 * 1024 * 1024) { $(msgId).className = 'msg err'; $(msgId).textContent = 'حجم تصویر نباید بیشتر از ۱۵ مگابایت باشد.'; return; }
    var b = $(btnId); b.disabled = true; $(msgId).className = 'msg'; $(msgId).textContent = 'در حال آپلود تصویر روی سرور...';
    window.liveFetch(endpoint, { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'آپلود ناموفق بود.'); return j; }); })
      .then(function (j) { $(targetInputId).value = j[fieldKey]; $(targetInputId).dispatchEvent(new Event('input', { bubbles: true })); $(msgId).className = 'msg ok'; $(msgId).textContent = successText; })
      .catch(function (e) { $(msgId).className = 'msg err'; $(msgId).textContent = e.message; })
      .finally(function () { b.disabled = false; });
  }

  $('uploadWallpaper').onclick = function () {
    uploadImage('wallpaperFile', 'uploadWallpaper', 'wallpaperMsg', 'sWallpaper', '/api/admin/wallpaper', 'wallpaper', 'تصویر آپلود و به‌عنوان پس‌زمینه ثبت شد. برای ذخیره سایر تغییرات، دکمه «ذخیره تنظیمات» را بزنید.');
  };
  $('clearWallpaper').onclick = function () { $('sWallpaper').value = ''; $('wallpaperFile').value = ''; $('wallpaperMsg').className = 'msg'; $('wallpaperMsg').textContent = 'پس‌زمینه در فرم پاک شد؛ برای اعمال، «ذخیره تنظیمات» را بزنید.'; };

  function paintLogo() {
    var box = $('logoPreview'), src = $('sLogoImage').value;
    box.textContent = ''; box.classList.toggle('has-logo', !!src);
    if (!src) { box.textContent = $('sLogoSymbol').value || '⬡'; return; }
    var img = el('img', $('sLogoFit').value === 'contain' ? 'logo-img contain' : 'logo-img'); img.alt = ''; img.src = src; box.appendChild(img);
  }
  function dropLogoImage() { $('sLogoImage').value = ''; $('logoFile').value = ''; $('logoMsg').textContent = ''; paintLogo(); }
  ['⬡', '★', '♛', '⚡', '🚀', '🎮', '📱', '💎', '🔥'].forEach(function (sym) {
    var b = el('button', 'btn ghost logo-pick', sym); b.type = 'button';
    b.onclick = function () { $('sLogoSymbol').value = sym; dropLogoImage(); };
    $('logoPicks').appendChild(b);
  });
  $('clearLogo').onclick = dropLogoImage;
  $('sLogoImage').addEventListener('input', paintLogo);
  $('sLogoFit').addEventListener('change', paintLogo);
  $('uploadLogo').onclick = function () {
    uploadImage('logoFile', 'uploadLogo', 'logoMsg', 'sLogoImage', '/api/admin/logo', 'logoImage', 'لوگو آپلود شد. برای اعمال، «ذخیره تنظیمات» را بزنید.');
  };

  $('uploadAdImage').onclick = function () {
    uploadImage('adImageFile', 'uploadAdImage', 'adImageMsg', 'sAdImage', '/api/admin/ad-image', 'adImage', 'تصویر تبلیغ آپلود شد. برای ذخیره نهایی تغییرات دکمه «ذخیره تنظیمات» را بزنید.');
  };
  $('clearAdImage').onclick = function () { $('sAdImage').value = ''; $('adImageFile').value = ''; $('adImageMsg').className = 'msg'; $('adImageMsg').textContent = 'تصویر تبلیغ در فرم پاک شد؛ برای اعمال، «ذخیره تنظیمات» را بزنید.'; };

  $('saveSettings').onclick = function () {
    var b = $('saveSettings'); b.disabled = true; $('settingsMsg').className = 'msg'; $('settingsMsg').textContent = 'در حال ذخیره...';
    api('PUT', '/api/admin/settings', readSettingsForm()).then(function (s) { fillSettingsForm(s); $('settingsMsg').className = 'msg ok'; $('settingsMsg').textContent = 'تنظیمات با موفقیت ذخیره شد.'; saveToast('تنظیمات سایت با موفقیت ذخیره شد.', true); })
      .catch(function (e) { $('settingsMsg').className = 'msg err'; $('settingsMsg').textContent = e.message; saveToast('ذخیره تنظیمات ناموفق بود: ' + e.message, false); })
      .finally(function () { b.disabled = false; });
  };
  $('resetSettings').onclick = function () {
    if (!confirm('همه تنظیمات ظاهری، تبلیغات و پشتیبانی به حالت پیش‌فرض برگردد؟ فایل‌ها و کاربران حذف نمی‌شوند.')) return;
    var b = $('resetSettings'); b.disabled = true; $('settingsMsg').className = 'msg'; $('settingsMsg').textContent = 'در حال بازگردانی...';
    api('POST', '/api/admin/settings/reset').then(function (s) {
      fillSettingsForm(s);
      $('wallpaperMsg').textContent = '';
      $('adImageMsg').textContent = '';
      $('settingsMsg').className = 'msg ok'; $('settingsMsg').textContent = 'تنظیمات به حالت پیش‌فرض برگشت.';
    }).catch(function (e) { $('settingsMsg').className = 'msg err'; $('settingsMsg').textContent = e.message; })
      .finally(function () { b.disabled = false; });
  };

  // ---------- بنرهای تبلیغاتی (فقط مدیر اصلی) ----------
  var banners = [], bdEdit = null, bdSaving = false;
  var PLACE_TEXT = { top: 'بالای لیست فایل‌ها', bottom: 'پایین لیست فایل‌ها' };
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toLocalInput(ms) { if (!ms) return ''; var d = new Date(ms); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function fromLocalInput(v) { if (!v) return null; var t = new Date(v).getTime(); return isNaN(t) ? null : t; }
  function niceDate(ms) { return iso(toLocalInput(ms).replace('T', ' ')); }
  function bannerStatus(b) {
    var now = Date.now();
    if (!b.active) return { t: 'غیرفعال', c: '' };
    if (b.startAt && b.startAt > now) return { t: 'منتظر شروع', c: 'warn' };
    if (b.endAt && b.endAt <= now) return { t: 'منقضی شده', c: 'warn' };
    return { t: 'در حال نمایش', c: 'live' };
  }
  function loadBanners() {
    if (!me || !can('ads')) return;
    api('GET', '/api/admin/banners').then(function (list) { banners = list; paintBanners(); })
      .catch(function (e) { $('bannerRows').textContent = e.message; });
  }
  function paintBanners() {
    var box = $('bannerRows'); box.textContent = '';
    if (!banners.length) { box.appendChild(el('div', 'meta', 'هنوز بنری نساخته‌ای. با «+ بنر جدید» شروع کن.')); return; }
    banners.forEach(function (b) {
      var r = el('div', 'row'), th;
      if (b.image) { th = el('img', 'bn-thumb'); th.src = b.image; th.alt = ''; } else th = el('div', 'bn-thumb');
      var g = el('div', 'grow'), st = bannerStatus(b);
      g.appendChild(el('strong', '', b.title || b.text || 'بنر تصویری'));
      g.appendChild(el('span', 'bn-state ' + st.c, st.t));
      var info = (PLACE_TEXT[b.placement] || '') + ' · ' + nf.format(b.clicks || 0) + ' کلیک';
      if (b.startAt) info += ' · از ' + niceDate(b.startAt);
      if (b.endAt) info += ' · تا ' + niceDate(b.endAt);
      g.appendChild(el('div', 'meta', info));
      var acts = el('div', 'acts');
      var up = el('button', 'btn sec sm', '▲'), down = el('button', 'btn sec sm', '▼');
      up.title = 'بالاتر'; down.title = 'پایین‌تر';
      up.onclick = function () { moveBanner(b, 'up'); };
      down.onclick = function () { moveBanner(b, 'down'); };
      var tg = el('button', 'btn sec sm', b.active ? 'غیرفعال کردن' : 'فعال کردن');
      tg.onclick = function () { api('PUT', '/api/admin/banners/' + b.id, { active: !b.active }).then(loadBanners).catch(function (e) { alert(e.message); }); };
      var ed = el('button', 'btn sec sm', 'ویرایش'); ed.onclick = function () { openBd(b); };
      var del = el('button', 'btn danger sm', 'حذف');
      del.onclick = function () { if (confirm('این بنر برای همیشه حذف شود؟')) api('DELETE', '/api/admin/banners/' + b.id).then(loadBanners).catch(function (e) { alert(e.message); }); };
      [up, down, tg, ed, del].forEach(function (x) { x.type = 'button'; acts.appendChild(x); });
      r.appendChild(th); r.appendChild(g); r.appendChild(acts); box.appendChild(r);
    });
  }
  function moveBanner(b, dir) {
    api('POST', '/api/admin/banners/' + b.id + '/move', { dir: dir }).then(function (list) { banners = list; paintBanners(); }).catch(function (e) { alert(e.message); });
  }

  function readBd() {
    return {
      title: $('bTitle').value.trim(), text: $('bText').value, image: $('bImage').value.trim(), link: $('bLink').value.trim(),
      btnText: $('bBtnText').value.trim(), placement: $('bPlacement').value,
      startAt: fromLocalInput($('bStart').value), endAt: fromLocalInput($('bEnd').value),
      active: $('bActive').checked, newTab: $('bNewTab').checked, dismissible: $('bDismissible').checked,
      width: +$('bWidth').value, height: +$('bHeight').value, mWidth: +$('bMWidth').value, mHeight: +$('bMHeight').value, fit: $('bFit').value
    };
  }
  function showBdSizes() {
    ['bWidth', 'bHeight', 'bMWidth', 'bMHeight'].forEach(function (id) {
      var n = +$(id).value;
      $(id + 'Out').textContent = !n ? 'خودکار' : n + (/Width/.test(id) ? '٪' : ' px');
    });
  }
  function updateBdPreview() {
    showBdSizes();
    var box = $('bdPreview'), v = readBd(); box.textContent = '';
    if (!v.title && !v.text && !v.image) { box.appendChild(el('div', 'meta', 'با پر کردن عنوان، متن یا تصویر، پیش‌نمایش بنر اینجا نمایش داده می‌شود.')); return; }
    v.id = 'preview';
    var m = $('bDevice').value === 'm';
    var w = m ? v.mWidth : v.width, h = m ? v.mHeight : v.height;
    v.width = v.mWidth = w; v.height = v.mHeight = h;
    box.style.maxWidth = m ? '390px' : '';
    box.appendChild(window.BannerKit.build(v, { preview: true }));
  }
  function openBd(b) {
    bdEdit = b || null;
    $('bdTitle').textContent = b ? 'ویرایش بنر' : 'بنر جدید';
    $('bTitle').value = b ? b.title : ''; $('bText').value = b ? b.text : ''; $('bImage').value = b ? b.image : '';
    $('bLink').value = b ? b.link : ''; $('bBtnText').value = b ? b.btnText : '';
    $('bPlacement').value = b ? b.placement : 'top';
    $('bStart').value = b ? toLocalInput(b.startAt) : ''; $('bEnd').value = b ? toLocalInput(b.endAt) : '';
    $('bActive').checked = b ? !!b.active : true; $('bNewTab').checked = b ? b.newTab !== false : true; $('bDismissible').checked = b ? b.dismissible !== false : true;
    $('bWidth').value = (b && b.width) || 100; $('bHeight').value = (b && b.height) || 0;
    $('bMWidth').value = (b && b.mWidth) || 100; $('bMHeight').value = (b && b.mHeight) || 0;
    $('bFit').value = (b && b.fit) || 'cover';
    $('bDevice').value = window.matchMedia('(max-width:700px)').matches ? 'm' : 'd';
    $('bImageFile').value = ''; $('bImageMsg').className = 'msg'; $('bImageMsg').textContent = ''; $('bdMsg').textContent = '';
    updateBdPreview(); $('bd').showModal();
  }
  $('addBanner').onclick = function () { openBd(null); };
  $('bdCancel').onclick = function () { $('bd').close(); };
  ['bTitle', 'bText', 'bImage', 'bLink', 'bBtnText', 'bWidth', 'bHeight', 'bMWidth', 'bMHeight', 'bFit', 'bDevice'].forEach(function (id) { $(id).addEventListener('input', updateBdPreview); });
  $('bdPreview').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) e.preventDefault(); });
  $('bUpload').onclick = function () {
    uploadImage('bImageFile', 'bUpload', 'bImageMsg', 'bImage', '/api/admin/banner-image', 'image', 'تصویر آپلود شد. برای ثبت نهایی «ذخیره بنر» را بزن.');
  };
  $('bClearImage').onclick = function () { $('bImage').value = ''; $('bImageFile').value = ''; $('bImageMsg').textContent = ''; updateBdPreview(); };
  $('bdSave').onclick = function () {
    if (bdSaving) return;
    var v = readBd();
    if (!v.title && !v.text && !v.image) { $('bdMsg').textContent = 'حداقل یکی از عنوان، متن یا تصویر را وارد کن.'; return; }
    if (v.startAt && v.endAt && v.endAt <= v.startAt) { $('bdMsg').textContent = 'تاریخ پایان باید بعد از تاریخ شروع باشد.'; return; }
    bdSaving = true; $('bdSave').disabled = true; $('bdMsg').textContent = '';
    (bdEdit ? api('PUT', '/api/admin/banners/' + bdEdit.id, v) : api('POST', '/api/admin/banners', v))
      .then(function () { saveToast(bdEdit ? 'تغییرات تبلیغ ذخیره شد.' : 'تبلیغ جدید ذخیره شد.', true); $('bd').close(); loadBanners(); })
      .catch(function (e) { $('bdMsg').textContent = e.message; saveToast('ذخیره تبلیغ ناموفق بود: ' + e.message, false); })
      .finally(function () { bdSaving = false; $('bdSave').disabled = false; });
  };

  // تولید و کپی رمز دانلود (بدون حروف شبیه هم مثل 0/O و 1/l/I)
  function genPass(len, extra) {
    var chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789' + (extra || '');
    var out = '', buf = new Uint8Array(1), limit = 256 - (256 % chars.length);
    while (out.length < len) { window.crypto.getRandomValues(buf); if (buf[0] < limit) out += chars[buf[0] % chars.length]; }
    return out;
  }
  function copyFrom(input, note) {
    function done(ok) { note.className = 'msg ' + (ok ? 'ok' : 'err'); note.textContent = ok ? 'رمز کپی شد.' : 'کپی نشد؛ رمز را دستی کپی کن.'; }
    function fallback() { input.focus(); input.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (_) {} done(ok); }
    if (!input.value) { note.className = 'msg err'; note.textContent = 'اول یک رمز بنویس یا تولید کن.'; return; }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(input.value).then(function () { done(true); }, fallback);
    else fallback();
  }
  $('up2Gen').onclick = function () {
    var p; do { p = genPass(18, '!@#$%*?-_'); } while (!(/[a-z]/.test(p) && /[A-Z]/.test(p) && /[0-9]/.test(p) && /[^a-zA-Z0-9]/.test(p)));
    $('up2').value = p; $('up2').type = 'text'; $('up2Note').className = 'msg ok'; $('up2Note').textContent = 'رمز را همین حالا کپی کن؛ بعد از ذخیره دیگر دیده نمی‌شود.';
  };
  $('up2Copy').onclick = function () { copyFrom($('up2'), $('up2Note')); };
  $('ud').addEventListener('close', function () { $('up2').value = ''; $('up2').type = 'password'; $('up2Note').textContent = ''; });
  [['pw', 'pwNote'], ['pdPw', 'pdCopyMsg']].forEach(function (p) {
    $(p[0] + 'Gen').onclick = function () { $(p[0]).value = genPass(10); $(p[1]).textContent = ''; };
    $(p[0] + 'Copy').onclick = function () { copyFrom($(p[0]), $(p[1])); };
  });

  // رمز دانلود هر فایل
  function openPd(a) {
    pdApp = a; $('pdTitle').textContent = 'رمز دانلود «' + a.name + '»';
    $('pdHint').textContent = a.locked ? 'این فایل رمز دارد. برای تغییر، رمز جدید را بنویسید یا «حذف رمز» را بزنید.' : 'این فایل رمز ندارد. برای قفل کردن یک رمز بنویسید (۴ تا ۱۰۰ کاراکتر).';
    $('pdPw').value = ''; $('pdMsg').textContent = ''; $('pdCopyMsg').textContent = ''; $('pdRemove').hidden = !a.locked; $('pd').showModal();
  }
  $('pdCancel').onclick = function () { $('pd').close(); };
  $('pdSave').onclick = function () {
    var v = $('pdPw').value;
    if (v.length < 4) { $('pdMsg').textContent = 'رمز باید حداقل ۴ کاراکتر باشد.'; return; }
    api('PUT', '/api/admin/apps/' + pdApp.id + '/password', { password: v }).then(function () { saveToast('رمز دانلود با موفقیت ذخیره شد.', true); $('pd').close(); loadApps(); }).catch(function (e) { $('pdMsg').textContent = e.message; saveToast('ذخیره رمز دانلود ناموفق بود: ' + e.message, false); });
  };
  $('pdRemove').onclick = function () {
    if (!confirm('رمز این فایل حذف شود؟ بعد از آن هر کسی می‌تواند دانلود کند.')) return;
    api('DELETE', '/api/admin/apps/' + pdApp.id + '/password').then(function () { $('pd').close(); loadApps(); }).catch(function (e) { $('pdMsg').textContent = e.message; });
  };
  window.addEventListener('focus', function () {
    if (!me) return;
    api('GET', '/api/admin/me').then(function (m) { var ch = JSON.stringify(m.perms) !== JSON.stringify(me.perms); me = m; if (ch) show(true); }).catch(function () {});
  });
  enter().catch(function () { show(false); initSetup(); });
})();