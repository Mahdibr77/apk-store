(function (w, d) {
  'use strict';
  // [کلید، عنوان، کمینه، بیشینه، انتخابگر، ویژگی‌ها]
  var F = [
    ['icon', 'اندازه‌ی آیکون', 24, 220, '.card .ic', ['width', 'height']],
    ['cardW', 'عرض کارت', 110, 700], ['cardH', 'کمترین ارتفاع کارت', 0, 600, '.card', ['min-height']],
    ['pad', 'فاصله‌ی داخل کارت', 0, 40, '.card', ['padding']], ['inner', 'فاصله‌ی اجزای کارت', 0, 30, '.card', ['gap']],
    ['space', 'فاصله‌ی بین کارت‌ها', 0, 50, '#list', ['gap']], ['radius', 'گردی گوشه‌ی کارت', 0, 48, '.card', ['border-radius']],
    ['title', 'متن نام فایل', 8, 30, '.card h3', ['font-size']], ['meta', 'متن مشخصات و تاریخ', 7, 20, '.card .meta', ['font-size']],
    ['desc', 'متن توضیحات', 7, 22, '.card .desc', ['font-size']], ['btnF', 'متن دکمه', 8, 22, '.card .btn', ['font-size']],
    ['btnP', 'ضخامت دکمه', 0, 24, '.card .btn', ['padding-top', 'padding-bottom']],
    ['hero', 'متن تیتر اصلی', 14, 60, '.hero h1', ['font-size']], ['heroP', 'فاصله‌ی بالا و پایین تیتر', 0, 80, '.hero', ['padding-top', 'padding-bottom']],
    ['logo', 'اندازه‌ی لوگوی بالا', 20, 90, '.brand-mark', ['width', 'height']], ['bar', 'فاصله‌ی داخل کادر جستجو', 0, 30, '.toolbar', ['padding']]
  ];
  function rules(tpl, v) {
    var P = 'html[data-template="' + tpl + '"] ', out = [];
    var t = w.SiteTemplates && w.SiteTemplates.get(tpl);
    F.forEach(function (f) {
      var n = Number(v[f[0]]);
      if (v[f[0]] == null || !isFinite(n)) return;
      n = Math.min(f[3], Math.max(f[2], Math.round(n)));
      if (f[0] === 'cardW') {
        if (tpl === 'vitrin') out.push(P + '#list.grid{grid-auto-columns:' + n + 'px!important}');
        else if (/-slide$/.test(tpl)) out.push(P + '#list .card{flex:0 0 ' + n + 'px!important}');
        else if (t && t.layout === 'list') out.push(P + '#list{max-width:' + n + 'px!important;margin-inline:auto!important}');
        else out.push(P + '#list.grid{grid-template-columns:repeat(auto-fill,minmax(0,min(100%,' + n + 'px)))!important;justify-content:center!important}');
        return;
      }
      var css = f[5].map(function (p) { return p + ':' + n + 'px!important'; }).join(';');
      if (f[0] === 'icon') css += ';flex:none!important';
      out.push(P + f[4] + '{' + css + '}');
    });
    // تنظیمات لمسی هر جزء: کلیدهایی مثل title_fw
    E.forEach(function (e) {
      var k = e[0], s = P + e[2], g = function (x) { var n = Number(v[k + '_' + x]); return v[k + '_' + x] != null && isFinite(n) ? Math.round(n) : null; };
      var box = s + (e[3] === 'banner' ? ' .bn' : ''), c = [];
      if (g('fs') != null) out.push(s + ',' + s + ' *{font-size:' + g('fs') + 'px!important}');
      if (g('fw') != null) c.push('font-weight:' + (g('fw') ? 800 : 400) + '!important');
      if (g('al') != null) c.push('text-align:' + ['right', 'center', 'left'][g('al')] + '!important');
      if (g('mt') != null) c.push('margin-top:' + g('mt') + 'px!important');
      if (g('w') != null) c.push('width:' + g('w') + 'px!important;max-width:100%!important;flex:none!important');
      if (c.length) out.push(s + '{' + c.join(';') + '}');
      if (g('h') != null) { out.push(box + '{height:' + g('h') + 'px!important;min-height:0!important;aspect-ratio:auto!important}'); if (e[3] === 'banner') out.push(box + ' .bn-img{height:100%!important;max-height:none!important}'); }
    });
    E.forEach(function (e) {
      var x = Number(v[e[0] + '_x']) || 0, y = Number(v[e[0] + '_y']) || 0;
      if (v[e[0] + '_x'] != null || v[e[0] + '_y'] != null) out.push(P + e[2] + '{translate:' + x + 'px ' + y + 'px}');
    });
    return out;
  }
  // [کلید، نام، انتخابگر، نوع، کلید اندازه‌ی متن، کلید عرض، کلید ارتفاع]
  var E = [
    ['logo', 'لوگو', '.brand-mark', 'box'], ['brand', 'نام سایت', '#siteName', 'text'], ['orb', 'لوگوی بزرگ', '.hero-orb', 'box'],
    ['eyebrow', 'سرتیتر کوچک', '.hero .eyebrow', 'text'], ['head', 'تیتر اصلی', '#heroTitle', 'text', 'hero'], ['tagline', 'زیرتیتر', '#tagline', 'text'],
    ['bt', 'بنر بالا', '#banner-top .bn-wrap', 'banner'], ['bb', 'بنر پایین', '#banner-bottom .bn-wrap', 'banner'],
    ['search', 'کادر جستجو', '#q', 'text'], ['icon', 'آیکون فایل', '.card .ic', 'box', null, 'icon', 'icon'],
    ['name', 'نام فایل', '.card h3', 'text', 'title'], ['meta', 'مشخصات فایل', '.card .meta', 'text', 'meta'], ['desc', 'توضیحات فایل', '.card .desc', 'text', 'desc'],
    ['dl', 'دکمه‌ی دانلود', '.card>.btn', 'text', 'btnF'], ['card', 'کارت', '.card', 'box', null, 'cardW', 'cardH'],
    ['footer', 'متن پایین صفحه', '#footerText', 'text'], ['fab', 'دکمه‌ی پشتیبانی', '#supportFabText', 'text'],
    ['tbar', 'کادر کامل جستجو', '.toolbar', 'box'], ['hdr', 'سربرگ', '.site-header', 'box'], ['foot', 'پاورقی', '.site-footer', 'box']
  ];
  var SECTIONS = [['hero', 'تیتر', '.hero'], ['bt', 'بنر بالا', '#banner-top'], ['tb', 'جستجو', '.toolbar'], ['list', 'فایل‌ها', 'main'], ['bb', 'بنر پایین', '#banner-bottom']];
  // متن‌های دلخواه؛ خالی = متن اصلی
  function texts(T) {
    var put = function (el, key, attr) {
      var cur = attr ? el.getAttribute(attr) : el.textContent;
      if (el._mine !== cur) el._orig = cur;
      var want = T[key] || el._orig;
      el._mine = want;
      if (cur !== want) { if (attr) el.setAttribute(attr, want); else el.textContent = want; }
    };
    E.forEach(function (e) {
      if (e[3] !== 'text' || /^(name|meta|desc)$/.test(e[0])) return;
      d.querySelectorAll(e[2]).forEach(function (el) {
        if (e[0] === 'search') return put(el, 'search', 'placeholder');
        if (e[0] === 'dl') return el.disabled || el.classList.contains('dl-go') ? null : put(el, (el._orig || el.textContent).indexOf('🔒') > -1 ? 'dlLock' : 'dl');
        put(el, e[0]);
      });
    });
  }
  // با insertRule نوشته می‌شود تا با سیاست امنیتی سایت (CSP) سازگار باشد
  var added = 0;
  var latest = {}, watching = false, queued = false;
  function anyText() {
    (latest._any || []).forEach(function (a) {
      try { var el = d.querySelector(a.s); if (el && !el.children.length && el.textContent !== a.v) el.textContent = a.v; } catch (_) {}
    });
  }
  function apply(tpl, all) {
    all = all || {};
    var sheet = Array.prototype.find.call(d.styleSheets, function (s) { return /templates\.css/.test(s.href || ''); });
    if (!sheet) return;
    while (added) { sheet.deleteRule(sheet.cssRules.length - 1); added--; }
    var add = function (r) { try { sheet.insertRule(r, sheet.cssRules.length); added++; } catch (_) {} };
    var cfg = all[tpl] || {};
    [['m', '(max-width:700px)'], ['d', '(min-width:701px)'], ['t', '(min-width:701px) and (max-width:1100px)'], ['s', '(max-width:374px)'], ['l', '(min-width:401px) and (max-width:700px)']].forEach(function (x) {
      var r = rules(tpl, cfg[x[0]] || {});
      (all._free || []).forEach(function (m) { if (m.g === x[0] && m.tpl === tpl) r.push('html[data-template="' + tpl + '"] ' + m.s + '{translate:' + Number(m.x) + 'px ' + Number(m.y) + 'px}'); });
      if (r.length) add('@media ' + x[1] + '{' + r.join('') + '}');
    });
    if (w.ColorKit) w.ColorKit.rules(all._colors, 'data-template').forEach(add);
    var order = all._order;
    if (order && order.length && tpl !== 'dotikke') {
      add('body.store-page{display:flex!important;flex-direction:column}');
      add('body.store-page>.site-header{order:-1}');
      add('body.store-page>.site-footer{order:20}');
      SECTIONS.forEach(function (s) { add('body.store-page>' + s[2] + '{order:' + (order.indexOf(s[0]) + 1) + '}'); });
    }
    anyText();
  }
  w.SizeKit = { fields: F, apply: apply, elements: E, sections: SECTIONS };
  if (!d.getElementById('list') || !d.getElementById('wallpaperLayer')) return;   // فقط صفحه‌ی اصلی
  var editing = /[?&]sizeedit=1/.test(location.search);
  if (editing) { var ad = d.getElementById('adModal'); if (ad) ad.remove(); w.SizeKit.editing = true; return; }
  var saved = {};
  function run() { var t = d.documentElement.dataset.template || 'classic'; apply(t, saved); }
  fetch('/api/sizes', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { saved = j || {}; run(); }).catch(function () {});
  new MutationObserver(run).observe(d.documentElement, { attributes: true, attributeFilter: ['data-template'] });
  w.addEventListener('load', run);
})(window, document);
