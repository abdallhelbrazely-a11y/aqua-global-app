/* js/pro39.js - order tools: search, edit address/note, copy summary, export CSV */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function num(n) { try { return fmtNum(n); } catch (x) { return String(n); } }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) { ok(t); } }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }

  var LABEL = { new: 'جديد', confirmed: 'مؤكد', ready: 'جاهز للتسليم', delivered: 'تم التسليم', cancelled: 'ملغي' };
  function stLabel(s) { return LABEL[s] || s || 'جديد'; }

  function ordersSorted() {
    return (state.orders || []).slice().filter(function (o) { return o && o.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }

  function match(o, q) {
    if (!q) return true;
    var u = userById2(o.clientId);
    var hay = [o.code, o.id, o.address, o.note, u.name, u.phone].join(' ').toLowerCase();
    return hay.indexOf(String(q).toLowerCase()) >= 0;
  }

  function applyEdit(o, patch) {
    if (!o) return null;
    var next = {};
    Object.keys(o).forEach(function (k) { next[k] = o[k]; });
    next.address = String((patch && patch.address) != null ? patch.address : (o.address || '')).trim();
    next.note = String((patch && patch.note) != null ? patch.note : (o.note || '')).trim();
    next.history = Array.isArray(o.history) ? o.history.slice() : [{ status: o.status, at: o.createdAt, by: null }];
    next.history.push({ status: o.status, at: Date.now(), by: (meU() || {}).id || null, note: 'تعديل بيانات الأوردر' });
    next.editedAt = Date.now();
    return next;
  }

  function saveEdit(id, patch) {
    var idx = -1;
    (state.orders || []).forEach(function (o, i) { if (o && o.id === id) idx = i; });
    if (idx < 0) return false;
    var next = applyEdit(state.orders[idx], patch);
    if (!next) return false;
    state.orders[idx] = next;
    try { if (typeof persistOrWarn === 'function') persistOrWarn(); } catch (x) {}
    return true;
  }

  function summary(o) {
    var u = userById2(o.clientId);
    var items = Array.isArray(o.items) ? o.items : [];
    var lines = ['أوردر #' + (o.code || o.id), 'العميل: ' + (u.name || ''), 'الموبايل: ' + (u.phone || '')];
    items.forEach(function (it) { lines.push('- ' + (it.name || '') + ' × ' + (it.qty || 1) + ' = ' + money((it.price || 0) * (it.qty || 1))); });
    lines.push('الإجمالي: ' + money(o.total || 0));
    if (o.address) lines.push('العنوان: ' + o.address);
    if (o.note) lines.push('ملاحظة: ' + o.note);
    lines.push('الحالة: ' + stLabel(o.status));
    return lines.join('\n');
  }

  function copyText(txt, msg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
      else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      ok(msg || 'اتنسخ');
    } catch (x) { bad('مش قادر أنسخ'); }
  }

  function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }

  function buildCsv(list) {
    var head = ['كود الأوردر', 'التاريخ', 'العميل', 'الموبايل', 'الحالة', 'الإجمالي', 'العنوان', 'ملاحظة'];
    var rows = [head.map(csvCell).join(',')];
    list.forEach(function (o) {
      var u = userById2(o.clientId);
      var d = '';
      try { d = new Date(Number(o.createdAt || 0)).toLocaleDateString('ar-EG'); } catch (x) { d = ''; }
      rows.push([o.code || o.id, d, u.name || '', u.phone || '', stLabel(o.status), Number(o.total || 0), o.address || '', o.note || ''].map(csvCell).join(','));
    });
    return '\uFEFF' + rows.join('\r\n');
  }

  function downloadCsv(name, text) {
    try {
      var blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
      return true;
    } catch (x) { return false; }
  }

  function monthKey(ts) { var d = new Date(Number(ts || 0)); return d.getFullYear() + '-' + (d.getMonth() + 1); }
  function monthName(key) {
    if (key === 'all') return 'كل الأوردرات';
    var p = key.split('-');
    try { return new Date(Number(p[0]), Number(p[1]) - 1, 1).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }); } catch (x) { return key; }
  }
  function monthsList() {
    var seen = {};
    ordersSorted().forEach(function (o) { seen[monthKey(o.createdAt)] = 1; });
    var arr = Object.keys(seen).sort().reverse();
    arr.unshift('all');
    return arr;
  }
  function filtered(key, q) {
    return ordersSorted().filter(function (o) {
      if (key !== 'all' && monthKey(o.createdAt) !== key) return false;
      return match(o, q);
    });
  }

  function editForm(o) {
    var u = userById2(o.clientId);
    var h = '<div class="card" style="margin-top:10px;border:1px solid #cfe3dd">';
    h += '<div style="font-weight:800;margin-bottom:8px">تعديل أوردر #' + e(o.code || o.id) + ' - ' + e(u.name || '') + '</div>';
    h += '<div class="hint" style="margin-bottom:6px">العنوان</div>';
    h += '<input id="aq39-addr" value="' + e(o.address || '') + '" style="width:100%;padding:10px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div class="hint" style="margin:8px 0 6px">ملاحظة داخلية</div>';
    h += '<input id="aq39-note" value="' + e(o.note || '') + '" style="width:100%;padding:10px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div style="display:flex;gap:8px;margin-top:10px">';
    h += '<button class="btn" data-act="aq39-save" data-id="' + e(o.id) + '" style="flex:1">حفظ التعديل</button>';
    h += '<button class="btn ghost" data-act="aq39-cancel" style="flex:0 0 90px">إلغاء</button>';
    h += '</div></div>';
    return h;
  }

  function toolsScreen() {
    var q = String(ui.aq39q || '');
    var key = String(ui.aq39m || 'all');
    var list = filtered(key, q);
    var editing = ui.aq39edit ? ordersSorted().filter(function (o) { return o.id === ui.aq39edit; })[0] : null;

    var h = '<div style="padding:0 0 24px">';
    h += '<div class="card" style="margin-bottom:12px">';
    h += '<div style="font-weight:800;font-size:17px">أدوات الأوردر</div>';
    h += '<div class="hint" style="margin-top:4px">دوّر بكود الأوردر أو اسم العميل أو رقمه، عدّل العنوان أو الملاحظة، انسخ ملخص الأوردر، أو نزّل الأوردرات ملف CSV يفتح على إكسل.</div>';
    h += '<input id="aq39-q" value="' + e(q) + '" placeholder="ابحث بكود أو اسم أو رقم" style="width:100%;margin-top:10px;padding:11px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">';
    monthsList().forEach(function (m) {
      var on = m === key;
      h += '<button class="btn ' + (on ? '' : 'ghost') + '" data-act="aq39-month" data-m="' + e(m) + '" style="padding:7px 11px;font-size:12px">' + e(monthName(m)) + '</button>';
    });
    h += '</div>';
    h += '<div style="display:flex;gap:8px;margin-top:10px;align-items:center;justify-content:space-between">';
    h += '<div class="hint">' + num(list.length) + ' أوردر · إجمالي ' + money(list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0)) + '</div>';
    h += '<button class="btn" data-act="aq39-csv" style="padding:8px 12px;font-size:13px">تنزيل CSV</button>';
    h += '</div>';
    h += '</div>';

    if (editing) h += editForm(editing);

    if (!list.length) h += '<div class="card"><div class="hint">مفيش أوردرات بالفلتر ده.</div></div>';
    list.slice(0, 40).forEach(function (o) {
      var u = userById2(o.clientId);
      h += '<div class="card" style="margin-bottom:10px;padding:12px">';
      h += '<div style="font-weight:800">#' + e(o.code || o.id) + ' · ' + e(u.name || '') + '</div>';
      h += '<div class="hint" style="margin-top:2px">' + e(stLabel(o.status)) + ' · ' + money(o.total || 0) + (o.address ? ' · ' + e(String(o.address).slice(0, 34)) : '') + '</div>';
      h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap">';
      h += '<button class="btn ghost" data-act="aq39-edit" data-id="' + e(o.id) + '" style="flex:1;min-width:100px;padding:9px">تعديل</button>';
      h += '<button class="btn ghost" data-act="aq39-copy" data-id="' + e(o.id) + '" style="flex:1;min-width:100px;padding:9px">نسخ الملخص</button>';
      h += '</div>';
      if (o.note) h += '<div class="hint" style="margin-top:6px">ملاحظة: ' + e(o.note) + '</div>';
      h += '</div>';
    });
    h += '</div>';
    return h;
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro39) return;
    var prev = window.screen;
    var w = function (u) {
      try { if (ui.tab === 'ordertools') return toolsScreen(); } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro39 = true;
    window.screen = w;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (s) { return s && s.t === 'ordertools'; })) {
        list.push({ t: 'ordertools', n: 'أدوات الأوردر', d: 'بحث وتعديل وتصدير الأوردرات', i: 'wrench', r: 'admin' });
      }
    } catch (x) {}
  }

  hook();
  register();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (!act || act.indexOf('aq39-') !== 0) return;

    if (act === 'aq39-month') {
      ev.preventDefault();
      ui.aq39m = t.getAttribute('data-m');
      render();
      return;
    }
    if (act === 'aq39-edit') {
      ev.preventDefault();
      ui.aq39edit = t.getAttribute('data-id');
      render();
      return;
    }
    if (act === 'aq39-cancel') {
      ev.preventDefault();
      ui.aq39edit = null;
      render();
      return;
    }
    if (act === 'aq39-save') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      var addr = (($('#aq39-addr') || {}).value || '');
      var note = (($('#aq39-note') || {}).value || '');
      if (saveEdit(id, { address: addr, note: note })) { ok('اتحفظ التعديل'); ui.aq39edit = null; render(); }
      else bad('مش قادر أحفظ');
      return;
    }
    if (act === 'aq39-copy') {
      ev.preventDefault();
      var o = ordersSorted().filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (o) copyText(summary(o), 'اتنسخ ملخص الأوردر');
      return;
    }
    if (act === 'aq39-csv') {
      ev.preventDefault();
      var key = String(ui.aq39m || 'all');
      var list = filtered(key, String(ui.aq39q || ''));
      var name = 'aqua-orders-' + (key === 'all' ? 'all' : key) + '.csv';
      var txt = buildCsv(list);
      if (downloadCsv(name, txt)) ok('نزّل الملف: ' + name);
      else bad('مش قادر أنزّل الملف');
      return;
    }
  }, true);

  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (!t || t.id !== 'aq39-q') return;
    ui.aq39q = t.value;
    clearTimeout(window.__aq39t);
    window.__aq39t = setTimeout(function () { render(); }, 450);
  }, true);

  window.aquaPro39 = { applyEdit: applyEdit, saveEdit: saveEdit, buildCsv: buildCsv, summary: summary, monthsList: monthsList, filtered: filtered };
})();
