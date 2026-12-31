(function () {
  var apps = [], settings = null;
  var adTimer = null, adLocked = false, adInitialized = false;
  var fmt = function (b) { return b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; };
  var nf = new Intl.NumberFormat(document.documentElement.lang === 'en' ? 'en-US' : 'fa-IR');
  function $(i) { return document.getElementById(i); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  var THEME_KEY = 'apk-store-theme-choice-v1';
  function themeChoice() { try { return localStorage.getItem(THEME_KEY) || 'site'; } catch (_) { return 'site'; } }
  function effectiveTheme(s) { var choice = themeChoice(); if (choice !== 'site') return choice; var siteTheme = (s && s.theme) || 'dark'; return siteTheme === 'off' ? 'auto' : siteTheme; }
  function paintThemeButton() {
    var b = $('themeToggle'); if (!b) return;
    var c = themeChoice(), labels = { site: 'تم: انتخاب سایت', dark: 'تم: تاریک', light: 'تم: روشن', auto: 'تم: خودکار' };
    b.textContent = (c === 'light' ? '☀ ' : c === 'dark' ? '☾ ' : '◐ ') + labels[c];
    b.title = 'برای تغییر پوسته کلیک کن؛ این انتخاب فقط روی همین مرورگر ذخیره می‌شود.';
  }

  function safeTelegramHref(raw) {
    if (!raw || typeof raw !== 'string') return '';
    var s = raw.trim();
    if (!s) return '';
    if (s.charAt(0) === '@') s = s.slice(1);
    if (/^[A-Za-z0-9_]{3,64}$/.test(s)) return 'https://t.me/' + s;
    if (/^(?:t\.me|www\.t\.me|telegram\.me|www\.telegram\.me)\//i.test(s)) s = 'https://' + s;
    try {
      var u = new URL(s);
      var h = u.hostname.toLowerCase();
      if (u.protocol === 'tg:') return u.href;
      if ((u.protocol === 'https:' || u.protocol === 'http:') && (h === 't.me' || h === 'www.t.me' || h === 'telegram.me' || h === 'www.telegram.me')) {
        u.protocol = 'https:';
        return u.href;
      }
    } catch (_) {}
    return '';
  }

  function safeAdHref(raw) {
    if (!raw || typeof raw !== 'string') return '';
    var s = raw.trim();
    if (!s) return '';
    try {
      if (s.charAt(0) === '/') {
        if (s.slice(0, 2) === '//') return '';
        var local = new URL(s, window.location.origin);
        if (local.origin !== window.location.origin) return '';
        return local.pathname + local.search + local.hash;
      }
      var u = new URL(s);
      if (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'tg:') return u.href;
    } catch (_) {}
    return '';
  }

  function applySupport(s) {
    var href = (s && s.supportEnabled) ? safeTelegramHref(s.supportTelegram) : '';
    var label = (s && s.supportLabel) ? s.supportLabel : 'پشتیبانی تلگرام';
    var pos = (s && s.supportPosition) || 'both';
    var fab = $('supportFab'), fabTxt = $('supportFabText'), hdr = $('supportHeaderLink'), ftr = $('supportFooterLink');
    if (!href) {
      if (fab) fab.hidden = true;
      if (hdr) hdr.hidden = true;
      if (ftr) ftr.hidden = true;
      return;
    }
    var showFab = pos === 'both' || pos === 'floating';
    var showHF = pos === 'both' || pos === 'header';
    if (fab) { fab.href = href; if (fabTxt) fabTxt.textContent = label; fab.hidden = !showFab; }
    if (hdr) { hdr.href = href; hdr.textContent = '✈ ' + label; hdr.hidden = !showHF; }
    if (ftr) { ftr.href = href; ftr.textContent = label; ftr.hidden = !showHF; }
  }

  function stopAdTimer() {
    if (adTimer) { clearInterval(adTimer); adTimer = null; }
  }

  // امضای محتوای تبلیغ: اگر مدیر تبلیغ را عوض کند، حتی کسی که نسخه‌ی قبلی را دیده دوباره نسخه‌ی جدید را می‌بیند.
  var AD_SEEN_KEY = 'apk-store-ad-seen-v2';
  function adSignature(s) {
    var str = [s.adTitle, s.adText, s.adImage, s.adLink, s.adBtnText, s.adDuration, s.adCloseMode, s.adNewTab].join('\u0001'), h = 5381, i;
    for (i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return String(h >>> 0);
  }

  function shouldShowAd(s) {
    if (!s || !s.adEnabled) return false;
    var hasBody = !!(s.adTitle || s.adText || s.adImage || safeAdHref(s.adLink));
    if (!hasBody) return false;
    var freq = s.adFrequency || 'always', sig = adSignature(s);
    if (freq === 'session') {
      try { if (sessionStorage.getItem(AD_SEEN_KEY) === sig) return false; } catch (_) {}
    } else if (freq === 'daily') {
      try {
        var rec = JSON.parse(localStorage.getItem(AD_SEEN_KEY) || 'null');
        if (rec && rec.sig === sig && rec.ts && (Date.now() - rec.ts) < 86400000) return false;
      } catch (_) {}
    }
    return true;
  }

  function markAdSeen(s) {
    var freq = (s && s.adFrequency) || 'always', sig = adSignature(s);
    if (freq === 'session') {
      try { sessionStorage.setItem(AD_SEEN_KEY, sig); } catch (_) {}
    } else if (freq === 'daily') {
      try { localStorage.setItem(AD_SEEN_KEY, JSON.stringify({ ts: Date.now(), sig: sig })); } catch (_) {}
    }
  }

  function initAd(s) {
    if (adInitialized) return;
    adInitialized = true;
    var modal = $('adModal');
    var preview = /[?&]adpreview=1(&|$)/.test(location.search);   // لینک «پیش‌نمایش» پنل مدیریت: بدون توجه به روشن/خاموش و دفعات نمایش
    if (!modal || (!preview && (tplPrev || !shouldShowAd(s)))) return;   // در پیش‌نمایش قالب، پنجره‌ی تبلیغ مزاحم نمی‌شود

    var img = $('adImg'), title = $('adTitle'), text = $('adText'), note = $('adTimerNote'), btn = $('adActionBtn'), closeBtn = $('adCloseBtn');
    if (s.adImage) {
      img.hidden = false;
      img.onerror = function () { img.hidden = true; };
      img.src = s.adImage;
    } else {
      img.hidden = true;
      img.removeAttribute('src');
    }
    var emptyPreview = preview && !(s.adTitle || s.adText || s.adImage || safeAdHref(s.adLink));
    title.textContent = s.adTitle || (emptyPreview ? 'هنوز محتوای تبلیغ را ذخیره نکرده‌ای' : '');
    title.hidden = !(s.adTitle || emptyPreview);
    text.textContent = s.adText || '';
    text.hidden = !s.adText;

    var linkHref = safeAdHref(s.adLink);
    if (linkHref) {
      btn.href = linkHref;
      btn.textContent = s.adBtnText || 'مشاهده';
      if (s.adNewTab !== false) { btn.target = '_blank'; btn.rel = 'noopener noreferrer'; }
      else { btn.removeAttribute('target'); btn.removeAttribute('rel'); }
      btn.hidden = false;
    } else {
      btn.hidden = true;
    }

    var dur = Math.max(0, Math.min(120, Math.round(Number(s.adDuration) || 0)));
    var mode = s.adCloseMode || 'instant';
    var rem = dur, xBtn = $('adCloseX'), barWrap = $('adProgress'), bar = $('adBar'), actions = $('adActions');
    stopAdTimer();

    // نوار زمان باقی‌مانده
    barWrap.hidden = dur <= 0;
    bar.style.transition = 'none'; bar.style.width = '100%';

    function setLocked(locked) {
      adLocked = locked;
      xBtn.hidden = locked;        // ضربدر فقط وقتی بستن مجاز است نمایش داده می‌شود
      closeBtn.disabled = locked;
    }
    function paintTimer() {
      if (mode === 'instant') {
        // ضربدر از همان ابتدا فعال است؛ اگر مدت > ۰ باشد بعد از آن خودکار بسته می‌شود
        setLocked(false);
        closeBtn.hidden = true;
        note.hidden = !(rem > 0);
        if (rem > 0) note.textContent = 'این پنجره تا ' + nf.format(rem) + ' ثانیه دیگر خودکار بسته می‌شود.';
      } else if (mode === 'auto') {
        closeBtn.hidden = false;
        if (rem > 0) {
          setLocked(true);
          closeBtn.textContent = 'بستن خودکار (' + nf.format(rem) + ')';
          note.hidden = false;
          note.textContent = 'این پنجره تا ' + nf.format(rem) + ' ثانیه دیگر خودکار بسته می‌شود.';
        } else { setLocked(false); closeBtn.textContent = 'بستن ✕'; note.hidden = true; }
      } else {
        closeBtn.hidden = false;
        if (rem > 0) {
          setLocked(true);
          closeBtn.textContent = 'بستن (' + nf.format(rem) + ' ثانیه)';
          note.hidden = false;
          note.textContent = 'لطفاً ' + nf.format(rem) + ' ثانیه صبر کنید...';
        } else { setLocked(false); closeBtn.textContent = 'بستن تبلیغ ✕'; note.hidden = true; }
      }
      actions.hidden = btn.hidden && closeBtn.hidden;
    }

    paintTimer();
    try {
      if (!modal.open && !$('pd').open) modal.showModal();
    } catch (_) { return; }
    if (!preview) markAdSeen(s);

    if (dur > 0) {
      // نوار زمان به‌صورت نرم و خطی تا صفر کم می‌شود
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        bar.style.transition = 'width ' + dur + 's linear'; bar.style.width = '0%';
      }); });
      adTimer = setInterval(function () {
        rem -= 1;
        if (rem <= 0) {
          rem = 0;
          stopAdTimer();
          if (mode === 'auto' || mode === 'instant') { closeAd(); return; }
        }
        paintTimer();
      }, 1000);
    }
  }

  function closeAd() {
    stopAdTimer();
    adLocked = false;
    var m = $('adModal');
    if (m && m.open) m.close();
  }

  var adModal = $('adModal');
  if (adModal) {
    adModal.addEventListener('cancel', function (e) {
      if (adLocked) e.preventDefault();
      else stopAdTimer();
    });
    adModal.addEventListener('close', function () {
      adLocked = false;
      stopAdTimer();
    });
    // کلیک روی فضای تیره‌ی بیرون از تبلیغ (فقط وقتی بستن مجاز است)
    adModal.addEventListener('click', function (e) {
      if (adLocked || e.target !== adModal) return;
      var r = adModal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeAd();
    });
  }
  if ($('adCloseBtn')) $('adCloseBtn').addEventListener('click', function () { if (!adLocked) closeAd(); });
  if ($('adCloseX')) $('adCloseX').addEventListener('click', function () { if (!adLocked) closeAd(); });

  // پیش‌نمایش قالب از پنل مدیریت: /?tplpreview=نام‌قالب
  var tplPrev = (function () {
    var m = /[?&]tplpreview=([a-z-]+)/.exec(location.search);
    return (m && window.SiteTemplates && window.SiteTemplates.get(m[1])) || null;
  })();
  function showTplBar(t) {
    if (window.self !== window.top) return;
    var b = el('div', 'tpl-bar'); b.id = 'tplBar';
    var m = el('span', '', '👁 پیش‌نمایش قالب '); m.appendChild(el('strong', '', '«' + t.name + '»')); m.appendChild(document.createTextNode(' — هنوز روی سایت اعمال نشده است'));
    var a = el('a', '', 'بستن پیش‌نمایش'); a.href = '/';
    b.appendChild(m); b.appendChild(a); document.body.appendChild(b);
  }

  function applyLogo(s) {
    [['.brand-mark', '⬡'], ['.hero-orb', '']].forEach(function (x) {
      var box = document.querySelector(x[0]);
      if (!box) return;
      var fallback = function () { box.classList.remove('has-logo'); box.textContent = ''; box.appendChild(el('span', '', s.logoSymbol || x[1])); };
      if (!s.logoImage) return fallback();
      var img = el('img', s.logoFit === 'contain' ? 'logo-img contain' : 'logo-img');
      img.alt = ''; img.onerror = fallback; img.src = s.logoImage;
      box.textContent = ''; box.classList.add('has-logo'); box.appendChild(img);
    });
    var icon = document.querySelector('link[rel="icon"]');
    if (icon && s.logoImage) { icon.removeAttribute('type'); icon.href = s.logoImage; }
  }

  function applySettings(s) {
    settings = s || {};
    if (tplPrev) settings = Object.assign({}, settings, tplPrev.preset, { template: tplPrev.key });   // پیش‌نمایش قالب: فقط در همین صفحه، بدون ذخیره
    var r = document.documentElement, theme = effectiveTheme(settings);
    r.dataset.template = /^[a-z-]+$/.test(settings.template || '') ? settings.template : 'classic';
    if (tplPrev && !$('tplBar')) showTplBar(tplPrev);
    r.dataset.theme = theme; r.dataset.glass = settings.glass === false ? 'off' : 'on'; r.dataset.density = settings.density || 'comfortable';
    [['--primary', 'primary'], ['--secondary', 'secondary']].forEach(function (x) { if (settings[x[1]]) r.style.setProperty(x[0], settings[x[1]]); });
    r.style.setProperty('--content-width', Math.max(900, Math.min(1500, Number(settings.contentWidth) || 1160)) + 'px');
    r.dataset.cardStyle = settings.cardStyle || 'glass'; r.dataset.motion = settings.motion === false ? 'off' : 'on'; r.dataset.shadow = settings.shadow || 'medium';
    var fnt = settings.font || 'vazirmatn';
    if (fnt.indexOf('custom:') === 0) { r.dataset.font = 'custom'; r.style.setProperty('--ff-custom', '"UF-' + fnt.slice(7).replace(/[^a-zA-Z0-9]/g, '') + '"'); }
    else { r.dataset.font = fnt; r.style.removeProperty('--ff-custom'); }

    var siteTheme = settings.theme || 'dark';
    var prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    var resolvedTheme = theme === 'auto' ? (prefersLight ? 'light' : 'dark') : theme;
    var siteResolved = siteTheme === 'light' ? 'light' : 'dark';
    var applyCustomPalette = (themeChoice() === 'site' && (siteTheme === 'dark' || siteTheme === 'light')) || (resolvedTheme === siteResolved);

    ['--bg', '--surface', '--text', '--muted'].forEach(function (v) { r.style.removeProperty(v); });
    if (applyCustomPalette) {
      [['--bg', 'background'], ['--surface', 'surface'], ['--text', 'text'], ['--muted', 'muted']].forEach(function (x) {
        if (settings[x[1]]) r.style.setProperty(x[0], settings[x[1]]);
      });
    }

    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', resolvedTheme === 'light' ? (applyCustomPalette && settings.background ? settings.background : '#f3f5fa') : (applyCustomPalette && settings.background ? settings.background : '#0b1020'));

    r.style.setProperty('--blur', Math.max(0, Math.min(24, Number(settings.blur == null ? 16 : settings.blur) || 0)) + 'px');
    r.style.setProperty('--radius', Math.max(8, Math.min(32, Number(settings.radius == null ? 20 : settings.radius) || 20)) + 'px');

    var wallpaperLayer = $('wallpaperLayer');
    if (wallpaperLayer) {
      if (settings.wallpaper) {
        wallpaperLayer.style.backgroundImage = 'url(' + JSON.stringify(settings.wallpaper) + ')';
        wallpaperLayer.style.opacity = String(Math.max(0, Math.min(100, Number(settings.wallpaperOpacity == null ? 100 : settings.wallpaperOpacity))) / 100);
        wallpaperLayer.style.filter = 'blur(' + Math.max(0, Math.min(30, Number(settings.wallpaperBlur) || 0)) + 'px)';
        wallpaperLayer.hidden = false;
      } else { wallpaperLayer.style.backgroundImage = 'none'; wallpaperLayer.hidden = true; }
    }
    if (settings.siteName) { document.title = settings.siteName; $('siteName').textContent = settings.siteName; }
    if (settings.tagline !== undefined) { $('tagline').textContent = settings.tagline; $('tagline').hidden = !settings.tagline; }
    if (settings.footer !== undefined) { $('footerText').textContent = settings.footer; }

    var dl = /^(1?\d)-(\d)-(\d)(?::(#[0-9a-f]{6}|x),(#[0-9a-f]{6}|x),(#[0-9a-f]{6}|x))?$/i.exec(settings.dlStyle || '');
    ['--dl-a', '--dl-b', '--dl-t'].forEach(function (v, i) { if (dl && dl[4 + i] && dl[4 + i] !== 'x') r.style.setProperty(v, dl[4 + i]); else r.style.removeProperty(v); });
    if (dl) { r.dataset.dlM = dl[1]; r.dataset.dlS = dl[2]; r.dataset.dlA = dl[3]; } else { delete r.dataset.dlM; delete r.dataset.dlS; delete r.dataset.dlA; }
    window.dlClickCfg = settings.dlClick || {};
    window.dlHoverCfg = settings.dlHover || {};
    var now = window.DlClick.merge(window.dlClickCfg[window.DlClick.device()]);
    if (now.on) delete r.dataset.dlPress; else r.dataset.dlPress = 'off';
    applyLogo(settings);
    paintThemeButton();
    applySupport(settings);
  }

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    if (mq.addEventListener) mq.addEventListener('change', function () {
      if (themeChoice() === 'auto' || (themeChoice() === 'site' && settings && (settings.theme === 'auto' || settings.theme === 'off'))) applySettings(settings || {});
    });
  }
  var themeButton = $('themeToggle');
  if (themeButton) themeButton.addEventListener('click', function () {
    var order = ['site', 'dark', 'light', 'auto'], current = themeChoice(), next = order[(order.indexOf(current) + 1) % order.length];
    try { if (next === 'site') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, next); } catch (_) {}
    applySettings(settings || {});
  });

  function fillTypes() {
    var sel = $('t'), cur = sel.value, seen = {}; sel.length = 1;
    apps.forEach(function (a) { var ext = a.ext || 'file'; if (!seen[ext]) { seen[ext] = 1; var o = el('option', '', ext.toUpperCase()); o.value = ext; sel.appendChild(o); } });
    sel.value = cur;
  }
  var openHash = {}, flashIds = {};
  var DAY = 86400e3;
  function faDate(ms) {
    try { return new Intl.DateTimeFormat(document.documentElement.lang === 'en' ? 'en-US' : 'fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(ms)); }
    catch (_) { return new Date(ms).toLocaleDateString(); }
  }
  // نشان «جدید» تا ۳ روز بعد از آپلود و «به‌روز شد» تا ۳ روز بعد از جایگزینی فایل
  function freshness(a) {
    var now = Date.now();
    if (a.updatedAt && now - a.updatedAt < 3 * DAY) return 'به‌روز شد';
    if (now - a.createdAt < 3 * DAY) return 'جدید';
    return '';
  }
  function render() {
    var q = $('q').value.trim().toLowerCase(), t = $('t').value, box = $('list'); box.textContent = '';
    var items = apps.filter(function (a) { return (!q || a.name.toLowerCase().indexOf(q) > -1) && (!t || (a.ext || 'file') === t); });
    $('empty').hidden = items.length > 0; $('count').textContent = nf.format(items.length) + ' فایل';
    items.forEach(function (a) {
      var c = el('article', 'card' + (flashIds[a.id] ? ' flash' : '')), top = el('div', 'card-top'), ic, pic = a.icon || a.preview;
      if (pic) { ic = el('img', 'ic'); ic.src = pic; ic.alt = ''; ic.loading = 'lazy'; if (a.icon && a.iconBg) ic.style.backgroundColor = a.iconBg; } else ic = el('div', 'ic', a.name.charAt(0).toUpperCase());
      var w = el('div', 'card-title-wrap'), h = el('h3', '', a.name); h.appendChild(el('span', 'tag', (a.locked ? '🔒 ' : '') + (a.ext || 'file').toUpperCase()));
      var fresh = freshness(a); if (fresh) h.appendChild(el('span', 'tag tag-new', fresh));
      w.appendChild(h);
      var info = el('div', 'meta uc-info');
      [['نسخه', a.version || '—'], ['حجم', fmt(a.size)], ['دانلود', nf.format(a.downloads)]].forEach(function (p) {
        var cell = el('span', 'uc-cell'), v = el('b', '', p[1]); v.dir = 'auto';
        cell.appendChild(el('small', '', p[0])); cell.appendChild(v); info.appendChild(cell);
      });
      w.appendChild(info);
      top.appendChild(ic); top.appendChild(w); c.appendChild(top);
      var dates = 'آپلود: ' + faDate(a.createdAt) + (a.updatedAt ? ' · به‌روزرسانی: ' + faDate(a.updatedAt) : '');
      c.appendChild(el('div', 'meta dates', dates));
      if (a.desc) c.appendChild(el('p', 'desc', a.desc));
      if (a.locked) { var b = el('button', 'btn primary full', '🔒 دانلود با رمز'); b.onclick = function (ev) { if (b._wait) return;
        // صبر کوتاه تا افکت پیش از باز شدن پنجره‌ی رمز دیده شود
        var ms = window.DlClick.run(b, (window.dlClickCfg || {})[window.DlClick.device()], false, ev) || 0;
        b._wait = true; setTimeout(function () { b._wait = false; openPd(a); }, Math.min(ms, 1500)); }; c.appendChild(b); }
      else { var l = el('a', 'btn primary full', 'دانلود فایل  ↓'); l.href = '/download/' + encodeURIComponent(a.id); c.appendChild(l);
        // فقط ظاهر؛ خودِ لینک مثل قبل دانلود را انجام می‌دهد
        l.addEventListener('click', function (ev) { window.DlClick.run(l, (window.dlClickCfg || {})[window.DlClick.device()], true, ev); }); }
      var d = el('details', 'hash-details'); d.open = !!openHash[a.id]; d.addEventListener('toggle', function () { openHash[a.id] = d.open; }); d.appendChild(el('summary', '', 'نمایش SHA-256')); d.appendChild(el('code', '', a.sha256)); c.appendChild(d); box.appendChild(c);
    });
  }

  var pdApp = null;
  function openPd(a) { pdApp = a; $('pdName').textContent = a.name; $('pdPw').value = ''; $('pdMsg').textContent = ''; $('pd').showModal(); $('pdPw').focus(); }
  function unlock() {
    if (!pdApp) return; $('pdMsg').textContent = '';
    fetch('/api/files/' + encodeURIComponent(pdApp.id) + '/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $('pdPw').value }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) { if (!x.ok) { $('pdMsg').textContent = x.j.error || 'خطا'; return; } $('pd').close(); location.href = x.j.url; })
      .catch(function () { $('pdMsg').textContent = 'اتصال برقرار نشد.'; });
  }
  $('pdGo').onclick = unlock; $('pdCancel').onclick = function () { $('pd').close(); }; $('pdPw').addEventListener('keydown', function (e) { if (e.key === 'Enter') unlock(); });
  $('q').addEventListener('input', render); $('t').addEventListener('change', render);
  document.addEventListener('apk-store:languagechange', function (event) {
    nf = new Intl.NumberFormat(event.detail && event.detail.language === 'en' ? 'en-US' : 'fa-IR');
    fillTypes();
    render();
  });

  // بنرهای تبلیغاتی (بالا و پایین لیست فایل‌ها)
  function loadBanners() {
    if (!window.BannerKit) return;
    fetch('/api/banners')
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; })
      .then(function (list) {
        if (!Array.isArray(list)) list = [];
        var autoplay = !(settings && settings.motion === false);
        ['top', 'bottom'].forEach(function (place) {
          var zone = $('banner-' + place);
          if (zone) window.BannerKit.mount(zone, list.filter(function (b) { return b.placement === place; }), { autoplay: autoplay });
        });
      });
  }

  fetch('/api/site-settings')
    .then(function (r) { return r.ok ? r.json() : null; })
    .catch(function () { return null; })
    .then(function (s) {
      applySettings(s);
      if (s) initAd(s);
      loadBanners();
    });

  // به‌روزرسانی زنده: هر ۱۰ ثانیه (و وقتی دوباره به تب برمی‌گردی) لیست را می‌گیرد و فقط اگر تغییری بوده دوباره می‌کشد
  var lastJson = null, seen = null;
  function loadApps() {
    return fetch('/api/apps', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.text() : null; })
      .catch(function () { return null; })
      .then(function (t) {
        if (t === null) { if (lastJson === null) { lastJson = ''; render(); } return; }
        if (t === lastJson) return;
        var list; try { list = JSON.parse(t); } catch (_) { return; }
        if (!Array.isArray(list)) return;
        flashIds = {};
        var next = {};
        list.forEach(function (a) {
          var stamp = (a.updatedAt || a.createdAt) + ':' + a.size;
          next[a.id] = stamp;
          if (seen && seen[a.id] !== stamp) flashIds[a.id] = true;
        });
        seen = next; lastJson = t; apps = list;
        fillTypes(); render();
      });
  }
  loadApps();
  setInterval(function () { if (!document.hidden) loadApps(); }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) loadApps(); });
})();