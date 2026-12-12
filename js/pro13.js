/* js/pro13.js - debt aging, status WhatsApp notices, unified quick search */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function userOf(id) { try { return userById(id); } catch (x) { return (state.users || []).filter(function (u) { return u.id === id; })[0]; } }
  function orders() { return (state.orders || []); }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString('ar-EG'); } catch (x) { return ''; } }
  function waLink(phone, text) { var p = String(phone || '').replace(/\D/g, ''); if (p.charAt(0) === '0') p = '2' + p; return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || ''); }
  function days(ts) { return Math.floor((Date.now() - Number(ts || Date.now())) / 86400000); }
  var STATUS_LABEL = { new: 'تم استلام الطلب', confirmed: 'تم تأكيد الطلب', ready: 'جاهز للتسليم', delivered: 'تم التسليم', canceled: 'تم إلغاء الطلب' };
  function notifCfg() {
    state.settings = state.settings || {};
    if (!state.settings.statusNotices) state.settings.statusNotices = { active: true, texts: {} };
    var c = state.settings.statusNotices;
    if (!c.texts) c.texts = {};
    Object.keys(STATUS_LABEL).forEach(function (k) {
      if (!c.texts[k]) c.texts[k] = 'أهلاً {name}، حالة طلبك رقم {code} بقت: {status}. أكوا جلوبال';
    });
    return c;
  }
  function noticeFor(o) {
    var c = notifCfg();
    var tpl = (c.texts && c.texts[o.status]) || '';
    var u = userOf(o.clientId) || {};
    return String(tpl).replace(/\{name\}/g, u.name || 'عميل').replace(/\{code\}/g, o.code || '').replace(/\{status\}/g, STATUS_LABEL[o.status] || o.status || '');
  }

  function debtScreen() {
    var unpaid = orders().filter(function (o) { return !o.paidAt && o.status !== 'canceled'; });
    var buckets = { b30: 0, b60: 0, b90: 0, b99: 0 };
    var byUser = {};
    unpaid.forEach(function (o) {
      var d = days(o.createdAt);
      var amt = Number(o.total || 0);
      if (d <= 30) buckets.b30 += amt; else if (d <= 60) buckets.b60 += amt; else if (d <= 90) buckets.b90 += amt; else buckets.b99 += amt;
      var k = o.clientId || 'unknown';
      byUser[k] = byUser[k] || { total: 0, count: 0, oldest: o.createdAt, orders: [] };
      byUser[k].total += amt; byUser[k].count += 1; byUser[k].orders.push(o);
      if ((o.createdAt || 0) < (byUser[k].oldest || 0)) byUser[k].oldest = o.createdAt;
    });
    var rows = Object.keys(byUser).map(function (k) { return { id: k, d: byUser[k] }; }).sort(function (a, b) { return b.d.total - a.d.total; });
    var h = '<div class="page-head"><div><h1 class="page-title">أعمار الديون</h1><div class="page-sub">مين عليه فلوس وقديم من إمتى</div></div></div>';
    h += '<div class="card"><div class="stats">' +
      '<div class="stat"><div class="k">0-30 يوم</div><div class="v">' + e(num(Math.round(buckets.b30))) + '</div></div>' +
      '<div class="stat"><div class="k">31-60</div><div class="v">' + e(num(Math.round(buckets.b60))) + '</div></div>' +
      '<div class="stat"><div class="k">61-90</div><div class="v">' + e(num(Math.round(buckets.b90))) + '</div></div>' +
      '<div class="stat"><div class="k">أكتر من 90</div><div class="v">' + e(num(Math.round(buckets.b99))) + '</div></div></div>' +
      '<div class="hint" style="margin-top:8px">المديونيات = طلبات لسه ما اتحصّلتش. أول ما تسجل تحصيل من الخزنة اليومية بتخرج من هنا.</div></div>';
    h += '<div class="sec-title">المديونين</div>';
    if (!rows.length) h += '<div class="empty"><h4>مفيش مديونيات</h4><p>كل الطلبات متحصلة.</p></div>';
    else h += '<div class="list">' + rows.map(function (r) {
      var u = userOf(r.id) || {};
      var d = days(r.d.oldest);
      var codes = r.d.orders.map(function (o) { return '#' + o.code; }).join(' ');
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(u.name || 'عميل') + ' · ' + e(money(Math.round(r.d.total))) + '</div><div class="row-sub">' + num(r.d.count) + ' طلب · أقدم واحد من ' + num(d) + ' يوم (' + e(fmtDate(r.d.oldest)) + ') · ' + e(codes) + '</div></div><div class="row-end">' +
        '<a class="btn xs" style="text-decoration:none" target="_blank" href="' + e(waLink(u.phone, 'أهلاً ' + (u.name || '') + '، فاضل ' + Math.round(r.d.total) + ' ج.م على طلبات ' + codes + '. تحب نظبطها إزاي؟ أكوا جلوبال')) + '">تذكير</a></div></div>';
    }).join('') + '</div>';
    return h;
  }

  function searchScreen() {
    var q = (ui.q || '').trim();
    var h = '<div class="page-head"><div><h1 class="page-title">بحث سريع</h1><div class="page-sub">طلبات، عملاء، ومنتجات في مكان واحد</div></div></div>';
    h += '<div class="card"><form data-form="aq-search"><div class="field"><label for="aq-q">اكتب اسم، رقم تليفون، كود طلب، أو اسم منتج</label><input class="input" id="aq-q" name="q" value="' + e(q) + '" placeholder="مثال: 16504 أو عبدالله أو فلتر"></div><button class="btn btn-primary btn-block" type="submit">بحث</button></form></div>';
    if (!q) return h;
    var ql = q.toLowerCase();
    var os = orders().filter(function (o) {
      var u = userOf(o.clientId) || {};
      return String(o.code || '').indexOf(q) > -1 || (o.address || '').toLowerCase().indexOf(ql) > -1 || String(u.name || '').toLowerCase().indexOf(ql) > -1 || String(u.phone || '').indexOf(q) > -1;
    });
    var cs = (state.users || []).filter(function (u) { return String(u.name || '').toLowerCase().indexOf(ql) > -1 || String(u.phone || '').indexOf(q) > -1; });
    var ps = (state.products || []).filter(function (p) { return String(p.name || '').toLowerCase().indexOf(ql) > -1 || String(p.sku || '').toLowerCase().indexOf(ql) > -1; });
    h += '<div class="sec-title">طلبات (' + num(os.length) + ')</div>';
    if (!os.length) h += '<div class="card"><div class="hint">مفيش طلبات مطابقة.</div></div>';
    else h += '<div class="list">' + os.slice(0, 12).map(function (o) {
      var u = userOf(o.clientId) || {};
      return '<button class="row" data-act="aq-open-order" data-id="' + e(o.id) + '"><div class="row-main"><div class="row-title">#' + e(o.code) + ' · ' + e(money(o.total)) + '</div><div class="row-sub">' + e(u.name || '') + ' · ' + e(o.status || '') + '</div></div><div class="row-end"><span class="chev">›</span></div></button>';
    }).join('') + '</div>';
    h += '<div class="sec-title">عملاء (' + num(cs.length) + ')</div>';
    if (!cs.length) h += '<div class="card"><div class="hint">مفيش عملاء مطابقين.</div></div>';
    else h += '<div class="list">' + cs.slice(0, 12).map(function (u) {
      return '<button class="row" data-act="aq-open-user" data-id="' + e(u.id) + '"><div class="row-main"><div class="row-title">' + e(u.name) + '</div><div class="row-sub">' + e(u.phone || '') + ' · ' + e(u.role || '') + '</div></div><div class="row-end"><span class="chev">›</span></div></button>';
    }).join('') + '</div>';
    h += '<div class="sec-title">منتجات (' + num(ps.length) + ')</div>';
    if (!ps.length) h += '<div class="card"><div class="hint">مفيش منتجات مطابقة.</div></div>';
    else h += '<div class="list">' + ps.slice(0, 12).map(function (p) {
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(p.name) + '</div><div class="row-sub">' + e(money(p.price)) + ' · متاح ' + num(p.stock) + (p.sku ? ' · ' + e(p.sku) : '') + '</div></div></div>';
    }).join('') + '</div>';
    return h;
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-pro13-more')) return;
    var host = document.getElementById('aq-pro12-more') || document.getElementById('aq-pro11-more') || document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro13-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go13" data-tab="search"><div class="row-main"><div class="row-title">بحث سريع</div><div class="row-sub">طلبات وعملاء ومنتجات مع بعض</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go13" data-tab="debts"><div class="row-main"><div class="row-title">أعمار الديون</div><div class="row-sub">مين عليه فلوس وقديم من إمتى</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go13" data-tab="notices"><div class="row-main"><div class="row-title">رسايل حالة الطلب</div><div class="row-sub">نص رسالة واتساب لكل حالة</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  function noticesScreen() {
    var c = notifCfg();
    var h = '<div class="page-head"><div><h1 class="page-title">رسايل حالة الطلب</h1><div class="page-sub">رسالة واتساب جاهزة مع كل تغيير حالة</div></div></div>';
    h += '<div class="card"><form data-form="aq-notices">';
    h += '<div class="field"><label for="aq-n-act">تشغيل الرسايل</label><select class="select" id="aq-n-act" name="active"><option value="0"' + (!c.active ? ' selected' : '') + '>متوقف</option><option value="1"' + (c.active ? ' selected' : '') + '>شغال</option></select></div>';
    Object.keys(STATUS_LABEL).forEach(function (k) {
      h += '<div class="field"><label for="aq-n-' + k + '">' + e(STATUS_LABEL[k]) + '</label><textarea class="input" id="aq-n-' + k + '" name="t_' + k + '" rows="2">' + e(c.texts[k] || '') + '</textarea></div>';
    });
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ الرسايل</button></form>';
    h += '<div class="hint" style="margin-top:8px">استخدم {name} لاسم العميل، {code} لرقم الطلب، {status} للحالة. الرسالة بتظهر جوه الطلب بزرار واتساب جاهز.</div></div>';
    var open = orders().filter(function (o) { return o.status !== 'delivered' && o.status !== 'canceled'; }).slice(0, 6);
    h += '<div class="sec-title">معاينة على طلبات شغالة</div>';
    if (!open.length) h += '<div class="card"><div class="hint">مفيش طلبات شغالة.</div></div>';
    else h += '<div class="list">' + open.map(function (o) {
      var u = userOf(o.clientId) || {};
      return '<div class="row"><div class="row-main"><div class="row-title">#' + e(o.code) + ' · ' + e(STATUS_LABEL[o.status] || o.status) + '</div><div class="row-sub">' + e(u.name || '') + '</div></div><div class="row-end"><a class="btn xs" style="text-decoration:none" target="_blank" href="' + e(waLink(u.phone, noticeFor(o))) + '">إرسال</a></div></div>';
    }).join('') + '</div>';
    return h;
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-search') {
      ev.preventDefault(); ev.stopPropagation();
      var q = ((f.querySelector('[name="q"]') || {}).value || '').trim();
      ui.q = q;
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-notices') {
      ev.preventDefault(); ev.stopPropagation();
      var c = notifCfg();
      var act = (f.querySelector('[name="active"]') || {}).value === '1';
      c.active = act;
      Object.keys(STATUS_LABEL).forEach(function (k) {
        var el = f.querySelector('[name="t_' + k + '"]');
        if (el && el.value.trim()) c.texts[k] = el.value.trim();
      });
      save(); ok('اتحفظت الرسايل');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go13') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
    if (act === 'aq-open-order') {
      ev.preventDefault(); ev.stopPropagation();
      try { openSheet({ type: 'order', id: t.getAttribute('data-id') }); } catch (x) {}
      return;
    }
    if (act === 'aq-open-user') {
      ev.preventDefault(); ev.stopPropagation();
      ui.customerId = t.getAttribute('data-id');
      ui.tab = 'customer'; render(); return;
    }
  }, true);

  /* status message button inside the order sheet */
  function injectOrderNotice() {
    var sh = $('.sheet');
    if (!sh || sh.querySelector('.aq-notice-btn')) return;
    var c = notifCfg();
    if (!c.active) return;
    var u = me();
    if (!u || u.role === 'client') return;
    var title = $('#sheet-title');
    if (!title || title.textContent.indexOf('الطلب') < 0) return;
    var id = null;
    var btn = sh.querySelector('[data-act="order-next"]');
    if (btn) id = btn.getAttribute('data-id');
    if (!id) { var ib = sh.querySelector('[data-act="invoice-print"]'); if (ib) id = ib.getAttribute('data-id'); }
    if (!id) return;
    var o = null;
    try { o = orderById(id); } catch (x) { o = orders().filter(function (x2) { return x2.id === id; })[0]; }
    if (!o) return;
    var cu = userOf(o.clientId) || {};
    var box = document.createElement('div');
    box.className = 'card aq-notice-btn';
    box.style.marginTop = '12px';
    box.innerHTML = '<div class="sec-title" style="margin-top:0">رسالة حالة الطلب</div><div class="hint" style="white-space:pre-wrap;line-height:1.8">' + e(noticeFor(o)) + '</div>' +
      '<a class="btn btn-block" style="margin-top:10px;text-decoration:none" target="_blank" href="' + e(waLink(cu.phone, noticeFor(o))) + '">إرسال للعميل واتساب</a>';
    sh.appendChild(box);
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro13) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'debts') return debtScreen();
        if (ui.tab === 'search') return searchScreen();
        if (ui.tab === 'notices') return noticesScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro13 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectMore(); } catch (x) {} try { injectOrderNotice(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro13 = { debtScreen: debtScreen, searchScreen: searchScreen, noticeFor: noticeFor, notifCfg: notifCfg };
})();
