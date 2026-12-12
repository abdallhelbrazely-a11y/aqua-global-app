/* js/pro10.js - subscription, waiting list, loyalty points */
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
  function userOf(id) { try { return userById(id); } catch (x) { return (state.users || []).filter(function (u) { return u.id === id; })[0]; } }
  function clients() { return (state.users || []).filter(function (u) { return u && u.role === 'client'; }); }
  function prods() { return (state.products || []); }
  function prodName(id) { var p = prods().filter(function (x) { return x.id === id; })[0]; return p ? p.name : ''; }
  function waLink(phone, text) { var p = String(phone || '').replace(/\D/g, ''); if (p.charAt(0) === '0') p = '2' + p; return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || ''); }
  function dayISO(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString('ar-EG'); } catch (x) { return ''; } }
  function daysTo(ts) { return Math.ceil((ts - Date.now()) / 86400000); }
  function subCfg() { state.settings = state.settings || {}; if (!state.settings.sub) state.settings.sub = { price: 1200, remindDays: 30 }; return state.settings.sub; }
  function loyCfg() { state.settings = state.settings || {}; if (!state.settings.loyalty) state.settings.loyalty = { pointsPer100: 1, pointValue: 1, regularCardPct: 5, regularMinOrders: 3 }; return state.settings.loyalty; }
  function subs() { if (!Array.isArray(state.subs)) state.subs = []; return state.subs; }
  function waitlist() { if (!Array.isArray(state.waitlist)) state.waitlist = []; return state.waitlist; }
  function ordersOf(id) { return (state.orders || []).filter(function (o) { return o && o.clientId === id && o.status !== 'canceled'; }); }

  function subsScreen() {
    var c = subCfg(), list = subs();
    var due = list.filter(function (s) { return s.active !== false && s.nextAt && daysTo(s.nextAt) <= Number(c.remindDays || 30); });
    var h = '<div class="page-head"><div><h1 class="page-title">اشتراك الشمعات السنوي</h1><div class="page-sub">تجديد وتذكير قبل الميعاد</div></div></div>';
    h += '<div class="card"><div class="stats"><div class="stat"><div class="k">اشتراكات شغالة</div><div class="v">' + num(list.filter(function (s) { return s.active !== false; }).length) + '</div></div><div class="stat"><div class="k">قرب التجديد</div><div class="v">' + num(due.length) + '</div></div></div>';
    h += '<div class="hint" style="margin-top:8px">سعر الاشتراك: ' + e(num(c.price)) + ' ' + e(cur()) + ' · التذكير قبل ' + e(num(c.remindDays)) + ' يوم</div></div>';
    h += '<div class="sec-title">الاشتراكات</div>';
    if (!list.length) { h += '<div class="empty"><h4>مفيش اشتراكات</h4><p>ضيف اشتراك من الفورم تحت.</p></div>'; }
    else {
      h += '<div class="list">' + list.map(function (s) {
        var u = userOf(s.clientId) || {};
        var d = s.nextAt ? daysTo(s.nextAt) : null;
        var sub = e(fmtDate(s.nextAt)) + (d == null ? '' : ' · ' + e(d >= 0 ? 'باقي ' + num(d) + ' يوم' : 'متأخر ' + num(-d) + ' يوم')) + (s.active === false ? ' · موقوف' : '');
        return '<div class="row"><div class="row-main"><div class="row-title">' + e(u.name || 'عميل') + '</div><div class="row-sub">' + sub + '</div></div><div class="row-end" style="display:flex;gap:6px"><a class="btn xs" style="text-decoration:none" target="_blank" href="' + e(waLink(u.phone, 'أهلاً ' + (u.name || '') + '، اشتراك الشمعات بيقرب يخلص (' + fmtDate(s.nextAt) + '). تحب نجدده؟')) + '">تذكير</a><button class="btn xs soft" data-act="aq-sub-renew" data-id="' + e(s.id) + '">تجديد سنة</button></div></div>';
      }).join('') + '</div>';
    }
    var copts = clients().map(function (u) { return '<option value="' + e(u.id) + '">' + e(u.name) + '</option>'; }).join('');
    var popts = prods().map(function (p) { return '<option value="' + e(p.id) + '">' + e(p.name) + '</option>'; }).join('');
    h += '<div class="sec-title">إضافة اشتراك</div><div class="card"><form data-form="aq-sub">';
    h += '<div class="field"><label for="aq-sub-c">العميل</label><select class="select" id="aq-sub-c" name="clientId">' + copts + '</select></div>';
    h += '<div class="field"><label for="aq-sub-p">المنتج</label><select class="select" id="aq-sub-p" name="productId">' + popts + '</select></div>';
    h += '<div class="field"><label for="aq-sub-price">سعر الاشتراك السنوي</label><input class="input" id="aq-sub-price" name="price" inputmode="decimal" value="' + e(c.price) + '"></div>';
    h += '<div class="field"><label for="aq-sub-start">يبدأ من</label><input class="input" id="aq-sub-start" name="start" type="date" value="' + e(dayISO(Date.now())) + '"></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">إضافة الاشتراك</button></form>';
    h += '<form data-form="aq-subcfg" style="margin-top:14px"><div class="field"><label for="aq-sc-d">التذكير قبل كام يوم</label><input class="input" id="aq-sc-d" name="remindDays" inputmode="numeric" value="' + e(c.remindDays) + '"></div>';
    h += '<div class="field"><label for="aq-sc-p">سعر الاشتراك الافتراضي</label><input class="input" id="aq-sc-p" name="price" inputmode="decimal" value="' + e(c.price) + '"></div>';
    h += '<button class="btn btn-block" type="submit">حفظ الإعدادات</button></form></div>';
    return h;
  }

  function waitScreen() {
    var wl = waitlist(), out = {};
    wl.forEach(function (w) { out[w.productId] = out[w.productId] || []; out[w.productId].push(w); });
    var h = '<div class="page-head"><div><h1 class="page-title">قائمة الانتظار</h1><div class="page-sub">بلغ العميل أول ما الصنف يرجع</div></div></div>';
    var zeros = prods().filter(function (p) { return Number(p.stock || 0) <= 0; });
    if (zeros.length) {
      h += '<div class="sec-title">أصناف خلصانة</div><div class="card">' + zeros.map(function (p) {
        var n = (out[p.id] || []).length;
        return '<div class="kv"><span class="k">' + e(p.name) + '</span><span class="v">' + (n ? num(n) + ' مستني' : 'مفيش مستنيين') + '</span></div>';
      }).join('') + '</div>';
    }
    h += '<div class="sec-title">المستنيين</div>';
    if (!wl.length) { h += '<div class="empty"><h4>مفيش حد مستني</h4><p>ضيف عميل من الفورم تحت.</p></div>'; }
    else {
      Object.keys(out).forEach(function (pid) {
        h += '<div class="card"><div class="sec-title" style="margin-top:0">' + e(prodName(pid) || 'صنف') + '</div>';
        h += out[pid].map(function (w) {
          var u = userOf(w.clientId) || {};
          var btn = w.notifiedAt ? '<span class="pill ok">اتبلغ</span>' : '<a class="btn xs" style="text-decoration:none" target="_blank" data-act="aq-wait-notify" data-id="' + e(w.id) + '" href="' + e(waLink(u.phone, 'أهلاً ' + (u.name || '') + '، ' + (prodName(pid) || 'الصنف') + ' رجع تاني عند أكوا جلوبال. تحب نحجزهولك؟')) + '">بلّغ العميل</a>';
          return '<div class="kv"><span class="k">' + e(u.name || 'عميل') + '<div class="hint">' + e(fmtDate(w.at)) + '</div></span><span class="v">' + btn + '</span></div>';
        }).join('') + '</div>';
      });
    }
    var copts = clients().map(function (u) { return '<option value="' + e(u.id) + '">' + e(u.name) + '</option>'; }).join('');
    var popts = prods().map(function (p) { return '<option value="' + e(p.id) + '">' + e(p.name) + (Number(p.stock || 0) <= 0 ? ' — خلصان' : '') + '</option>'; }).join('');
    h += '<div class="sec-title">إضافة للانتظار</div><div class="card"><form data-form="aq-wait">';
    h += '<div class="field"><label for="aq-w-c">العميل</label><select class="select" id="aq-w-c" name="clientId">' + copts + '</select></div>';
    h += '<div class="field"><label for="aq-w-p">الصنف</label><select class="select" id="aq-w-p" name="productId">' + popts + '</select></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">ضيف للانتظار</button></form></div>';
    return h;
  }

  function pointsOf(uid) {
    var c = loyCfg();
    var total = ordersOf(uid).reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
    var earned = Math.floor((total / 100) * Number(c.pointsPer100 || 0));
    var u = userOf(uid) || {};
    var used = Number(u.pointsUsed || 0);
    return { earned: earned, used: used, left: Math.max(0, earned - used), orders: ordersOf(uid).length, total: total };
  }
  function loyScreen() {
    var c = loyCfg();
    var list = clients().map(function (u) { return { u: u, p: pointsOf(u.id) }; }).sort(function (a, b) { return b.p.left - a.p.left; });
    var h = '<div class="page-head"><div><h1 class="page-title">نقاط الولاء والكارت السنوي</h1><div class="page-sub">نقاط على كل شراء وكارت خصم للعملاء الدائمين</div></div></div>';
    h += '<div class="card"><div class="hint">كل 100 ' + e(cur()) + ' = ' + e(num(c.pointsPer100)) + ' نقطة · النقطة = ' + e(num(c.pointValue)) + ' ' + e(cur()) + ' · العميل الدائم (' + e(num(c.regularMinOrders)) + ' طلبات) ياخد كارت سنوي بخصم ' + e(num(c.regularCardPct)) + '%</div></div>';
    h += '<div class="sec-title">العملاء ونقاطهم</div>';
    if (!list.length) { h += '<div class="empty"><h4>مفيش عملاء</h4><p>أول عميل يسجل هيظهر هنا.</p></div>'; }
    else {
      h += '<div class="list">' + list.map(function (x) {
        var u = x.u, p = x.p;
        var card = u.yearlyCard && u.yearlyCard.until && u.yearlyCard.until > Date.now();
        var sub = num(p.left) + ' نقطة · ' + num(p.orders) + ' طلب' + (card ? ' · كارت ' + num(u.yearlyCard.pct) + '%' : '');
        var end = card ? '<span class="pill ok">كارت شغال</span>' : '<button class="btn xs" data-act="aq-card" data-id="' + e(u.id) + '">إصدار كارت</button>';
        return '<div class="row"><div class="row-main"><div class="row-title">' + e(u.name) + '</div><div class="row-sub">' + sub + '</div></div><div class="row-end">' + end + '</div></div>';
      }).join('') + '</div>';
    }
    h += '<div class="sec-title">إعدادات النقاط</div><div class="card"><form data-form="aq-loy">';
    h += '<div class="field"><label for="aq-l1">نقاط لكل 100</label><input class="input" id="aq-l1" name="pointsPer100" inputmode="decimal" value="' + e(c.pointsPer100) + '"></div>';
    h += '<div class="field"><label for="aq-l2">قيمة النقطة</label><input class="input" id="aq-l2" name="pointValue" inputmode="decimal" value="' + e(c.pointValue) + '"></div>';
    h += '<div class="field"><label for="aq-l3">خصم الكارت %</label><input class="input" id="aq-l3" name="regularCardPct" inputmode="decimal" value="' + e(c.regularCardPct) + '"></div>';
    h += '<div class="field"><label for="aq-l4">طلبات العميل الدائم</label><input class="input" id="aq-l4" name="regularMinOrders" inputmode="numeric" value="' + e(c.regularMinOrders) + '"></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ</button></form></div>';
    return h;
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-pro10-more')) return;
    var host = document.getElementById('aq-disc-more') || document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro10-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go10" data-tab="subs"><div class="row-main"><div class="row-title">اشتراك الشمعات السنوي</div><div class="row-sub">تجديد وتذكير قبل الميعاد</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go10" data-tab="waitlist"><div class="row-main"><div class="row-title">قائمة الانتظار</div><div class="row-sub">بلغ العميل لما الصنف يرجع</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go10" data-tab="loyalty"><div class="row-main"><div class="row-title">نقاط الولاء والكارت السنوي</div><div class="row-sub">نقاط العملاء وكروت الخصم</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-sub') {
      ev.preventDefault(); ev.stopPropagation();
      var cid = (f.querySelector('[name="clientId"]') || {}).value;
      var pid = (f.querySelector('[name="productId"]') || {}).value;
      var pr = Number((f.querySelector('[name="price"]') || {}).value || 0);
      var st = (f.querySelector('[name="start"]') || {}).value;
      if (!cid) { bad('اختار عميل'); return; }
      if (!(pr > 0)) { bad('اكتب سعر صحيح'); return; }
      var start = st ? new Date(st + 'T00:00:00').getTime() : Date.now();
      var next = new Date(start); next.setFullYear(next.getFullYear() + 1);
      subs().unshift({ id: 'sb' + Math.random().toString(36).slice(2, 8), clientId: cid, productId: pid, price: pr, startAt: start, nextAt: next.getTime(), active: true, by: me().id });
      save(); ok('اتضاف الاشتراك');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-subcfg') {
      ev.preventDefault(); ev.stopPropagation();
      var d = Number((f.querySelector('[name="remindDays"]') || {}).value || 30);
      var pp = Number((f.querySelector('[name="price"]') || {}).value || 0);
      if (!(d >= 1 && d <= 180)) { bad('التذكير لازم يكون بين 1 و 180 يوم'); return; }
      subCfg().remindDays = d;
      if (pp > 0) subCfg().price = pp;
      save(); ok('اتحفظت الإعدادات');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-wait') {
      ev.preventDefault(); ev.stopPropagation();
      var wc = (f.querySelector('[name="clientId"]') || {}).value;
      var wp = (f.querySelector('[name="productId"]') || {}).value;
      if (!wc || !wp) { bad('اختار العميل والصنف'); return; }
      waitlist().unshift({ id: 'wl' + Math.random().toString(36).slice(2, 8), clientId: wc, productId: wp, at: Date.now(), notifiedAt: null, by: me().id });
      save(); ok('اتضاف لقائمة الانتظار');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-loy') {
      ev.preventDefault(); ev.stopPropagation();
      var lc = loyCfg();
      lc.pointsPer100 = Math.max(0, Number((f.querySelector('[name="pointsPer100"]') || {}).value || 0));
      lc.pointValue = Math.max(0, Number((f.querySelector('[name="pointValue"]') || {}).value || 0));
      lc.regularCardPct = Math.max(0, Math.min(50, Number((f.querySelector('[name="regularCardPct"]') || {}).value || 0)));
      lc.regularMinOrders = Math.max(1, Number((f.querySelector('[name="regularMinOrders"]') || {}).value || 3));
      save(); ok('اتحفظت إعدادات النقاط');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go10') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
    if (act === 'aq-sub-renew') {
      ev.preventDefault(); ev.stopPropagation();
      var s = subs().filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (!s) return;
      var n = new Date(s.nextAt || Date.now()); n.setFullYear(n.getFullYear() + 1);
      s.nextAt = n.getTime(); s.active = true; s.renewedAt = Date.now();
      save(); ok('اتجدد سنة'); render(); return;
    }
    if (act === 'aq-wait-notify') {
      var w = waitlist().filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (!w) return;
      w.notifiedAt = Date.now(); save();
      setTimeout(function () { try { render(); } catch (x) {} }, 400);
      return;
    }
    if (act === 'aq-card') {
      ev.preventDefault(); ev.stopPropagation();
      var u = userOf(t.getAttribute('data-id'));
      if (!u) return;
      var until = new Date(); until.setFullYear(until.getFullYear() + 1);
      u.yearlyCard = { pct: Number(loyCfg().regularCardPct || 0), at: Date.now(), until: until.getTime(), by: me().id };
      save(); ok('اتصدر الكارت السنوي'); render(); return;
    }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro10) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'subs') return subsScreen();
        if (ui.tab === 'waitlist') return waitScreen();
        if (ui.tab === 'loyalty') return loyScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro10 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro10 = { pointsOf: pointsOf, subs: subs, waitlist: waitlist, loyCfg: loyCfg, subCfg: subCfg };
})();
