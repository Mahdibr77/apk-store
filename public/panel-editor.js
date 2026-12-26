(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, items = [], cols = [], sel = null, drag = null, move = true, dirty = false;
  var DEVICES = [['گوشی کوچک', 320, 568], ['گوشی', 390, 844], ['گوشی بزرگ', 440, 956], ['آیپد', 820, 1180], ['لپ‌تاپ', 1366, 768], ['دسکتاپ', 1920, 1080]];
  function json(u, o) { return fetch(u, o).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'خطا'); return j; }); }); }
  function msg(t, ok) { $('msg').textContent = t; $('msg').className = 'msg ' + (ok === false ? 'err' : 'ok'); }
  function dev() { return DEVICES[+$('device').value]; }
  function group() { var w = dev()[1]; return w <= 700 ? 'm' : w <= 1100 ? 't' : 'd'; }
  // پیش‌نمایش همیشه کل تغییرات ذخیره‌شده و جدید را نشان می‌دهد
  function live() {
    var win = $('frame').contentWindow;
    if (win.PanelLayout) win.PanelLayout.apply(items.concat(cols));
  }
  function paintColors() {
    var d = $('frame').contentDocument;
    if (!d || !d.body) return;
    window.ColorKit.ui($('colors'), { list: cols, tpl: chosen || 'default', s: sel ? sel.s : null, el: sel ? sel.el : d.body, change: function () { dirty = true; live(); msg(''); } });
  }
  function fit() {
    var s = $('screen'), f = $('frame'), w = dev()[1], k = Math.min(1, s.clientWidth / w);
    f.style.width = w + 'px'; f.style.height = s.clientHeight / k + 'px'; f.style.transform = 'scale(' + k + ')'; f.style.left = (s.clientWidth - w * k) / 2 + 'px';
  }
  function path(el) {
    var out = [];
    while (el && el.tagName !== 'BODY') {
      if (el.id) { out.unshift('#' + el.id); return out.join('>'); }
      var i = 1, p = el; while ((p = p.previousElementSibling)) if (p.tagName === el.tagName) i++;
      out.unshift(el.tagName.toLowerCase() + ':nth-of-type(' + i + ')'); el = el.parentElement;
    }
    return 'body>' + out.join('>');
  }
  function item() {
    var g = group(), it = items.find(function (i) { return i.g === g && i.s === sel.s; });
    if (!it) { it = { g: g, s: sel.s, x: 0, y: 0, ib: sel.ib }; items.push(it); }
    return it;
  }
  function change(fn) { if (!sel) return msg('اول یک جزء را انتخاب کن.', false); fn(item(), sel.el); dirty = true; live(); msg(''); }
  function unselect() { if (sel) { sel.el.style.outline = ''; sel.el.style.touchAction = ''; } sel = null; setTimeout(paintColors, 0); $('name').textContent = 'روی یک جزء بزن، بعد آن را بکش.'; }
  var chosen = '', savedTpl = '';
  function showTpl() { var win = $('frame').contentWindow; if (win.PanelLook && chosen !== savedTpl) win.PanelLook.show(chosen); }
  function choose(key) { chosen = key; $('tpl').value = key; dirty = true; setTimeout(paintColors, 100); var win = $('frame').contentWindow; if (win.PanelLook) win.PanelLook.show(key); msg('پیش‌نمایش است؛ برای ثبت «اعمال» را بزن.'); }
  function norm(x) { return String(x).toLowerCase().replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s\-_]+/g, ''); }
  $('tpl').add(new Option('پیش‌فرض پنل', ''));
  window.SiteTemplates.list.forEach(function (t) { $('tpl').add(new Option(t.name, t.key)); });
  $('tpl').onchange = function () { choose(this.value); };
  $('tplQ').oninput = function () {
    var q = norm(this.value), box = $('hits'); box.textContent = ''; box.hidden = !q;
    if (!q) return;
    window.SiteTemplates.list.forEach(function (t) {
      if (norm(t.name + t.tags + t.key).indexOf(q) < 0) return;
      var b = document.createElement('button'), dot = document.createElement('i'); b.type = 'button'; b.className = 'tp-chip'; dot.style.setProperty('--tp-bg', t.preset.background); dot.style.setProperty('--tp-a', t.preset.primary); b.append(dot, document.createTextNode(t.name));
      b.onclick = function () { $('tplQ').value = ''; box.hidden = true; choose(t.key); };
      box.appendChild(b);
    });
    if (!box.firstChild) box.textContent = 'قالبی پیدا نشد';
  };
  function hook() {
    showTpl();
    var d = $('frame').contentDocument, win = $('frame').contentWindow;
    sel = null; live(); setTimeout(paintColors, 600);
    d.addEventListener('click', function (ev) {
      if (!move) return;
      ev.preventDefault(); ev.stopPropagation();
      var el = ev.target.closest('button,a,input,select,textarea,label,h1,h2,h3,p,img,span,strong,section,div,header,nav,details');
      if (!el || el === d.body || (sel && sel.el === el)) return;
      unselect();
      sel = { el: el, s: path(el), ib: win.getComputedStyle(el).display === 'inline' };
      el.style.outline = '3px dashed #2f80ff'; el.style.touchAction = 'none';
      setTimeout(paintColors, 0);
      $('name').textContent = 'انتخاب شد: ' + (el.textContent.trim().slice(0, 30) || el.tagName.toLowerCase());
    }, true);
    d.addEventListener('dragstart', function (ev) { if (move) ev.preventDefault(); });
    d.addEventListener('pointerdown', function (ev) {
      if (!move || !sel || !sel.el.contains(ev.target)) return;
      ev.preventDefault();
      var it = item(); drag = { x: ev.clientX, y: ev.clientY, ox: it.x, oy: it.y };
    }, true);
    d.addEventListener('pointermove', function (ev) {
      if (!drag) return;
      var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) < 4) return;
      change(function (it) { it.x = Math.round(drag.ox + dx); it.y = Math.round(drag.oy + dy); });
    });
    d.addEventListener('pointerup', function () { drag = null; });
    d.addEventListener('pointercancel', function () { drag = null; });
  }
  function button(label, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn sec sm'; b.textContent = label; b.onclick = fn; $('tools').appendChild(b); }
  [['⬅', -4, 0], ['➡', 4, 0], ['⬆', 0, -4], ['⬇', 0, 4]].forEach(function (a) { button(a[0], function () { change(function (it) { it.x += a[1]; it.y += a[2]; }); }); });
  [['A+', 1], ['A−', -1]].forEach(function (a) { button(a[0], function () { change(function (it, el) { it.fs = Math.max(8, Math.min(60, Math.round(parseFloat($('frame').contentWindow.getComputedStyle(el).fontSize)) + a[1])); }); }); });
  [['پهن‌تر', 'w', 1.1], ['باریک‌تر', 'w', 0.9], ['بلندتر', 'h', 1.15], ['کوتاه‌تر', 'h', 0.85]].forEach(function (a) {
    button(a[0], function () { change(function (it, el) { var cur = a[1] === 'w' ? el.offsetWidth : el.offsetHeight; it[a[1]] = Math.round(Math.max(30, Math.min(a[1] === 'w' ? 1500 : 1000, cur * a[2]))); }); });
  });
  button('↺ پیش‌فرض این', function () { if (!sel) return; var g = group(); items = items.filter(function (i) { return !(i.g === g && i.s === sel.s); }); dirty = true; live(); });
  $('whole').onclick = unselect;
  function paintMode() { $('mode').textContent = move ? '✋ حالت جابه‌جایی' : '👆 حالت باز کردن برگه‌ها'; }
  $('mode').onclick = function () { move = !move; if (!move) unselect(); paintMode(); };
  DEVICES.forEach(function (x, i) { $('device').add(new Option(x[0] + ' (' + x[1] + '×' + x[2] + ')', i)); });
  $('device').value = window.innerWidth <= 700 ? 1 : 4;
  $('device').onchange = function () { unselect(); fit(); setTimeout(live, 80); };
  function save(list, done) {
    json('/api/admin/panel-layout', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: list, colors: cols }) })
      .then(function () { dirty = false; msg(done); }).catch(function (e) { msg(e.message, false); });
  }
  $('save').onclick = function () {
    var done = function () { save(items, 'روی پنل اعمال شد.'); };
    if (chosen === savedTpl) return done();
    json('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ panelTemplate: chosen, panelStyle: {} }) })
      .then(function () { savedTpl = chosen; done(); }).catch(function (e) { msg(e.message, false); });
  };
  $('resetAll').onclick = function () { if (!window.confirm('همه‌ی جابه‌جایی‌ها و اندازه‌های پنل پاک شود؟')) return; unselect(); items = []; cols = []; live(); save(items, 'پنل به حالت اصلی برگشت.'); };
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('resize', fit);
  json('/api/admin/me').then(function (me) {
    if (!me.perms.panel) throw new Error('no');
    return Promise.all([json('/api/panel-layout'), json('/api/site-settings')]).then(function (r) { items = r[0].filter(function (i) { return i.g !== 'c'; }); cols = r[0].filter(function (i) { return i.g === 'c'; }); chosen = savedTpl = r[1].panelTemplate || ''; $('tpl').value = chosen; paintMode(); fit(); $('frame').onload = hook; $('frame').src = '/admin.html?sizeedit=1'; });
  }).catch(function () { location.href = '/admin.html'; });
})();
