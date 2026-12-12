/* js/pro14.js - data export, activity log, service packages */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function cur() { return (state.settings && state.settings.currency) || 'ج.م'; }
  function fmtDate(ts) { try { return new Date(ts).toLocaleString('ar-EG'); } catch (x) { return ''; } }
  function userOf(id) { try { return userById(id); } catch (x) { return (state.users || []).filter(function (u) { return u.id === id; })[0]; } }
  function uid4(p) { return p + Math.random().toString(36).slice(2, 8); }

  /* ---------- activity log ---------- */
  function activity() { if (!Array.isArray(state.activity)) state.activity = []; return state.activity; }
  function log(action, detail) {
    var u = null; try { u = me(); } catch (x) {}
    activity().unshift({ at: Date.now(), by: (u && u.id) || null, byName: (u && u.name) || '', action: action || '', detail: detail || '' });
    if (activity().length > 500) state.activity = activity().slice(0, 500);
  }
  window.aqLog = log;
  /* log order status changes */
  function hookStatus() {
    if (typeof window.setOrderStatus !== 'function' || window.setOrderStatus.__pro14) return;
    var prev = window.setOrderStatus;
    var w = function (o, status, by) {
      var res = prev.apply(this, arguments);
      try { log('تغيير حالة طلب', '#' + (o && o.code) + ' → ' + (status || '')); } catch (x) {}
      return res;
    };
    w.__pro14 = true;
    window.setOrderStatus = w;
  }
  hookStatus();
  setInterval(hookStatus, 1500);

  function actScreen() {
    var list = activity();
    var h = '<div class="page-head"><div><h1 class="page-title">سجل النشاط</h1><div class="page-sub">مين عمل إيه وامتى</div></div></div>';
    h += '<div class="card"><div class="stats"><div class="stat"><div class="k">عدد الأحداث</div><div class="v">' + num(list.length) + '</div></div></div>' +
      '<div class="hint" style="margin-top:8px">السجل بيحفظ آخر 500 حدث: تغيير حالات الطلبات، الخصومات، أوامر الشراء، الإجازات، الرسايل، والتصدير.</div></div>';
    h += '<div class="sec-title">الأحداث</div>';
    if (!list.length) h += '<div class="empty"><h4>مفيش نشاط مسجل</h4><p>أول تغيير في حالة طلب أو خصم هيظهر هنا.</p></div>';
    else h += '<div class="list">' + list.slice(0, 60).map(function (x) {
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(x.action) + (x.detail ? ' · ' + e(x.detail) : '') + '</div><div class="row-sub">' + e(x.byName || '') + ' · ' + e(fmtDate(x.at)) + '</div></div></div>';
    }).join('') + '</div>';
    return h;
  }

  /* ---------- export ---------- */
  function csv(rows) {
    return rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
  }
  function download(name, text, mime) {
    try {
      var blob = new Blob(['\ufeff' + text], { type: (mime || 'text/csv') + ';charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      ok('اتنزل الملف');
      log('تصدير بيانات', name);
      save();
    } catch (x) { bad('التنزيل مش متاح هنا'); }
  }
  function tableRows(kind) {
    var rows = [];
    if (kind === 'orders') {
      rows.push(['الكود', 'التاريخ', 'العميل', 'التليفون', 'الحالة', 'الإجمالي', 'مدفوع', 'طريقة الدفع']);
      (state.orders || []).forEach(function (o) { var u = userOf(o.clientId) || {}; rows.push([o.code, fmtDate(o.createdAt), u.name || '', u.phone || '', o.status || '', o.total, o.paidAt ? 'نعم' : 'لا', o.payMethod || '']); });
    } else if (kind === 'users') {
      rows.push(['الاسم', 'التليفون', 'الدور', 'قائمة الأسعار', 'نشط']);
      (state.users || []).forEach(function (u) { rows.push([u.name, u.phone, u.role, u.priceList || 'retail', u.active === false ? 'لا' : 'نعم']); });
    } else if (kind === 'products') {
      rows.push(['الاسم', 'SKU', 'القسم', 'السعر', 'المخزون', 'سعر الشراء']);
      (state.products || []).forEach(function (p) { rows.push([p.name, p.sku || '', p.cat || '', p.price, p.stock, p.lastCost || '']); });
    } else if (kind === 'jobs') {
      rows.push(['الكود', 'النوع', 'التاريخ', 'الميعاد', 'الحالة', 'الفني', 'الوصول', 'الخروج']);
      (state.jobs || []).forEach(function (j) { var t = userOf(j.techId) || {}; rows.push([j.code || '', j.type || '', j.date || '', j.slot || '', j.status || '', t.name || '', j.checkInAt ? fmtDate(j.checkInAt) : '', j.checkOutAt ? fmtDate(j.checkOutAt) : '']); });
    } else if (kind === 'expenses') {
      rows.push(['التاريخ', 'البند', 'المبلغ', 'ملاحظة']);
      (state.expenses || []).forEach(function (x) { rows.push([fmtDate(x.at), x.cat || '', x.amount, x.note || '']); });
    } else if (kind === 'purchases') {
      rows.push(['المورد', 'الفرع', 'الأصناف', 'الإجمالي', 'مستلم']);
      (state.purchases || []).forEach(function (p) {
        var s = (state.suppliers || []).filter(function (x) { return x.id === p.supplierId; })[0] || {};
        var items = (p.items || []).map(function (it) { var pr = (state.products || []).filter(function (x) { return x.id === it.pid; })[0] || {}; return (pr.name || '') + '×' + it.qty; }).join(' | ');
        rows.push([s.name || '', p.branchId || 'main', items, p.total, p.receivedAt ? 'نعم' : 'لا']);
      });
    } else if (kind === 'subs') {
      rows.push(['العميل', 'التجديد القادم', 'السعر', 'شغال']);
      (state.subs || []).forEach(function (s) { var u = userOf(s.clientId) || {}; rows.push([u.name || '', fmtDate(s.nextAt), s.price, s.active === false ? 'لا' : 'نعم']); });
    } else if (kind === 'activity') {
      rows.push(['التاريخ', 'اللي عمل', 'الحدث', 'التفاصيل']);
      activity().forEach(function (x) { rows.push([fmtDate(x.at), x.byName || '', x.action, x.detail]); });
    }
    return rows;
  }
  function expScreen() {
    var tables = [['orders', 'الطلبات'], ['users', 'العملاء والمستخدمين'], ['products', 'المنتجات والمخزون'], ['jobs', 'مهام الصيانة'], ['expenses', 'المصروفات'], ['purchases', 'أوامر الشراء'], ['subs', 'الاشتراكات'], ['activity', 'سجل النشاط']];
    var h = '<div class="page-head"><div><h1 class="page-title">تصدير البيانات</h1><div class="page-sub">نسخة كاملة CSV لكل جدول أو ملف واحد بكل حاجة</div></div></div>';
    h += '<div class="card"><div class="hint">الملفات بتفتح في Excel. النسخة الكاملة بتشمل كل الجداول في ملف واحد للاحتفاظ بيها.</div>';
    h += '<button class="btn btn-primary btn-block" style="margin-top:10px" data-act="aq-exp-all">نسخة كاملة من كل البيانات (JSON)</button></div>';
    h += '<div class="sec-title">تصدير جدول جدول</div><div class="list">' + tables.map(function (t) {
      var rows = tableRows(t[0]);
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(t[1]) + '</div><div class="row-sub">' + num(Math.max(0, rows.length - 1)) + ' صف</div></div><div class="row-end"><button class="btn xs" data-act="aq-exp-one" data-kind="' + t[0] + '">CSV</button></div></div>';
    }).join('') + '</div>';
    return h;
  }

  /* ---------- packages ---------- */
  function pkgs() { return (state.products || []).filter(function (p) { return p && p.pkg; }); }
  function pkgScreen() {
    var list = pkgs();
    var h = '<div class="page-head"><div><h1 class="page-title">الباقات والأسعار</h1><div class="page-sub">باقات خدمة تتباع زي المنتج</div></div></div>';
    h += '<div class="sec-title">الباقات</div>';
    if (!list.length) h += '<div class="empty"><h4>مفيش باقات</h4><p>اعمل باقة صيانة سنوية أو أي باقة خدمة من الفورم تحت.</p></div>';
    else h += '<div class="list">' + list.map(function (p) {
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(p.name) + '</div><div class="row-sub">' + e(money(p.price)) + (p.duration ? ' · ' + e(p.duration) + ' شهر' : '') + (p.desc ? ' · ' + e(p.desc) : '') + '</div></div></div>';
    }).join('') + '</div>';
    h += '<div class="sec-title">باقة جديدة</div><div class="card"><form data-form="aq-pkg">';
    h += '<div class="field"><label for="aq-pk-n">اسم الباقة</label><input class="input" id="aq-pk-n" name="name" placeholder="مثال: باقة صيانة سنوية"></div>';
    h += '<div class="field"><label for="aq-pk-p">السعر</label><input class="input" id="aq-pk-p" name="price" inputmode="decimal" value="0"></div>';
    h += '<div class="field"><label for="aq-pk-d">المدة بالشهور</label><input class="input" id="aq-pk-d" name="duration" inputmode="numeric" value="12"></div>';
    h += '<div class="field"><label for="aq-pk-desc">تفاصيل الباقة</label><input class="input" id="aq-pk-desc" name="desc" placeholder="مثال: 4 زيارات + شمعات"></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ الباقة</button></form>';
    h += '<div class="hint" style="margin-top:8px">الباقة بتتضاف كصنف في قسم الخدمات، فالعميل يقدر يشتريها من المتجر زيه زي أي منتج.</div></div>';
    return h;
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-pro14-more')) return;
    var host = document.getElementById('aq-pro13-more') || document.getElementById('aq-pro12-more') || document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro14-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go14" data-tab="packages"><div class="row-main"><div class="row-title">الباقات والأسعار</div><div class="row-sub">باقات خدمة تتباع كمنتج</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go14" data-tab="export"><div class="row-main"><div class="row-title">تصدير البيانات</div><div class="row-sub">CSV لكل جدول ونسخة كاملة</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go14" data-tab="activity"><div class="row-main"><div class="row-title">سجل النشاط</div><div class="row-sub">مين عمل إيه وامتى</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute || f.getAttribute('data-form') !== 'aq-pkg') return;
    ev.preventDefault(); ev.stopPropagation();
    var n = ((f.querySelector('[name="name"]') || {}).value || '').trim();
    var pr = Number((f.querySelector('[name="price"]') || {}).value || 0);
    var du = Number((f.querySelector('[name="duration"]') || {}).value || 12);
    var ds = ((f.querySelector('[name="desc"]') || {}).value || '').trim();
    if (!n) { bad('اكتب اسم الباقة'); return; }
    if (!(pr > 0)) { bad('اكتب سعر صحيح'); return; }
    state.products = state.products || [];
    state.products.push({ id: uid4('p'), name: n, price: pr, stock: 99, cat: 'خدمات', sku: '', desc: ds, icon: 'filter', pkg: true, duration: du });
    log('إضافة باقة', n + ' · ' + pr);
    save(); ok('اتضافت الباقة');
    try { render(); } catch (x) {}
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go14') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
    if (act === 'aq-exp-one') {
      ev.preventDefault(); ev.stopPropagation();
      var kind = t.getAttribute('data-kind');
      download('aqua-' + kind + '-' + new Date().toISOString().slice(0, 10) + '.csv', csv(tableRows(kind)));
      return;
    }
    if (act === 'aq-exp-all') {
      ev.preventDefault(); ev.stopPropagation();
      var dump = {};
      Object.keys(state).forEach(function (k) { if (k.charAt(0) !== '_') dump[k] = state[k]; });
      download('aqua-full-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(dump, null, 2), 'application/json');
      return;
    }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro14) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'export') return expScreen();
        if (ui.tab === 'activity') return actScreen();
        if (ui.tab === 'packages') return pkgScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro14 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro14 = { activity: activity, log: log, tableRows: tableRows, expScreen: expScreen, pkgScreen: pkgScreen };
})();
