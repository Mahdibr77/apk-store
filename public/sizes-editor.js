(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var all = {}, sel = null, mark = null, handle = null, current = 'classic', dev = 'm', size = [390, 844], turned = false, dirty = false;
  function msg(t, ok) { $('msg').textContent = t; $('msg').className = 'msg ' + (ok ? 'ok' : 'err'); }
  function json(u, o) { return fetch(u, o).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'خطا'); return j; }); }); }
  function cfg() { var t = $('tpl').value; all[t] = all[t] || {}; all[t].m = all[t].m || {}; all[t].d = all[t].d || {}; all[t].t = all[t].t || {}; all[t].s = all[t].s || {}; all[t].l = all[t].l || {}; return all[t]; }
  function live() { var k = $('frame').contentWindow.SizeKit; if (k) { cfg(); k.apply($('tpl').value, all); place(); } }
  var DEVICES = [['گوشی کوچک', 320, 568], ['iPhone SE', 375, 667], ['Galaxy S24', 360, 780], ['iPhone 14', 390, 844], ['Redmi Note', 393, 873], ['Pixel 8', 412, 915], ['iPhone 16 Pro Max', 440, 956], ['iPad mini', 744, 1133], ['iPad Air', 820, 1180], ['لپ‌تاپ', 1366, 768], ['دسکتاپ', 1920, 1080]];
  function fit() {
    var s = $('screen'), f = $('frame'), w = size[turned ? 1 : 0], h = size[turned ? 0 : 1], k = Math.min(1, s.clientWidth / w);
    f.style.width = w + 'px'; f.style.height = Math.min(h, s.clientHeight / k) + 'px'; f.style.transform = 'scale(' + k + ')';
    f.style.left = (s.clientWidth - w * k) / 2 + 'px';
  }
  function load() { var t = $('tpl').value; $('frame').src = '/?sizeedit=1' + (t === current ? '' : '&tplpreview=' + t); }
  // مقدار فعلی صفحه برای هر فیلد
  function now(f) {
    try {
      var win = $('frame').contentWindow, e = win.document.querySelector(f[0] === 'cardW' ? '.card' : f[4]);
      var p = f[0] === 'cardW' ? 'width' : f[5][0]; p = { padding: 'padding-top', gap: 'row-gap', 'border-radius': 'border-top-left-radius' }[p] || p;
      return Math.round(parseFloat(win.getComputedStyle(e).getPropertyValue(p))) || 0;
    } catch (_) { return f[2]; }
  }
  function draw() {
    var box = $('fields'), v = cfg()[dev]; box.textContent = '';
    window.SizeKit.fields.forEach(function (f) {
      var row = document.createElement('div'), l = document.createElement('label'), name = document.createElement('span'), out = document.createElement('output'), i = document.createElement('input');
      row.className = 'se-row'; name.textContent = f[1];
      i.type = 'range'; i.id = 'f_' + f[0]; i.min = f[2]; i.max = f[3]; i.value = v[f[0]] != null ? v[f[0]] : now(f);
      var show = function () { out.textContent = i.value + ' px' + (v[f[0]] == null ? ' (پیش‌فرض)' : ''); };
      i.oninput = function () { v[f[0]] = +i.value; dirty = true; show(); live(); msg('', true); };
      l.htmlFor = i.id; l.append(name, out); row.append(l, i); box.appendChild(row); show();
    });
  }
  function device() {
    var x = DEVICES[+$('device').value], w = x[turned ? 2 : 1]; size = [x[1], x[2]];
    dev = w <= 374 ? 's' : w <= 400 ? 'm' : w <= 700 ? 'l' : w <= 1100 ? 't' : 'd'; fit();
    setTimeout(function () { live(); if (!$('fields').hidden) draw(); if (sel) panel(); }, 80);
  }
  // ---------- ویرایش لمسی ----------
  function doc() { return $('frame').contentDocument; }
  function place() {
    if (!sel || !handle) return;
    var r = sel.el.getBoundingClientRect(), win = $('frame').contentWindow;
    handle.style.left = Math.max(0, r.left + win.scrollX - 14) + 'px'; handle.style.top = r.bottom + win.scrollY - 14 + 'px';
  }
  function pick(def, el) {
    if (mark) { mark.style.outline = ''; mark.style.touchAction = ''; }
    sel = { def: def, el: el }; mark = el; el.style.outline = '3px dashed #2f80ff'; el.style.touchAction = 'none'; el.draggable = false; place(); panel(); tab('touch');
  }
  function keys() { var f = sel.def; return { fs: f[4] || f[0] + '_fs', w: f[5] || f[0] + '_w', h: f[6] || f[0] + '_h' }; }
  function set(k, n) { cfg()[dev][k] = Math.round(n); dirty = true; live(); msg('', true); }
  function css(p) { return parseFloat($('frame').contentWindow.getComputedStyle(sel.el)[p]) || 0; }
  function path(el) {
    var out = [];
    while (el && el.tagName !== 'BODY') {
      if (el.id) { out.unshift('#' + el.id); return out.join('>'); }
      var i = 1, p = el; while ((p = p.previousElementSibling)) if (p.tagName === el.tagName) i++;
      out.unshift(el.tagName.toLowerCase() + ':nth-of-type(' + i + ')'); el = el.parentElement;
    }
    return 'body>' + out.join('>');
  }
  function free() {
    all._free = all._free || []; var t = $('tpl').value, s = sel.def[2];
    var m = all._free.find(function (m) { return m.tpl === t && m.g === dev && m.s === s; });
    if (!m) { m = { tpl: t, g: dev, s: s, x: 0, y: 0 }; all._free.push(m); }
    return m;
  }
  function off(a) { return sel.def[3] === 'free' ? free()[a] : cfg()[dev][sel.def[0] + '_' + a] || 0; }
  function shift(x, y) {
    if (sel.def[3] !== 'free') { set(sel.def[0] + '_x', x); return set(sel.def[0] + '_y', y); }
    var m = free(); m.x = Math.round(x); m.y = Math.round(y); dirty = true; live(); msg('', true);
  }
  function hook() {
    var d = doc(), E = window.SizeKit.elements; sel = mark = null;
    handle = d.createElement('div'); handle.textContent = '⤡';
    handle.style.cssText = 'position:absolute;z-index:99999;width:36px;height:36px;border-radius:50%;background:#2f80ff;color:#fff;font-size:22px;text-align:center;line-height:36px;touch-action:none;cursor:nwse-resize;left:-99px';
    d.body.appendChild(handle);
    d.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      for (var el = ev.target; el && el !== d.body; el = el.parentElement) {
        var def = E.find(function (e) { return el.matches(e[2]); });
        if (def && el !== ev.target && /^(hdr|foot|tbar)$/.test(def[0]) && ev.target.matches('a,button,img,span,strong,p,select,small')) break;
        if (def) return pick(def, el);
      }
      if (ev.target !== d.body && ev.target !== handle) pick(['free', 'عنصر دلخواه', path(ev.target), 'free'], ev.target);
    }, true);
    var move = null;
    d.addEventListener('dragstart', function (ev) { ev.preventDefault(); });
    d.addEventListener('pointerdown', function (ev) {
      if (!sel || !sel.el.contains(ev.target)) return;
      ev.preventDefault();
      move = { x: ev.clientX, y: ev.clientY, ox: off('x'), oy: off('y') };
    }, true);
    d.addEventListener('pointermove', function (ev) {
      if (!move) return;
      var dx = ev.clientX - move.x, dy = ev.clientY - move.y;
      if (Math.abs(dx) + Math.abs(dy) < 4) return;
      shift(move.ox + dx, move.oy + dy);
    });
    d.addEventListener('pointerup', function () { move = null; });
    d.addEventListener('pointercancel', function () { move = null; });
    var start = null;
    handle.onpointerdown = function (ev) {
      ev.preventDefault(); handle.setPointerCapture(ev.pointerId);
      start = { x: ev.screenX, y: ev.screenY, w: sel.el.offsetWidth, h: sel.el.offsetHeight, fs: css('fontSize') };
    };
    handle.onpointermove = function (ev) {
      if (!start) return;
      var z = $('frame').getBoundingClientRect().width / $('frame').offsetWidth || 1;
      var dx = (start.x - ev.screenX) / z, dy = (ev.screenY - start.y) / z, k = keys(), t = sel.def[3];
      if (t === 'text') set(k.fs, Math.max(7, Math.min(80, start.fs + dy / 3)));
      else if (sel.def[0] === 'icon') set('icon', Math.max(24, Math.min(220, start.w + (Math.abs(dx) > Math.abs(dy) ? dx : dy))));
      else { set(k.w, Math.max(30, Math.min(1000, start.w + dx))); set(k.h, Math.max(24, Math.min(600, start.h + dy))); }
    };
    handle.onpointerup = handle.onpointercancel = function () { start = null; };
  }
  function button(box, label, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm sec'; b.textContent = label; b.onclick = fn; box.appendChild(b); }
  function colors(box, s, el) {
    all._colors = all._colors || [];
    window.ColorKit.ui(box, { list: all._colors, tpl: $('tpl').value, s: s, el: el, change: function () { dirty = true; live(); msg('', true); } });
  }
  function panel() {
    var box = $('touch'); box.textContent = '';
    if (!sel) { box.textContent = 'روی هر چیزی در پیش‌نمایش بزن تا انتخاب شود، بعد همان را بکش تا جابه‌جا شود. دایره‌ی آبی را بکش تا بزرگ و کوچک شود.'; return; }
    var f = sel.def, k = keys(), title = document.createElement('strong'), tools = document.createElement('div');
    title.textContent = f[1]; tools.className = 'se-tools'; box.appendChild(title);
    handle.hidden = f[3] === 'free';
    var cl = document.createElement('div'); cl.className = 'cl-box'; box.appendChild(cl); colors(cl, f[2], sel.el);
    if (f[3] === 'free') {
      if (!sel.el.children.length && sel.el.textContent.trim()) {
        var t = document.createElement('input'); t.type = 'text'; t.maxLength = 200; t.value = sel.el.textContent; t.setAttribute('aria-label', 'متن این عنصر');
        t.oninput = function () {
          if (!t.value.trim()) return;
          all._any = (all._any || []).filter(function (a) { return a.s !== f[2]; });
          all._any.push({ s: f[2], v: t.value }); dirty = true; live();
        };
        box.appendChild(t);
      }
      [['⬅ چپ', -4, 0], ['➡ راست', 4, 0], ['⬆ بالا', 0, -4], ['⬇ پایین', 0, 4]].forEach(function (a) { button(tools, a[0], function () { shift(off('x') + a[1], off('y') + a[2]); }); });
      button(tools, '↺ پیش‌فرض این', function () { var m = free(); all._free.splice(all._free.indexOf(m), 1); dirty = true; live(); });
      return box.appendChild(tools);
    }
    if (f[3] === 'text') {
      button(tools, 'A+', function () { set(k.fs, css('fontSize') + 1); });
      button(tools, 'A−', function () { set(k.fs, Math.max(7, css('fontSize') - 1)); });
      button(tools, 'B ضخیم', function () { set(f[0] + '_fw', css('fontWeight') >= 600 ? 0 : 1); });
      ['راست', 'وسط', 'چپ'].forEach(function (n, x) { button(tools, n, function () { set(f[0] + '_al', x); }); });
    } else {
      [['بزرگ‌تر', 1.1], ['کوچک‌تر', 0.9]].forEach(function (z) { button(tools, z[0], function () { if (f[0] !== 'icon') set(k.h, sel.el.offsetHeight * z[1]); set(k.w, sel.el.offsetWidth * z[1]); }); });
    }
    button(tools, '⬆ بالاتر', function () { set(f[0] + '_mt', Math.max(-60, css('marginTop') - 4)); });
    button(tools, '⬇ پایین‌تر', function () { set(f[0] + '_mt', Math.min(200, css('marginTop') + 4)); });
    [['⬅ چپ', 'x', -4], ['➡ راست', 'x', 4]].forEach(function (a) { button(tools, a[0], function () { var k = f[0] + '_' + a[1]; set(k, (cfg()[dev][k] || 0) + a[2]); }); });
    button(tools, '↺ پیش‌فرض این', function () {
      var v = cfg()[dev]; ['_fs', '_fw', '_al', '_mt', '_w', '_h', '_x', '_y'].forEach(function (x) { delete v[f[0] + x]; }); delete v[k.fs]; delete v[k.w]; delete v[k.h];
      dirty = true; live(); panel();
    });
    box.appendChild(tools);
  }
  // ---------- ترتیب بخش‌ها (بکش و رها کن) ----------
  function orderList() {
    var box = $('order'), S = window.SizeKit.sections; box.textContent = '';
    var ids = all._order && all._order.length ? all._order : S.map(function (s) { return s[0]; });
    ids.forEach(function (id) {
      var row = document.createElement('div'); row.className = 'se-item'; row.dataset.id = id;
      row.textContent = '☰ ' + S.find(function (s) { return s[0] === id; })[1];
      row.onpointerdown = function (e) { row.setPointerCapture(e.pointerId); row.classList.add('drag'); };
      row.onpointermove = function (e) {
        if (!row.classList.contains('drag')) return;
        var other = Array.prototype.find.call(box.querySelectorAll('.se-item'), function (o) { var r = o.getBoundingClientRect(); return o !== row && e.clientY > r.top && e.clientY < r.bottom; });
        if (!other) return;
        var after = row.compareDocumentPosition(other) & 4;
        // خودِ ردیف کشیده‌شده جابه‌جا نمی‌شود تا لمس قطع نشود
        box.insertBefore(other, after ? row : row.nextSibling);
      };
      row.onpointerup = row.onpointercancel = function () {
        row.classList.remove('drag');
        all._order = Array.prototype.map.call(box.querySelectorAll('.se-item'), function (o) { return o.dataset.id; }); dirty = true; live();
      };
      box.appendChild(row);
    });
    button(box, '↺ ترتیب اصلی', function () { all._order = []; dirty = true; live(); orderList(); });
  }
  function tab(t) {
    ['touch', 'fields', 'order', 'pal'].forEach(function (id) { $(id).hidden = id !== t; });
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.className = 'btn sm ' + (b.dataset.tab === t ? 'primary' : 'sec'); });
    if (t === 'fields') draw(); if (t === 'order') orderList(); if (t === 'pal') colors($('pal'), null, doc().body);
  }
  document.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { tab(b.dataset.tab); }; });
  DEVICES.forEach(function (x, i) { $('device').add(new Option(x[0] + ' (' + x[1] + '×' + x[2] + ')', i)); });
  $('device').value = window.innerWidth <= 700 ? 3 : 9;
  $('device').onchange = device;
  $('rotate').onclick = function () { turned = !turned; device(); };
  function norm(s) { return String(s).toLowerCase().replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s\-_]+/g, ''); }
  $('tplSearch').oninput = function () {
    var q = norm(this.value), box = $('results'); box.textContent = ''; box.hidden = !q;
    if (!q) return;
    window.SiteTemplates.list.forEach(function (t) {
      if (norm(t.name + ' ' + t.tags + ' ' + t.key).indexOf(q) < 0) return;
      var b = document.createElement('button'), dot = document.createElement('i'); b.type = 'button'; b.className = 'tp-chip'; dot.style.setProperty('--tp-bg', t.preset.background); dot.style.setProperty('--tp-a', t.preset.primary); b.append(dot, document.createTextNode(t.name)); b.onclick = function () { $('tpl').value = t.key; $('tplSearch').value = ''; box.hidden = true; load(); }; box.appendChild(b);
    });
    if (!box.firstChild) box.textContent = 'قالبی با این نام پیدا نشد';
  };
  $('tpl').onchange = function () { load(); };
  $('frame').onload = function () { var n = 0, t = setInterval(function () { var doc = $('frame').contentDocument; if ((doc && doc.querySelector('.card')) || ++n > 30) { clearInterval(t); hook(); live(); draw(); panel(); var list = doc && doc.getElementById('list'); if (list) list.scrollIntoView({ block: 'center' }); } }, 100); };
  $('reset').onclick = function () { cfg()[dev] = {}; all._free = (all._free || []).filter(function (m) { return m.tpl !== $('tpl').value || m.g !== dev; }); dirty = true; live(); setTimeout(draw, 50); msg('پیش‌فرض برگشت؛ برای ثبت «اعمال» را بزن.', true); };
  $('save').onclick = function () {
    json('/api/admin/sizes', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ template: $('tpl').value, sizes: cfg(), free: all._free || [], colors: all._colors || [], any: all._any || [], order: all._order || [] }) })
      .then(function () { dirty = false; msg('روی سایت اعمال شد.', true); }).catch(function (e) { msg(e.message, false); });
  };
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('resize', fit);
  Promise.all([json('/api/admin/me'), json('/api/sizes'), json('/api/site-settings')]).then(function (r) {
    all = r[1]; current = r[2].template || 'classic';
    window.SiteTemplates.list.forEach(function (t) { $('tpl').add(new Option(t.name + (t.key === current ? ' (فعال)' : ''), t.key)); });
    $('tpl').value = current; device(); load();
  }).catch(function () { location.href = '/admin.html'; });
})();
