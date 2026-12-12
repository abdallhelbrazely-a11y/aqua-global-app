/* js/pro6.js - money: tax report for the accountant, filing reminders, daily cash reconciliation */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function cur() { return (state.settings && state.settings.currency) || 'ج.م'; }

  function st() { state.settings = state.settings || {}; if (!state.settings.filing) state.settings.filing = { vatDay: 15, insDay: 15, accountantPhone: '' }; return state.settings.filing; }
  function rate() { return Number((state.settings || {}).taxRate || 0); }
  function expenses() { if (!Array.isArray(state.expenses)) state.expenses = []; return state.expenses; }
  function cashDays() { if (!state.cashDays || typeof state.cashDays !== 'object') state.cashDays = {}; return state.cashDays; }
  function ym(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function monthOf() { if (!ui.aqMonth) ui.aqMonth = ym(Date.now()); return ui.aqMonth; }
  function ordersIn(m) { return (state.orders || []).filter(function (o) { return o && o.createdAt && ym(o.createdAt) === m; }); }
  function expIn(m) { return expenses().filter(function (x) { return x && x.at && ym(x.at) === m; }); }
  function net(gross) { var r = rate(); return r > 0 ? gross / (1 + r / 100) : gross; }
  function sums(m) {
    var os = ordersIn(m), ex = expIn(m);
    var gross = 0, tax = 0, netSum = 0;
    os.forEach(function (o) {
      var g = Number(o.total || 0);
      gross += g;
      var n = net(g);
      netSum += n;
      tax += g - n;
    });
    var exp = ex.reduce(function (a, x) { return a + Number(x.amount || 0); }, 0);
    var byCat = {};
    ex.forEach(function (x) { var c = x.cat || 'أخرى'; byCat[c] = (byCat[c] || 0) + Number(x.amount || 0); });
    return { orders: os.length, gross: gross, net: netSum, tax: tax, exp: exp, profit: netSum - exp, byCat: byCat, list: os };
  }
  function shift(m, d) { var p = m.split('-'); var dt = new Date(Number(p[0]), Number(p[1]) - 1 + d, 1); return ym(dt.getTime()); }
  function mLabel(m) { var p = m.split('-'); var names = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']; return names[Number(p[1]) - 1] + ' ' + p[0]; }

  /* ---------- accountant report ---------- */
  function reportText(m) {
    var s = sums(m);
    var lines = [];
    lines.push('تقرير مالي — ' + mLabel(m) + ' — ' + ((state.settings && state.settings.shopName) || 'أكوا جلوبال'));
    lines.push('عدد الطلبات: ' + s.orders);
    lines.push('إجمالي المبيعات: ' + num(Math.round(s.gross)) + ' ' + cur());
    lines.push('منها ضريبة: ' + num(Math.round(s.tax)) + ' ' + cur() + ' (نسبة ' + rate() + '%)');
    lines.push('صافي المبيعات قبل الضريبة: ' + num(Math.round(s.net)) + ' ' + cur());
    lines.push('المصروفات: ' + num(Math.round(s.exp)) + ' ' + cur());
    Object.keys(s.byCat).forEach(function (c) { lines.push('  - ' + c + ': ' + num(Math.round(s.byCat[c])) + ' ' + cur()); });
    lines.push('صافي الربح: ' + num(Math.round(s.profit)) + ' ' + cur());
    return lines.join('\n');
  }
  function accScreen() {
    var m = monthOf(), s = sums(m);
    var h = '<div class="page-head"><div><h1 class="page-title">تقرير المحاسب</h1><div class="page-sub">مبيعات، ضريبة، مصروفات وربح الشهر</div></div></div>';
    h += '<div class="seg" style="margin-bottom:12px"><button data-act="aq-m" data-d="-1">‹ السابق</button><button aria-pressed="true">' + e(mLabel(m)) + '</button><button data-act="aq-m" data-d="1">التالي ›</button></div>';
    h += '<div class="card"><div class="stats">' +
      '<div class="stat"><div class="k">مبيعات</div><div class="v">' + e(num(Math.round(s.gross))) + '</div></div>' +
      '<div class="stat"><div class="k">ضريبة</div><div class="v">' + e(num(Math.round(s.tax))) + '</div></div>' +
      '<div class="stat"><div class="k">مصروفات</div><div class="v">' + e(num(Math.round(s.exp))) + '</div></div>' +
      '<div class="stat"><div class="k">ربح</div><div class="v">' + e(num(Math.round(s.profit))) + '</div></div></div>' +
      '<div class="hint" style="margin-top:8px">صافي المبيعات قبل الضريبة: ' + e(num(Math.round(s.net))) + ' ' + e(cur()) + ' · عدد الطلبات: ' + num(s.orders) + '</div></div>';
    var cats = Object.keys(s.byCat);
    if (cats.length) {
      h += '<div class="sec-title">المصروفات بالبند</div><div class="card">' + cats.map(function (c) {
        return '<div class="kv"><span class="k">' + e(c) + '</span><span class="v">' + e(money(Math.round(s.byCat[c]))) + '</span></div>';
      }).join('') + '</div>';
    }
    h += '<div class="sec-title">التقرير</div><div class="card"><div class="hint" style="white-space:pre-wrap;line-height:1.9">' + e(reportText(m)) + '</div>' +
      '<button class="btn btn-block" data-act="aq-acc-copy" style="margin-top:10px">نسخ التقرير</button>' +
      '<button class="btn btn-block" data-act="aq-acc-csv" style="margin-top:8px">تنزيل CSV</button>' +
      (st().accountantPhone ? '<a class="btn btn-block" style="margin-top:8px" target="_blank" href="' + e(waLink(st().accountantPhone, reportText(m))) + '">إرسال للمحاسب واتساب</a>' : '') +
      '</div>';
    var f = st();
    h += '<div class="sec-title">إعدادات الضريبة والإقرارات</div><div class="card"><form data-form="aq-filing">' +
      '<div class="field"><label for="aq-tax">نسبة الضريبة %</label><input class="input" id="aq-tax" name="taxRate" inputmode="decimal" value="' + e(rate()) + '"></div>' +
      '<div class="field"><label for="aq-vat">يوم إقرار الضريبة في الشهر</label><input class="input" id="aq-vat" name="vatDay" inputmode="numeric" value="' + e(f.vatDay) + '"></div>' +
      '<div class="field"><label for="aq-ins">يوم التأمينات في الشهر</label><input class="input" id="aq-ins" name="insDay" inputmode="numeric" value="' + e(f.insDay) + '"></div>' +
      '<div class="field"><label for="aq-accph">رقم المحاسب (اختياري)</label><input class="input" id="aq-accph" name="accountantPhone" dir="ltr" placeholder="01xxxxxxxxx" value="' + e(f.accountantPhone || '') + '"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">حفظ</button></form></div>';
    return h;
  }
  function waLink(phone, text) {
    var p = String(phone || '').replace(/\D/g, '');
    if (p.charAt(0) === '0') p = '2' + p;
    return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || '');
  }
  function csvOf(m) {
    var s = sums(m);
    var rows = [['الشهر', 'عدد الطلبات', 'المبيعات', 'الضريبة', 'صافي قبل الضريبة', 'المصروفات', 'صافي الربح']];
    rows.push([m, s.orders, Math.round(s.gross), Math.round(s.tax), Math.round(s.net), Math.round(s.exp), Math.round(s.profit)]);
    Object.keys(s.byCat).forEach(function (c) { rows.push([m, 'مصروف: ' + c, '', '', '', Math.round(s.byCat[c]), '']); });
    return rows.map(function (r) { return r.join(','); }).join('\n');
  }

  /* ---------- daily cash ---------- */
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function todayOrders() {
    var k = dayKey();
    return (state.orders || []).filter(function (o) { return o && o.createdAt && (new Date(o.createdAt).getFullYear() + '-' + ('0' + (new Date(o.createdAt).getMonth() + 1)).slice(-2) + '-' + ('0' + new Date(o.createdAt).getDate()).slice(-2)) === k; });
  }
  function cashScreen() {
    var os = todayOrders(), k = dayKey(), rec = cashDays()[k] || {};
    var paid = os.filter(function (o) { return !!o.paidAt; });
    var unpaid = os.filter(function (o) { return !o.paidAt; });
    var byMethod = {};
    paid.forEach(function (o) { var mm = o.payMethod || 'كاش'; byMethod[mm] = (byMethod[mm] || 0) + Number(o.total || 0); });
    var totalPaid = paid.reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
    var cashOnly = byMethod['كاش'] || 0;
    var counted = rec.counted == null ? '' : rec.counted;
    var diff = rec.counted == null ? null : Number(rec.counted) - cashOnly;
    var h = '<div class="page-head"><div><h1 class="page-title">الخزنة اليومية</h1><div class="page-sub">مطابقة الدفع مع الطلبات وتصفية اليوم</div></div></div>';
    h += '<div class="card"><div class="stats">' +
      '<div class="stat"><div class="k">محصل</div><div class="v">' + e(num(Math.round(totalPaid))) + '</div></div>' +
      '<div class="stat"><div class="k">كاش</div><div class="v">' + e(num(Math.round(cashOnly))) + '</div></div>' +
      '<div class="stat"><div class="k">غير محصل</div><div class="v">' + num(unpaid.length) + '</div></div>' +
      '<div class="stat"><div class="k">طلبات النهاردة</div><div class="v">' + num(os.length) + '</div></div></div></div>';
    if (Object.keys(byMethod).length) {
      h += '<div class="sec-title">حسب طريقة الدفع</div><div class="card">' + Object.keys(byMethod).map(function (mm) {
        return '<div class="kv"><span class="k">' + e(mm) + '</span><span class="v">' + e(money(Math.round(byMethod[mm]))) + '</span></div>';
      }).join('') + '</div>';
    }
    h += '<div class="sec-title">طلبات النهاردة</div>';
    if (!os.length) h += '<div class="empty"><h4>مفيش طلبات النهاردة</h4><p>أول ما يجي طلب هيظهر هنا للمطابقة.</p></div>';
    else h += '<div class="list">' + os.map(function (o) {
      return '<div class="row"><div class="row-main"><div class="row-title">#' + e(o.code) + ' · ' + e(money(o.total)) + '</div><div class="row-sub">' + (o.paidAt ? ('مدفوع · ' + e(o.payMethod || 'كاش')) : 'لسه مش مدفوع') + '</div></div><div class="row-end">' +
        (o.paidAt ? '<button class="btn" data-act="aq-unpay" data-id="' + e(o.id) + '">إلغاء</button>' : '<button class="btn btn-primary" data-act="aq-pay" data-id="' + e(o.id) + '">تحصيل</button>') +
        '</div></div>';
    }).join('') + '</div>';
    h += '<div class="sec-title">تصفية الكاش</div><div class="card"><form data-form="aq-cash">' +
      '<div class="field"><label for="aq-count">الكاش اللي عدّيته (ج.م)</label><input class="input" id="aq-count" name="counted" inputmode="decimal" value="' + e(counted) + '" placeholder="' + e(Math.round(cashOnly)) + '"></div>' +
      '<div class="field"><label for="aq-cash-note">ملاحظة</label><input class="input" id="aq-cash-note" name="note" value="' + e(rec.note || '') + '"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">حفظ تصفية اليوم</button></form>' +
      (diff == null ? '' : '<div class="hint" style="margin-top:8px">' + (diff === 0 ? 'الخزنة مطابقة تمامًا.' : (diff > 0 ? 'زيادة ' + e(num(Math.round(diff))) + ' ' + e(cur()) : 'عجز ' + e(num(Math.round(-diff))) + ' ' + e(cur()))) + '</div>') +
      '</div>';
    var keys = Object.keys(cashDays()).sort().reverse().slice(0, 7);
    if (keys.length) {
      h += '<div class="sec-title">آخر التصفيات</div><div class="card">' + keys.map(function (kk) {
        var r2 = cashDays()[kk];
        return '<div class="kv"><span class="k">' + e(kk) + '</span><span class="v">' + e(money(Math.round(Number(r2.counted || 0)))) + '</span></div>';
      }).join('') + '</div>';
    }
    return h;
  }

  /* ---------- filing reminders card on the alerts screen ---------- */
  function nextFiling(day, now) {
    var d = new Date(now.getFullYear(), now.getMonth(), Number(day || 15));
    if (d.getTime() < now.getTime()) d = new Date(now.getFullYear(), now.getMonth() + 1, Number(day || 15));
    return d;
  }
  function filingCard() {
    var f = st(), now = new Date();
    var vat = nextFiling(f.vatDay, now), ins = nextFiling(f.insDay, now);
    var days = function (d) { return Math.ceil((d.getTime() - now.getTime()) / 86400000); };
    return '<div class="sec-title">مواعيد الإقرارات</div><div class="card">' +
      '<div class="kv"><span class="k">إقرار الضريبة</span><span class="v">' + e(days(vat) === 0 ? 'النهاردة' : 'باقي ' + days(vat) + ' يوم') + '</span></div>' +
      '<div class="kv"><span class="k">التأمينات</span><span class="v">' + e(days(ins) === 0 ? 'النهاردة' : 'باقي ' + days(ins) + ' يوم') + '</span></div>' +
      '<div class="hint" style="margin-top:8px">المواعيد دي بتتظبط من شاشة تقرير المحاسب.</div></div>';
  }
  function injectFiling() {
    if (document.getElementById('aq-filing-card')) return;
    var anchor = document.getElementById('aq-promo-card');
    if (!anchor) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-filing-card';
    wrap.innerHTML = filingCard();
    anchor.insertAdjacentElement('afterend', wrap);
  }

  /* ---------- المزيد entries ---------- */
  function injectMore() {
    if (ui.tab !== 'more') return;
    if (document.getElementById('aq-pro6-more')) return;
    var host = $('#main .list') || $('#main');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro6-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go" data-tab="accountant"><div class="row-main"><div class="row-title">تقرير المحاسب</div><div class="row-sub">ضريبة، مصروفات وربح الشهر</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go" data-tab="cash"><div class="row-main"><div class="row-title">الخزنة اليومية</div><div class="row-sub">تحصيل الطلبات وتصفية الكاش</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '</div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  /* ---------- events ---------- */
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-filing') {
      ev.preventDefault(); ev.stopPropagation();
      var tr = Number((f.querySelector('[name="taxRate"]') || {}).value || 0);
      var vd = Number((f.querySelector('[name="vatDay"]') || {}).value || 15);
      var idd = Number((f.querySelector('[name="insDay"]') || {}).value || 15);
      var ph = ((f.querySelector('[name="accountantPhone"]') || {}).value || '').trim();
      if (!isFinite(tr) || tr < 0 || tr > 50) { bad('نسبة الضريبة لازم تكون بين 0 و 50'); return; }
      if (!(vd >= 1 && vd <= 28) || !(idd >= 1 && idd <= 28)) { bad('اليوم لازم يكون بين 1 و 28'); return; }
      state.settings.taxRate = tr;
      st().vatDay = vd; st().insDay = idd; st().accountantPhone = ph;
      save(); ok('تم الحفظ');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-cash') {
      ev.preventDefault(); ev.stopPropagation();
      var c = Number((f.querySelector('[name="counted"]') || {}).value || 0);
      var n = ((f.querySelector('[name="note"]') || {}).value || '').trim();
      if (!isFinite(c) || c < 0) { bad('اكتب مبلغ صحيح'); return; }
      cashDays()[dayKey()] = { counted: c, note: n, at: Date.now(), by: me().id };
      save(); ok('تم حفظ تصفية اليوم');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go') {
      ev.preventDefault(); ev.stopPropagation();
      ui.tab = t.getAttribute('data-tab'); render(); return;
    }
    if (act === 'aq-m') {
      ev.preventDefault(); ev.stopPropagation();
      ui.aqMonth = shift(monthOf(), Number(t.getAttribute('data-d') || 0)); render(); return;
    }
    if (act === 'aq-acc-copy') {
      ev.preventDefault(); ev.stopPropagation();
      var txt = reportText(monthOf());
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt); ok('اتنسخ التقرير'); }
        else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); ok('اتنسخ التقرير'); }
      } catch (x) { bad('مش قادر أنسخ، اختار النص بإيدك'); }
      return;
    }
    if (act === 'aq-acc-csv') {
      ev.preventDefault(); ev.stopPropagation();
      try {
        var blob = new Blob(['\ufeff' + csvOf(monthOf())], { type: 'text/csv;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'aqua-report-' + monthOf() + '.csv';
        document.body.appendChild(a); a.click(); a.remove();
        ok('اتنزل ملف CSV');
      } catch (x) { bad('التنزيل مش متاح هنا'); }
      return;
    }
    if (act === 'aq-pay') {
      ev.preventDefault(); ev.stopPropagation();
      var id = t.getAttribute('data-id');
      var o = (state.orders || []).filter(function (x) { return x.id === id; })[0];
      if (!o) return;
      var meth = 'كاش';
      try { meth = (window.prompt('طريقة الدفع: كاش، فودافون، انستاباي، فيزا', 'كاش') || 'كاش').trim() || 'كاش'; } catch (x) {}
      o.paidAt = Date.now(); o.payMethod = meth; o.paidBy = me().id;
      save(); ok('تم التحصيل'); render(); return;
    }
    if (act === 'aq-unpay') {
      ev.preventDefault(); ev.stopPropagation();
      var id2 = t.getAttribute('data-id');
      var o2 = (state.orders || []).filter(function (x) { return x.id === id2; })[0];
      if (!o2) return;
      o2.paidAt = null; o2.payMethod = null; o2.paidBy = null;
      save(); render(); return;
    }
  }, true);

  /* ---------- screen ---------- */
  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro6) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'accountant') return accScreen();
        if (ui.tab === 'cash') return cashScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro6 = true;
    window.screen = w;
  }
  hook();

  var mt = 0;
  function tick() { try { injectMore(); } catch (x) {} try { injectFiling(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro6 = { sums: sums, reportText: reportText, accScreen: accScreen, cashScreen: cashScreen };
})();
