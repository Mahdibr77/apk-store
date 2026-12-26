(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, root = document.documentElement, T = window.SiteTemplates;
  var VARS = { '--primary': 'primary', '--secondary': 'secondary', '--bg': 'background', '--surface': 'surface', '--text': 'text', '--muted': 'muted' };
  var EDIT = [['primary', 'رنگ اصلی'], ['secondary', 'رنگ دوم'], ['background', 'پس‌زمینه'], ['surface', 'کادرها'], ['text', 'متن']];
  var BASE = { background: '#0b1020', surface: '#151b2d', primary: '#7c5cff', secondary: '#4f8cff', text: '#eef1f8', theme: 'dark', radius: 20 };
  var MODES = { auto: '🌓 خودکار', light: '☀️ روشن', dark: '🌙 تاریک' }, mode = 'auto';
  var saved = { key: '', style: {}, logo: '' }, preview = null, logo = '', loaded = false;
  var mq = window.matchMedia('(prefers-color-scheme: light)');
  try { mode = MODES[localStorage.getItem('panelTheme')] ? localStorage.getItem('panelTheme') : 'auto'; } catch (_) {}
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }
  function btn(text, cls, fn) { var b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; }
  function json(u, o) { return fetch(u, o).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'خطا'); return j; }); }); }
  function say(t, ok) { $('panelLogoMsg').className = 'msg ' + (ok === false ? 'err' : 'ok'); $('panelLogoMsg').textContent = t; }
  function find(key) { return (key && T && T.get(key)) || null; }
  function preset(key) { var t = find(key); return t ? t.preset : BASE; }

  // ---------- اعمال ظاهر روی خود پنل ----------
  var themeBtn = btn('', 'btn sec sm panel-theme', function () {
    mode = mode === 'auto' ? 'light' : mode === 'light' ? 'dark' : 'auto';
    try { localStorage.setItem('panelTheme', mode); } catch (_) {}
    paint();
  });
  // داخل سربرگ تا روی محتوا (مثلاً درصد آپلود) نیفتد
  (document.querySelector('.admin-top-actions') || document.body).appendChild(themeBtn);
  function paint() {
    var now = preview || saved, p = find(now.key) ? preset(now.key) : null, own = now.style || {};
    var look = p ? (p.theme === 'light' ? 'light' : 'dark') : 'dark';
    // در پیش‌نمایش، خودِ قالب دیده می‌شود؛ بعد از ذخیره، انتخاب تاریک/روشن حاکم است
    var theme = preview && p ? look : mode === 'auto' ? (mq.matches ? 'light' : 'dark') : mode;
    root.dataset.panelTpl = now.key || 'default'; root.dataset.theme = theme; themeBtn.textContent = MODES[mode];
    Object.keys(VARS).concat('--radius').forEach(function (v) { root.style.removeProperty(v); });
    Object.keys(VARS).forEach(function (v) {
      var k = VARS[v], val = own[k] || (p && p[k]);
      if (val && (theme === look || k === 'primary' || k === 'secondary')) root.style.setProperty(v, val);
    });
    var radius = own.radius || (p && p.radius);
    if (radius) root.style.setProperty('--radius', Number(radius) + 'px');
    delete root.dataset.cardStyle; delete root.dataset.shadow;
    if (p && p.cardStyle) root.dataset.cardStyle = p.cardStyle;
    if (p && p.shadow) root.dataset.shadow = p.shadow;
  }
  function panelLogo(url) {
    if (!url) return;
    document.querySelectorAll('.brand-mark').forEach(function (box) {
      var img = el('img', 'logo-img contain'); img.src = url; img.alt = '';
      box.textContent = ''; box.classList.add('has-logo'); box.appendChild(img);
    });
  }
  mq.addEventListener('change', paint);
  paint();

  // ---------- گالری ----------
  function norm(x) { return String(x).toLowerCase().replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s\-_]+/g, ''); }
  function cards() {
    var q = norm($('panelTplQ').value), box = $('panelTplHits'), keep = box.scrollTop, cur = (preview || saved).key;
    box.textContent = '';
    [{ key: '', name: 'پیش‌فرض پنل', tags: '', preset: BASE }].concat(T ? T.list : []).filter(function (t) { return !q || norm(t.name + t.tags + t.key).indexOf(q) > -1; }).forEach(function (t) {
      var c = el('div', 'tp-card' + (t.key === cur ? ' on' : '')), art = el('span', 'tp-art'), p = t.preset, acts = el('div', 'tp-acts');
      [['--tp-bg', p.background], ['--tp-sf', p.surface], ['--tp-a', p.primary], ['--tp-b', p.secondary]].forEach(function (x) { if (x[1]) art.style.setProperty(x[0], x[1]); });
      art.append(el('span', 'tp-bar'), el('span', 'tp-box'), el('span', 'tp-btn'));
      acts.append(btn('👁 پیش‌نمایش', 'btn sec sm', function () { open(t); }), btn('✓ انتخاب', 'btn sm', function () { open(t); commit(); }));
      c.append(art, el('span', 'tp-name', t.name + (t.key === saved.key ? ' (فعال)' : '')), acts);
      box.appendChild(c);
    });
    if (!box.firstChild) box.appendChild(el('span', 'tp-empty', '🔍 قالبی پیدا نشد'));
    box.scrollTop = keep;
  }

  // ---------- پیش‌نمایش و ویرایش ----------
  var bar = el('div', 'tp-preview'); bar.hidden = true; document.body.appendChild(bar);
  function close() { preview = null; bar.hidden = true; themeBtn.hidden = false; paint(); cards(); }
  function open(t) {
    preview = { key: t.key, style: t.key === saved.key ? Object.assign({}, saved.style) : {} };
    var head = el('div', 'tp-head'), body = el('div', 'tp-edit'), acts = el('div', 'tp-acts');
    bar.textContent = ''; bar.hidden = false; themeBtn.hidden = true;
    head.append(el('strong', '', '👁 پیش‌نمایش: ' + t.name), btn('▾ کوچک/بزرگ', 'btn sec sm', function () { body.hidden = !body.hidden; }));
    EDIT.forEach(function (f) {
      var l = el('label', '', f[1]), i = el('input'); i.type = 'color';
      var v = preview.style[f[0]] || t.preset[f[0]] || BASE[f[0]];
      i.value = /^#[0-9a-f]{6}$/i.test(v) ? v : BASE[f[0]];
      i.oninput = function () { preview.style[f[0]] = i.value; paint(); };
      l.appendChild(i); body.appendChild(l);
    });
    var rl = el('label', 'tp-wide', 'گردی گوشه‌ها'), r = el('input'); r.type = 'range'; r.min = 8; r.max = 32;
    r.value = preview.style.radius || t.preset.radius || 20; r.oninput = function () { preview.style.radius = +r.value; paint(); };
    rl.appendChild(r); body.appendChild(rl);
    body.appendChild(btn('↺ رنگ‌های خود قالب', 'btn sec sm tp-wide', function () { saved.key === t.key && (saved.style = {}); open(t); }));
    acts.append(btn('ذخیره', 'btn', function () { commit(); }), btn('📐 ذخیره و تنظیم اندازه‌ها', 'btn sec sm', function () { commit('/panel-editor.html'); }), btn('لغو', 'btn sec sm', close));
    bar.append(head, body, acts);
    paint(); cards();
  }
  // ویرایشگر زنده با این، قالب را بدون ذخیره نشان می‌دهد
  window.PanelLook = { show: function (key) { preview = { key: key, style: key === saved.key ? saved.style : {} }; paint(); } };
  function commit(go) {
    var p = preview || saved;
    json('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ panelTemplate: p.key, panelStyle: p.style, panelLogoImage: logo }) })
      .then(function () { saved = { key: p.key, style: p.style, logo: logo }; panelLogo(logo); close(); say('ذخیره شد.'); if (go) location.href = go; else if (!logo) location.reload(); })
      .catch(function (e) { say(e.message, false); });
  }

  // ---------- بارگذاری ----------
  fetch('/api/site-settings', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (s) {
    saved = { key: s.panelTemplate || '', style: s.panelStyle || {}, logo: s.panelLogoImage || '' }; paint(); panelLogo(saved.logo);
  }).catch(function () {});
  function load() {
    if (loaded) return;
    loaded = true;
    json('/api/admin/me').then(function (me) {
      if (!me.perms.panel) return;
      return Promise.all([json('/api/site-settings', { cache: 'no-store' }), json('/api/admin/logos')]).then(function (r) {
        saved = { key: r[0].panelTemplate || '', style: r[0].panelStyle || {}, logo: r[0].panelLogoImage || '' }; logo = saved.logo;
        var box = $('panelLogos'), mark = function () { Array.prototype.forEach.call(box.children, function (b) { b.classList.toggle('on', b.dataset.url === logo); }); };
        box.textContent = r[1].length ? '' : 'هنوز لوگویی آپلود نشده.';
        r[1].forEach(function (url) {
          var b = btn('', '', function () { logo = url; mark(); }), img = el('img');
          b.dataset.url = url; b.setAttribute('aria-label', 'انتخاب لوگو'); img.src = url; img.alt = ''; img.loading = 'lazy'; b.appendChild(img); box.appendChild(b);
        });
        mark(); $('panelLogoClear').onclick = function () { logo = ''; mark(); };
        $('panelPanel').hidden = false; cards();
      });
    }).catch(function () { loaded = false; });
  }
  load();
  new MutationObserver(load).observe($('dash'), { attributes: true, attributeFilter: ['hidden', 'class'] });
  new MutationObserver(load).observe($('usersPanel'), { attributes: true, attributeFilter: ['hidden'] });
  $('panelTplQ').oninput = $('panelTplGo').onclick = function () { $('panelTplHits').scrollTop = 0; cards(); };
  $('panelSave').onclick = function () { commit(); };
})();
