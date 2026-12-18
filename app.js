/* Kita, Dalam Segala Jarak — interaksi dashboard */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* --- tab aktif mengikuti posisi baca --- */
  var tabs = $$('.tabs a');
  var map = {};
  tabs.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        tabs.forEach(function (t) { t.removeAttribute('aria-current'); });
        if (map[e.target.id]) map[e.target.id].setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('section[id]').forEach(function (s) { io.observe(s); });
  }

  /* --- penyimpanan checklist --- */
  var KEY = 'ksj-take-v1';
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };

  var rows = $$('tr[data-id]');
  var fill = $('.progress .fill');
  var pctText = $('.progress .pct');

  function paint() {
    var done = 0;
    rows.forEach(function (tr) {
      var on = !!store[tr.dataset.id];
      tr.classList.toggle('done', on);
      var box = $('input', tr);
      if (box) box.checked = on;
      if (on) done++;
    });
    var pct = rows.length ? Math.round(done / rows.length * 100) : 0;
    if (fill) fill.style.width = pct + '%';
    if (pctText) pctText.textContent = done + ' / ' + rows.length + ' shot (' + pct + '%)';
  }

  rows.forEach(function (tr) {
    var box = $('input', tr);
    if (!box) return;
    box.addEventListener('change', function () {
      if (box.checked) store[tr.dataset.id] = 1; else delete store[tr.dataset.id];
      save(); paint();
    });
  });
  paint();

  /* --- pencarian + filter --- */
  function setupFilter(scope) {
    var root = $(scope);
    if (!root) return;
    var input = $('input[type=search]', root);
    var chips = $$('.chip', root);
    var items = $$('[data-row]', root);
    var count = $('.count', root);
    var empty = $('.empty', root);
    var active = 'all';

    function run() {
      var q = (input && input.value || '').toLowerCase().trim();
      var shown = 0;
      items.forEach(function (el) {
        var okChip = active === 'all'
          || el.dataset.scene === active
          || el.dataset.kind === active
          || (active === 'todo' && !store[el.dataset.id]);
        var okQ = !q || el.dataset.find.indexOf(q) > -1;
        var on = okChip && okQ;
        el.hidden = !on;
        if (on) shown++;
      });
      if (count) count.textContent = shown + ' dari ' + items.length;
      if (empty) empty.hidden = shown > 0;
      $$('[data-group]', root).forEach(function (g) {
        g.hidden = !$$('[data-row]:not([hidden])', g).length;
      });
    }
    if (input) input.addEventListener('input', run);
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        chips.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
        c.setAttribute('aria-pressed', 'true');
        active = c.dataset.val;
        run();
      });
    });
    root.addEventListener('change', run);
    run();
  }
  setupFilter('#shotlist');
  setupFilter('#storyboard');
})();
