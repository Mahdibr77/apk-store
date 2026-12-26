(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, list = [];
  var box = $('logoList'), lib = $('logoLib'), note = $('logoLibMsg');
  function mark() {
    Array.prototype.forEach.call(box.children, function (b) { b.classList.toggle('on', b.dataset.url === $('sLogoImage').value); });
  }
  function load() {
    fetch('/api/admin/logos', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (l) {
      list = l; box.textContent = l.length ? '' : 'هنوز لوگویی ذخیره نشده.';
      l.forEach(function (url) {
        var b = document.createElement('button'), img = document.createElement('img');
        b.type = 'button'; b.dataset.url = url; b.setAttribute('aria-label', 'انتخاب این لوگو');
        img.src = url; img.alt = ''; img.loading = 'lazy'; b.appendChild(img);
        b.onclick = function () {
          $('sLogoImage').value = url; $('sLogoImage').dispatchEvent(new Event('input')); mark();
          note.className = 'msg ok'; note.textContent = 'انتخاب شد. «ذخیره تنظیمات» را بزن.';
        };
        box.appendChild(b);
      });
      mark();
    }).catch(function () {});
  }
  lib.addEventListener('toggle', function () { if (lib.open) load(); });
  new MutationObserver(function () {
    var cur = $('sLogoImage').value;
    if (lib.open && cur && list.indexOf(cur) < 0) load(); else mark();
  }).observe($('logoPreview'), { childList: true });
  $('logoRemove').onclick = function () {
    var cur = $('sLogoImage').value;
    if (!cur) { note.className = 'msg err'; note.textContent = 'اول یک لوگو را انتخاب کن.'; return; }
    if (!window.confirm('این لوگو برای همیشه پاک شود؟')) return;
    fetch('/api/admin/logos/' + encodeURIComponent(cur.split('/').pop()), { method: 'DELETE' }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error(j.error || 'حذف نشد.');
        $('sLogoImage').value = ''; $('sLogoImage').dispatchEvent(new Event('input')); note.className = 'msg ok'; note.textContent = 'پاک شد.'; load();
      });
    }).catch(function (e) { note.className = 'msg err'; note.textContent = e.message; });
  };
})();
