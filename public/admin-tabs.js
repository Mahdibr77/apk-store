// دسته‌بندی پنل مدیریت در برگه‌ها؛ در هر لحظه فقط یک بخش نمایش داده می‌شود.
(function () {
  var dash = document.getElementById('dash');
  if (!dash) return;
  var $ = function (i) { return document.getElementById(i); };
  var mk = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var tag = function (node, tab) { if (node) node.dataset.tab = node.dataset.tab ? node.dataset.tab + ' ' + tab : tab; };
  var TABS = [['upload', '⬆ آپلود', 'upPanel'], ['files', '📁 فایل‌ها'], ['tpl', '🎨 قالب', 'settingsPanel'], ['look', '🖌 ظاهر و لوگو', 'settingsPanel'],
    ['ads', '📢 تبلیغات', 'settingsPanel'], ['support', '💬 پشتیبانی', 'settingsPanel'], ['users', '👥 معاون‌ها', 'usersPanel'], ['texts', '📝 متن‌ها', 'textsPanel'], ['panel', '🧩 قالب پنل', 'panelPanel'], ['dlbtn', '⬇ دکمه‌ی دانلود', 'dlPanel'], ['backup', '🛡 مدیریت بکاپ', 'backupPanel'], ['updater', '🔄 به‌روزرسانی', 'updaterPanel'], ['smart', '⚙️ به‌روزرسانی هوشمند', 'smartUpdatePanel'], ['ops', '🩺 سلامت و اسکن', 'opsPanel'], ['devops', '🤖 AI DevOps', 'devopsPanel']];

  tag($('backupPanel'), 'backup'); tag($('updaterPanel'), 'updater'); tag($('smartUpdatePanel'), 'smart'); tag($('opsPanel'), 'ops'); tag($('devopsPanel'), 'devops'); tag($('upPanel'), 'upload'); tag($('pendPanel'), 'upload'); tag($('usersPanel'), 'users'); tag($('textsPanel'), 'texts'); tag($('panelPanel'), 'panel'); tag($('dlPanel'), 'dlbtn'); tag($('bannersPanel'), 'ads');
  dash.querySelectorAll('section.panel:not([id])').forEach(function (p) { tag(p, 'files'); });
  var settings = $('settingsPanel'), grid = settings.querySelector('.settings-grid');
  ['tpl', 'look', 'ads', 'support'].forEach(function (t) { tag(settings, t); });
  tag(settings.querySelector('.tpl-section'), 'tpl');
  tag(grid, 'look'); tag(grid, 'ads'); tag(grid, 'support');

  // تقسیم فیلدهای تنظیمات به دسته‌ها
  var groups = { id: ['look', 'هویت سایت و لوگو'], color: ['look', 'رنگ‌ها'], style: ['look', 'پس‌زمینه، فونت و چیدمان'], support: ['support', 'پشتیبانی تلگرام'], ads: ['ads', 'صفحه‌ی تبلیغ'] };
  var boxes = {};
  var zone = '';
  var items = Array.from(grid.children);
  Object.keys(groups).forEach(function (k) {
    var d = mk('details', 'adm-group'); d.open = k !== 'color' && k !== 'style';
    d.appendChild(mk('summary', '', groups[k][1])); var inner = mk('div', 'settings-grid'); d.appendChild(inner);
    tag(d, groups[k][0]); boxes[k] = inner; grid.appendChild(d);
  });
  items.forEach(function (n) {
    if (n.classList.contains('settings-subhead')) zone = /تلگرام/.test(n.querySelector('h3').textContent) ? 'support' : 'ads';
    var k = zone || (n.querySelector('#logoPreview, #sSiteName, #sTagline, #sFooter, #sPanelVersion') ? 'id' : n.querySelector('input[type=color]') ? 'color' : 'style');
    boxes[k].appendChild(n);
  });
  grid.classList.add('adm-groups');

  var nav = mk('nav', 'adm-nav'), tabs = mk('div', 'adm-tabs'), current = 'upload';
  var mobile = mk('label', 'adm-mobile'), select = mk('select');
  nav.setAttribute('aria-label', 'بخش‌های پنل');
  mobile.append(mk('span', '', 'بخش‌های پنل'), select);
  nav.append(mobile, tabs);
  try { current = sessionStorage.getItem('adm-tab') || current; } catch (_) {}
  var need = { tpl: 'template', look: 'look', ads: 'ads', support: 'support' };
  var allowed = function (t) { if (need[t[0]]) return ($('settingsPanel').dataset.perms || '').split(' ').indexOf(need[t[0]]) > -1; return !t[2] || !$(t[2]).hidden; };
  function open(key) {
    var list = TABS.filter(allowed);
    if (!list.some(function (t) { return t[0] === key; })) key = list[0][0];
    select.replaceChildren();
    TABS.forEach(function (t, i) {
      var button = tabs.children[i], active = t[0] === key;
      button.hidden = !allowed(t);
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
      if (!button.hidden) select.add(new Option(t[1], t[0], false, active));
    });
    dash.querySelectorAll('[data-tab]').forEach(function (n) { n.classList.toggle('adm-off', n.dataset.tab.split(' ').indexOf(key) < 0); });
    var previous = dash.dataset.activeTab;
    dash.dataset.activeTab = dash.hidden ? '' : key;
    if (previous !== dash.dataset.activeTab) {
      if (previous === 'ops') window.dispatchEvent(new Event('ops-tab-close'));
      if (previous === 'devops') window.dispatchEvent(new Event('devops-tab-close'));
      if (previous === 'smart') window.dispatchEvent(new Event('smart-update-tab-close'));
      if (key === 'ops' && !dash.hidden) window.dispatchEvent(new Event('ops-tab-open'));
      if (key === 'devops' && !dash.hidden) window.dispatchEvent(new Event('devops-tab-open'));
      if (key === 'smart' && !dash.hidden) window.dispatchEvent(new Event('smart-update-tab-open'));
    }
  }
  function choose(key) {
    current = key;
    try { sessionStorage.setItem('adm-tab', current); } catch (_) {}
    open(current);
    window.scrollTo(0, 0);
  }
  select.onchange = function () { choose(select.value); };
  TABS.forEach(function (t) {
    var b = mk('button', '', t[1]); b.type = 'button';
    b.onclick = function () { choose(t[0]); };
    tabs.appendChild(b);
  });
  dash.prepend(nav);
  // متن نسخه‌ی پنل از تنظیمات سایت خوانده می‌شود (قابل ویرایش در «ظاهر و لوگو»)؛ خالی باشد نمایش داده نمی‌شود
  var DEFAULT_VER = 'نسخه‌ی پنل: ۶', ver = mk('p', 'adm-ver', DEFAULT_VER);
  function setVer(t) { ver.textContent = t; ver.hidden = !t; }
  dash.appendChild(ver);
  window.addEventListener('panel-version', function (e) { setVer(String(e.detail == null ? '' : e.detail)); });
  fetch('/api/site-settings', { credentials: 'same-origin' }).then(function (r) { return r.json(); })
    .then(function (st) { if (typeof st.panelVersion === 'string') setVer(st.panelVersion); }).catch(function () {});
  // فقط خود پنل‌های دسترسی زیر نظرند، نه کل صفحه؛ وگرنه برگه‌ها خودشان را بی‌پایان صدا می‌زنند
  var watcher = new MutationObserver(function () { open(current); });
  ['dash', 'upPanel', 'usersPanel', 'settingsPanel', 'textsPanel', 'panelPanel', 'dlPanel', 'backupPanel', 'updaterPanel', 'smartUpdatePanel', 'opsPanel'].forEach(function (id) { watcher.observe($(id), { attributes: true, attributeFilter: ['hidden', 'data-perms'] }); });
  open(current);

  // گالری قالب‌ها صفحه‌بندی می‌شود: هر صفحه فقط شش قالب
  var gallery = $('tplGallery'), PER = 6, current_page = 0, jump = true;
  var pager = mk('nav', 'adm-pages'); pager.setAttribute('aria-label', 'صفحه‌های قالب');
  var search = mk('input', 'adm-search'); search.type = 'search'; search.placeholder = 'جستجوی قالب: نئون، ردیفی، تاریک…'; search.setAttribute('aria-label', 'جستجوی قالب');
  var none = mk('p', 'adm-none', 'قالبی پیدا نشد.'); gallery.before(search, none); gallery.after(pager);
  var norm = function (v) { return v.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').toLowerCase().trim(); };
  function page() {
    var cards = Array.from(gallery.children), words = norm(search.value).split(/\s+/).filter(Boolean);
    var found = cards.filter(function (c) { var text = norm(c.textContent); return words.every(function (w) { return text.indexOf(w) > -1; }); });
    if (jump && !words.length) {
      var at = found.findIndex(function (c) { return c.classList.contains('on'); });
      if (at > -1) { current_page = Math.floor(at / PER); jump = false; }
    }
    var total = Math.ceil(found.length / PER);
    current_page = Math.max(0, Math.min(current_page, total - 1));
    var shown = found.slice(current_page * PER, (current_page + 1) * PER);
    cards.forEach(function (c) { c.classList.toggle('adm-off', shown.indexOf(c) < 0); });
    none.hidden = !cards.length || found.length > 0;
    pager.textContent = '';
    if (total < 2) return;
    for (var n = 0; n < total; n++) pager.appendChild(pageButton(n));
  }
  function pageButton(n) {
    var b = mk('button', n === current_page ? 'on' : '', (n + 1).toLocaleString('fa-IR')); b.type = 'button';
    if (n === current_page) b.setAttribute('aria-current', 'page');
    b.onclick = function () { current_page = n; jump = false; page(); search.scrollIntoView({ block: 'center' }); };
    return b;
  }
  search.oninput = function () { current_page = 0; jump = false; page(); };
  new MutationObserver(page).observe(gallery, { childList: true });
  page();
})();
