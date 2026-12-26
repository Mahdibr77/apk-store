// افکت دکمه‌ی دانلود هنگام کلیک (کامپیوتر) یا لمس (گوشی)
(function (w, d) {
  'use strict';
  var T = function (v) { return { transform: v }; }, F = function (v) { return { filter: v }; };
  function kf() { return [T('none')].concat([].map.call(arguments, T), [T('none')]); }
  // [کلید، نام، فریم‌ها]
  var FX = [['shine', 'برق'], ['none', 'بدون حرکت'],
    ['bounce', 'جهش', kf('translateY(-12px)', 'translateY(2px)', 'translateY(-5px)')], ['shake', 'تکان', kf('translateX(-8px)', 'translateX(8px)', 'translateX(-6px)', 'translateX(6px)')],
    ['pop', 'بزرگ‌شدن', kf('scale(1.14)')], ['press', 'فشرده', kf('scale(.85)')], ['jelly', 'ژله‌ای', kf('scale(1.2,.8)', 'scale(.85,1.15)', 'scale(1.08,.92)')],
    ['heart', 'تپش قلب', kf('scale(1.1)', 'scale(1)', 'scale(1.14)')], ['flip', 'ورق افقی', [T('rotateX(0)'), T('rotateX(360deg)')]], ['turn', 'ورق عمودی', [T('rotateY(0)'), T('rotateY(360deg)')]],
    ['spin', 'چرخش کامل', [T('rotate(0)'), T('rotate(360deg)')]], ['swing', 'تاب', kf('rotate(8deg)', 'rotate(-6deg)', 'rotate(3deg)')], ['wobble', 'تلوتلو', kf('translateX(-14px) rotate(-5deg)', 'translateX(10px) rotate(3deg)')],
    ['tada', 'جشن', kf('scale(.9) rotate(-3deg)', 'scale(1.1) rotate(3deg)', 'scale(1.1) rotate(-3deg)')], ['skew', 'کشسان', kf('skewX(-14deg)', 'skewX(10deg)')], ['launch', 'پرتاب', kf('translateY(-30px) scale(.92)')],
    ['drop', 'افتادن', [T('translateY(-28px)'), T('translateY(4px)'), T('translateY(-6px)'), T('none')]], ['slide', 'لغزش', kf('translateX(24px)', 'translateX(-12px)')], ['zoom', 'محو و ظاهر', [T('scale(1)'), T('scale(.4)'), T('scale(1.06)'), T('none')]],
    ['float', 'شناور', kf('translateY(-9px)')], ['glow', 'درخشش', [F('none'), F('drop-shadow(0 0 16px var(--dlc,var(--primary))) brightness(1.25)'), F('none')]], ['flash', 'چشمک', [{ opacity: 1 }, { opacity: .25 }, { opacity: 1 }]],
    ['hue', 'رنگ‌چرخان', [F('hue-rotate(0)'), F('hue-rotate(360deg)')]], ['blur', 'مه‌آلود', [F('none'), F('blur(4px)'), F('none')]], ['invert', 'معکوس', [F('none'), F('invert(1)'), F('none')]],
    ['pulse', 'موج دور دکمه', [{ boxShadow: '0 0 0 0 var(--dlc,var(--primary))' }, { boxShadow: '0 0 0 18px transparent' }]]];
  FX.push(['rubber', 'کش لاستیکی', kf('scale(1.25,.75)', 'scale(.75,1.25)', 'scale(1.15,.85)', 'scale(.95,1.05)')], ['nod', 'تأیید سر', kf('translateY(7px)', 'translateY(-3px)', 'translateY(5px)')],
    ['roll', 'غلت', [T('translateX(0) rotate(0)'), T('translateX(30px) rotate(25deg)'), T('translateX(-30px) rotate(-25deg)'), T('none')]], ['door', 'در چرخان', [T('perspective(500px) rotateY(0)'), T('perspective(500px) rotateY(70deg)'), T('none')]],
    ['fold', 'تا شدن', [T('perspective(500px) rotateX(0)'), T('perspective(500px) rotateX(-75deg)'), T('perspective(500px) rotateX(20deg)'), T('none')]], ['tilt', 'کج سه‌بعدی', kf('perspective(400px) rotateX(18deg) rotateY(-14deg)', 'perspective(400px) rotateX(-12deg) rotateY(12deg)')],
    ['stomp', 'کوبیدن', [T('scale(1.5)'), T('scale(.9)'), T('scale(1.05)'), T('none')]], ['breath', 'نفس', kf('scale(1.06)')], ['orbit', 'مداری', [T('translate(0,0)'), T('translate(8px,-6px)'), T('translate(0,-12px)'), T('translate(-8px,-6px)'), T('none')]], ['pendulum', 'آونگ', kf('rotate(14deg)', 'rotate(-12deg)', 'rotate(8deg)', 'rotate(-5deg)')],
    ['neon', 'نئون', kfB('0 0 4px 1px var(--dlc,var(--primary))', '0 0 22px 8px var(--dlc,var(--primary))')], ['rings', 'دو حلقه', [{ boxShadow: '0 0 0 0 var(--dlc,var(--primary)),0 0 0 0 var(--dlc,var(--primary))' }, { boxShadow: '0 0 0 12px transparent,0 0 0 26px transparent' }]],
    ['shadow', 'سایه‌ی پرشی', [{ boxShadow: '0 0 0 rgba(0,0,0,0)', transform: 'none' }, { boxShadow: '0 18px 24px rgba(0,0,0,.45)', transform: 'translateY(-10px)' }, { boxShadow: '0 0 0 rgba(0,0,0,0)', transform: 'none' }]],
    ['bright', 'برق زدن', [F('none'), F('brightness(1.9)'), F('none')]], ['mono', 'سیاه‌سفید', [F('none'), F('grayscale(1)'), F('none')]], ['vivid', 'پررنگ', [F('none'), F('saturate(2.6) contrast(1.2)'), F('none')]], ['ghost', 'شبح', [{ opacity: 1, transform: 'none' }, { opacity: .35, transform: 'scale(1.18)' }, { opacity: 1, transform: 'none' }]]);
  function kfB(a, b) { return [{ boxShadow: a }, { boxShadow: b }, { boxShadow: a }]; }
  var BURST = [['none', 'هیچ', []], ['confetti', 'کاغذ رنگی', []], ['stars', 'ستاره', ['★', '✨']], ['hearts', 'قلب', ['❤️', '💜', '💙']], ['fire', 'آتش', ['🔥']], ['rocket', 'موشک', ['🚀']], ['coins', 'سکه', ['🪙']], ['party', 'جشن', ['🎉', '🎊', '🎈']], ['snow', 'برف', ['❄️']], ['files', 'فایل', ['📦', '📥', '⬇️']], ['flowers', 'گل', ['🌸', '🌼']]];
  BURST.push(['flags', 'پرچم', ['🚩', '🏁']], ['crown', 'تاج', ['👑', '💎']], ['bolt', 'رعد', ['⚡']], ['music', 'موسیقی', ['🎵', '🎶']], ['fruit', 'میوه', ['🍓', '🍋', '🍉']], ['leaf', 'برگ', ['🍁', '🍃']], ['butterfly', 'پروانه', ['🦋']], ['balloon', 'بادکنک', ['🎈']], ['clap', 'تشویق', ['👏', '👍']], ['moon', 'ماه', ['🌙', '⭐']]);
  // صدا: فهرست بسامدها (هرتز) که پشت سر هم پخش می‌شوند
  var SOUND = [['none', 'بی‌صدا', []], ['tick', 'تیک', [900]], ['pop', 'پاپ', [420, 620]], ['ding', 'دینگ', [1320]], ['coin', 'سکه', [988, 1319]], ['success', 'موفقیت', [523, 659, 784]], ['up', 'بالارونده', [330, 440, 554, 740]], ['bubble', 'حباب', [280, 360, 520]]];
  SOUND.push(['laser', 'لیزر', [1600, 1100, 700, 400]], ['bell', 'زنگ', [1568, 1568]], ['magic', 'جادو', [659, 880, 1175, 1568]], ['down', 'پایین‌رونده', [740, 554, 440, 330]], ['bass', 'بم', [110, 90]], ['alarm', 'هشدار', [880, 660, 880, 660]], ['melody', 'ملودی', [523, 587, 659, 523, 784]]);
  var DEF = { loop: false, delay: 0, ease: 'ease-in-out', size: 18, spread: 1, on: true, fx: 'shine', repeat: 2, speed: 0.7, burst: 'none', count: 18, sound: 'none', volume: 40, ripple: false, bar: false, change: true, text: '✓ دانلود شروع شد', sec: 2.5, color: '', bg: '', fg: '' };
  function merge(c) { var o = {}; Object.keys(DEF).forEach(function (k) { o[k] = c && c[k] !== undefined ? c[k] : DEF[k]; }); return o; }
  function device() { return w.matchMedia('(hover: hover) and (pointer: fine)').matches ? 'd' : 'm'; }
  function item(list, key) { return list.find(function (x) { return x[0] === key; }) || list[0]; }
  var audio;
  function play(notes, vol) {
    var AC = w.AudioContext || w.webkitAudioContext;
    if (!AC || !notes.length) return;
    try {
      audio = audio || new AC(); audio.resume();
      notes.forEach(function (hz, i) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.09;
        o.frequency.value = hz; g.gain.setValueAtTime(Math.max(0.0002, vol / 250), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.2);
      });
    } catch (_) {}
  }
  function layer(css) { var s = d.createElement('span'); s.setAttribute('aria-hidden', 'true'); Object.assign(s.style, { position: 'fixed', pointerEvents: 'none', zIndex: 200 }, css); d.body.appendChild(s); return s; }
  function gone(s, frames, opt) { if (!s.animate) return s.remove(); s.animate(frames, opt).onfinish = function () { s.remove(); }; }
  function burst(btn, c) {
    var r = btn.getBoundingClientRect(), b = item(BURST, c.burst), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (b[0] === 'none') return;
    for (var i = 0; i < c.count; i++) {
      var s = layer({ left: x + 'px', top: y + 'px', fontSize: c.size + 'px' });
      if (b[2].length) s.textContent = b[2][i % b[2].length];
      else Object.assign(s.style, { width: '8px', height: '12px', background: c.color || 'hsl(' + (i * 47 % 360) + ' 90% 58%)' });
      var a = Math.random() * Math.PI * 2, far = (60 + Math.random() * 90) * c.spread, dx = Math.cos(a) * far, dy = Math.sin(a) * far - 40;
      gone(s, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + (dx * 3) + 'deg)', opacity: 1, offset: 0.6 }, { transform: 'translate(' + dx * 1.2 + 'px,' + (dy + 90) + 'px) rotate(' + (dx * 4) + 'deg)', opacity: 0 }], { duration: 900 + Math.random() * 500, easing: 'ease-out' });
    }
  }
  // canText: فقط برای دکمه‌ای که واقعاً دانلود را شروع می‌کند
  function run(btn, cfg, canText, ev, hover) {
    var c = merge(cfg);
    if (!c.on) return;
    if (!hover) {
      clearTimeout(btn._next);
      // در گوشی هر دو دیده شوند: اول حرکت لمس، بعد افکت کلیک
      var left = btn._hov ? (btn._until || 0) - Date.now() : 0;
      if (left > 0) { btn._next = setTimeout(function () { btn._until = 0; run(btn, cfg, canText, ev); }, left); return left + Math.min(900, c.speed * 1000); }
      if (btn._hov && btn._stop) btn._stop();
    }
    if (btn.dataset.busy) return;
    btn._hov = !!hover;
    btn._until = hover && ev && ev.pointerType !== 'mouse' ? Date.now() + Math.min(1200, (c.delay + c.speed) * 1000) : 0;
    var label = btn.textContent, still = w.matchMedia('(prefers-reduced-motion: reduce)').matches, swap = c.change && canText && c.text, extra = [];
    var set = function (p, v) { btn.style.setProperty(p, v, 'important'); extra.push(p); };
    btn.dataset.busy = '1'; btn.classList.add('dl-go', 'dlc-' + c.fx);
    if (c.color) btn.style.setProperty('--dlc', c.color);
    if (c.bg) set('background', c.bg);
    if (c.fg) { set('color', c.fg); set('-webkit-text-fill-color', c.fg); }
    if (swap) btn.textContent = c.text;
    var anim, timer;
    var frames = item(FX, c.fx)[2];
    if (frames && !still && btn.animate) anim = btn.animate(frames, { duration: c.speed * 1000, iterations: c.loop ? Infinity : c.repeat, easing: c.ease, delay: c.delay * 1000 });
    if (!still) burst(btn, c);
    var r = btn.getBoundingClientRect();
    if (c.ripple && !still) {
      var px = ev && ev.clientX ? ev.clientX : r.left + r.width / 2, py = ev && ev.clientY ? ev.clientY : r.top + r.height / 2;
      gone(layer({ left: px - 15 + 'px', top: py - 15 + 'px', width: '30px', height: '30px', borderRadius: '50%', border: '3px solid ' + (c.color || '#7c5cff') }), [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(5)', opacity: 0 }], { duration: 650 });
    }
    if (c.bar) gone(layer({ left: r.left + 'px', top: r.bottom + 6 + 'px', width: r.width + 'px', height: '5px', borderRadius: '5px', transformOrigin: 'right', background: c.color || '#22c55e' }), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: c.sec * 1000 });
    play(item(SOUND, c.sound)[2], c.volume);
    btn._stop = function () {
      clearTimeout(timer); if (anim) anim.cancel(); btn._hov = false;
      delete btn.dataset.busy; btn.classList.remove('dl-go', 'dlc-' + c.fx); btn.style.removeProperty('--dlc');
      extra.forEach(function (p) { btn.style.removeProperty(p); });
      if (swap) btn.textContent = label;
    };
    // تکرار بی‌وقفه با ماوس تا وقتی نشانگر روی دکمه است
    if (!(hover && c.loop && ev && ev.pointerType === 'mouse')) timer = setTimeout(function () {
      btn._stop();
      // بعد از افکت کلیک، اگر ماوس هنوز روی دکمه است حرکت ماوس دوباره شروع می‌شود
      var h = (w.dlHoverCfg || {})[device()];
      if (!hover && h && h.on && device() === 'd' && btn.matches('.card .btn:hover')) run(btn, h, true, { pointerType: 'mouse' }, true);
    }, Math.max(c.sec, c.loop ? 0 : c.delay + c.speed * c.repeat) * 1000);
    return Math.min(900, c.speed * 1000);
  }
  function over(e) {
    var btn = e.target.closest && e.target.closest('.card .btn.full');
    if (!btn || (e.type === 'pointerover' ? e.pointerType !== 'mouse' || btn.contains(e.relatedTarget) : e.pointerType === 'mouse')) return;
    var cfg = (w.dlHoverCfg || {})[device()];
    if (cfg && cfg.on) run(btn, cfg, true, e, true);
  }
  d.addEventListener('pointerover', over, { passive: true });
  d.addEventListener('pointerdown', over, { passive: true });
  d.addEventListener('pointerout', function (e) {
    var btn = e.pointerType === 'mouse' && e.target.closest && e.target.closest('.btn.full, #dcSample');
    if (btn && btn._hov && !btn.contains(e.relatedTarget)) btn._stop();
  }, { passive: true });
  w.DlClick = { run: run, merge: merge, device: device, FX: FX, BURST: BURST, SOUND: SOUND };
})(window, document);
