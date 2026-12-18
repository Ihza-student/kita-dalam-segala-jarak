/* Kita, Dalam Segala Jarak — render shot list, storyboard, naskah */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var KINDS = {EST: 'Establishing', TH: 'Talking head', BS: 'Beauty shot', INS: 'Insert / detail', DR: 'Drone'};
  var KEY = 'ksj-take-v1';
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]; }); }

  var SEARCH = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

  /* panel skema: bingkai 16:9 dengan penanda sesuai jenis shot */
  function svg(s) {
    var g = '';
    if (s.kind === 'EST' || s.kind === 'DR') {
      g = '<rect x="0" y="118" width="480" height="152" fill="#D9C7B6"/>' +
          '<path d="M0 118 L120 64 L210 118Z" fill="#C2A68E"/><path d="M190 118 L300 52 L420 118Z" fill="#B9977F"/>' +
          '<circle cx="382" cy="58" r="20" fill="#E8CDB3"/>';
      if (s.kind === 'DR') g += '<path d="M60 40 h360" stroke="#AB8266" stroke-width="2" stroke-dasharray="10 8"/>';
    } else if (s.kind === 'INS') {
      g = '<rect x="0" y="150" width="480" height="120" fill="#C9AE97"/>' +
          '<rect x="150" y="96" width="180" height="104" rx="8" fill="#6B2335"/>' +
          '<rect x="176" y="124" width="128" height="6" rx="3" fill="#E8D7C8"/>' +
          '<rect x="176" y="144" width="86" height="6" rx="3" fill="#E8D7C8"/>';
    } else {
      var two = /berdua|sejajar|medium|lebar/.test(s.cam);
      g = '<rect x="0" y="176" width="480" height="94" fill="#D9C7B6"/>';
      if (two) {
        g += '<circle cx="168" cy="118" r="38" fill="#7A5A44"/><path d="M110 240a58 58 0 0 1 116 0z" fill="#FBF7F4"/>' +
             '<circle cx="320" cy="118" r="38" fill="#AB8266"/><path d="M262 240a58 58 0 0 1 116 0z" fill="#EFE6DE"/>';
      } else {
        g += '<circle cx="240" cy="110" r="52" fill="#7A5A44"/><path d="M160 248a80 80 0 0 1 160 0z" fill="#FBF7F4"/>';
      }
    }
    return '<svg viewBox="0 0 480 270" class="sk" role="img" aria-label="Skema komposisi shot ' + esc(s.id) + ': ' + esc(s.block) + '">' +
      '<rect width="480" height="270" fill="#EFE6DE"/>' + g +
      '<g stroke="#2A1B16" stroke-opacity=".16" stroke-width="1"><path d="M160 0v270M320 0v270M0 90h480M0 180h480"/></g>' +
      '</svg>';
  }

  function chips(list, label) {
    return '<div class="chips" role="group" aria-label="Saring ' + label + '">' + list.map(function (c, i) {
      return '<button type="button" class="chip" data-val="' + c[0] + '" aria-pressed="' + (i ? 'false' : 'true') + '">' + esc(c[1]) + '</button>';
    }).join('') + '</div>';
  }

  function tools(label, ph, list, progress) {
    return '<div class="tools"><label class="field">' + SEARCH + '<span class="sr">Cari ' + label + '</span>' +
      '<input type="search" placeholder="' + ph + '"></label>' + chips(list, label) +
      '<span class="count"></span>' +
      (progress ? '<span class="progress"><span class="track"><span class="fill"></span></span><span class="pct"></span></span>' : '') +
      '</div>';
  }

  function render(txt) {
    var scenes = {}, shots = [];
    txt.split('\n').forEach(function (line) {
      if (!line) return;
      var p = line.split('|');
      if (p[0] === 'S') scenes[p[1]] = {no: +p[1], title: p[2], loc: p[3], slug: p[4], time: p[5], beat: p[6], dur: +p[7]};
      else if (p[0] === 'T') shots.push({id: p[1], scene: +p[2], kind: p[3], tc: p[4], dur: p[5], cam: p[6],
        note: p[7], block: p[8], cue: p[9], edit: p[10], refName: p[11], refUrl: p[12], srctime: p[13]});
    });
    var sceneList = Object.keys(scenes).sort().map(function (k) { return scenes[k]; });

    /* ---- shot list ---- */
    var sceneChips = sceneList.map(function (sc) { return [String(sc.no), '0' + sc.no]; });
    var kindChips = Object.keys(KINDS).map(function (k) { return [k, KINDS[k]]; });
    var h = [tools('shot', 'Cari nomor, lensa, dialog, lokasi…', [['all', 'Semua']].concat(sceneChips, kindChips, [['todo', 'Belum diambil']]), true)];
    h.push('<div class="table-wrap"><table><thead><tr><th scope="col"><span class="sr">Sudah diambil</span></th>' +
      '<th scope="col">Shot</th><th scope="col">Waktu</th><th scope="col">Kamera</th><th scope="col">Aksi &amp; blocking</th>' +
      '<th scope="col">Dialog / audio</th><th scope="col">Editing</th></tr></thead><tbody>');
    shots.forEach(function (s) {
      var sc = scenes[s.scene];
      var find = [s.id, s.kind, KINDS[s.kind], s.cam, s.block, s.cue, s.edit, sc.loc, sc.title].join(' ').toLowerCase();
      h.push('<tr data-row data-id="' + s.id + '" data-scene="' + s.scene + '" data-kind="' + s.kind + '" data-find="' + esc(find) + '">' +
        '<td class="tickcell"><label class="tick"><span class="sr">Tandai shot ' + s.id + ' sudah diambil</span><input type="checkbox"></label></td>' +
        '<td class="id">' + s.id + '<span class="kind ' + s.kind + '">' + s.kind + '</span></td>' +
        '<td class="id">' + esc(s.tc) + '<span class="sub">' + esc(s.dur) + '</span></td>' +
        '<td>' + esc(s.cam) + '<span class="sub">' + esc(sc.loc) + '</span></td>' +
        '<td>' + esc(s.block) + (s.note ? '<span class="sub">' + esc(s.note) + '</span>' : '') + '</td>' +
        '<td>' + esc(s.cue) + '</td><td>' + esc(s.edit) + '</td></tr>');
    });
    h.push('</tbody></table></div><p class="empty" hidden>Tidak ada shot yang cocok.</p>');
    $('#shotlist .mount').innerHTML = h.join('');

    /* ---- storyboard ---- */
    var b = [tools('panel', 'Cari panel, dialog, gerakan kamera…', [['all', 'Semua']].concat(
      sceneList.map(function (sc) { return [String(sc.no), '0' + sc.no + ' ' + sc.title.slice(0, 18)]; })), false)];
    sceneList.forEach(function (sc) {
      b.push('<div data-group><h3 class="sc-slug">' + sc.no + '. ' + esc(sc.title) + ' &middot; ' + esc(sc.loc) + ' &middot; ' + esc(sc.time) + '</h3><div class="board">');
      shots.filter(function (s) { return s.scene === sc.no; }).forEach(function (s) {
        var find = [s.id, s.kind, s.cam, s.block, s.cue, s.edit].join(' ').toLowerCase();
        b.push('<article class="panel glass" data-row data-id="' + s.id + '" data-scene="' + s.scene + '" data-kind="' + s.kind + '" data-find="' + esc(find) + '">' +
          '<figure>' + svg(s) + '<span class="frame-no">' + s.id + ' &middot; ' + s.kind + '</span><span class="tc">' + esc(s.dur) + '</span></figure>' +
          '<div class="body">' +
          '<dl class="row"><dt>Kamera</dt><dd>' + esc(s.cam) + '</dd></dl>' +
          '<dl class="row"><dt>Aksi</dt><dd>' + esc(s.block) + '</dd></dl>' +
          '<dl class="row"><dt>Dialog</dt><dd class="cue">' + esc(s.cue) + '</dd></dl>' +
          '<dl class="row"><dt>Editing</dt><dd>' + esc(s.edit) + '</dd></dl></div>' +
          '<footer><a href="' + esc(s.refUrl) + '" target="_blank" rel="noopener">' + esc(s.refName) + ' &middot; acuan ' + esc(s.srctime) + ' dtk</a><span>' + esc(s.tc) + '</span></footer>' +
          '</article>');
      });
      b.push('</div></div>');
    });
    b.push('<p class="empty" hidden>Tidak ada panel yang cocok.</p>');
    $('#storyboard .mount').innerHTML = b.join('');

    wire();
  }

  function wire() {
    var rows = $$('tr[data-id]');
    var fill = $('.progress .fill'), pct = $('.progress .pct');
    function paint() {
      var done = 0;
      rows.forEach(function (tr) {
        var on = !!store[tr.dataset.id];
        tr.classList.toggle('done', on);
        var box = $('input', tr);
        if (box) box.checked = on;
        if (on) done++;
      });
      var p = rows.length ? Math.round(done / rows.length * 100) : 0;
      if (fill) fill.style.width = p + '%';
      if (pct) pct.textContent = done + ' / ' + rows.length + ' shot (' + p + '%)';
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

    ['#shotlist', '#storyboard'].forEach(function (scope) {
      var root = $(scope);
      if (!root) return;
      var input = $('input[type=search]', root), cs = $$('.chip', root);
      var items = $$('[data-row]', root), count = $('.count', root), empty = $('.empty', root);
      var active = 'all';
      function run() {
        var q = (input && input.value || '').toLowerCase().trim(), shown = 0;
        items.forEach(function (el) {
          var okChip = active === 'all' || el.dataset.scene === active || el.dataset.kind === active ||
            (active === 'todo' && !store[el.dataset.id]);
          var on = okChip && (!q || el.dataset.find.indexOf(q) > -1);
          el.hidden = !on;
          if (on) shown++;
        });
        if (count) count.textContent = shown + ' dari ' + items.length;
        if (empty) empty.hidden = shown > 0;
        $$('[data-group]', root).forEach(function (g) { g.hidden = !$$('[data-row]:not([hidden])', g).length; });
      }
      if (input) input.addEventListener('input', run);
      cs.forEach(function (c) {
        c.addEventListener('click', function () {
          cs.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
          c.setAttribute('aria-pressed', 'true');
          active = c.dataset.val;
          run();
        });
      });
      root.addEventListener('change', run);
      run();
    });

    var tabs = $$('.tabs a'), map = {};
    tabs.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (x) {
          if (!x.isIntersecting) return;
          tabs.forEach(function (t) { t.removeAttribute('aria-current'); });
          if (map[x.target.id]) map[x.target.id].setAttribute('aria-current', 'true');
        });
      }, {rootMargin: '-45% 0px -50% 0px'});
      $$('section[id]').forEach(function (s) { io.observe(s); });
    }
  }

  function fail(sel, msg) { var m = $(sel + ' .mount'); if (m) m.innerHTML = '<p class="note">' + msg + '</p>'; }

  fetch('data.txt').then(function (r) { return r.text(); }).then(render).catch(function () {
    fail('#shotlist', 'Data shot gagal dimuat. Muat ulang halaman.');
    fail('#storyboard', 'Panel gagal dimuat. Muat ulang halaman.');
  });

  fetch('SCRIPT.txt').then(function (r) { return r.text(); }).then(function (t) {
    $('#naskah .mount').innerHTML = '<pre class="screenplay">' + esc(t) + '</pre>';
  }).catch(function () { fail('#naskah', 'Naskah gagal dimuat. Unduh berkas SCRIPT.txt di bagian sampul.'); });
})();
