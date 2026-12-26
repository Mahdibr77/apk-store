// رنگ دلخواه برای هر جزء و هر قالب (سایت و پنل). s که با @ شروع شود رنگ کلی قالب است
(function (w, d) {
  'use strict';
  var PAL = [['@primary', 'رنگ اصلی'], ['@secondary', 'رنگ دوم'], ['@bg', 'پس‌زمینه'], ['@surface', 'کادرها'], ['@text', 'متن']];
  function rules(list, attr) {
    var out = [];
    // اول «همه‌ی قالب‌ها»، بعد تنظیم خاص هر قالب تا اولویت داشته باشد
    (list || []).slice().sort(function (a, b) { return (a.tpl === '*' ? 0 : 1) - (b.tpl === '*' ? 0 : 1); }).forEach(function (x) {
      var P = 'html[' + attr + (x.tpl === '*' ? '' : '="' + x.tpl + '"') + '][' + attr + ']';
      if (x.s.charAt(0) === '@') { if (x.c) out.push(P + ',' + P + ' body{--' + x.s.slice(1) + ':' + x.c + '!important}'); return; }
      var s = x.s === 'body' ? P + ' body' : P + ' ' + x.s;
      if (x.c) out.push(s + (x.s === 'body' ? '' : ',' + s + ' *') + '{color:' + x.c + '!important;-webkit-text-fill-color:' + x.c + '!important}');
      if (x.bg) out.push(s + '{background:' + x.bg + '!important}');
    });
    return out;
  }
  function hex(v) {
    var m = String(v).match(/[0-9.]+/g);
    if (/^#[0-9a-f]{6}$/i.test(v)) return v;
    if (!m || m[3] === '0') return '#808080';
    return '#' + m.slice(0, 3).map(function (n) { return ('0' + Math.round(+n).toString(16)).slice(-2); }).join('');
  }
  var everywhere = false;
  // o = {list, tpl, s (انتخابگر جزء یا null), el, change()}
  function ui(box, o) {
    box.textContent = '';
    var tpl = function () { return everywhere ? '*' : o.tpl; };
    var find = function (s) { return o.list.find(function (x) { return x.tpl === tpl() && x.s === s; }); };
    function row(label, s, prop, start) {
      var l = d.createElement('label'), i = d.createElement('input'), r = d.createElement('button'), n = d.createElement('span');
      l.className = 'cl-row'; n.textContent = label; i.type = 'color'; i.value = (find(s) || {})[prop] || hex(start);
      r.type = 'button'; r.textContent = '↺'; r.setAttribute('aria-label', 'برگشت رنگ ' + label);
      i.oninput = function () {
        var x = find(s);
        if (!x) { x = { g: 'c', tpl: tpl(), s: s }; o.list.push(x); }
        x[prop] = i.value; o.change();
      };
      r.onclick = function () { var x = find(s); if (!x) return; delete x[prop]; if (!x.c && !x.bg) o.list.splice(o.list.indexOf(x), 1); o.change(); ui(box, o); };
      l.append(n, i, r); box.appendChild(l);
    }
    var view = o.el && o.el.ownerDocument.defaultView;
    if (o.s) {
      var st = view.getComputedStyle(o.el);
      row('رنگ متن این جزء', o.s, 'c', st.color); row('رنگ زمینه‌ی این جزء', o.s, 'bg', st.backgroundColor);
    } else {
      var root = view ? view.getComputedStyle(view.document.documentElement) : null;
      PAL.forEach(function (p) { row(p[1], p[0], 'c', root ? root.getPropertyValue('--' + p[0].slice(1)).trim() : ''); });
    }
    var all = d.createElement('label'), cb = d.createElement('input');
    all.className = 'cl-all'; cb.type = 'checkbox'; cb.checked = everywhere; cb.onchange = function () { everywhere = cb.checked; ui(box, o); };
    all.append(cb, d.createTextNode(' برای همه‌ی قالب‌ها')); box.appendChild(all);
  }
  w.ColorKit = { rules: rules, ui: ui };
})(window, document);
