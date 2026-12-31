'use strict';
// This script is served only by the disposable smoke-test server. Load the actual
// admin page in its same-origin preview mode so Helmet and all assets are active.
(async function checkLayout() {
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  async function waitFor(condition, message) {
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
      if (condition()) return;
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    throw new Error(typeof message === 'function' ? message() : message);
  }
  const login = await fetch('/api/admin/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'manager', password: 'manager-pass-123' })
  });
  check(login.ok, 'Smoke manager login failed');
  sessionStorage.setItem('adm-tab', 'ops');
  localStorage.setItem('panelTheme', 'light');
  const frame = document.createElement('iframe');
  frame.width = '360';
  frame.height = '820';
  frame.src = '/admin.html?sizeedit=1';
  document.body.appendChild(frame);
  const get = selector => frame.contentDocument.querySelector(selector);
  await waitFor(() => get('.ops-hash') && get('.ops-metric') && get('.ops-event') && get('.admin-top .apk-language-toggle'), 'Missing initial report, metrics or notification');
  const doc = frame.contentDocument;
  const css = element => frame.contentWindow.getComputedStyle(element);
  const rows = () => [...doc.querySelectorAll('#opsScanDetails article:not([hidden])')];
  const digest = get('.ops-digest');
  check(rows().length === 3 && !digest.open, 'Expected three compact results');
  get('.ops-server summary').click();
  get('.ops-digest summary').click();
  const hash = get('.ops-hash');
  check(hash.textContent === 'abc123ef'.repeat(8), 'The complete digest must be preserved');
  check(css(hash).direction === 'ltr' && css(hash).unicodeBidi === 'isolate', 'Digest direction');
  check(get('.ops-file-head bdi').textContent === 'A'.repeat(80), 'Long app name changed');
  check(css(get('#opsScanDetails')).display === 'grid', 'Scan stylesheet was blocked');
  const widths = [320, 360, 390, 430, 768, 1024, 1440];
  const select = get('.adm-mobile select');
  function choose(key) {
    select.value = key;
    select.dispatchEvent(new Event('change'));
    check(!!get('#opsPanel').offsetWidth === (key === 'ops'), 'Section isolation ' + key);
  }
  await waitFor(() => doc.documentElement.dataset.panelTpl === 'material', 'Missing Material panel template');
  function checkWidths(language, theme) {
    for (const width of widths) {
      frame.width = String(width);
      const root = doc.documentElement;
      const label = language + ' ' + theme + ' ' + width;
      // In RTL Chrome reserves the scrollbar on the left. Measure within the
      // zero-margin body's content edges, independently of the scrollbar side.
      const bounds = doc.body.getBoundingClientRect();
      check(Math.abs(bounds.width - root.clientWidth) <= 1, label + ' body width');
      check(root.scrollWidth <= root.clientWidth + 1, label + ' document overflow ' + root.scrollWidth + '/' + root.clientWidth);
      check(hash.clientWidth > 0 && hash.scrollWidth <= hash.clientWidth + 1, label + ' hash overflow');
      check(get('.adm-mobile select').value === 'ops', label + ' selected section');
      check((get('.adm-mobile').offsetWidth > 0) === (width <= 900), label + ' navigation mode');
      for (const node of doc.querySelectorAll('.adm-nav, .admin-top, #opsPanel, #opsPanel *')) {
        if (!node.clientWidth) continue;
        const rect = node.getBoundingClientRect();
        check(node.scrollWidth <= node.clientWidth + 1 && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1,
          label + ' overflow in ' + (node.id || node.className || node.tagName) + ' ' + node.scrollWidth + '/' + node.clientWidth + ' at ' + [rect.left, rect.right] + ' in ' + [bounds.left, bounds.right]);
      }
    }
  }
  for (const language of ['fa', 'en']) {
    if (language === 'en') get('.admin-top .apk-language-toggle').click();
    check(css(get('#opsPanel')).direction === (language === 'fa' ? 'rtl' : 'ltr'), 'Wrong direction in ' + language);
    if (language === 'en') {
      check(get('#opsScanCount').textContent === '3 of 3 files', 'Untranslated counter');
      check(!/[\u0600-\u06ff]/.test(get('#opsPanel').innerText), 'Untranslated text in scan');
      check(get('.adm-mobile select').selectedOptions[0].text.includes('Health'), 'Untranslated menu');
    }
    check(doc.documentElement.dataset.theme === 'light', 'Expected light theme');
    checkWidths(language, 'light');
    get('.panel-theme').click();
    check(doc.documentElement.dataset.theme === 'dark', 'Expected dark theme');
    checkWidths(language, 'dark');
    get('.panel-theme').click(); // auto
    get('.panel-theme').click(); // light
  }
  get('.admin-top .apk-language-toggle').click();
  check(digest.open && get('#opsScanCount').textContent === '۳ از ۳ فایل', 'Language round trip lost state');
  get('.admin-top .apk-language-toggle').click();
  check(doc.documentElement.lang === 'en', 'English language was not restored for upload-panel checks');
  for (const status of ['error', 'warning', 'ok']) {
    get('.ops-scan-stats [data-status="' + status + '"]').click();
    check(rows().length === 1 && rows()[0].dataset.status === status, 'Wrong filter ' + status);
  }
  for (const key of ['files', 'upload', 'backup', 'updater']) {
    choose(key);
    for (const width of [320, 360, 390]) {
      frame.width = String(width);
      const root = doc.documentElement;
      check(root.scrollWidth <= root.clientWidth + 1, key + ' overflow ' + root.scrollWidth + '/' + root.clientWidth);
    }
    if (key === 'upload') {
      check(!!get('#newDirectUrl') && !!get('#newDirectSha256') && !!get('#newDirectPublish'), 'Direct URL publishing controls are missing');
      check(get('label[for="newDirectUrl"]').textContent.includes('Direct download URL (HTTPS)'), 'Direct URL label is not translated in English: ' + JSON.stringify(get('label[for="newDirectUrl"]').textContent) + ' / lang=' + doc.documentElement.lang);
      check(get('#newDirectPublish').textContent.includes('Fetch and publish from URL'), 'Direct URL publish action is not translated in English');
      check(get('#edRemoteApply').textContent.includes('Fetch and replace from URL'), 'Direct URL replacement action is not translated in English');
      for (const width of [320, 360, 390]) {
        frame.width = String(width);
        const box = get('.upload-method-link');
        const bounds = doc.body.getBoundingClientRect();
        const rect = box.getBoundingClientRect();
        check(box.scrollWidth <= box.clientWidth + 1 && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1,
          'Direct URL panel overflows at ' + width + 'px');
        for (const id of ['newDirectUrl', 'newDirectSha256']) {
          const field = get('#' + id), fieldRect = field.getBoundingClientRect();
          check(field.scrollWidth <= field.clientWidth + 1 && fieldRect.left >= rect.left - 1 && fieldRect.right <= rect.right + 1,
            id + ' overflows at ' + width + 'px');
        }
      }
    }
  }
  choose('ops');
  await waitFor(() => !get('#opsRefresh').disabled, 'Refresh stuck');
  check(digest.open, 'Refreshing the same report closed the selected digest');
  check(!get('#opsScan').disabled, 'Start button is disabled');
  get('#opsScan').click();
  check(get('#opsScan').disabled, 'Scan request did not start');
  await waitFor(() => get('#opsScanState').dataset.state === 'completed' && rows().length === 1 &&
    get('.ops-file-head bdi').textContent === 'Smoke ZIP', () =>
    'Live scan did not replace report: ' + [get('#opsScanState').dataset.state, get('#opsScanLive').textContent, rows().length].join(' / '));
  check(get('.ops-hash').textContent.length === 64 && get('#opsProgressBar').getAttribute('aria-valuenow') === '100', 'Live scan incomplete');
  console.info('SCAN_LAYOUT_RESULT PASS: scan layout fa/en light/dark ' + widths.join(', ') + ' and live scan');
})().catch(error => { console.error('SCAN_LAYOUT_RESULT FAIL: ' + error.message); });
