(function () {
  'use strict';
  var map = Object.create(null);
  function tr(s) {
    var k = String(s).trim(), v = map[k];
    return v ? String(s).replace(k, function () { return v; }) : s;
  }
  function attrs(n) {
    ['placeholder', 'title', 'aria-label'].forEach(function (a) { var x = n.getAttribute(a); if (x && tr(x) !== x) n.setAttribute(a, tr(x)); });
  }
  function node(n) {
    var el = n.nodeType === 1 ? n : n.parentElement;
    if (el && el.closest('#txList')) return;
    if (n.nodeType === 3) {
      if (!/^(SCRIPT|STYLE|TEXTAREA)$/.test((n.parentNode || {}).nodeName)) { var t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
      return;
    }
    if (n.nodeType !== 1) return;
    attrs(n);
    Array.prototype.forEach.call(n.childNodes, node);
  }
  fetch('/api/ui-texts', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
    Object.keys(j).forEach(function (k) { map[k] = j[k]; });
    if (!Object.keys(map).length) return;
    var c = window.confirm, a = window.alert;
    window.confirm = function (m) { return c.call(window, tr(m)); };
    window.alert = function (m) { a.call(window, tr(m)); };
    node(document.documentElement);
    new MutationObserver(function (list) {
      list.forEach(function (m) { if (m.type === 'childList') Array.prototype.forEach.call(m.addedNodes, node); else if (m.type === 'attributes') attrs(m.target); else node(m.target); });
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  }).catch(function () {});
})();
