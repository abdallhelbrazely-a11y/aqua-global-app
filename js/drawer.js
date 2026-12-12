/* Aqua Global - customer shell: drawer, top header, secondary nav, hero, footer */
(function () {
  'use strict';

  function phone() {
    var s = (state && state.settings) || {};
    var p = String(s.phone || '').trim();
    if (!p || p === '01000000001') return '+201212196436';
    return p;
  }
  function shopName() { return ((state && state.settings && state.settings.shopName) || 'أكوا جلوبال'); }

  /* ---------- drawer ---------- */
  function rowsFor(u) {
    var role = (u && u.role) || 'client';
    var signed = !!(u && !u.guest);
    if (role === 'admin') {
      return [
        { act: 'drawer-go', tab: 'home', icon: 'home', label: 'الرئيسية' },
        { act: 'drawer-go', tab: 'orders', icon: 'box', label: 'الطلبات' },
        { act: 'drawer-go', tab: 'jobs', icon: 'wrench', label: 'الصيانة' },
        { act: 'drawer-go', tab: 'people', icon: 'users', label: 'المستخدمين' },
        { act: 'drawer-go', tab: 'messages', icon: 'chat', label: 'الرسائل' },
        { act: 'drawer-go', tab: 'more', icon: 'grid', label: 'المزيد' },
        { act: 'drawer-go', tab: 'pricing', icon: 'receipt', label: 'الأسعار والفواتير' },
        { act: 'drawer-go', tab: 'notifs', icon: 'bell', label: 'الإشعارات' },
        { act: 'drawer-go', tab: 'settings', icon: 'gear', label: 'الإعدادات' }
      ];
    }
    if (role === 'technician') {
      return [
        { act: 'drawer-go', tab: 'home', icon: 'home', label: 'الرئيسية' },
        { act: 'drawer-go', tab: 'jobs', icon: 'wrench', label: 'مهامي' },
        { act: 'drawer-go', tab: 'orders', icon: 'box', label: 'الطلبات' },
        { act: 'drawer-go', tab: 'messages', icon: 'chat', label: 'الرسائل' },
        { act: 'drawer-go', tab: 'more', icon: 'grid', label: 'المزيد' }
      ];
    }
    return [
      { act: 'drawer-go', tab: 'store', icon: 'store', label: 'المتجر والباقات' },
      { act: 'drawer-go', tab: 'orders', icon: 'box', label: 'طلباتي' },
      { act: 'drawer-go', tab: 'jobs', icon: 'wrench', label: 'الصيانة' },
      { act: 'drawer-go', tab: 'messages', icon: 'chat', label: 'الرسائل' },
      { act: 'drawer-go', tab: 'savings', icon: 'chart', label: 'حاسبة توفير المياه' },
      { act: 'drawer-go', tab: 'faults', icon: 'wrench', label: 'مساعد تشخيص الأعطال' },
      { act: signed ? 'drawer-account' : 'drawer-login', icon: 'user', label: signed ? ('حسابي — ' + esc(u.name)) : 'تسجيل الدخول / إنشاء حساب' },
      { act: 'drawer-go', tab: 'qrscan', icon: 'qr', label: 'مسح QR فلتر أو شمعة' },
      { act: 'drawer-go', tab: 'about', icon: 'drop', label: 'عن الشركة' },
      { act: 'drawer-go', tab: 'contact', icon: 'phone', label: 'تواصل معنا' }
    ];
  }

  function drawerHTML() {
    var u = me();
    var rows = rowsFor(u);
    return '<div id="aq-drawer" class="aq-drawer" role="dialog" aria-modal="true" aria-label="القائمة">' +
      '<div class="aq-drawer-panel">' +
        '<div class="aq-drawer-head"><div class="aq-drawer-logo">' + icon('drop', 22) + '</div>' +
          '<div><div class="aq-drawer-name">' + esc(shopName()) + '</div><div class="aq-drawer-sub">AQUA GLOBAL</div></div>' +
          '<button class="aq-drawer-close" data-act="drawer-close" aria-label="إغلاق">' + icon('x', 20) + '</button></div>' +
        '<div class="aq-drawer-list">' + rows.map(function (r) {
          return '<button class="aq-drawer-row" data-act="' + r.act + '"' + (r.tab ? ' data-tab="' + r.tab + '"' : '') + '>' +
            '<span class="aq-drawer-ic">' + icon(r.icon, 19) + '</span>' +
            '<span class="aq-drawer-lbl">' + r.label + '</span>' +
            '<span class="aq-drawer-chev">' + icon('chev', 15) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="aq-drawer-foot">' + icon('phone', 15) + ' <a href="tel:' + esc(phone()) + '" dir="ltr">' + esc(phone()) + '</a></div>' +
      '</div></div>';
  }

  function openDrawer() {
    closeDrawer();
    var host = document.createElement('div');
    host.innerHTML = drawerHTML();
    document.body.appendChild(host.firstChild);
    var d = document.getElementById('aq-drawer');
    if (d) d.addEventListener('click', function (e) { if (e.target === d) closeDrawer(); });
  }
  function closeDrawer() {
    var d = document.getElementById('aq-drawer');
    if (d && d.parentNode) d.parentNode.removeChild(d);
  }

  /* ---------- header ---------- */
  function headerHTML(u) {
    var role = (u && u.role) || 'client';
    var n = (typeof cartCount === 'function') ? cartCount() : 0;
    var un = (typeof unreadNotifs === 'function') ? unreadNotifs() : 0;
    var sub = subNavHTML(u);
    return '<div class="aq-strip"><span>' + icon('phone', 12) + ' <a href="tel:' + esc(phone()) + '" dir="ltr">' + esc(phone()) + '</a></span>' +
      '<span>' + icon('pin', 12) + ' التركيب والصيانة في القاهرة والجيزة</span></div>' +
      '<div class="aq-top">' +
      '<button class="aq-burger" data-act="drawer-open" aria-label="القائمة">' + icon('grid', 20) + '</button>' +
      '<button class="aq-brand" data-act="drawer-go" data-tab="' + (role === 'client' ? 'store' : 'home') + '">' +
        '<span class="aq-logo">' + icon('drop', 19) + '</span>' +
        '<span class="aq-brand-txt"><b>' + esc(shopName()) + '</b><i>AQUA GLOBAL</i></span>' +
      '</button>' +
      '<div class="aq-top-actions">' +
        (role === 'client' ? '<button class="aq-cart" data-act="open-cart" aria-label="السلة">' + icon('cart', 17) +
          '<span class="aq-cart-n">' + nfmt(n) + '</span><span class="aq-cart-l">السلة</span></button>' : '') +
        '<button class="aq-ic" data-act="notifs" aria-label="الإشعارات">' + icon('bell', 19) +
          (un ? '<span class="aq-dot">' + (un > 9 ? '9+' : un) + '</span>' : '') + '</button>' +
        '<button class="aq-ic" data-act="drawer-account" aria-label="حسابي">' + icon('user', 19) + '</button>' +
      '</div></div>' + sub;
  }

  var SUBS = [
    { id: 'store', label: 'المتجر', icon: 'store' },
    { id: 'savings', label: 'التوفير', icon: 'chart' },
    { id: 'faults', label: 'الأعطال', icon: 'wrench' },
    { id: 'device', label: 'سجل الجهاز', icon: 'qr' }
  ];

  function tabsForRole(u) {
    var role = (u && u.role) || 'client';
    if (role === 'admin') return [
      { id: 'home', label: 'الرئيسية', icon: 'home' },
      { id: 'orders', label: 'الطلبات', icon: 'box' },
      { id: 'jobs', label: 'الصيانة', icon: 'wrench' },
      { id: 'people', label: 'المستخدمين', icon: 'users' },
      { id: 'more', label: 'المزيد', icon: 'grid' }
    ];
    if (role === 'technician') return [
      { id: 'home', label: 'الرئيسية', icon: 'home' },
      { id: 'jobs', label: 'مهامي', icon: 'wrench' },
      { id: 'orders', label: 'الطلبات', icon: 'box' },
      { id: 'messages', label: 'الرسائل', icon: 'chat' }
    ];
    return [
      { id: 'store', label: 'المتجر', icon: 'store' },
      { id: 'savings', label: 'التوفير', icon: 'chart' },
      { id: 'faults', label: 'الأعطال', icon: 'wrench' },
      { id: 'device', label: 'سجل الجهاز', icon: 'qr' }
    ];
  }

  function subNavHTML(u) {
    var list = tabsForRole(u);
    return '<div class="aq-sub">' + list.map(function (s) {
      var on = (ui.tab === s.id);
      return '<button class="aq-sub-btn' + (on ? ' on' : '') + '" data-act="drawer-go" data-tab="' + s.id + '">' +
        icon(s.icon, 16) + '<span>' + s.label + '</span></button>';
    }).join('') + '</div>';
  }

  function heroCfg() {
    var h = (state && state.settings && state.settings.hero) || {};
    return {
      headline: h.headline || 'فلترة المياه، من التركيب للصيانة.',
      sub: h.sub || 'اختار الفلتر المناسب لبيتك، واحجز التركيب وتابع مواعيد تغيير الشمعات من مكان واحد.',
      b1: h.b1 || 'تصفح المنتجات',
      b2: h.b2 || 'باقات الصيانة',
      image: h.image || ''
    };
  }

  function heroHTML() {
    var c = heroCfg();
    return '<div class="aq-hero">' +
      '<h1>' + esc(c.headline) + '</h1>' +
      '<p>' + esc(c.sub) + '</p>' +
      '<div class="aq-hero-btns">' +
        '<button class="aq-hero-main" data-act="drawer-go" data-tab="store">' + icon('cart', 16) + ' ' + esc(c.b1) + '</button>' +
        '<button class="aq-hero-link" data-act="drawer-go" data-tab="faults">' + esc(c.b2) + '</button>' +
      '</div>' +
      (c.image
        ? '<div class="aq-hero-art" style="padding:0;overflow:hidden"><img src="' + c.image + '" alt="" style="width:100%;height:100%;object-fit:cover;display:block"></div>'
        : '<div class="aq-hero-art">' + icon('drop', 74) + '</div>') +
    '</div>';
  }

  function footerHTML() {
    return '<div class="aq-footer">' +
      '<div class="aq-f-title">' + esc(shopName()) + '</div>' +
      '<p class="aq-f-about">مياه نقية.. حياة صحية. بيع، صيانة، فك وتركيب جميع أنواع الفلاتر ومحطات تحلية المياه في القاهرة والجيزة.</p>' +
      '<div class="aq-f-cols">' +
        '<div><div class="aq-f-h">روابط هامة</div>' +
          '<button data-act="drawer-go" data-tab="store">متجر الفلاتر والباقات</button>' +
          '<button data-act="drawer-go" data-tab="savings">حاسبة توفير المياه</button>' +
          '<button data-act="drawer-go" data-tab="faults">تشخيص أعطال الفلتر</button>' +
          '<button data-act="drawer-go" data-tab="device">سجل العميل والفني</button></div>' +
        '<div><div class="aq-f-h">تواصل معنا</div>' +
          '<a href="tel:' + esc(phone()) + '" dir="ltr">' + icon('phone', 14) + ' ' + esc(phone()) + '</a></div>' +
      '</div>' +
      '<div class="aq-f-copy">جميع الحقوق محفوظة © 2026 - ' + esc(shopName()) + ' للمياه</div>' +
    '</div>';
  }

  /* ---------- screens ---------- */
  function savingsScreen() {
    return '<div class="page-head"><div><h1 class="page-title">حاسبة توفير المياه</h1><div class="page-sub">قارن فلتر أكوا جلوبال بمياه الشرب المعبأة</div></div></div>' +
      '<form data-form="savings-run" novalidate>' +
        '<div class="field"><label for="sv-bottles">كام زجاجة مياه بتشربوا في الأسبوع؟</label><input class="input" id="sv-bottles" name="bottles" inputmode="numeric" placeholder="20"></div>' +
        '<div class="field"><label for="sv-price">سعر الزجاجة (ج.م)</label><input class="input" id="sv-price" name="price" inputmode="decimal" value="5"></div>' +
        '<div class="field"><label for="sv-filter">سعر الفلتر اللي بتفكر فيه (ج.م)</label><input class="input" id="sv-filter" name="filter" inputmode="decimal" value="2450"></div>' +
        '<button class="btn block" type="submit">احسب التوفير</button>' +
      '</form><div id="sv-out" class="card flat" style="padding:14px;margin-top:12px">النتيجة هتظهر هنا.</div>';
  }

  var FAULTS = [
    { k: 'طعم أو ريحة غريبة', c: 'الشمعات خلصانة أو الفلتر محتاج غسيل. غيّر الشمعات واشطف الخزان.' },
    { k: 'المياه بتخرج بطيئة', c: 'ضغط المياه ضعيف أو الغشاء مسدود. جرّب تنضيف الغشاء، ولو فضلت بطيئة محتاج غشاء جديد.' },
    { k: 'تسريب من تحت الفلتر', c: 'وصلة مرتخية أو جلدة تالفة. اقفل المحبس وجفف المكان، ولو رجع التسريب اطلب زيارة.' },
    { k: 'الفلتر مش بيبرد', c: 'مشكلة في الكمبروسور أو الترموستات، محتاج فحص فني.' },
    { k: 'لمبة التنبيه شغالة', c: 'دي إشارة تغيير الشمعات. اطلب طقم شمعات أو زيارة صيانة.' },
    { k: 'صوت عالي أو رجّة', c: 'الفلتر مش متثبت كويس أو الكمبروسور محتاج تثبيت.' }
  ];

  function faultsScreen() {
    return '<div class="page-head"><div><h1 class="page-title">مساعد تشخيص الأعطال</h1><div class="page-sub">اختار المشكلة اللي عندك وهنقولك السبب والخطوة الجاية</div></div></div>' +
      '<div class="list">' + FAULTS.map(function (f, i) {
        return '<button class="row" data-act="fault-pick" data-i="' + i + '"><div class="thumb ok">' + icon('wrench', 18) + '</div>' +
          '<div class="row-main"><div class="row-title">' + esc(f.k) + '</div></div>' +
          '<div class="row-end"><span class="chev">' + icon('chev', 15) + '</span></div></button>';
      }).join('') + '</div><div id="fault-out"></div>';
  }

  function deviceScreen(u) {
    var jobs = (typeof visibleJobs === 'function' ? visibleJobs() : (state.jobs || []));
    var h = '<div class="page-head"><div><h1 class="page-title">سجل الجهاز</h1><div class="page-sub">زيارات الصيانة والمواعيد القادمة</div></div></div>';
    if (!jobs.length) return h + '<div class="card flat" style="padding:16px">مفيش زيارات مسجلة لسه. اطلب صيانة وهنوصل في الميعاد.</div>' +
      '<button class="btn block" style="margin-top:12px" data-act="new-job">طلب صيانة</button>';
    h += '<div class="list">' + jobs.slice(0, 12).map(function (j) {
      return '<button class="row" data-act="open-job" data-id="' + esc(j.id) + '"><div class="thumb ok">' + icon('wrench', 18) + '</div>' +
        '<div class="row-main"><div class="row-title">' + esc(j.type) + ' · زيارة رقم ' + esc(j.code) + '</div>' +
        '<div class="row-sub">' + (typeof fmtDateStr === 'function' ? fmtDateStr(j.date) : '') + ' · ' + esc(j.slot || '') + '</div></div>' +
        '<div class="row-end"><span class="chev">' + icon('chev', 15) + '</span></div></button>';
    }).join('') + '</div>';
    return h;
  }

  function aboutScreen() {
    return '<div class="page-head"><div><h1 class="page-title">عن الشركة</h1><div class="page-sub">' + esc(shopName()) + '</div></div></div>' +
      '<div class="card" style="padding:16px;line-height:1.9">مياه نقية.. حياة صحية. بيع، صيانة، فك وتركيب جميع أنواع فلاتر المياه ومحطات التحلية في القاهرة والجيزة. بنوفر فلتر 5 و7 مراحل، شمعات، كولرات، وخدمة تركيب وصيانة بضمان على كل مرحلة.</div>';
  }

  function contactScreen() {
    return '<div class="page-head"><div><h1 class="page-title">تواصل معنا</h1><div class="page-sub">احنا في خدمتك</div></div></div>' +
      '<div class="list"><a class="row" href="tel:' + esc(phone()) + '"><div class="thumb ok">' + icon('phone', 18) + '</div>' +
        '<div class="row-main"><div class="row-title">اتصل بينا</div><div class="row-sub" dir="ltr">' + esc(phone()) + '</div></div></a>' +
      '<button class="row" data-act="new-job"><div class="thumb ok">' + icon('wrench', 18) + '</div>' +
        '<div class="row-main"><div class="row-title">اطلب صيانة</div><div class="row-sub">هنكلمك لتأكيد الميعاد</div></div></button></div>';
  }

  function qrScreen() {
    return '<div class="page-head"><div><h1 class="page-title">مسح QR فلتر أو شمعة</h1><div class="page-sub">اكتب كود الجهاز أو رقم الشمعة اللي على الاستيكر</div></div></div>' +
      '<form data-form="qr-lookup" novalidate><div class="field"><label for="qr-code">الكود</label>' +
      '<input class="input" id="qr-code" name="code" dir="ltr" placeholder="AQ-F5-0001"></div>' +
      '<button class="btn block" type="submit">بحث</button></form><div id="qr-out"></div>';
  }

  function shellScreens() { return ['savings', 'faults', 'device', 'about', 'contact', 'qrscan']; }

  function install() {
    var prevScreen = window.screen;
    window.screen = function (u) {
      var t = ui.tab;
      try {
        if (t === 'savings') return savingsScreen();
        if (t === 'faults') return faultsScreen();
        if (t === 'device') return deviceScreen(u);
        if (t === 'about') return aboutScreen();
        if (t === 'contact') return contactScreen();
        if (t === 'qrscan') return qrScreen();
      } catch (e) {}
      return prevScreen.apply(this, arguments);
    };

    var prevHeader = window.header;
    window.header = function (u) {
      try { if (u) return headerHTML(u); } catch (e) {}
      return prevHeader.apply(this, arguments);
    };

    var prevStore = window.storeScreen;
    window.storeScreen = function (u) {
      var body = prevStore.apply(this, arguments);
      try {
        if (!u || u.role !== 'client') return body;
        return heroHTML() + body + footerHTML();
      } catch (e) { return body; }
    };

    actions['drawer-open'] = function () { openDrawer(); };
    actions['drawer-close'] = function () { closeDrawer(); };
    actions['drawer-go'] = function (el) { closeDrawer(); ui.tab = el.dataset.tab || 'store'; ui.threadId = null; render({ animate: true }); };
    actions['drawer-account'] = function () {
      closeDrawer();
      var u = me();
      if (u && !u.guest) { ui.profileId = u.id; ui.tab = 'profile'; render({ animate: true }); }
      else if (window.__aquaGuestUI) window.__aquaGuestUI.open('login');
    };
    actions['drawer-login'] = function () { closeDrawer(); if (window.__aquaGuestUI) window.__aquaGuestUI.open('login'); };
    actions['fault-pick'] = function (el) {
      var f = FAULTS[Number(el.dataset.i)];
      var out = document.getElementById('fault-out');
      if (!out || !f) return;
      out.innerHTML = '<div class="card" style="padding:16px;margin-top:12px"><div style="font-weight:900;margin-bottom:6px">' + esc(f.k) + '</div><div style="line-height:1.8">' + esc(f.c) + '</div>' +
        '<button class="btn block" style="margin-top:12px" data-act="new-job">اطلب زيارة صيانة</button></div>';
    };

    forms['savings-run'] = function (f) {
      var v = formValues(f);
      var bottles = Number(v.bottles), price = Number(v.price), filter = Number(v.filter);
      var out = document.getElementById('sv-out');
      if (!out) return;
      if (!isFinite(bottles) || bottles <= 0 || !isFinite(price) || price <= 0) { out.textContent = 'اكتب عدد الزجاجات وسعرها.'; return; }
      var yearly = bottles * 52 * price;
      var save = yearly - (isFinite(filter) ? filter : 0);
      out.innerHTML = '<div class="kv"><span class="k">تكلفة المياه المعبأة في السنة</span><span class="v">' + money(Math.round(yearly)) + '</span></div>' +
        '<div class="kv"><span class="k">سعر الفلتر مرة واحدة</span><span class="v">' + money(Math.round(filter || 0)) + '</span></div>' +
        '<div class="total-row"><span>توفير السنة الأولى</span><span>' + money(Math.round(save)) + '</span></div>' +
        '<p class="hint">ده توفير تقديري على أساس ' + nfmt(bottles) + ' زجاجة في الأسبوع بسعر ' + money(price) + '.</p>';
    };

    forms['qr-lookup'] = function (f) {
      var v = formValues(f);
      var code = String(v.code || '').trim().toUpperCase();
      var out = document.getElementById('qr-out');
      if (!out) return;
      if (!code) { out.textContent = 'اكتب الكود الأول.'; return; }
      var p = (state.products || []).filter(function (x) { return String(x.sku || '').toUpperCase() === code; })[0];
      if (!p) { out.innerHTML = '<div class="card flat" style="padding:14px;margin-top:12px">مفيش منتج بالكود ده. راجع الاستيكر أو كلمنا.</div>'; return; }
      out.innerHTML = '<div class="card" style="padding:16px;margin-top:12px"><div style="font-weight:900;font-size:15px">' + esc(p.name) + '</div>' +
        '<div class="kv"><span class="k">الكود</span><span class="v" dir="ltr">' + esc(p.sku || '—') + '</span></div>' +
        '<div class="kv"><span class="k">السعر</span><span class="v">' + money(p.price) + '</span></div>' +
        '<div class="kv"><span class="k">المتاح</span><span class="v">' + nfmt(p.stock) + '</span></div>' +
        '<button class="btn block" style="margin-top:10px" data-act="new-job">اطلب صيانة لهذا الجهاز</button></div>';
    };

    document.addEventListener('click', function (e) {
      var d = document.getElementById('aq-drawer');
      if (d && e.target === d) closeDrawer();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
