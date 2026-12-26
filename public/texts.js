(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, map = {};
  function json(u, o) { return fetch(u, o).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'خطا'); return j; }); }); }
  function norm(s) { return s.replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s]+/g, '').toLowerCase(); }
  // فقط برای مدیر اصلی؛ برای بقیه سرور ۴۰۳ می‌دهد و برگه پنهان می‌ماند
  var loaded = false;
  function load() {
  if (loaded) return;
  loaded = true;
  json('/api/admin/ui-texts').then(function (r) {
    $('textsPanel').hidden = false;
    map = r.map;
    list = r.list; draw();
  }).catch(function () { loaded = false; });
  }
  load();
  // بعد از ورود هم دوباره امتحان می‌شود
  new MutationObserver(load).observe($('dash'), { attributes: true, attributeFilter: ['hidden', 'class'] });
  new MutationObserver(load).observe($('usersPanel'), { attributes: true, attributeFilter: ['hidden'] });
  // فقط ۲۰ متنِ صفحه‌ی جاری ساخته می‌شود تا پنل سبک بماند
  var list = [], page = 0, PER = 20, timer;
  function draw() {
    var q = norm($('txQ').value), only = $('txOnly').checked;
    var found = list.filter(function (s) { return (!only || map[s]) && (!q || norm(s + (map[s] || '')).indexOf(q) > -1); });
    var total = Math.max(1, Math.ceil(found.length / PER));
    page = Math.max(0, Math.min(page, total - 1));
    $('txList').textContent = '';
    found.slice(page * PER, (page + 1) * PER).forEach(function (s) {
      var l = document.createElement('label'), n = document.createElement('span'), i = document.createElement('input');
      n.textContent = s; i.type = 'text'; i.maxLength = 500; i.value = map[s] || '';
      i.oninput = function () { if (i.value.trim()) map[s] = i.value; else delete map[s]; };
      l.append(n, i); $('txList').appendChild(l);
    });
    $('txPage').textContent = found.length ? (page + 1).toLocaleString('fa-IR') + ' از ' + total.toLocaleString('fa-IR') : 'متنی پیدا نشد';
    $('txPrev').disabled = page === 0; $('txNext').disabled = page >= total - 1;
  }
  $('txQ').oninput = function () { clearTimeout(timer); timer = setTimeout(function () { page = 0; draw(); }, 200); };
  $('txOnly').onchange = function () { page = 0; draw(); };
  $('txPrev').onclick = function () { page--; draw(); };
  $('txNext').onclick = function () { page++; draw(); };
  $('txSave').onclick = function () {
    json('/api/admin/ui-texts', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ map: map }) })
      .then(function () { $('txMsg').textContent = 'ذخیره شد.'; }).catch(function (e) { $('txMsg').textContent = e.message; });
  };
})();
