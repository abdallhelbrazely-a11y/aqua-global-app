/* js/pro20.js - Excel/CSV import + automatic backups with restore */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function log(a, d) { try { if (window.aqLog) window.aqLog(a, d); } catch (x) {} }
  function rid(p) { return p + Math.random().toString(36).slice(2, 9); }
  function db() { try { return (window.firebase && window.firebase.database()) || null; } catch (x) { return null; } }
  function dayStr(ts) { try { return new Date(ts).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; } }

  function css() {
    if (document.getElementById('aq20-css')) return;
    var st = document.createElement('style'); st.id = 'aq20-css';
    st.textContent = '.aq20{display:block}.aq20 .c2{background:var(--card,#fff);border:1px solid rgba(0,0,0,.09);border-radius:14px;padding:12px;margin:10px 0}'
      + '.aq20 .c2 h3{margin:0 0 8px;font-size:15px}.aq20 .hint{font-size:12px;opacity:.65;line-height:1.6}'
      + '.aq20 .b2{border:0;border-radius:12px;padding:10px 14px;font-size:13px;font-weight:700;background:#0a7d8c;color:#fff;margin:4px 4px 4px 0;cursor:pointer}'
      + '.aq20 .b2.gh{background:transparent;color:#0a7d8c;border:1px solid #0a7d8c}.aq20 .b2.rd{background:#b3261e}'
      + '.aq20 .b2.sm{padding:7px 10px;font-size:12px}.aq20 .b2.on{background:#0a7d8c;color:#fff}'
      + '.aq20 table{width:100%;border-collapse:collapse;font-size:12px}.aq20 th,.aq20 td{border-bottom:1px solid rgba(0,0,0,.07);padding:6px 4px;text-align:right}'
      + '.aq20 th{opacity:.6;font-weight:600}.aq20 .bad{color:#b3261e}.aq20 .good{color:#0a7d8c}'
      + '.aq20 textarea{width:100%;min-height:110px;border-radius:12px;border:1px solid rgba(0,0,0,.14);padding:10px;font-size:13px;font-family:inherit}'
      + '.aq20 .pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;background:rgba(10,125,140,.12);color:#0a7d8c;margin-inline-start:4px}'
      + '.aq20 .scroll{overflow:auto;max-height:280px}';
    document.head.appendChild(st);
  }

  /* ================= import ================= */
  function impCfg() { state.settings = state.settings || {}; if (!state.settings.imp) state.settings.imp = { mode: 'products', update: true }; return state.settings.imp; }

  function parseCsv(text) {
    var d = ',';
    var first = (text.split(/\r?\n/)[0] || '');
    if (first.split(';').length > first.split(',').length) d = ';';
    if (first.split('\t').length > first.split(d).length) d = '\t';
    var rows = [], cur = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === d) { cur.push(cell); cell = ''; }
      else if (c === '\n') { cur.push(cell); rows.push(cur); cur = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell.length || cur.length) { cur.push(cell); rows.push(cur); }
    return rows.filter(function (r) { return r.join('').trim() !== ''; });
  }

  var H = {
    products: { name: ['اسم', 'الاسم', 'الصنف', 'المنتج', 'name', 'product'], price: ['سعر', 'السعر', 'price'], stock: ['كمية', 'الكمية', 'مخزون', 'stock', 'qty'], cat: ['تصنيف', 'القسم', 'التصنيف', 'cat', 'category'] },
    customers: { name: ['اسم', 'الاسم', 'name'], phone: ['تليفون', 'الهاتف', 'موبايل', 'رقم', 'phone', 'mobile'], role: ['نوع', 'النوع', 'role'] }
  };
  function findIdx(hdr, keys) {
    for (var i = 0; i < hdr.length; i++) {
      var h = String(hdr[i] || '').trim().toLowerCase();
      for (var k = 0; k < keys.length; k++) { if (h.indexOf(keys[k].toLowerCase()) >= 0) return i; }
    }
    return -1;
  }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function toNum(s) { var t = String(s == null ? '' : s).replace(/[^\d.\-]/g, ''); if (t === '' || t === '-' || t === '.') return null; var n = parseFloat(t); return isFinite(n) ? n : null; }

  function parseRows(text, mode) {
    var rows = parseCsv(text);
    if (!rows.length) return { rows: [], err: 'مفيش بيانات' };
    var map = H[mode];
    var idx = { name: findIdx(rows[0], map.name) };
    if (mode === 'products') { idx.price = findIdx(rows[0], map.price); idx.stock = findIdx(rows[0], map.stock); idx.cat = findIdx(rows[0], map.cat); }
    else { idx.phone = findIdx(rows[0], map.phone); idx.role = findIdx(rows[0], map.role); }
    var hasHeader = idx.name >= 0 && (mode === 'products' ? idx.price >= 0 : idx.phone >= 0);
    var start = 0;
    if (!hasHeader) { idx = mode === 'products' ? { name: 0, price: 1, stock: 2, cat: 3 } : { name: 0, phone: 1, role: 2 }; start = 0; }
    else start = 1;
    var out = [];
    for (var r = start; r < rows.length; r++) {
      var cells = rows[r];
      var line = r + 1;
      var o = { line: line, cells: cells, ok: true, err: '', obj: null };
      var nm = String(cells[idx.name] == null ? '' : cells[idx.name]).trim();
      if (!nm) { o.ok = false; o.err = 'الاسم فاضي'; }
      if (mode === 'products') {
        var p = toNum(cells[idx.price]);
        var s = toNum(cells[idx.stock]);
        if (o.ok && (p === null || p < 0)) { o.ok = false; o.err = 'السعر مش رقم'; }
        if (o.ok && s !== null && s < 0) { o.ok = false; o.err = 'الكمية بالسالب'; }
        if (o.ok) o.obj = { name: nm, price: p || 0, stock: s == null ? 0 : Math.round(s), cat: String(cells[idx.cat] == null ? '' : cells[idx.cat]).trim() };
      } else {
        var ph = digits(cells[idx.phone]);
        if (o.ok && ph.length < 8) { o.ok = false; o.err = 'رقم التليفون ناقص'; }
        if (o.ok && ph.length > 12) { o.ok = false; o.err = 'رقم التليفون غلط'; }
        if (o.ok) o.obj = { name: nm, phone: ph, role: 'customer' };
      }
      out.push(o);
    }
    return { rows: out, err: '' };
  }

  function impPreview(rows, mode) {
    if (!rows || !rows.length) return '';
    var h = '<div class="c2"><h3>معاينة قبل الحفظ <span class="pill">' + rows.length + ' سطر</span></h3><div class="scroll"><table><tr><th>#</th><th>الاسم</th>';
    h += mode === 'products' ? '<th>السعر</th><th>الكمية</th><th>التصنيف</th>' : '<th>التليفون</th>';
    h += '<th>الحالة</th></tr>';
    rows.slice(0, 300).forEach(function (r) {
      h += '<tr><td>' + r.line + '</td><td>' + e(r.obj ? r.obj.name : (r.cells[0] || '')) + '</td>';
      if (mode === 'products') {
        h += '<td>' + (r.obj ? money(r.obj.price) : '-') + '</td><td>' + (r.obj ? r.obj.stock : '-') + '</td><td>' + e(r.obj ? r.obj.cat : '') + '</td>';
      } else {
        h += '<td>' + e(r.obj ? r.obj.phone : '') + '</td>';
      }
      h += '<td class="' + (r.ok ? 'good' : 'bad') + '">' + (r.ok ? 'تمام' : e(r.err)) + '</td></tr>';
    });
    h += '</table></div></div>';
    return h;
  }

  function impScreen() {
    var c = impCfg();
    var rows = ui.impRows || [];
    var res = ui.impRes;
    var okN = rows.filter(function (r) { return r.ok; }).length;
    var h = '<div class="aq20"><div class="c2"><h3>استيراد من إكسل / CSV</h3>'
      + '<div class="hint">افتح ملف الإكسل، اختار "حفظ باسم" واختار CSV، وبعدين ارفع الملف هنا أو الصق المحتوى في الخانة. الأعمدة المطلوبة للمنتجات: الاسم، السعر، الكمية، التصنيف. وللعملاء: الاسم، التليفون. لو مفيش عناوين أعمدة هنقرأ بالترتيب ده.</div>'
      + '<div style="margin-top:8px"><button class="b2 ' + (c.mode === 'products' ? 'on' : 'gh') + '" data-act="aq-imp-mode" data-m="products">منتجات</button>'
      + '<button class="b2 ' + (c.mode === 'customers' ? 'on' : 'gh') + '" data-act="aq-imp-mode" data-m="customers">عملاء</button></div>'
      + '<div style="margin-top:8px"><input type="file" id="aq-imp-file" accept=".csv,.txt,text/csv" data-act="aq-imp-file" style="font-size:12px"></div>'
      + '<textarea id="aq-imp-text" placeholder="أو الصق البيانات هنا… مثال:&#10;اسم,سعر,كمية&#10;فلتر شمعة,120,10">' + e(ui.impText || '') + '</textarea>'
      + '<div><button class="b2" data-act="aq-imp-parse">اعمل معاينة</button>'
      + (okN ? '<button class="b2" data-act="aq-imp-go">استورد ' + okN + ' سطر</button>' : '')
      + '<button class="b2 gh sm" data-act="aq-imp-clear">مسح</button></div>'
      + (c.mode === 'products' ? '<label class="hint" style="display:block;margin-top:6px"><input type="checkbox" id="aq-imp-upd" data-act="aq-imp-upd" ' + (c.update ? 'checked' : '') + '> لو الصنف موجود عندك، حدّث سعره وكميته بدل ما يتكرر</label>' : '')
      + '</div>';
    if (res) {
      h += '<div class="c2"><h3>تقرير الاستيراد</h3><div class="hint">اتضاف: <b class="good">' + res.added + '</b> · اتحدّث: <b>' + res.updated + '</b> · اتجاهل: <b>' + res.skipped + '</b> · أخطاء: <b class="bad">' + res.errs.length + '</b></div>';
      if (res.errs.length) {
        h += '<div class="scroll" style="margin-top:8px"><table><tr><th>سطر</th><th>السبب</th></tr>';
        res.errs.slice(0, 200).forEach(function (x) { h += '<tr><td>' + x.line + '</td><td class="bad">' + e(x.err) + '</td></tr>'; });
        h += '</table></div>';
      }
      h += '</div>';
    }
    h += impPreview(rows, c.mode) + '</div>';
    return h;
  }

  function doImport() {
    var c = impCfg();
    var rows = (ui.impRows || []).filter(function (r) { return r.ok; });
    if (!rows.length) { bad('مفيش سطور سليمة'); return; }
    var added = 0, updated = 0, skipped = 0;
    if (c.mode === 'products') {
      state.products = state.products || [];
      rows.forEach(function (r) {
        var nm = r.obj.name.trim().toLowerCase();
        var ex = state.products.filter(function (p) { return String(p.name || '').trim().toLowerCase() === nm; })[0];
        if (ex) {
          if (c.update) { ex.price = r.obj.price; ex.stock = r.obj.stock; if (r.obj.cat) ex.cat = r.obj.cat; updated++; }
          else skipped++;
        } else {
          state.products.push({ id: rid('p_'), name: r.obj.name, price: r.obj.price, stock: r.obj.stock, cat: r.obj.cat, active: true, createdAt: Date.now() });
          added++;
        }
      });
    } else {
      state.users = state.users || [];
      rows.forEach(function (r) {
        var ph = r.obj.phone;
        var ex = state.users.filter(function (u) { return digits(u.phone) === ph; })[0];
        if (ex) { if (c.update && r.obj.name) ex.name = r.obj.name; skipped++; }
        else { state.users.push({ id: rid('u_'), name: r.obj.name, phone: ph, role: 'customer', createdAt: Date.now() }); added++; }
      });
    }
    var errs = (ui.impRows || []).filter(function (r) { return !r.ok; }).map(function (r) { return { line: r.line, err: r.err }; });
    ui.impRes = { added: added, updated: updated, skipped: skipped, errs: errs };
    ui.impRows = null; ui.impText = '';
    save(); log('استيراد ' + (c.mode === 'products' ? 'منتجات' : 'عملاء'), added + ' جديد');
    ok('اتضاف ' + added + ' سطر');
    render();
  }

  /* ================= backups ================= */
  var BKKEY = 'aqua-backups';
  function bkCfg() {
    state.settings = state.settings || {};
    if (!state.settings.backup) state.settings.backup = { every: 'week', keep: 14, lastAt: 0 };
    return state.settings.backup;
  }
  function bkAll() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(BKKEY) || '[]'); } catch (x) { raw = []; }
    if (!Array.isArray(raw)) {
      var arr = [];
      Object.keys(raw || {}).forEach(function (k) { if (raw[k]) { arr.push({ id: k, at: raw[k].at || Date.parse(k) || 0, data: raw[k].data || raw[k] }); } });
      raw = arr;
    }
    return raw;
  }
  function bkWrite(list) {
    var keep = bkCfg().keep || 14;
    list = list.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, keep);
    try { localStorage.setItem(BKKEY, JSON.stringify(list)); } catch (x) { bad('مساحة التخزين مليانة'); }
    return list;
  }
  function snapshot() {
    var d = {};
    ['products', 'users', 'orders', 'jobs', 'expenses', 'suppliers', 'purchases', 'coupons', 'branches', 'settings', 'messages', 'leaves', 'packages', 'notices'].forEach(function (k) { if (state[k] !== undefined) d[k] = JSON.parse(JSON.stringify(state[k])); });
    return d;
  }
  function makeBackup(label) {
    var cfg = bkCfg();
    var data = snapshot();
    var item = { id: 'bk' + Date.now(), at: Date.now(), label: label || 'تلقائي', data: data };
    var list = bkAll(); list.unshift(item); bkWrite(list);
    cfg.lastAt = item.at;
    try { var d = db(); if (d) d.ref('/shops/aqua/backups/' + item.id).set({ at: item.at, label: item.label, data: data }); } catch (x) {}
    return item;
  }
  function maybeAuto() {
    var cfg = bkCfg();
    var gap = cfg.every === 'day' ? 86400000 : 604800000;
    if (!cfg.lastAt || (Date.now() - cfg.lastAt) > gap) {
      var list = bkAll();
      if (!list.length || (Date.now() - list[0].at) > gap) { makeBackup('تلقائي'); save(); }
      else { cfg.lastAt = list[0].at; }
    }
  }
  function restore(id) {
    var list = bkAll();
    var b = list.filter(function (x) { return x.id === id; })[0];
    if (!b || !b.data) { bad('النسخة مش موجودة'); return; }
    makeBackup('قبل الاسترجاع');
    Object.keys(b.data).forEach(function (k) { state[k] = b.data[k]; });
    save(); log('استرجاع نسخة', dayStr(b.at));
    ok('اترجع البيانات لنسخة ' + dayStr(b.at));
    render();
  }
  function bkScreen() {
    var cfg = bkCfg();
    var list = bkAll();
    var h = '<div class="aq20"><div class="c2"><h3>النسخ الاحتياطية</h3>'
      + '<div class="hint">النسخة بتتحفظ على الجهاز ده، وبتتبعت كمان للسحابة كنسخة أمان. النسخ التلقائي بيشتغل أول ما تفتح التطبيق لو الميعاد عدّى.</div>'
      + '<div style="margin-top:8px"><button class="b2 ' + (cfg.every === 'day' ? 'on' : 'gh') + '" data-act="aq-bk-every" data-e="day">كل يوم</button>'
      + '<button class="b2 ' + (cfg.every === 'week' ? 'on' : 'gh') + '" data-act="aq-bk-every" data-e="week">كل أسبوع</button></div>'
      + '<div class="hint" style="margin-top:6px">آخر نسخة: ' + (list.length ? dayStr(list[0].at) : 'مفيش') + ' · عدد النسخ المحفوظة: ' + list.length + ' من ' + cfg.keep + '</div>'
      + '<div style="margin-top:8px"><button class="b2" data-act="aq-bk-now">خد نسخة دلوقتي</button></div></div>';
    h += '<div class="c2"><h3>النسخ المتاحة</h3>';
    if (!list.length) h += '<div class="hint">مفيش نسخ لسه.</div>';
    else {
      h += '<div class="scroll"><table><tr><th>التاريخ</th><th>النوع</th><th>الحجم</th><th></th></tr>';
      list.forEach(function (b) {
        var sz = 0; try { sz = JSON.stringify(b.data || {}).length; } catch (x) {}
        h += '<tr><td>' + dayStr(b.at) + '</td><td>' + e(b.label || '') + '</td><td>' + Math.round(sz / 1024) + ' ك.ب</td>'
          + '<td><button class="b2 sm" data-act="aq-bk-restore" data-id="' + e(b.id) + '">استرجع</button>'
          + '<button class="b2 sm gh" data-act="aq-bk-del" data-id="' + e(b.id) + '">مسح</button></td></tr>';
      });
      h += '</table></div>';
    }
    h += '</div></div>';
    return h;
  }

  /* ================= wiring ================= */
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (!act || act.indexOf('aq-imp') !== 0 && act.indexOf('aq-bk') !== 0) return;
    if (act === 'aq-imp-mode') { ev.preventDefault(); impCfg().mode = t.getAttribute('data-m'); ui.impRows = null; ui.impRes = null; render(); return; }
    if (act === 'aq-imp-parse') {
      ev.preventDefault();
      var txt = ($('#aq-imp-text') || {}).value || '';
      ui.impText = txt;
      if (!txt.trim()) { bad('الصق البيانات أو ارفع ملف'); return; }
      var r = parseRows(txt, impCfg().mode);
      if (r.err) { bad(r.err); return; }
      ui.impRows = r.rows; ui.impRes = null;
      var badN = r.rows.filter(function (x) { return !x.ok; }).length;
      if (badN) bad(badN + ' سطر فيه مشكلة'); else ok('كل السطور تمام');
      render(); return;
    }
    if (act === 'aq-imp-go') { ev.preventDefault(); doImport(); return; }
    if (act === 'aq-imp-clear') { ev.preventDefault(); ui.impRows = null; ui.impRes = null; ui.impText = ''; render(); return; }
    if (act === 'aq-bk-now') { ev.preventDefault(); var b = makeBackup('يدوي'); save(); ok('اتعملت نسخة ' + dayStr(b.at)); render(); return; }
    if (act === 'aq-bk-every') { ev.preventDefault(); bkCfg().every = t.getAttribute('data-e'); save(); render(); return; }
    if (act === 'aq-bk-restore') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      if (t.getAttribute('data-c') !== '1') { t.setAttribute('data-c', '1'); t.textContent = 'متأكد؟'; setTimeout(function () { t.textContent = 'استرجع'; t.removeAttribute('data-c'); }, 4000); return; }
      restore(id); return;
    }
    if (act === 'aq-bk-del') {
      ev.preventDefault();
      var id2 = t.getAttribute('data-id');
      bkWrite(bkAll().filter(function (x) { return x.id !== id2; }));
      try { var d2 = db(); if (d2) d2.ref('/shops/aqua/backups/' + id2).remove(); } catch (x) {}
      ok('اتمسحت'); render(); return;
    }
  }, true);

  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-imp-file') {
      var f = t.files && t.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        ui.impText = String(fr.result || '');
        var r = parseRows(ui.impText, impCfg().mode);
        ui.impRows = r.rows || []; ui.impRes = null;
        ok('اتقرأ الملف: ' + (ui.impRows.length) + ' سطر'); render();
      };
      fr.readAsText(f);
      return;
    }
    if (act === 'aq-imp-upd') { impCfg().update = !!t.checked; save(); return; }
  }, true);

  function injectMore() {
    if (ui.tab !== 'more') return;
    var main = $('#main');
    if (!main || main.querySelector('.aq20-more')) return;
    var box = document.createElement('div');
    box.className = 'aq20 aq20-more';
    box.innerHTML = '<button class="row" data-act="tab" data-tab="import"><div class="thumb ok"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16"/></svg></div><div class="grow"><b>استيراد من إكسل</b><small>عملاء ومنتجات بكميات وأسعار</small></div></button>'
      + '<button class="row" data-act="tab" data-tab="backups"><div class="thumb ok"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7c0 1.7 3.6 3 8 3s8-1.3 8-3-3.6-3-8-3-8 1.3-8 3z"/><path d="M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7"/></svg></div><div class="grow"><b>النسخ الاحتياطية</b><small>نسخة تلقائية واسترجاع</small></div></button>';
    main.appendChild(box);
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro20) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'import') return impScreen();
        if (ui.tab === 'backups') return bkScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro20 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { css(); try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 80); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 3000);
  setTimeout(tick, 1200);
  setTimeout(function () { try { maybeAuto(); } catch (x) {} }, 4000);
  window.aquaPro20 = { parseRows: parseRows, parseCsv: parseCsv, bkAll: bkAll, makeBackup: makeBackup, restore: restore, snapshot: snapshot };
})();
