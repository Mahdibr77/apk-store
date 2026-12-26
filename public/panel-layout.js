(function (w, d) {
  'use strict';
  var MEDIA = { m: '(max-width:700px)', t: '(min-width:701px) and (max-width:1100px)', d: '(min-width:1101px)' }, added = 0;
  function apply(items) {
    var sheet = Array.prototype.find.call(d.styleSheets, function (s) { return /\/style\.css/.test(s.href || ''); });
    if (!sheet) return;
    while (added) { sheet.deleteRule(sheet.cssRules.length - 1); added--; }
    var put = function (r) { try { sheet.insertRule(r, sheet.cssRules.length); added++; } catch (_) {} };
    if (w.ColorKit) w.ColorKit.rules((items || []).filter(function (i) { return i.g === 'c'; }), 'data-panel-tpl').forEach(put);
    (items || []).forEach(function (i) {
      if (i.g === 'c') return;
      var c = [];
      if (i.x || i.y) c.push('translate:' + Number(i.x) + 'px ' + Number(i.y) + 'px');
      if (i.fs) c.push('font-size:' + Number(i.fs) + 'px!important');
      if (i.w) c.push('width:' + Number(i.w) + 'px!important;max-width:100%!important');
      if (i.h) c.push('min-height:' + Number(i.h) + 'px!important');
      if (i.ib) c.push('display:inline-block');
      try { sheet.insertRule('@media ' + MEDIA[i.g] + '{html ' + (i.s.indexOf('body') === 0 ? '' : 'body ') + i.s + '{' + c.join(';') + '}}', sheet.cssRules.length); added++; } catch (_) {}
    });
  }
  w.PanelLayout = { apply: apply };
  // admin.html?safe=1 چیدمان دلخواه را نادیده می‌گیرد؛ در ویرایشگر خودِ ویرایشگر اعمال می‌کند
  if (/[?&](safe|sizeedit)=1/.test(location.search) || /panel-editor/.test(location.pathname)) return;
  function load() { fetch('/api/panel-layout', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(apply).catch(function () {}); }
  w.addEventListener('load', load);
  var dash = d.getElementById('dash');
  if (dash) new MutationObserver(load).observe(dash, { attributes: true, attributeFilter: ['hidden', 'class'] });
})(window, document);
