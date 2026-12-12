/* js/pro23.js - branch performance, weekly whatsapp summary, cancel reasons, shipping rules */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(Math.round(n || 0)); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function log(a, d) { try { if (window.aqLog) window.aqLog(a, d); } catch (x) {} }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function dstr(ts) { try { return new Date(ts).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit' }); } catch (x) { return ''; } }
  function ymd(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  function wkCfg() { state.settings = state.settings || {}; if (!state.settings.weekly) state.settings.weekly = { day: 6, phone: (state.settings.phone || ''), lastShown: '' }; return state.settings.weekly; }
  function cnCfg() {
    state.settings = state.settings || {};
    if (!state.settings.cancelReasons) state.settings.cancelReasons = ['العميل غيّر رأيه', 'السعر غالي', 'تأخير في التوصيل', 'طلب بالغلط', 'مشكلة في المخزون'];
    return state.settings.cancelReasons;
  }
  function shCfg() {
    state.settings = state.settings || {};
    if (!state.settings.shipping) state.settings.shipping = { fee: 30, freeOver: 500, on: false };
    return state.settings.shipping;
  }
  window.__aqShip = {
    calc: function (subtotal) {
      var c = shCfg();
      if (!c.on) return { amount: 0, free: false };
      var fee = Number(c.fee) || 0;
      var over = Number(c.freeOver) || 0;
      var free = over > 0 && Number(subtotal || 0) >= over;
      return { amount: free ? 0 : fee, free: free };
    }
  };

  function branchRows() {
    var brs = state.branches && state.branches.length ? state.branches : [{ id: 'main', name: 'الفرع الرئيسي' }];
    var os = (state.orders || []).filter(function (o) { return o && o.status !== 'cancelled'; });
    var ex = state.expenses || [];
    return brs.map(function (b) {
      var bo = os.filter(function (o) { return (o.branchId || 'main') === b.id; });
      var sales = bo.reduce(function (s, o) { return s + (Number(o.total) || 0); }, 0);
      var bex = ex.filter(function (x) { return (x.branchId || 'main') === b.id; });
      var exp = bex.reduce(function (s, x) { return s + (Number(x.amount) || 0); }, 0);
      var counts = {};
      bo.forEach(function (o) { (o.items || []).forEach(function (it) { counts[it.name] = (counts[it.name] || 0) + (Number(it.qty) || 0); }); });
      var top = Object.keys(counts).sort(function (a, c) { return counts[c] - counts[a]; })[0] || '—';
      var jobs = (state.jobs || []).filter(function (j) { return (j.branchId || 'main') === b.id; }).length;
      return { id: b.id, name: b.name || b.id, orders: bo.length, sales: sales, exp: exp, profit: sales - exp, top: top, topQty: counts[top] || 0, jobs: jobs };
    });
  }
  function branchScreen() {
    var rows = branchRows();
    var max = rows.reduce(function (m, r) { return Math.max(m, r.sales); }, 1);
    var best = rows.slice().sort(function (a, b) { return b.sales - a.sales; })[0] || {};
    var h = '<div class="aq20"><div class="c2"><h3>مقارنة الفروع</h3>'
      + '<div class="hint">أفضل فرع في المبيعات: <b>' + e(best.name || '—') + '</b> · ' + money(best.sales || 0) + '</div></div>';
    rows.forEach(function (r) {
      var w = Math.round((r.sales / max) * 100);
      h += '<div class="c2"><h3>' + e(r.name) + '</h3>'
        + '<div class="hint">مبيعات ' + money(r.sales) + ' · مصروفات ' + money(r.exp) + ' · صافي ' + money(r.profit) + '</div>'
        + '<div class="hint">طلبات ' + r.orders + ' · أوامر شغل ' + r.jobs + ' · أفضل منتج: ' + e(r.top) + (r.topQty ? ' (' + r.topQty + ')' : '') + '</div>'
        + '<div style="height:8px;border-radius:6px;background:rgba(10,125,140,.15);margin-top:8px"><div style="height:8px;border-radius:6px;background:#0a7d8c;width:' + w + '%"></div></div>'
        + '</div>';
    });
    return h + '</div>';
  }

  function weekRange() { var end = Date.now(); return { start: end - 7 * 86400000, end: end }; }
  function weekNums() {
    var r = weekRange();
    var os = (state.orders || []).filter(function (o) { return o && (o.createdAt || 0) >= r.start && o.status !== 'cancelled'; });
    var sales = os.reduce(function (s, o) { return s + (Number(o.total) || 0); }, 0);
    var ex = (state.expenses || []).filter(function (x) { return (x.at || 0) >= r.start; }).reduce(function (s, x) { return s + (Number(x.amount) || 0); }, 0);
    var counts = {};
    os.forEach(function (o) { (o.items || []).forEach(function (it) { counts[it.name] = (counts[it.name] || 0) + (Number(it.qty) || 0); }); });
    var top = Object.keys(counts).sort(function (a, c) { return counts[c] - counts[a]; })[0] || '—';
    var newC = (state.users || []).filter(function (u) { return u.role === 'client' && (u.createdAt || 0) >= r.start; }).length;
    var jobsDone = (state.jobs || []).filter(function (j) { return (j.doneAt || j.updatedAt || 0) >= r.start && (j.status === 'done' || j.status === 'closed' || j.status === 'delivered'); }).length;
    var cancelled = (state.orders || []).filter(function (o) { return o && (o.createdAt || 0) >= r.start && o.status === 'cancelled'; }).length;
    return { from: r.start, to: r.end, orders: os.length, sales: sales, exp: ex, profit: sales - ex, top: top, topQty: counts[top] || 0, newC: newC, jobsDone: jobsDone, cancelled: cancelled };
  }
  function weekText() {
    var n = weekNums();
    return 'ملخص أسبوع أكوا جلوبال\n'
      + 'من ' + dstr(n.from) + ' إلى ' + dstr(n.to) + '\n'
      + 'الطلبات: ' + n.orders + '\n'
      + 'المبيعات: ' + Math.round(n.sales) + ' ج.م\n'
      + 'المصروفات: ' + Math.round(n.exp) + ' ج.م\n'
      + 'صافي الربح: ' + Math.round(n.profit) + ' ج.م\n'
      + 'أفضل منتج: ' + n.top + (n.topQty ? ' (' + n.topQty + ')' : '') + '\n'
      + 'عملاء جدد: ' + n.newC + '\n'
      + 'أوامر شغل خلصت: ' + n.jobsDone + '\n'
      + 'أوردرات ملغية: ' + n.cancelled;
  }
  function weekScreen() {
    var n = weekNums();
    var c = wkCfg();
    var days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    var txt = weekText();
    var phone = String(c.phone || (state.settings || {}).phone || '').replace(/[^\d]/g, '');
    var wa = phone ? 'https://wa.me/' + (phone.indexOf('0') === 0 ? '2' + phone : phone) + '?text=' + encodeURIComponent(txt) : '';
    var h = '<div class="aq20"><div class="c2"><h3>ملخص الأسبوع</h3>'
      + '<div class="hint">أرقام آخر ٧ أيام: ' + n.orders + ' طلب · مبيعات ' + money(n.sales) + ' · صافي ' + money(n.profit) + '</div>'
      + '<textarea readonly style="width:100%;min-height:150px;margin-top:8px;border-radius:12px;border:1px solid rgba(0,0,0,.14);padding:10px;font-size:13px;font-family:inherit">' + e(txt) + '</textarea>'
      + '<div style="margin-top:8px"><button class="b2" data-act="aq23-wk-copy">انسخ الملخص</button>'
      + (wa ? '<a class="b2" style="display:inline-block;text-decoration:none" href="' + e(wa) + '" target="_blank" rel="noopener">ابعت على واتساب</a>' : '')
      + '</div></div>'
      + '<div class="c2"><h3>يوم الملخص</h3><div class="hint">اختار اليوم اللي التطبيق يفكّرك فيه بالملخص.</div><div style="margin-top:6px">'
      + days.map(function (d, i) { return '<button class="b2 sm ' + (Number(c.day) === i ? 'on' : 'gh') + '" data-act="aq23-wk-day" data-d="' + i + '">' + d + '</button>'; }).join('')
      + '</div></div></div>';
    return h;
  }

  function cancelStats() {
    var os = (state.orders || []).filter(function (o) { return o && o.status === 'cancelled'; });
    var counts = {};
    os.forEach(function (o) { var r = o.cancelReason || 'من غير سبب'; counts[r] = (counts[r] || 0) + 1; });
    return { total: os.length, rows: Object.keys(counts).map(function (k) { return { reason: k, n: counts[k] }; }).sort(function (a, b) { return b.n - a.n; }) };
  }
  function cancelScreen() {
    var reasons = cnCfg();
    var st = cancelStats();
    var open = (state.orders || []).filter(function (o) { return o && o.status !== 'cancelled' && o.status !== 'delivered'; }).slice(0, 12);
    var h = '<div class="aq20"><div class="c2"><h3>أسباب الإلغاء</h3>'
      + '<div class="hint">القائمة دي بتظهر لما تلغي أوردر. تقدر تزوّد أو تشيل أي سبب.</div>'
      + '<div style="margin-top:8px">' + reasons.map(function (r) { return '<span class="pill" style="margin:2px">' + e(r) + ' <button class="b2 sm gh" style="padding:0 6px;margin:0" data-act="aq23-cn-del" data-r="' + e(r) + '">×</button></span>'; }).join('') + '</div>'
      + '<div style="margin-top:8px"><input id="aq23-cn-new" placeholder="سبب جديد" style="padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15);width:60%"><button class="b2 sm" data-act="aq23-cn-add" style="margin-inline-start:6px">ضيف</button></div></div>';
    h += '<div class="c2"><h3>تحليل أسباب الإلغاء</h3>';
    if (!st.total) h += '<div class="hint">مفيش أوردرات ملغية لسه.</div>';
    else {
      var max = st.rows[0].n || 1;
      h += '<div class="hint">إجمالي الملغي: ' + st.total + '</div>';
      st.rows.forEach(function (r) {
        h += '<div style="margin-top:8px"><div class="hint">' + e(r.reason) + ' — ' + r.n + ' (' + Math.round((r.n / st.total) * 100) + '%)</div>'
          + '<div style="height:8px;border-radius:6px;background:rgba(179,38,30,.15)"><div style="height:8px;border-radius:6px;background:#b3261e;width:' + Math.round((r.n / st.total) * 100) + '%"></div></div></div>';
      });
    }
    h += '</div>';
    h += '<div class="c2"><h3>إلغاء أوردر</h3>';
    if (!open.length) h += '<div class="hint">مفيش أوردرات مفتوحة.</div>';
    else {
      h += '<div class="scroll"><table><tr><th>أوردر</th><th>السبب</th><th></th></tr>';
      open.forEach(function (o) {
        h += '<tr><td>' + e(o.code || '') + '<div class="hint">' + money(o.total) + '</div></td>'
          + '<td><select data-act="aq23-pick" data-id="' + e(o.id) + '" style="font-size:12px;padding:6px;border-radius:8px">'
          + reasons.map(function (r) { return '<option>' + e(r) + '</option>'; }).join('')
          + '</select></td>'
          + '<td><button class="b2 sm" data-act="aq23-cancel" data-id="' + e(o.id) + '">إلغاء</button></td></tr>';
      });
      h += '</table></div>';
    }
    h += '</div></div>';
    return h;
  }

  function shipScreen() {
    var c = shCfg();
    return '<div class="aq20"><div class="c2"><h3>الشحن والتوصيل</h3>'
      + '<div class="hint">حدد سعر التوصيل، وأقل مبلغ يبقى التوصيل مجاني فوقه. الأرقام دي بتتحسب على الأوردر نفسه.</div>'
      + '<div style="margin-top:10px"><label class="hint">سعر التوصيل (ج.م)</label><br><input id="aq23-fee" type="number" min="0" value="' + (Number(c.fee) || 0) + '" style="width:120px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:8px"><label class="hint">توصيل مجاني فوق (ج.م) — 0 يعني مقفول</label><br><input id="aq23-over" type="number" min="0" value="' + (Number(c.freeOver) || 0) + '" style="width:120px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:8px"><label class="hint"><input type="checkbox" id="aq23-on" ' + (c.on ? 'checked' : '') + '> الشحن شغال</label></div>'
      + '<div style="margin-top:10px"><button class="b2" data-act="aq23-sh-save">حفظ</button></div>'
      + '<div class="hint" style="margin-top:8px">مثال: أوردر أقل من ' + money(Number(c.freeOver) || 0) + ' → توصيل ' + money(Number(c.fee) || 0) + ' · أوردر ' + money(Number(c.freeOver) || 0) + ' أو أكتر → توصيل مجاني.</div>'
      + '</div></div>';
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (!act || act.indexOf('aq23') !== 0) return;
    if (act === 'aq23-wk-copy') { ev.preventDefault(); try { navigator.clipboard.writeText(weekText()); ok('اتنسخ الملخص'); } catch (x) { bad('مش قادر أنسخ'); } return; }
    if (act === 'aq23-wk-day') { ev.preventDefault(); wkCfg().day = Number(t.getAttribute('data-d')); save(); ok('اتحفظ اليوم'); render(); return; }
    if (act === 'aq23-cn-add') {
      ev.preventDefault();
      var v = (($('#aq23-cn-new') || {}).value || '').trim();
      if (!v) { bad('اكتب السبب'); return; }
      var rs = cnCfg(); if (rs.indexOf(v) < 0) rs.push(v); save(); ok('اتضاف'); render(); return;
    }
    if (act === 'aq23-cn-del') {
      ev.preventDefault();
      var r = t.getAttribute('data-r');
      state.settings.cancelReasons = cnCfg().filter(function (x) { return x !== r; });
      save(); ok('اتشال'); render(); return;
    }
    if (act === 'aq23-cancel') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      if (t.getAttribute('data-c') !== '1') { t.setAttribute('data-c', '1'); t.textContent = 'متأكد؟'; setTimeout(function () { t.textContent = 'إلغاء'; t.removeAttribute('data-c'); }, 4000); return; }
      var sel = document.querySelector('select[data-act="aq23-pick"][data-id="' + id + '"]');
      var reason = (sel && sel.value) || cnCfg()[0];
      var o = (state.orders || []).filter(function (x) { return x.id === id; })[0];
      if (!o) { bad('الأوردر مش موجود'); return; }
      o.status = 'cancelled'; o.cancelReason = reason; o.updatedAt = Date.now();
      o.history = o.history || []; o.history.push({ status: 'cancelled', at: Date.now(), reason: reason });
      save(); log('إلغاء أوردر', (o.code || '') + ' — ' + reason);
      ok('اتلغى: ' + reason); render(); return;
    }
    if (act === 'aq23-sh-save') {
      ev.preventDefault();
      var c = shCfg();
      c.fee = Math.max(0, Number(($('#aq23-fee') || {}).value) || 0);
      c.freeOver = Math.max(0, Number(($('#aq23-over') || {}).value) || 0);
      c.on = !!(($('#aq23-on') || {}).checked);
      save(); ok('اتحفظ إعداد الشحن'); render(); return;
    }
  }, true);

  function injectMore() {
    if (ui.tab !== 'more') return;
    var main = $('#main');
    if (!main || main.querySelector('.aq23-more')) return;
    var box = document.createElement('div');
    box.className = 'aq20 aq23-more';
    box.innerHTML = '<button class="row" data-act="tab" data-tab="branchperf"><div class="thumb ok"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg></div><div class="grow"><b>مقارنة الفروع</b><small>مبيعات ومصروفات وأفضل منتج لكل فرع</small></div></button>'
      + '<button class="row" data-act="tab" data-tab="weeklyrep"><div class="thumb ok"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg></div><div class="grow"><b>ملخص الأسبوع</b><small>أرقام الأسبوع جاهزة للواتساب</small></div></button>'
      + '<button class="row" data-act="tab" data-tab="cancelwhy"><div class="thumb ok"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg></div><div class="grow"><b>أسباب الإلغاء</b><small>سبب لكل أوردر وتحليل الأسباب</small></div></button>'
      + '<button class="row" data-act="tab" data-tab="shipping"><div class="thumb ok"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg></div><div class="grow"><b>الشحن</b><small>سعر التوصيل والتوصيل المجاني</small></div></button>';
    main.appendChild(box);
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro23) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'branchperf') return branchScreen();
        if (ui.tab === 'weeklyrep') return weekScreen();
        if (ui.tab === 'cancelwhy') return cancelScreen();
        if (ui.tab === 'shipping') return shipScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro23 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() {
    try { injectMore(); } catch (x) {}
    try {
      var c = wkCfg();
      var t = new Date();
      if (Number(c.day) === t.getDay() && c.lastShown !== ymd(Date.now())) {
        c.lastShown = ymd(Date.now()); save();
        try { if (window.aquaPro19 && window.aquaPro19.notifyPhone) window.aquaPro19.notifyPhone('ملخص الأسبوع جاهز', 'افتح ملخص الأسبوع وابعته على واتساب'); } catch (x) {}
      }
    } catch (x) {}
  }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 100); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 4000);
  setTimeout(tick, 1500);
  window.aquaPro23 = { branchRows: branchRows, weekNums: weekNums, weekText: weekText, cancelStats: cancelStats, shCfg: shCfg };
})();
