(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, loaded = false, look = 0, page = 0, saved = '';
  var MAT = ['گرادیان','یکدست','خطی','شیشه‌ای','نئون','سه‌بعدی','براق','مخملی','قاب دوتایی','نرم','شبانه','دونیم','راه‌راه','لبه‌ی رنگی','هاله','فلزی','رنگین‌کمان','کاغذی','خط‌چین','عمقی'], SHAPE = ['کپسول','گرد نرم','تیز','برگی','قطره','بلیت','شش‌ضلعی','برش گوشه','متوازی','موج‌دار'], ANIM = ['آرام','برق گذرا','تپش','شناور','نفس نور','رنگ روان','تکان ریز','جهش','درخشش','نوسان'];
  function el(tag, cls, text, fn) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; if (tag === 'button') x.type = 'button'; if (fn) x.onclick = fn; return x; }
  function json(u, o) { return fetch(u, o).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'خطا'); return j; }); }); }
  function parse(v) { var m = /^(1?\d)-(\d)-(\d)(?::(#[0-9a-f]{6}|x),(#[0-9a-f]{6}|x),(#[0-9a-f]{6}|x))?$/i.exec(v || ''); return m ? { m: +m[1], s: +m[2], a: +m[3], c: m[4] ? [m[4], m[5], m[6]].map(function (v) { return v === 'x' ? null : v; }) : null } : null; }
  function title(m, s) { return MAT[m] + ' · ' + SHAPE[s]; }
  function cls(m, s, a) { return 'dlb m' + m + ' s' + s + ' a' + a; }
  function paintColors(node, c) { ['--dl-a', '--dl-b', '--dl-t'].forEach(function (v, i) { if (c && c[i]) node.style.setProperty(v, c[i]); else node.style.removeProperty(v); }); }
  function norm(x) { return String(x).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c·]/g, ''); }
  function say(t, ok) { $('dlMsg').className = 'msg ' + (ok === false ? 'err' : 'ok'); $('dlMsg').textContent = t; }
  function draw() {
    var cur = parse(saved), tabs = $('dlLooks'), grid = $('dlGrid'), words = $('dlQ').value.trim().split(/\s+/).map(norm).filter(Boolean), list = [], keep = tabs.scrollLeft;
    tabs.textContent = ''; grid.textContent = ''; tabs.hidden = words.length > 0;
    MAT.forEach(function (n, i) { tabs.appendChild(el('button', i === look ? 'on' : '', n, function () { look = i; page = 0; draw(); })); });
    tabs.scrollLeft = keep;
    for (var m = 0; m < 20; m++) for (var s = 0; s < 10; s++) {
      var t = norm(title(m, s));
      if (words.length ? words.every(function (w) { return t.indexOf(w) > -1; }) : m === look) list.push([m, s]);
    }
    var total = Math.max(1, Math.ceil(list.length / 10)); page = Math.max(0, Math.min(page, total - 1));
    list.slice(page * 10, page * 10 + 10).forEach(function (x) {
      var on = cur && cur.m === x[0] && cur.s === x[1], tile = el('div', 'dl-tile' + (on ? ' on' : ''));
      var b = el('button', cls(x[0], x[1], 0), 'دانلود ↓', function () { open(x[0], x[1]); });
      b.setAttribute('aria-label', title(x[0], x[1]));
      if (on) paintColors(b, cur.c);
      tile.append(b, el('small', '', (on ? '✓ ' : '') + title(x[0], x[1]))); grid.appendChild(tile);
    });
    if (!list.length) grid.appendChild(el('div', 'tp-empty', '🔍 طرحی پیدا نشد'));
    $('dlPager').hidden = total < 2; $('dlPage').textContent = (page + 1).toLocaleString('fa-IR') + ' از ' + total.toLocaleString('fa-IR');
    $('dlPrev').disabled = page === 0; $('dlNext').disabled = page >= total - 1;
    $('dlNow').textContent = 'فعال روی سایت: ' + (cur ? title(cur.m, cur.s) + ' · ' + ANIM[cur.a] : 'پیش‌فرض قالب');
  }
  var back = el('div', 'dl-back'); back.hidden = true; document.body.appendChild(back);
  // پنل افکت فقط داخل پنجره‌ی پیش‌نمایش نشان داده می‌شود
  var fxPanel = document.querySelector('details.dc');
  if (fxPanel) fxPanel.hidden = true;
  function release() {
    var t = window.dcTarget; window.dcTarget = null;
    if (t && t._stop && t.dataset.busy) t._stop();
    if (fxPanel) { fxPanel.hidden = true; $('dlPanel').appendChild(fxPanel); }
  }
  function close() { release(); back.hidden = true; }
  back.onclick = function (e) { if (e.target === back) close(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  function hexOf(v, fallback) { var x = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return /^#[0-9a-f]{6}$/i.test(x) ? x : fallback; }
  function open(m, s, startFx) {
    release();
    var cur = parse(saved), a = cur ? cur.a : 1, colors = cur && cur.c ? cur.c.slice() : null, dark = true;
    var sheet = el('div', 'dl-sheet'), stage = el('div'), sample = el('button'), inputs = [];
    function render() {
      stage.className = 'dl-stage dl-pin ' + (dark ? 'dark' : 'light');
      sample.className = cls(m, s, a); sample.textContent = 'دانلود فایل ↓'; paintColors(sample, colors);
    }
    sample.type = 'button';
    sample.onclick = function () { if (window.dcTest) window.dcTest(); };
    sample.onpointerenter = function (e) { if (e.pointerType === 'mouse' && window.dcMode && window.dcMode() === 'h') window.dcTest(); };
    stage.append(el('div', 'dl-ico', '📦'), el('div', 'dl-file', 'نمونه فایل'), sample);
    var mode = el('button', 'btn sec sm', '🌓 زمینه‌ی روشن / تاریک', function () { dark = !dark; render(); });
    var box = el('div', 'dl-colors'), base = [hexOf('--primary', '#7c5cff'), hexOf('--secondary', '#14b8a6'), '#ffffff'];
    ['رنگ اول', 'رنگ دوم', 'رنگ نوشته'].forEach(function (n, i) {
      var l = el('label', '', n), inp = el('input'); inp.type = 'color'; inp.value = (colors && colors[i]) || base[i];
      inp.oninput = function () { colors = colors || [null, null, null]; colors[i] = inp.value; render(); };
      inputs.push(inp); l.appendChild(inp); box.appendChild(l);
    });
    var reset = el('button', 'btn sec sm', '↺ رنگ‌های خودکار قالب', function () { colors = null; inputs.forEach(function (x, i) { x.value = base[i]; }); render(); });
    var chips = el('div', 'dl-looks');
    ANIM.forEach(function (n, i) { var c = el('button', i === a ? 'on' : '', n, function () { a = i; Array.prototype.forEach.call(chips.children, function (x, j) { x.className = j === i ? 'on' : ''; }); render(); }); chips.appendChild(c); });
    var acts = el('div', 'dl-acts');
    acts.append(el('button', 'btn', '✔ ذخیره‌ی طرح', function () { save(m + '-' + s + '-' + a + (colors ? ':' + colors.map(function (v) { return v || 'x'; }).join(',') : '')); }), el('button', 'btn sec', 'لغو', close));
    back.hidden = false;
    var design = el('div'), tabs = el('div', 'dl-looks'), t1 = el('button', '', '🎨 طرح و رنگ', function () { show(false); }), t2 = el('button', '', '✨ افکت و صدا', function () { show(true); });
    design.append(mode, box, reset, el('p', '', 'حرکت دائمی دکمه'), chips, acts);
    function show(fx) {
      design.hidden = fx; t1.className = fx ? '' : 'on'; t2.className = fx ? 'on' : '';
      if (fxPanel) { fxPanel.hidden = !fx; fxPanel.open = true; }
      if (window.dcBar) window.dcBar.hidden = !fx;
    }
    stage.classList.add('dl-pin'); tabs.append(t1, t2);
    sheet.append(el('strong', '', '👁 ' + title(m, s)), stage, tabs, design);
    if (fxPanel) sheet.appendChild(fxPanel);
    if (window.dcBar) stage.appendChild(window.dcBar);
    window.dcTarget = sample; show(!!startFx);
    back.textContent = ''; back.appendChild(sheet); back.hidden = false; render();
  }
  function save(v) {
    json('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dlStyle: v }) })
      .then(function () { saved = v; close(); draw(); say('روی سایت اعمال و ذخیره شد.'); })
      .catch(function (e) { close(); say(e.message, false); });
  }
  function load() {
    if (loaded) return;
    loaded = true;
    json('/api/admin/me').then(function (me) {
      if (!me.perms.dlbtn) return;
      return json('/api/site-settings', { cache: 'no-store' }).then(function (r) {
        saved = r.dlStyle || ''; var c = parse(saved); look = c ? c.m : 0; $('dlPanel').hidden = false; draw();
      });
    }).catch(function () { loaded = false; });
  }
  var fxBtn = el('button', 'btn', '👁 پیش‌نمایش افکت و صدا', function () { var c = parse(saved); open(c ? c.m : 0, c ? c.s : 0, true); });
  $('dlNow').after(fxBtn);
  $('dlQ').oninput = function () { page = 0; draw(); };
  $('dlPrev').onclick = function () { page--; draw(); };
  $('dlNext').onclick = function () { page++; draw(); };
  $('dlReset').onclick = function () { save(''); };
  load();
  new MutationObserver(load).observe($('dash'), { attributes: true, attributeFilter: ['hidden', 'class'] });
  new MutationObserver(load).observe($('usersPanel'), { attributes: true, attributeFilter: ['hidden'] });
})();
