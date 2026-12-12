/* js/pro29.js - overdue orders & maintenance with one-tap WhatsApp reminder */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(Math.round(n || 0)); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }

  var DONE = { delivered: 1, done: 1, completed: 1, cancelled: 1, canceled: 1, rejected: 1, refunded: 1, finished: 1 };
  var LABEL = { new: 'جديد', confirmed: 'مؤكد', preparing: 'قيد التحضير', progress: 'قيد التنفيذ', shipped: 'في الطريق', done: 'خلص', open: 'مفتوح', pending: 'مستني' };

  function cfg() {
    state.settings = state.settings || {};
    var c = state.settings.overdueCfg = state.settings.overdueCfg || {};
    if (typeof c.days !== 'number' || !(c.days >= 0)) c.days = 2;
    if (!c.msg) c.msg = 'أهلاً {name} 👋 بنطمن على طلبك رقم {code} من أكوا جلوبال. طلبك لسه محتاج خطوة عندنا — تحب نحدد ميعاد نكمّل فيه؟';
    return c;
  }

  function allJobs() {
    var out = [], seen = {};
    ['jobs', 'tasks', 'maintJobs'].forEach(function (k) {
      var arr = state[k];
      if (!Array.isArray(arr)) return;
      arr.forEach(function (j) { if (j && j.id && !seen[j.id]) { seen[j.id] = 1; out.push(j); } });
    });
    return out;
  }

  function orderRows() {
    var c = cfg(), now = Date.now(), out = [];
    (state.orders || []).forEach(function (o) {
      if (!o || !o.id) return;
      if (DONE[String(o.status || '')]) return;
      var at = Number(o.createdAt || 0);
      if (!at) return;
      var days = Math.floor((now - at) / 86400000);
      if (days < c.days) return;
      out.push({ kind: 'order', id: o.id, code: o.code, days: days, total: Number(o.total || 0), status: String(o.status || ''), client: userById2(o.clientId), at: at });
    });
    out.sort(function (a, b) { return b.days - a.days; });
    return out;
  }

  function jobRows() {
    var now = Date.now(), out = [];
    allJobs().forEach(function (j) {
      if (DONE[String(j.status || '')] || j.done) return;
      var at = Number(j.at || j.date || j.scheduledAt || j.createdAt || 0);
      if (!at || at > now) return;
      var days = Math.floor((now - at) / 86400000);
      out.push({ kind: 'job', id: j.id, title: j.title || j.name || 'مهمة صيانة', days: days, client: userById2(j.clientId || j.userId), at: at });
    });
    out.sort(function (a, b) { return b.days - a.days; });
    return out;
  }

  function fill(tpl, row) {
    var name = (row.client && row.client.name) || 'عميلنا';
    var code = row.code ? String(row.code) : '';
    return String(tpl).replace(/\{name\}/g, name).replace(/\{code\}/g, code);
  }
  function waHref(row) {
    var n = waNum((row.client && (row.client.phone || row.client.wa)) || '');
    if (!n) return '';
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(fill(cfg().msg, row));
  }
  function stLabel(s) { return LABEL[s] || s || 'مفتوح'; }

  function rowHTML(row) {
    var cl = row.client || {};
    var wa = waHref(row);
    var title = row.kind === 'order' ? ('أوردر #' + e(row.code || row.id)) : e(row.title);
    var sub = (cl.name ? e(cl.name) : 'عميل') + (cl.phone ? ' · ' + e(cl.phone) : '') + ' · متأخر ' + num(row.days) + ' يوم';
    if (row.kind === 'order') sub += ' · ' + stLabel(row.status) + ' · ' + money(row.total);
    var h = '<div class="row" style="width:100%;display:block">';
    h += '<div style="display:flex;gap:8px;align-items:center"><div class="thumb warn">' + ico(row.kind === 'order' ? 'box' : 'wrench', 18) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800">' + title + '</div><div class="hint">' + sub + '</div></div></div>';
    h += '<div style="display:flex;gap:8px;margin-top:8px">';
    if (wa) h += '<a class="btn soft" style="flex:1;text-align:center;text-decoration:none" href="' + e(wa) + '" target="_blank" rel="noopener">واتساب تذكير</a>';
    else h += '<span class="hint" style="flex:1">مفيش رقم للعميل</span>';
    if (row.kind === 'order') h += '<button class="btn soft" style="flex:1" data-act="aq29-open" data-tab="orders">افتح الطلبات</button>';
    h += '</div></div>';
    return h;
  }

  function overdueScreen() {
    var c = cfg(), o = orderRows(), j = jobRows();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>المتأخرات</h3>'
      + '<div class="hint">أوردرات وصيانات عدّت ميعادها ولسه مفتوحة. جنب كل واحد زرار واتساب برسالة جاهزة للعميل.</div>'
      + '<div style="display:flex;gap:8px;margin-top:10px"><div class="kpi" style="flex:1"><div class="hint">أوردرات متأخرة</div><div style="font-weight:900;font-size:20px">' + num(o.length) + '</div></div>'
      + '<div class="kpi" style="flex:1"><div class="hint">صيانات متأخرة</div><div style="font-weight:900;font-size:20px">' + num(j.length) + '</div></div></div>'
      + '<div style="margin-top:10px"><label class="hint">يعتبر متأخر بعد (أيام)</label><br>'
      + '<input id="aq29-days" inputmode="numeric" value="' + e(c.days) + '" style="width:100%;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="display:flex;gap:8px;margin-top:10px"><button class="b2" style="flex:1" data-act="aq29-days-save">حفظ المدة</button>'
      + '<button class="btn soft" style="flex:1" data-act="aq29-copy">انسخ القائمة</button></div></div>';
    h += '<div class="c2"><h3>أوردرات متأخرة (' + num(o.length) + ')</h3>';
    if (!o.length) h += '<div class="hint">مفيش أوردرات متأخرة. تمام كده.</div>';
    else o.forEach(function (r) { h += rowHTML(r); });
    h += '</div>';
    h += '<div class="c2"><h3>صيانات متأخرة (' + num(j.length) + ')</h3>';
    if (!j.length) h += '<div class="hint">مفيش صيانات متأخرة.</div>';
    else j.forEach(function (r) { h += rowHTML(r); });
    h += '</div></div>';
    return h;
  }

  function copyText() {
    var o = orderRows(), j = jobRows();
    var lines = ['متأخرات أكوا جلوبال:'];
    o.forEach(function (r) { lines.push('أوردر #' + (r.code || r.id) + ' — ' + ((r.client && r.client.name) || 'عميل') + ' — متأخر ' + r.days + ' يوم — ' + money(r.total)); });
    j.forEach(function (r) { lines.push('صيانة: ' + r.title + ' — ' + ((r.client && r.client.name) || 'عميل') + ' — متأخر ' + r.days + ' يوم'); });
    if (lines.length === 1) lines.push('مفيش متأخرات');
    return lines.join('\n');
  }

  function homeCard() {
    var o = orderRows(), j = jobRows();
    var n = o.length + j.length;
    if (!n) return '';
    return '<div class="c2" style="border:1px solid rgba(220,120,20,.35)">'
      + '<div style="display:flex;gap:10px;align-items:center"><div class="thumb warn">' + ico('alert', 20) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800;font-size:14px">عندك ' + num(n) + ' حاجة متأخرة</div><div class="hint">أوردرات وصيانات عدّت ميعادها</div></div></div>'
      + '<button class="btn soft block" style="margin-top:10px" data-act="aq29-open" data-tab="overdue">افتح المتأخرات</button></div>';
  }

  function navRow() {
    var o = orderRows(), j = jobRows();
    var n = o.length + j.length;
    return '<button class="row" style="width:100%" data-act="aq29-open" data-tab="overdue"><div class="thumb warn">' + ico('alert', 18) + '</div>'
      + '<div class="row-main"><div class="row-title">المتأخرات' + (n ? ' (' + num(n) + ')' : '') + '</div>'
      + '<div class="row-sub">أوردرات وصيانات عدّت ميعادها + تذكير واتساب</div></div><span class="chev">' + ico('chev', 16) + '</span></button>';
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (s) { return s && s.t === 'overdue'; })) {
        list.push({ t: 'overdue', n: 'المتأخرات', d: 'أوردرات وصيانات عدّت ميعادها', i: 'alert', r: 'admin' });
      }
    } catch (x) {}
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro29) return;
    var prev = window.screen;
    var w = function (u) {
      try { if (ui.tab === 'overdue') return overdueScreen(); } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') h = h + navRow();
        if (u && u.role !== 'client' && ui.tab === 'home') h = h + homeCard();
      } catch (x) {}
      return h;
    };
    w.__pro29 = true;
    window.screen = w;
  }
  hook();
  register();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('aq29') !== 0) return;
    if (act === 'aq29-open') {
      ev.preventDefault();
      ui.tab = t.getAttribute('data-tab') || 'overdue';
      try { render({ animate: true }); } catch (x) { render(); }
      return;
    }
    if (act === 'aq29-days-save') {
      ev.preventDefault();
      var v = Number(String((($('#aq29-days') || {}).value) || '').trim());
      if (!(v >= 0)) { try { toast('اكتب عدد أيام صحيح', 'err'); } catch (x) {} return; }
      cfg().days = v;
      try { persistOrWarn(); } catch (x) {}
      ok('اتحفظ: ' + num(v) + ' يوم');
      render();
      return;
    }
    if (act === 'aq29-copy') {
      ev.preventDefault();
      var txt = copyText();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
        else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      } catch (x) {}
      ok('اتنسخت قائمة المتأخرات');
      return;
    }
  });

  window.aquaPro29 = { orderRows: orderRows, jobRows: jobRows, cfg: cfg, copyText: copyText };
})();
