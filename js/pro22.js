/* js/pro22.js - restore from cloud backups + direct .xlsx import */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function log(a, d) { try { if (window.aqLog) window.aqLog(a, d); } catch (x) {} }
  function dstr(ts) { try { return new Date(ts).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; } }
  function db() { try { return (window.firebase && window.firebase.database()) || null; } catch (x) { return null; } }
  function css() {
    if (document.getElementById('aq22-css')) return;
    var st = document.createElement('style'); st.id = 'aq22-css';
    st.textContent = '.aq20 .b2{border:0;border-radius:12px;padding:10px 14px;font-size:13px;font-weight:700;background:#0a7d8c;color:#fff;margin:4px 4px 4px 0;cursor:pointer}'
      + '.aq20 .b2.gh{background:transparent;color:#0a7d8c;border:1px solid #0a7d8c}.aq20 .b2.sm{padding:7px 10px;font-size:12px}'
      + '.aq20 .c2{background:var(--card,#fff);border:1px solid rgba(0,0,0,.09);border-radius:14px;padding:12px;margin:10px 0}'
      + '.aq20 .c2 h3{margin:0 0 8px;font-size:15px}.aq20 .hint{font-size:12px;opacity:.65;line-height:1.6}'
      + '.aq20 table{width:100%;border-collapse:collapse;font-size:12px}.aq20 th,.aq20 td{border-bottom:1px solid rgba(0,0,0,.07);padding:6px 4px;text-align:right}'
      + '.aq20 th{opacity:.6;font-weight:600}.aq20 .scroll{overflow:auto;max-height:260px}.aq20 .pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;background:rgba(10,125,140,.12);color:#0a7d8c}';
    document.head.appendChild(st);
  }

  /* ---------- cloud backups ---------- */
  async function cloudList() {
    var d = db(); if (!d) return [];
    try {
      var s = await d.ref('/shops/aqua/backups').once('value');
      var v = s.val() || {};
      return Object.keys(v).map(function (k) { return { id: k, at: (v[k] || {}).at || 0, label: (v[k] || {}).label || '', data: (v[k] || {}).data || null }; })
        .filter(function (b) { return b.data; }).sort(function (a, b) { return b.at - a.at; });
    } catch (x) { return []; }
  }
  function cloudCard() {
    var list = ui.c22cloud;
    var h = '<div class="aq20"><div class="c2"><h3>نسخ السحابة</h3>'
      + '<div class="hint">دي النسخ المحفوظة على السحابة، بتنفع لو التليفون ضاع أو اتغير.</div>';
    if (list === null || list === undefined) h += '<div class="hint">بنجيب النسخ…</div>';
    else if (!list.length) h += '<div class="hint">مفيش نسخ على السحابة لسه.</div>';
    else {
      h += '<div class="scroll"><table><tr><th>التاريخ</th><th>النوع</th><th></th></tr>';
      list.forEach(function (b) {
        h += '<tr><td>' + dstr(b.at) + '</td><td>' + e(b.label || '') + '</td><td><button class="b2 sm" data-act="aq22-cloud-restore" data-id="' + e(b.id) + '">استرجع</button></td></tr>';
      });
      h += '</table></div>';
    }
    h += '<div style="margin-top:8px"><button class="b2 gh sm" data-act="aq22-cloud-refresh">تحديث القائمة</button></div></div></div>';
    return h;
  }
  async function refreshCloud() { ui.c22cloud = await cloudList(); try { render(); } catch (x) {} }
  async function cloudRestore(id) {
    var d = db(); if (!d) { bad('مفيش اتصال بالسحابة'); return; }
    var list = ui.c22cloud || await cloudList();
    var b = list.filter(function (x) { return x.id === id; })[0];
    if (!b) { bad('النسخة مش موجودة'); return; }
    try { if (window.aquaPro20 && window.aquaPro20.makeBackup) window.aquaPro20.makeBackup('قبل استرجاع السحابة'); } catch (x) {}
    Object.keys(b.data).forEach(function (k) { state[k] = b.data[k]; });
    save(); log('استرجاع نسخة من السحابة', dstr(b.at));
    ok('اترجع البيانات لنسخة السحابة ' + dstr(b.at));
    try { render(); } catch (x) {}
  }

  /* ---------- xlsx ---------- */
  function u8ToStr(u8) { try { return new TextDecoder('utf-8').decode(u8); } catch (x) { return ''; } }
  async function inflateRaw(u8) {
    if (typeof DecompressionStream === 'undefined') throw new Error('nobrowser');
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([u8]).stream().pipeThrough(ds);
    var buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }
  async function unzip(buf) {
    var u8 = new Uint8Array(buf);
    var dv = new DataView(buf);
    var eocd = -1;
    for (var i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) throw new Error('zip');
    var n = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true);
    var out = {};
    for (var k = 0; k < n; k++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      var method = dv.getUint16(off + 10, true);
      var csize = dv.getUint32(off + 20, true);
      var nameLen = dv.getUint16(off + 28, true), extraLen = dv.getUint16(off + 30, true), commLen = dv.getUint16(off + 32, true);
      var lho = dv.getUint32(off + 42, true);
      var name = u8ToStr(u8.subarray(off + 46, off + 46 + nameLen));
      var lnameLen = dv.getUint16(lho + 26, true), lextraLen = dv.getUint16(lho + 28, true);
      var start = lho + 30 + lnameLen + lextraLen;
      var comp = u8.subarray(start, start + csize);
      var data = null;
      if (method === 0) data = comp;
      else { try { data = await inflateRaw(comp); } catch (x) { data = null; } }
      if (data) out[name] = u8ToStr(data);
      off += 46 + nameLen + extraLen + commLen;
    }
    return out;
  }
  function colIdx(ref) {
    var m = String(ref || '').match(/^([A-Z]+)/);
    if (!m) return 0;
    var s = m[1], n = 0;
    for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64);
    return n - 1;
  }
  function parseSheet(xml, shared) {
    var rows = [];
    var doc;
    try { doc = new DOMParser().parseFromString(xml, 'application/xml'); } catch (x) { return rows; }
    var rowEls = doc.getElementsByTagName('row');
    for (var i = 0; i < rowEls.length; i++) {
      var cells = [];
      var cs = rowEls[i].getElementsByTagName('c');
      for (var j = 0; j < cs.length; j++) {
        var c = cs[j];
        var idx = colIdx(c.getAttribute('r'));
        var t = c.getAttribute('t');
        var val = '';
        if (t === 'inlineStr') { var is = c.getElementsByTagName('t'); val = is.length ? is[0].textContent : ''; }
        else {
          var v = c.getElementsByTagName('v');
          var raw = v.length ? v[0].textContent : '';
          if (t === 's') val = shared[Number(raw)] != null ? shared[Number(raw)] : '';
          else val = raw;
        }
        while (cells.length < idx) cells.push('');
        cells[idx] = val;
      }
      if (cells.join('').trim() !== '') rows.push(cells);
    }
    return rows;
  }
  async function readXlsx(file) {
    var buf = await file.arrayBuffer();
    var files = await unzip(buf);
    var shared = [];
    var ssKey = Object.keys(files).filter(function (k) { return /sharedStrings\.xml$/.test(k); })[0];
    if (ssKey) {
      var doc = new DOMParser().parseFromString(files[ssKey], 'application/xml');
      var sis = doc.getElementsByTagName('si');
      for (var i = 0; i < sis.length; i++) {
        var ts = sis[i].getElementsByTagName('t');
        var s = '';
        for (var j = 0; j < ts.length; j++) s += ts[j].textContent;
        shared.push(s);
      }
    }
    var sheetKey = Object.keys(files).filter(function (k) { return /worksheets\/sheet1\.xml$/.test(k); })[0]
      || Object.keys(files).filter(function (k) { return /worksheets\/sheet\d*\.xml$/.test(k); })[0];
    if (!sheetKey) throw new Error('nosheet');
    return parseSheet(files[sheetKey], shared);
  }
  function rowsToCsv(rows) {
    return rows.map(function (r) {
      return r.map(function (c) {
        var s = String(c == null ? '' : c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\n');
  }
  function xlsxCard() {
    var h = '<div class="aq20"><div class="c2"><h3>ملف إكسل مباشر (xlsx)</h3>'
      + '<div class="hint">ارفع ملف الإكسل زي ما هو من غير تحويل. بيقرأ أول ورقة في الملف. لو المتصفح قديم ومش عارف يفتحه، حوّل الملف CSV واستخدم الخانة اللي فوق.</div>'
      + '<div style="margin-top:8px"><input type="file" id="aq22-xlsx" data-act="aq22-xlsx" accept=".xlsx" style="font-size:12px"></div>'
      + '<div id="aq22-xlsx-note" class="hint"></div></div></div>';
    return h;
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq22-cloud-refresh') { ev.preventDefault(); refreshCloud(); return; }
    if (act === 'aq22-cloud-restore') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      if (t.getAttribute('data-c') !== '1') { t.setAttribute('data-c', '1'); t.textContent = 'متأكد؟'; setTimeout(function () { t.textContent = 'استرجع'; t.removeAttribute('data-c'); }, 4000); return; }
      cloudRestore(id); return;
    }
  }, true);

  document.addEventListener('change', async function (ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-act') === 'aq22-xlsx') {
      var f = t.files && t.files[0];
      if (!f) return;
      var note = document.getElementById('aq22-xlsx-note');
      try {
        var rows = await readXlsx(f);
        if (!rows.length) { bad('الملف فاضي أو مقروءش'); return; }
        var csv = rowsToCsv(rows);
        var mode = (window.aquaPro20 && state.settings && state.settings.imp) ? state.settings.imp.mode : 'products';
        var parsed = window.aquaPro20.parseRows(csv, mode);
        ui.impText = csv; ui.impRows = parsed.rows; ui.impRes = null;
        var okN = parsed.rows.filter(function (r) { return r.ok; }).length;
        ok('اتقرأ ' + parsed.rows.length + ' سطر من الملف — ' + okN + ' سليم');
        render();
      } catch (x) {
        var msg = String(x && x.message || x);
        if (note) note.textContent = 'مش قادر أفتح الملف على المتصفح ده. حوّله CSV وجرّب تاني.';
        bad('الملف مش مقروء — حوّله CSV');
      }
      return;
    }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro22) return;
    var prev = window.screen;
    var w = function () {
      var base = '';
      try { base = prev.apply(this, arguments); } catch (x) { base = ''; }
      try {
        if (ui.tab === 'backups') { if (!ui.c22cloud || ui.c22cloud === null) refreshCloud(); return base + cloudCard(); }
        if (ui.tab === 'import') return base + xlsxCard();
      } catch (x) {}
      return base;
    };
    w.__pro22 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { css(); }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 90); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 3000);
  setTimeout(tick, 1200);
  window.aquaPro22 = { readXlsx: readXlsx, cloudList: cloudList, cloudRestore: cloudRestore, rowsToCsv: rowsToCsv };
})();
