/* js/pro16.js - per-user screen permissions, WhatsApp campaigns, coupons with limits and dates */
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
  function staff() { return (state.users || []).filter(function (u) { return u && u.role !== 'client'; }); }
  function clients() { return (state.users || []).filter(function (u) { return u && u.role === 'client'; }); }
  function orders() { return (state.orders || []); }
  function waLink(phone, text) { var p = String(phone || '').replace(/\D/g, ''); if (p.charAt(0) === '0') p = '2' + p; return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || ''); }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString('ar-EG'); } catch (x) { return ''; } }
  function log(a, d) { try { if (window.aqLog) window.aqLog(a, d); } catch (x) {} }
  var SCREENS = [['home', 'الرئيسية'], ['orders', 'الطلبات'], ['jobs', 'الصيانة'], ['people', 'المستخدمين'], ['messages', 'الرسائل'], ['smart', 'التنبيهات'], ['weekly', 'التقرير الأسبوعي'], ['clients', 'ملفات العملاء'], ['money', 'المصروفات'], ['accountant', 'تقرير المحاسب'], ['cash', 'الخزنة'], ['discounts', 'الخصومات'], ['debts', 'أعمار الديون'], ['subs', 'الاشتراكات'], ['waitlist', 'قائمة الانتظار'], ['loyalty', 'نقاط الولاء'], ['team', 'حضور الفريق'], ['leaves', 'الإجازات'], ['shift', 'تسليم الوردية'], ['suppliers', 'الموردين'], ['purchases', 'أوامر الشراء'], ['branches', 'الفروع'], ['packages', 'الباقات'], ['export', 'التصدير'], ['activity', 'سجل النشاط'], ['insights', 'أفضل العملاء'], ['settings', 'الإعدادات'], ['stock', 'المخزون']];

  /* ---------- per-user permissions ---------- */
  function permsScreen() {
    var u = userOf(ui.permUser) || staff()[0];
    var h = '<div class="page-head"><div><h1 class="page-title">صلاحيات مخصصة</h1><div class="page-sub">شاشة بشاشة لكل مستخدم</div></div></div>';
    var sopts = staff().map(function (x) { return '<option value="' + e(x.id) + '"' + (u && x.id === u.id ? ' selected' : '') + '>' + e(x.name) + ' (' + e(x.role) + ')</option>'; }).join('');
    h += '<div class="card"><form data-form="aq-perm-user"><div class="field"><label for="aq-pu">المستخدم</label><select class="select" id="aq-pu" name="userId">' + (sopts || '<option value="">مفيش موظفين</option>') + '</select></div><button class="btn btn-block" type="submit">اختار</button></form></div>';
    if (!u) return h + '<div class="empty"><h4>مفيش موظفين</h4><p>ضيف موظف من المستخدمين الأول.</p></div>';
    var deny = u.screenDeny || [];
    h += '<div class="sec-title">شاشات ' + e(u.name) + '</div><div class="card"><form data-form="aq-perms"><input type="hidden" name="userId" value="' + e(u.id) + '">';
    SCREENS.forEach(function (s) {
      var open = deny.indexOf(s[0]) < 0;
      h += '<div class="field"><label for="aq-pm-' + s[0] + '">' + e(s[1]) + '</label><select class="select" id="aq-pm-' + s[0] + '" name="s_' + s[0] + '"><option value="1"' + (open ? ' selected' : '') + '>مفتوحة</option><option value="0"' + (!open ? ' selected' : '') + '>مقفولة</option></select></div>';
    });
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ الصلاحيات</button></form>';
    h += '<div class="hint" style="margin-top:8px">القفل هنا بيخفي الشاشة عن المستخدم ده بس، والباقي بيفضل شغال. الإدارة تقدر تفتح أي شاشة.</div></div>';
    return h;
  }

  /* ---------- campaigns ---------- */
  function campCfg() { state.settings = state.settings || {}; if (!state.settings.campaign) state.settings.campaign = { days: 90, text: 'أهلاً {name}، وحشتنا! عندنا عروض على الشمعات والصيانة. تحب نحجزلك؟ أكوا جلوبال' }; return state.settings.campaign; }
  function lastOrderOf(uid) { var os = orders().filter(function (o) { return o.clientId === uid; }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }); return os[0] || null; }
  function segment(seg) {
    var c = campCfg();
    var list = clients();
    if (seg === 'old') {
      var cut = Date.now() - Number(c.days || 90) * 86400000;
      list = list.filter(function (u) { var o = lastOrderOf(u.id); return !o || Number(o.createdAt || 0) < cut; });
    } else if (seg === 'unpaid') {
      var debtors = {};
      orders().forEach(function (o) { if (!o.paidAt && o.status !== 'canceled') debtors[o.clientId] = 1; });
      list = list.filter(function (u) { return debtors[u.id]; });
    } else if (seg === 'all') {
      list = list;
    }
    return list;
  }
  function campScreen() {
    var c = campCfg();
    var seg = ui.campSeg || 'old';
    var list = segment(seg);
    var sent = (state.campaignLog || []);
    var h = '<div class="page-head"><div><h1 class="page-title">حملات واتساب</h1><div class="page-sub">شريحة عملاء ورسالة واحدة تبعتها واحدة واحدة</div></div></div>';
    h += '<div class="seg" style="margin-bottom:12px">' +
      '<button data-act="aq-camp-seg" data-seg="old" aria-pressed="' + (seg === 'old') + '">من غير شراء من ' + e(num(c.days)) + ' يوم</button>' +
      '<button data-act="aq-camp-seg" data-seg="unpaid" aria-pressed="' + (seg === 'unpaid') + '">عليهم فلوس</button>' +
      '<button data-act="aq-camp-seg" data-seg="all" aria-pressed="' + (seg === 'all') + '">كل العملاء</button></div>';
    h += '<div class="card"><form data-form="aq-camp">';
    h += '<div class="field"><label for="aq-c-days">عدد أيام الشريحة</label><input class="input" id="aq-c-days" name="days" inputmode="numeric" value="' + e(c.days) + '"></div>';
    h += '<div class="field"><label for="aq-c-text">الرسالة</label><textarea class="input" id="aq-c-text" name="text" rows="3">' + e(c.text) + '</textarea></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ الإعدادات</button></form>';
    h += '<div class="hint" style="margin-top:8px">استخدم {name} لاسم العميل. الإرسال بضغطة لكل عميل عشان واتساب مايعتبرهاش سبام.</div></div>';
    h += '<div class="sec-title">العملاء في الشريحة (' + num(list.length) + ')</div>';
    if (!list.length) h += '<div class="empty"><h4>مفيش عملاء في الشريحة دي</h4><p>جرّب شريحة تانية أو غيّر عدد الأيام.</p></div>';
    else h += '<div class="list">' + list.slice(0, 40).map(function (u) {
      var o = lastOrderOf(u.id);
      var txt = String(c.text || '').replace(/\{name\}/g, u.name || 'عميل');
      var done = (sent || []).some(function (x) { return x.userId === u.id && x.text === txt; });
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(u.name) + '</div><div class="row-sub">' + (o ? 'آخر طلب ' + e(fmtDate(o.createdAt)) : 'ما اشتراش قبل كده') + '</div></div><div class="row-end">' +
        (done ? '<span class="pill ok">اتبعتت</span>' : '<a class="btn xs" style="text-decoration:none" target="_blank" data-act="aq-camp-send" data-id="' + e(u.id) + '" href="' + e(waLink(u.phone, txt)) + '">إرسال</a>') +
        '</div></div>';
    }).join('') + '</div>';
    if (sent.length) {
      h += '<div class="sec-title">آخر الإرسالات</div><div class="card">' + sent.slice(0, 10).map(function (x) {
        var u = userOf(x.userId) || {};
        return '<div class="kv"><span class="k">' + e(u.name || '') + '</span><span class="v">' + e(fmtDate(x.at)) + '</span></div>';
      }).join('') + '</div>';
    }
    return h;
  }

  /* ---------- coupons with limits ---------- */
  function coupons() { state.settings = state.settings || {}; if (!Array.isArray(state.settings.coupons)) state.settings.coupons = []; return state.settings.coupons; }
  function usesOf(code) { return orders().filter(function (o) { return String(o.coupon || '').toUpperCase() === String(code || '').toUpperCase(); }).length; }
  function coupScreen() {
    var list = coupons();
    var h = '<div class="page-head"><div><h1 class="page-title">الكوبونات</h1><div class="page-sub">كود، نسبة أو مبلغ، حد استخدام وتواريخ</div></div></div>';
    h += '<div class="sec-title">الكوبونات الحالية</div>';
    if (!list.length) h += '<div class="empty"><h4>مفيش كوبونات</h4><p>ضيف كوبون من الفورم تحت.</p></div>';
    else h += '<div class="list">' + list.map(function (c) {
      var used = usesOf(c.code);
      var lim = Number(c.maxUses || 0);
      var state2 = (c.active === false ? 'موقوف' : 'شغال') + (c.startsAt ? ' · من ' + e(c.startsAt) : '') + (c.expires ? ' · لـ ' + e(c.expires) : '');
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(c.code) + ' · ' + (c.type === 'fixed' ? e(num(c.value)) + ' ج.م' : e(num(c.value)) + '%') + '</div><div class="row-sub">' + e(state2) + ' · استخدم ' + num(used) + (lim ? ' من ' + num(lim) : '') + '</div></div><div class="row-end"><button class="btn xs" data-act="aq-coup-del" data-code="' + e(c.code) + '">إيقاف</button></div></div>';
    }).join('') + '</div>';
    h += '<div class="sec-title">كوبون جديد</div><div class="card"><form data-form="aq-coup">';
    h += '<div class="field"><label for="aq-c-code">الكود</label><input class="input" id="aq-c-code" name="code" dir="ltr" placeholder="WELCOME10"></div>';
    h += '<div class="field"><label for="aq-c-type">النوع</label><select class="select" id="aq-c-type" name="type"><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت</option></select></div>';
    h += '<div class="field"><label for="aq-c-val">القيمة</label><input class="input" id="aq-c-val" name="value" inputmode="decimal" value="10"></div>';
    h += '<div class="field"><label for="aq-c-min">أقل قيمة للطلب</label><input class="input" id="aq-c-min" name="min" inputmode="decimal" value="0"></div>';
    h += '<div class="field"><label for="aq-c-uses">حد الاستخدام (0 = مفتوح)</label><input class="input" id="aq-c-uses" name="maxUses" inputmode="numeric" value="0"></div>';
    h += '<div class="field"><label for="aq-c-start">يبدأ من</label><input class="input" id="aq-c-start" name="startsAt" type="date"></div>';
    h += '<div class="field"><label for="aq-c-end">ينتهي في</label><input class="input" id="aq-c-end" name="expires" type="date"></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ الكوبون</button></form></div>';
    return h;
  }
  function hookCouponLimits() {
    if (!window.__aquaCoupon || !window.__aquaCoupon.forOrder || window.__aquaCoupon.forOrder.__pro16) return;
    var prev = window.__aquaCoupon.forOrder;
    var w = function (uid, subtotal) {
      var res = prev.apply(this, arguments);
      try {
        if (!res) return res;
        var code = String(res.code || '').toUpperCase();
        var c = coupons().filter(function (x) { return String(x.code || '').toUpperCase() === code; })[0];
        if (!c) return res;
        var now = Date.now();
        if (c.startsAt && now < new Date(c.startsAt + 'T00:00:00').getTime()) return null;
        var lim = Number(c.maxUses || 0);
        if (lim > 0 && usesOf(code) >= lim) return null;
        return res;
      } catch (x) { return res; }
    };
    w.__pro16 = true;
    window.__aquaCoupon.forOrder = w;
  }
  hookCouponLimits();
  setInterval(hookCouponLimits, 1300);

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-pro16-more')) return;
    var host = document.getElementById('aq-pro15-more') || document.getElementById('aq-pro14-more') || document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro16-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go16" data-tab="perms"><div class="row-main"><div class="row-title">صلاحيات مخصصة</div><div class="row-sub">شاشة بشاشة لكل مستخدم</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go16" data-tab="campaigns"><div class="row-main"><div class="row-title">حملات واتساب</div><div class="row-sub">شريحة عملاء ورسالة جاهزة</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go16" data-tab="coupons"><div class="row-main"><div class="row-title">الكوبونات</div><div class="row-sub">حدود استخدام وتواريخ</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-perm-user') {
      ev.preventDefault(); ev.stopPropagation();
      ui.permUser = (f.querySelector('[name="userId"]') || {}).value;
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-perms') {
      ev.preventDefault(); ev.stopPropagation();
      var uid = (f.querySelector('[name="userId"]') || {}).value;
      var u = userOf(uid);
      if (!u) { bad('اختار مستخدم'); return; }
      var deny = [];
      SCREENS.forEach(function (s) {
        var el = f.querySelector('[name="s_' + s[0] + '"]');
        if (el && el.value === '0') deny.push(s[0]);
      });
      u.screenDeny = deny;
      log('تعديل صلاحيات', u.name + ' · ' + deny.length + ' شاشة مقفولة');
      save(); ok('اتحفظت الصلاحيات');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-camp') {
      ev.preventDefault(); ev.stopPropagation();
      var c = campCfg();
      c.days = Math.max(1, Number((f.querySelector('[name="days"]') || {}).value || 90));
      var tx = ((f.querySelector('[name="text"]') || {}).value || '').trim();
      if (tx) c.text = tx;
      save(); ok('اتحفظت إعدادات الحملة');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-coup') {
      ev.preventDefault(); ev.stopPropagation();
      var code = ((f.querySelector('[name="code"]') || {}).value || '').trim().toUpperCase();
      var type = (f.querySelector('[name="type"]') || {}).value || 'percent';
      var val = Number((f.querySelector('[name="value"]') || {}).value || 0);
      var min = Number((f.querySelector('[name="min"]') || {}).value || 0);
      var uses = Number((f.querySelector('[name="maxUses"]') || {}).value || 0);
      var st = (f.querySelector('[name="startsAt"]') || {}).value || '';
      var ex = (f.querySelector('[name="expires"]') || {}).value || '';
      if (!code) { bad('اكتب كود'); return; }
      if (!(val > 0)) { bad('اكتب قيمة صحيحة'); return; }
      if (coupons().some(function (x) { return String(x.code || '').toUpperCase() === code; })) { bad('الكود موجود بالفعل'); return; }
      coupons().push({ code: code, type: type, value: val, min: min, maxUses: uses, startsAt: st, expires: ex, active: true });
      log('إضافة كوبون', code + ' · ' + val);
      save(); ok('اتحفظ الكوبون');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go16') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
    if (act === 'aq-camp-seg') { ev.preventDefault(); ev.stopPropagation(); ui.campSeg = t.getAttribute('data-seg'); render(); return; }
    if (act === 'aq-camp-send') {
      var u = userOf(t.getAttribute('data-id'));
      if (!u) return;
      if (!Array.isArray(state.campaignLog)) state.campaignLog = [];
      state.campaignLog.unshift({ at: Date.now(), userId: u.id, text: campCfg().text, by: me().id });
      log('حملة واتساب', u.name || '');
      save();
      setTimeout(function () { try { render(); } catch (x) {} }, 400);
      return;
    }
    if (act === 'aq-coup-del') {
      ev.preventDefault(); ev.stopPropagation();
      var code2 = t.getAttribute('data-code');
      var c2 = coupons().filter(function (x) { return String(x.code) === String(code2); })[0];
      if (!c2) return;
      c2.active = c2.active === false;
      log('تغيير حالة كوبون', code2 + (c2.active ? ' · شغال' : ' · موقوف'));
      save(); render(); return;
    }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro16) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'perms') return permsScreen();
        if (ui.tab === 'campaigns') return campScreen();
        if (ui.tab === 'coupons') return coupScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro16 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro16 = { coupons: coupons, usesOf: usesOf, segment: segment, campCfg: campCfg };
})();
