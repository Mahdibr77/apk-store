// آپلود تکه‌تکه با نمایش زنده، توقف، ادامه و لغو. مثل fetch استفاده می‌شود.
window.liveFetch = function (url, opts) {
  var file = opts.body, CHUNK = 128 * 1024, api = '/api/admin/media/';
  var id = Array.from(crypto.getRandomValues(new Uint8Array(12)), function (n) { return n.toString(16).padStart(2, '0'); }).join('');
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var size = function (b) { return b >= 1048576 ? (b / 1048576).toFixed(2) + ' MB' : Math.ceil(b / 1024) + ' KB'; };
  var card = el('div', 'lu'), info = el('div', 'lu-info'), bar = el('progress'), stat = el('div'), acts = el('div', 'lu-acts');
  var meta = el('small', '', size(file.size) + ' | ' + (file.type || file.name.split('.').pop()));
  if (/^image\//.test(file.type)) {
    var img = el('img', 'lu-thumb'), reader = new FileReader();
    img.alt = ''; img.onload = function () { meta.textContent += ' | ' + img.naturalWidth + '×' + img.naturalHeight; };
    reader.onload = function () { img.src = reader.result; }; reader.readAsDataURL(file); card.appendChild(img);
  }
  var btn = function (text, cls) { var b = el('button', 'btn sm ' + cls, text); b.type = 'button'; acts.appendChild(b); return b; };
  var bPause = btn('⏸ توقف', 'sec'), bResume = btn('▶ ادامه', 'primary'), bCancel = btn('✕ لغو', 'danger');
  info.append(el('strong', '', file.name), meta, bar, stat, acts); card.appendChild(info);
  bar.max = file.size || 1; bar.value = 0; bResume.hidden = true;
  var input = Array.from(document.querySelectorAll('input[type=file]')).find(function (i) { return i.files[0] === file; });
  if (input) input.parentNode.after(card); else document.body.appendChild(card);

  return new Promise(function (resolve, reject) {
    var offset = 0, xhr = null, paused = false, ended = false, run = 0, started = 0, base = 0;
    function show(sent, note) {
      var secs = (Date.now() - started) / 1000, speed = secs > 0.3 ? (sent - base) / secs : 0;
      bar.value = sent;
      stat.textContent = note || (Math.floor(sent / bar.max * 100) + '٪ | ' + size(sent) + ' از ' + size(file.size) + (speed > 0 ? ' | ' + size(speed) + '/s | ' + Math.ceil((file.size - sent) / speed) + ' ثانیه مانده' : ''));
    }
    function end(note) { ended = true; acts.hidden = true; stat.textContent = note; setTimeout(function () { card.remove(); }, 6000); }
    function fail(e) { end(e.message); reject(e); }
    function halt(note) { paused = true; run++; if (xhr) xhr.abort(); bPause.hidden = true; bResume.hidden = false; stat.textContent = note; }
    function send(mine) {
      if (mine !== run) return;
      if (offset >= file.size) return finish();
      var from = offset, x = xhr = new XMLHttpRequest();
      x.open('PUT', api + id + '?offset=' + from);
      x.setRequestHeader('Content-Type', 'application/octet-stream');
      x.upload.onprogress = function (e) { if (mine === run) show(from + e.loaded); };
      x.onload = function () {
        if (mine !== run) return;
        var j = {}; try { j = JSON.parse(x.responseText); } catch (_) {}
        if (x.status === 200 || x.status === 409) { offset = j.size || 0; show(offset); send(mine); }
        else halt(j.error || 'خطا در آپلود؛ «ادامه» را بزنید.');
      };
      x.onerror = function () { if (mine === run) halt('اتصال قطع شد؛ «ادامه» را بزنید.'); };
      x.send(file.slice(from, from + CHUNK));
    }
    function start() { paused = false; bPause.hidden = false; bResume.hidden = true; started = Date.now(); base = offset; show(offset); send(++run); }
    function finish() {
      acts.hidden = true; show(file.size, 'در حال بررسی روی سرور...');
      var headers = Object.assign({}, opts.headers, { 'X-Upload-Id': id });
      fetch(url, { method: opts.method, headers: headers, credentials: 'same-origin' }).then(function (r) {
        end(r.ok ? '✓ آپلود کامل شد' : 'سرور فایل را نپذیرفت'); resolve(r);
      }, function () { fail(new Error('اتصال به سرور برقرار نشد.')); });
    }
    bPause.onclick = function () { halt('متوقف شد (' + Math.floor(offset / bar.max * 100) + '٪)'); };
    bResume.onclick = start;
    bCancel.onclick = function () {
      if (ended) return;
      halt(''); fetch(api + id, { method: 'DELETE', credentials: 'same-origin' }).catch(function () {});
      var e = new Error('آپلود لغو شد.'); e.name = 'AbortError'; fail(e);
    };
    start();
  });
};
