(function (root) {
  'use strict';

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  // فقط لینک‌های امن: http/https/tg یا مسیر داخلی سایت
  function safeHref(raw) {
    if (!raw || typeof raw !== 'string') return '';
    var s = raw.trim();
    if (!s) return '';
    if (s.charAt(0) === '/' && s.charAt(1) !== '/') return s;
    try {
      var u = new URL(s);
      if (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'tg:') return u.href;
    } catch (_) {}
    return '';
  }

  // بنری که کاربر با ✕ بسته، تا پایان همان نشست مرورگر دیده نمی‌شود (اگر مدیر بنر را ویرایش کند دوباره نمایش داده می‌شود)
  var DISMISS_KEY = 'apk-store-banner-dismissed-v1';
  function readDismissed() { try { return JSON.parse(sessionStorage.getItem(DISMISS_KEY) || '{}') || {}; } catch (_) { return {}; } }
  function writeDismissed(o) { try { sessionStorage.setItem(DISMISS_KEY, JSON.stringify(o)); } catch (_) {} }
  function keyOf(b) { return b.id + ':' + (b.rev || 0); }

  // ساخت ظاهر یک بنر. o.onDismiss / o.onBroken / o.onClick اختیاری‌اند (در پیش‌نمایش پنل مدیریت استفاده نمی‌شوند).
  function build(b, o) {
    o = o || {};
    var wrap = el('div', 'bn-wrap');
    var href = safeHref(b.link);
    wrap.style.setProperty('--bn-w', (b.width || 100) + '%');
    wrap.style.setProperty('--bn-mw', (b.mWidth || 100) + '%');
    wrap.style.setProperty('--bn-fit', b.fit || 'cover');
    if (b.height) { wrap.style.setProperty('--bn-h', b.height + 'px'); wrap.classList.add('sz-h'); }
    if (b.mHeight) { wrap.style.setProperty('--bn-mh', b.mHeight + 'px'); wrap.classList.add('sz-mh'); }
    var card = el(href ? 'a' : 'div', 'bn');
    var hasText = !!(b.title || b.text);
    var hasBody = hasText || !!(href && b.btnText);

    if (href) {
      card.href = href;
      if (b.newTab !== false) { card.target = '_blank'; card.rel = 'noopener noreferrer sponsored'; }
      else card.rel = 'sponsored';
    }
    card.classList.add(b.image ? 'has-img' : 'no-img');
    if (hasBody) card.classList.add('has-body');

    if (b.image) {
      var img = el('img', 'bn-img');
      img.alt = b.title || 'تبلیغ';
      img.decoding = 'async';
      if (!o.preview) img.loading = 'lazy';
      img.onerror = function () {
        card.classList.remove('has-img');
        card.classList.add('no-img');
        if (img.parentNode) img.parentNode.removeChild(img);
        if (!hasBody && o.onBroken) o.onBroken(wrap);
      };
      img.src = b.image;
      card.appendChild(img);
    }

    if (hasBody) {
      var body = el('div', 'bn-body');
      if (b.title) body.appendChild(el('strong', 'bn-title', b.title));
      if (b.text) body.appendChild(el('span', 'bn-text', b.text));
      if (href && b.btnText) body.appendChild(el('span', 'bn-btn', b.btnText));
      card.appendChild(body);
    }
    card.appendChild(el('span', 'bn-tag', 'تبلیغ'));

    if (o.onClick && href) {
      card.addEventListener('click', function () { o.onClick(b); });
      card.addEventListener('auxclick', function (e) { if (e.button === 1) o.onClick(b); });
    }
    wrap.appendChild(card);

    if (o.onDismiss && b.dismissible !== false) {
      var x = el('button', 'bn-close', '×');
      x.type = 'button';
      x.setAttribute('aria-label', 'بستن بنر');
      x.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); o.onDismiss(b, wrap); });
      wrap.appendChild(x);
    }
    return wrap;
  }

  function track(b) {
    try {
      var url = '/api/banners/' + encodeURIComponent(b.id) + '/click';
      if (navigator.sendBeacon && navigator.sendBeacon(url)) return;
      fetch(url, { method: 'POST', keepalive: true, credentials: 'same-origin' });
    } catch (_) {}
  }

  // نمایش فهرست بنرها داخل یک ناحیه؛ اگر بیشتر از یکی باشد به‌صورت اسلایدر خودکار
  function mount(zone, list, o) {
    o = o || {};
    if (zone._bnStop) zone._bnStop();
    zone.textContent = '';

    var dismissed = readDismissed();
    var items = (Array.isArray(list) ? list : []).filter(function (b) { return b && b.id && !dismissed[keyOf(b)]; });
    var slides = [], idx = 0, timer = null, paused = false;
    var box = el('div', 'bn-box'), stage = el('div', 'bn-stage'), dots = el('div', 'bn-dots');
    box.appendChild(stage);

    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    zone._bnStop = stop;
    function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    function start() {
      stop();
      if (slides.length < 2 || o.autoplay === false || reduced()) return;
      timer = setInterval(function () {
        if (paused || document.hidden) return;
        idx = (idx + 1) % slides.length; paint();
      }, o.interval || 6000);
    }
    function paint() {
      slides.forEach(function (s, i) {
        s.node.classList.toggle('is-active', i === idx);
        s.node.setAttribute('aria-hidden', i === idx ? 'false' : 'true');
      });
      Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('on', i === idx); });
    }
    function refresh() {
      if (!slides.length) { stop(); zone.textContent = ''; zone.hidden = true; return; }
      zone.hidden = false;
      if (idx >= slides.length) idx = 0;
      dots.textContent = '';
      if (slides.length > 1) {
        slides.forEach(function (s, i) {
          var d = el('button', 'bn-dot'); d.type = 'button'; d.setAttribute('aria-label', 'بنر ' + (i + 1));
          d.addEventListener('click', function () { idx = i; paint(); start(); });
          dots.appendChild(d);
        });
        if (!dots.parentNode) box.appendChild(dots);
      } else if (dots.parentNode) box.removeChild(dots);
      paint(); start();
    }
    function remove(node) {
      for (var i = 0; i < slides.length; i++) {
        if (slides[i].node === node) { slides.splice(i, 1); if (node.parentNode) node.parentNode.removeChild(node); break; }
      }
      refresh();
    }
    function dismiss(b, node) {
      var d = readDismissed(); d[keyOf(b)] = 1; writeDismissed(d);
      remove(node);
    }

    items.forEach(function (b) {
      var node = build(b, { onDismiss: dismiss, onBroken: remove, onClick: track });
      slides.push({ b: b, node: node });
      stage.appendChild(node);
    });

    box.addEventListener('mouseenter', function () { paused = true; });
    box.addEventListener('mouseleave', function () { paused = false; });
    box.addEventListener('focusin', function () { paused = true; });
    box.addEventListener('focusout', function () { paused = false; });

    zone.appendChild(box);
    refresh();
  }

  root.BannerKit = { safeHref: safeHref, build: build, mount: mount };
})(window);
