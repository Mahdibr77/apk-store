(function () {
  'use strict';
  var w = window, $ = function (i) { return document.getElementById(i); }, K = window.DlClick, loaded = false, dev = 'm', data = {}, all = {}, mode = 'c';
  // ترکیب‌های آماده
  var PRESETS = [['ساده', {}], ['جشن', { fx: 'tada', burst: 'confetti', sound: 'success', count: 30 }], ['موشک', { fx: 'launch', burst: 'rocket', sound: 'up', count: 8, bar: true }],
    ['عاشقانه', { fx: 'heart', burst: 'hearts', sound: 'bubble' }], ['بازی', { fx: 'jelly', burst: 'coins', sound: 'coin' }], ['آتشین', { fx: 'shake', burst: 'fire', sound: 'pop', color: '#ff6a00' }],
    ['ستاره‌باران', { fx: 'glow', burst: 'stars', sound: 'ding', ripple: true, count: 26 }], ['حرفه‌ای', { fx: 'press', ripple: true, bar: true, sound: 'tick', bg: '#16a34a', fg: '#ffffff' }], ['زمستان', { fx: 'float', burst: 'snow', sound: 'ding' }], ['بی‌صدا و آرام', { fx: 'pulse', bar: true }], ['شاهانه', { fx: 'shadow', burst: 'crown', sound: 'magic', color: '#f5b301' }], ['نئونی', { fx: 'neon', repeat: 4, sound: 'laser' }], ['رعد', { fx: 'shake', burst: 'bolt', sound: 'bass' }],
    ['کنسرت', { fx: 'pendulum', burst: 'music', sound: 'melody', sec: 3 }], ['پاییز', { fx: 'nod', burst: 'leaf', sound: 'bell' }], ['پروانه‌ای', { fx: 'breath', burst: 'butterfly', spread: 2, size: 24 }], ['ورزشی', { fx: 'rubber', burst: 'flags', sound: 'up' }], ['شبانه', { fx: 'rings', burst: 'moon', sound: 'down' }], ['سه‌بعدی', { fx: 'tilt', ripple: true, sound: 'tick' }], ['کوبنده', { fx: 'stomp', burst: 'clap', sound: 'bass' }]];
  function el(tag, text) { var x = document.createElement(tag); if (text) x.textContent = text; if (tag === 'button') x.type = 'button'; return x; }
  function json(u, o) { return fetch(u, o).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'خطا'); return j; }); }); }
  function say(t, ok) { $('dcMsg').className = 'msg ' + (ok === false ? 'err' : 'ok'); $('dcMsg').textContent = t; }
  function test(ev) { live(data[dev]); var b = window.dcTarget || $('dcSample'); if (b._stop && b.dataset.busy) b._stop(); K.run(b, Object.assign({}, data[dev], { on: true }), true, ev, mode === 'h'); }
  // نوار اجرای زنده: دکمه‌های امتحان و نمایش صدا
  var bar = el('div'), info = el('div'), wave = el('span', '🔊'), acts = el('div'), timers = [];
  bar.className = 'dc-live'; acts.className = 'dc-live-acts'; info.setAttribute('role', 'status');
  function named(list, key) { return (list.find(function (x) { return x[0] === key; }) || list[0]); }
  function live(c) {
    var s = named(K.SOUND, c.sound);
    timers.forEach(clearTimeout); timers = [];
    s[2].forEach(function (_, i) { timers.push(setTimeout(function () { if (wave.animate) wave.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }, { transform: 'scale(1)' }], 90); }, i * 90)); });
    info.textContent = 'حرکت: ' + named(K.FX, c.fx)[1] + ' · صدا: ' + s[1];
  }
  function sound() {
    var c = data[dev];
    live(c); K.run(el('button'), { on: true, fx: 'none', change: false, sound: c.sound, volume: c.volume, sec: 0.5 }, false);
  }
  [['▶ اجرای کامل', function () { test(); }], ['🔊 فقط صدا', sound]].forEach(function (a) { var b = el('button', a[0]); b.onclick = a[1]; acts.appendChild(b); });
  var icons = el('div'); icons.className = 'dc-icons'; wave.style.display = 'inline-block'; icons.append(wave);
  bar.append(icons, info, acts);
  w.dcBar = bar; w.dcTest = test; w.dcMode = function () { return mode; };
  function group(box, title, open) { var g = el('details'); g.className = 'dc-group'; g.open = !!open; g.name = 'dc'; g.appendChild(el('summary', title)); box.appendChild(g); return g; }
  function chips(g, list, key) {
    var row = el('div'); row.className = 'dc-chips';
    list.forEach(function (o) {
      var b = el('button', o[1]); b.className = data[dev][key] === o[0] ? 'on' : '';
      b.onclick = function () { data[dev][key] = o[0]; Array.prototype.forEach.call(row.children, function (x) { x.className = x === b ? 'on' : ''; }); test(); };
      row.appendChild(b);
    });
    g.appendChild(row);
  }
  function range(g, label, key, min, max, step) {
    var l = el('label'), i = el('input'), n = el('b'), paint = function () { n.textContent = Number(data[dev][key]).toLocaleString('fa-IR'); };
    l.className = 'dc-switch'; i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = data[dev][key]; i.setAttribute('aria-label', label);
    i.oninput = function () { data[dev][key] = +i.value; paint(); }; i.onchange = test;
    paint(); l.append(label + ': ', n, i); g.appendChild(l);
  }
  function check(g, label, key) {
    var l = el('label'), i = el('input'); l.className = 'dc-switch'; i.type = 'checkbox'; i.checked = data[dev][key];
    i.onchange = function () { data[dev][key] = i.checked; test(); }; l.append(i, ' ' + label); g.appendChild(l);
  }
  function color(g, label, key) {
    var l = el('div'), i = el('input'), r = el('button', 'خودکار'); l.className = 'dc-row'; i.type = 'color'; i.value = data[dev][key] || '#7c5cff'; i.setAttribute('aria-label', label); r.className = 'btn sec sm';
    i.oninput = function () { data[dev][key] = i.value; }; i.onchange = test; r.onclick = function () { data[dev][key] = ''; test(); };
    l.append(el('span', label), i, r); g.appendChild(l);
  }
  function show() {
    var c = data[dev], box = $('dcBody'), open = Array.prototype.map.call(box.children, function (x) { return x.open; }), g;
    $('dcDevM').className = dev === 'm' ? 'on' : ''; $('dcDevD').className = dev === 'd' ? 'on' : '';
    $('dcModeC').textContent = '👆 موقع کلیک ' + (all.c[dev].on ? '✅' : '⛔'); $('dcModeH').textContent = '🖱 لمس / ماوس ' + (all.h[dev].on ? '✅' : '⛔'); $('dcModeC').className = mode === 'c' ? 'on' : ''; $('dcModeH').className = mode === 'h' ? 'on' : ''; $('dcOn').checked = c.on; box.hidden = !c.on; box.textContent = '';
    g = group(box, '🎁 ترکیب‌های آماده', open.length ? open[0] : true);
    var row = el('div'); row.className = 'dc-chips';
    PRESETS.forEach(function (p) { var b = el('button', p[0]); b.onclick = function () { data[dev] = K.merge(p[1]); show(); test(); }; row.appendChild(b); });
    g.appendChild(row);
    g = group(box, '🕺 حرکت دکمه', open[1]); chips(g, K.FX, 'fx'); range(g, 'تعداد تکرار', 'repeat', 1, 20, 1); check(g, 'تکرار بی‌وقفه', 'loop'); range(g, 'مدت هر حرکت (ثانیه)', 'speed', 0.2, 3, 0.1); range(g, 'تأخیر شروع (ثانیه)', 'delay', 0, 3, 0.1);
    g.appendChild(el('small', 'نرمی حرکت:')); chips(g, [['ease-in-out', 'نرم'], ['linear', 'یکنواخت'], ['ease-in', 'آرام‌شروع'], ['ease-out', 'آرام‌پایان'], ['ease', 'معمولی'], ['cubic-bezier(.3,1.8,.5,1)', 'فنری']], 'ease');
    g = group(box, '🎉 ذرات پرتابی', open[2]); chips(g, K.BURST, 'burst'); range(g, 'تعداد', 'count', 4, 100, 2); range(g, 'اندازه', 'size', 10, 48, 1); range(g, 'دامنه‌ی پخش', 'spread', 0.4, 3, 0.1);
    g = group(box, '🔊 صدا', open[3]); chips(g, K.SOUND, 'sound'); range(g, 'بلندی صدا', 'volume', 5, 100, 5);
    g = group(box, '🎨 رنگ و جلوه', open[4]); check(g, 'موج از محل لمس', 'ripple'); check(g, 'نوار زیر دکمه', 'bar'); color(g, 'رنگ افکت', 'color'); color(g, 'رنگ دکمه بعد از زدن', 'bg'); color(g, 'رنگ نوشته بعد از زدن', 'fg');
    g = group(box, '✏️ متن و زمان', open[5]); check(g, 'متن دکمه عوض شود', 'change');
    var t = el('input'); t.type = 'text'; t.maxLength = 60; t.value = c.text; t.setAttribute('aria-label', 'متن بعد از زدن'); t.oninput = function () { data[dev].text = t.value; }; t.onchange = test; g.appendChild(t);
    range(g, 'ماندن حالت (ثانیه)', 'sec', 0.5, 6, 0.5);
  }
  function setMode(x) { mode = x; data = all[x]; show(); }
  $('dcModeC').onclick = function () { setMode('c'); };
  $('dcModeH').onclick = function () { setMode('h'); };
  $('dcRandom').onclick = function () {
    var r = function (l) { return l[Math.floor(Math.random() * l.length)][0]; };
    Object.assign(data[dev], { on: true, fx: r(K.FX.slice(2)), burst: r(K.BURST), sound: r(K.SOUND) }); show(); test();
  };
  $('dcDevM').onclick = function () { dev = 'm'; show(); };
  $('dcDevD').onclick = function () { dev = 'd'; show(); };
  $('dcOn').onchange = function () { data[dev].on = this.checked; show(); };
  $('dcSample').onclick = test;
  $('dcCopy').onclick = function () { data[dev === 'm' ? 'd' : 'm'] = Object.assign({}, data[dev]); say('برای هر دو دستگاه کپی شد؛ «اعمال و ذخیره» را بزن.'); };
  $('dcReset').onclick = function () { data[dev] = K.merge(); show(); say('به حالت اولیه برگشت؛ برای ثبت ذخیره کن.'); };
  $('dcSave').onclick = function () {
    json('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dlClick: all.c, dlHover: all.h }) })
      .then(function () { say('روی سایت اعمال و ذخیره شد.'); }).catch(function (e) { say(e.message, false); });
  };
  function load() {
    if (loaded) return;
    loaded = true;
    json('/api/admin/me').then(function (me) {
      if (!me.perms.dlbtn) return;
      return json('/api/site-settings', { cache: 'no-store' }).then(function (s) {
        var h = s.dlHover || {};
        all = { c: { m: K.merge((s.dlClick || {}).m), d: K.merge((s.dlClick || {}).d) }, h: { m: K.merge(h.m || { on: false, change: false }), d: K.merge(h.d || { on: false, change: false }) } }; data = all[mode]; dev = K.device(); show();
      });
    }).catch(function () { loaded = false; });
  }
  load();
  new MutationObserver(load).observe($('dash'), { attributes: true, attributeFilter: ['hidden', 'class'] });
  new MutationObserver(load).observe($('usersPanel'), { attributes: true, attributeFilter: ['hidden'] });
})();
