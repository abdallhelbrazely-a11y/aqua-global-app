/* js/pro28.js - suppliers directory, water saving calculator, global search */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(Math.round(n || 0)); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }
  function uid2(pre) { return pre + Date.now().toString(36) + Math.floor(Math.random() * 900 + 100).toString(36); }

  function suppliers() {
    state.settings = state.settings || {};
    if (!Array.isArray(state.settings.suppliers)) state.settings.suppliers = [];
    return state.settings.suppliers;
  }
  function supplierScreen() {
    var list = suppliers();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>الموردين</h3><div class="hint">أرقام الموردين وأصنافهم في مكان واحد. تقدر تحط مورد كرقم لطلب الشراء بضغطة.</div>'
      + '<div style="margin-top:8px"><label class="hint">اسم المورد</label><br><input id="aq28-sn" placeholder="مثال: مورد الفلاتر" style="width:100%;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:8px"><label class="hint">تليفون المورد</label><br><input id="aq28-sp" inputmode="tel" placeholder="01xxxxxxxxx" style="width:100%;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:8px"><label class="hint">بيورد إيه</label><br><input id="aq28-si" placeholder="فلاتر، شمعات، كولرات" style="width:100%;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:10px"><button class="b2" data-act="aq28-sup-add">ضيف المورد</button></div></div>';
    h += '<div class="c2"><h3>الموردين المسجلين (' + list.length + ')</h3>';
    if (!list.length) h += '<div class="hint">لسه مفيش موردين. ضيف أول واحد من فوق.</div>';
    list.forEach(function (s) {
      var wa = waNum(s.phone);
      h += '<div style="padding:8px 0;border-bottom:1px solid rgba(140,150,165,.14)">'
        + '<div style="display:flex;justify-content:space-between;gap:8px"><div><b>' + e(s.name) + '</b><div class="hint">' + e(s.phone || 'من غير رقم') + (s.items ? ' · ' + e(s.items) : '') + '</div></div>'
        + '<button class="b2 sm gh" data-act="aq28-sup-del" data-id="' + e(s.id) + '">مسح</button></div>'
        + '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">'
        + (wa ? '<a class="b2 sm" style="display:inline-block;text-decoration:none" href="https://wa.me/' + wa + '?text=' + encodeURIComponent('مرحباً ' + s.name + '، محتاج أعرف أسعار وأصناف متاحة.') + '" target="_blank" rel="noopener">كلّمه واتساب</a>' : '')
        + '<button class="b2 sm gh" data-act="aq28-sup-use" data-id="' + e(s.id) + '">استخدمه في طلب الشراء</button>'
        + '</div></div>';
    });
    h += '</div></div>';
    return h;
  }

  function calcCfg() {
    state.settings = state.settings || {};
    var c = state.settings.calcCfg;
    if (!c || typeof c !== 'object') c = state.settings.calcCfg = {};
    if (!(Number(c.gallon) > 0)) c.gallon = 10;
    if (!(Number(c.perWeek) > 0)) c.perWeek = 3;
    if (!(Number(c.people) > 0)) c.people = 4;
    if (!(Number(c.filterPrice) > 0)) c.filterPrice = 2450;
    return c;
  }
  function calcNums() {
    var c = calcCfg();
    var gallon = Number(c.gallon) || 10;
    var perWeek = Number(c.perWeek) || 3;
    var filterPrice = Number(c.filterPrice) || 2450;
    var month = perWeek * 4.3 * gallon;
    var year = month * 12;
    var savedYear = year - filterPrice;
    var months = month > 0 ? Math.round((filterPrice / month) * 10) / 10 : 0;
    return { gallon: gallon, perWeek: perWeek, filterPrice: filterPrice, month: month, year: year, savedYear: savedYear, months: months, people: Number(c.people) || 4 };
  }
  function calcScreen() {
    var n = calcNums();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>حاسبة توفير المياه</h3>'
      + '<div class="hint">اعرف بتصرف كام على جالونات المياه في السنة، وقد إيه الفلتر بيوفر لك.</div>'
      + '<div style="margin-top:10px"><label class="hint">سعر الجالون (ج.م)</label><br><input id="aq28-g" type="number" min="1" value="' + n.gallon + '" style="width:110px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:8px"><label class="hint">كام جالون في الأسبوع</label><br><input id="aq28-w" type="number" min="1" value="' + n.perWeek + '" style="width:110px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:8px"><label class="hint">سعر الفلتر مع التركيب (ج.م)</label><br><input id="aq28-f" type="number" min="1" value="' + n.filterPrice + '" style="width:140px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button class="b2" data-act="aq28-calc">احسب</button><button class="b2 gh" data-act="aq28-calc-save">احفظ الأرقام</button></div></div>';
    h += '<div class="c2"><h3>النتيجة</h3>'
      + '<div class="hint">بتصرف على الجالونات: <b>' + money(n.month) + '</b> في الشهر و<b>' + money(n.year) + '</b> في السنة.</div>'
      + '<div class="hint" style="margin-top:6px">الفلتر بيرجع فلوسه في حوالي <b>' + n.months + ' شهر</b>.</div>'
      + '<div class="hint" style="margin-top:6px">التوفير في أول سنة: <b>' + money(n.savedYear) + '</b> (بعد خصم تمن الفلتر).</div>'
      + '<div style="margin-top:10px;padding:10px;border-radius:12px;background:rgba(10,125,140,.10);font-size:13px">بيت من ' + n.people + ' أفراد بيشربوا مياه أنضف، ومن غير شنط جالونات كل أسبوع.</div>'
      + '<div style="margin-top:10px"><button class="b2" data-act="aq28-calc-share">انسخ النتيجة للعميل</button></div></div>';
    return h + '</div>';
  }
  function calcText() {
    var n = calcNums();
    return 'حساب توفير المياه\n'
      + 'جالون بـ' + Math.round(n.gallon) + ' ج.م، ' + Math.round(n.perWeek) + ' جالون في الأسبوع\n'
      + 'المصروف الشهري: ' + Math.round(n.month) + ' ج.م\n'
      + 'المصروف السنوي: ' + Math.round(n.year) + ' ج.م\n'
      + 'سعر الفلتر: ' + Math.round(n.filterPrice) + ' ج.م\n'
      + 'الفلتر بيرجع تمنه في ' + n.months + ' شهر\n'
      + 'التوفير في أول سنة: ' + Math.round(n.savedYear) + ' ج.م';
  }

  var SCREENS = [
    { t: 'home', n: 'الرئيسية', d: 'ملخص اليوم', i: 'home', r: 'all' },
    { t: 'store', n: 'المتجر', d: 'المنتجات والسلة', i: 'store', r: 'all' },
    { t: 'orders', n: 'الطلبات', d: 'كل الأوردرات وحالتها', i: 'box', r: 'all' },
    { t: 'jobs', n: 'الصيانة', d: 'مهام وزيارات الصيانة', i: 'wrench', r: 'all' },
    { t: 'people', n: 'المستخدمين', d: 'العملاء والفنيين', i: 'users', r: 'admin' },
    { t: 'messages', n: 'الرسائل', d: 'محادثات العملاء', i: 'chat', r: 'all' },
    { t: 'notifs', n: 'الإشعارات', d: 'مركز التنبيهات', i: 'bell', r: 'all' },
    { t: 'report', n: 'التقرير', d: 'أرقام المبيعات والأرباح', i: 'chart', r: 'admin' },
    { t: 'settings', n: 'الإعدادات', d: 'المظهر والبيانات', i: 'gear', r: 'all' },
    { t: 'more', n: 'المزيد', d: 'كل الأدوات', i: 'grid', r: 'all' },
    { t: 'cancelwhy', n: 'أسباب الإلغاء', d: 'سبب لكل أوردر وتحليل الأسباب', i: 'x', r: 'admin' },
    { t: 'reviews', n: 'آراء العملاء', d: 'نجوم وتعليقات العملاء', i: 'star', r: 'admin' },
    { t: 'track', n: 'تتبع أوردر', d: 'مراحل الطلب بكود الأوردر', i: 'box', r: 'all' },
    { t: 'monthrep', n: 'تقرير الشهر', d: 'أرباح الشهر مقارنة باللي فات', i: 'chart', r: 'admin' },
    { t: 'lowstock', n: 'المخزون الناقص', d: 'أصناف تحت الحد وطلب شراء', i: 'alert', r: 'admin' },
    { t: 'templates', n: 'قوالب واتساب', d: 'تذكير موعد وشكر وعرض', i: 'chat', r: 'admin' },
    { t: 'sharepage', n: 'لينك المتجر للعميل', d: 'لينك وQR ورسالة التأكيد', i: 'share', r: 'admin' },
    { t: 'suppliers', n: 'الموردين', d: 'أرقام وتليفونات الموردين', i: 'users', r: 'admin' },
    { t: 'watercalc', n: 'حاسبة توفير المياه', d: 'توفير الجالونات على مدار السنة', i: 'drop', r: 'all' },
    { t: 'find', n: 'بحث', d: 'ابحث في الشاشات والأوردرات والعملاء والمنتجات', i: 'search', r: 'all' }
  ];
  function allowedRows() {
    var role = meU().role || 'client';
    return SCREENS.filter(function (s) { return s.r === 'all' || role === 'admin'; });
  }
  function rowHTML(act, attrs, icon, title, sub) {
    var a = '';
    Object.keys(attrs).forEach(function (k) { a += ' data-' + k + '="' + e(attrs[k]) + '"'; });
    return '<button class="row" style="width:100%" data-act="' + act + '"' + a + '><div class="thumb">' + ico(icon, 18) + '</div>'
      + '<div class="row-main"><div class="row-title">' + e(title) + '</div><div class="row-sub">' + e(sub) + '</div></div><span class="chev">' + ico('chev', 16) + '</span></button>';
  }
  function findScreen() {
    var q = String(ui.aq28q || '').trim().toLowerCase();
    var h = '<div class="aq20"><div class="c2"><h3>بحث</h3>'
      + '<div class="hint">اكتب اسم شاشة، رقم أوردر، اسم عميل، أو صنف.</div>'
      + '<div style="margin-top:8px;display:flex;gap:6px"><input id="aq28-q" value="' + e(ui.aq28q || '') + '" placeholder="ابحث…" style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)">'
      + '<button class="b2" data-act="aq28-find">ابحث</button></div></div>';
    var scr = allowedRows().filter(function (s) {
      if (!q) return true;
      return (s.n + ' ' + s.d + ' ' + s.t).toLowerCase().indexOf(q) > -1;
    }).slice(0, q ? 14 : 40);
    h += '<div class="c2"><h3>شاشات (' + scr.length + ')</h3>';
    if (!scr.length) h += '<div class="hint">مفيش شاشة بالاسم ده.</div>';
    scr.forEach(function (s) { h += rowHTML('aq28-go', { tab: s.t }, s.i, s.n, s.d); });
    h += '</div>';
    if (q) {
      var os = (state.orders || []).filter(function (o) {
        var c = userById(o.clientId);
        return (String(o.code) + ' ' + (c ? c.name : '') + ' ' + (c ? c.phone : '')).toLowerCase().indexOf(q) > -1;
      }).slice(0, 6);
      h += '<div class="c2"><h3>أوردرات (' + os.length + ')</h3>';
      if (!os.length) h += '<div class="hint">مفيش أوردر مطابق.</div>';
      os.forEach(function (o) {
        var c = userById(o.clientId);
        h += rowHTML('open-order', { id: o.id }, 'box', 'أوردر ' + o.code, (c ? c.name : '') + ' · ' + money(o.total));
      });
      h += '</div>';
      var cs = (state.users || []).filter(function (u) { return u && u.role === 'client' && ((u.name || '') + ' ' + (u.phone || '')).toLowerCase().indexOf(q) > -1; }).slice(0, 6);
      h += '<div class="c2"><h3>عملاء (' + cs.length + ')</h3>';
      if (!cs.length) h += '<div class="hint">مفيش عميل مطابق.</div>';
      cs.forEach(function (u) { h += rowHTML('profile', { id: u.id }, 'user', u.name, u.phone || ''); });
      h += '</div>';
      var ps = (state.products || []).filter(function (p) { return p && ((p.name || '') + ' ' + (p.cat || '')).toLowerCase().indexOf(q) > -1; }).slice(0, 6);
      h += '<div class="c2"><h3>منتجات (' + ps.length + ')</h3>';
      if (!ps.length) h += '<div class="hint">مفيش صنف مطابق.</div>';
      ps.forEach(function (p) { h += rowHTML('product-info', { id: p.id }, 'filter', p.name, money(p.price) + ' · متاح ' + num(p.stock)); });
      h += '</div>';
    }
    return h + '</div>';
  }

  function navRows(u) {
    var adm = (u && u.role === 'admin');
    var h = '<div class="list" style="margin-top:10px">'
      + '<button class="row" data-act="tab" data-tab="find"><div class="thumb">' + ico('search', 20) + '</div>'
      + '<div class="row-main"><div class="row-title">بحث</div><div class="row-sub">شاشات وأوردرات وعملاء وأصناف</div></div><span class="chev">' + ico('chev', 16) + '</span></button>';
    if (adm) {
      h += '<button class="row" data-act="tab" data-tab="suppliers"><div class="thumb">' + ico('users', 20) + '</div>'
        + '<div class="row-main"><div class="row-title">الموردين</div><div class="row-sub">أرقام وأصناف الموردين</div></div><span class="chev">' + ico('chev', 16) + '</span></button>';
    }
    h += '<button class="row" data-act="tab" data-tab="watercalc"><div class="thumb ok">' + ico('drop', 20) + '</div>'
      + '<div class="row-main"><div class="row-title">حاسبة توفير المياه</div><div class="row-sub">ورّي العميل قد إيه الفلتر بيوفر</div></div><span class="chev">' + ico('chev', 16) + '</span></button>'
      + '</div>';
    return h;
  }
  function clientCard() {
    return '<div class="card" style="margin-top:12px">'
      + '<div style="display:flex;gap:10px;align-items:center"><div class="thumb ok">' + ico('drop', 20) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800;font-size:14px">حاسبة توفير المياه</div><div class="hint">شوف بتصرف كام على الجالونات</div></div></div>'
      + '<button class="btn soft block" style="margin-top:10px" data-act="tab" data-tab="watercalc">افتح الحاسبة</button></div>';
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro28) return;
    var prev = window.screen;
    var w = function (u) {
      try {
        if (ui.tab === 'suppliers') return supplierScreen();
        if (ui.tab === 'watercalc') return calcScreen();
        if (ui.tab === 'find') return findScreen();
      } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') h = h + navRows(u);
        if (u && u.role === 'client' && ui.tab === 'home') h = h + clientCard();
      } catch (x) {}
      return h;
    };
    w.__pro28 = true;
    window.screen = w;
  }
  hook();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('aq28') !== 0) return;

    if (act === 'aq28-go') {
      ev.preventDefault();
      ui.tab = t.getAttribute('data-tab') || 'more';
      render({ animate: true }); return;
    }
    if (act === 'aq28-find') {
      ev.preventDefault();
      ui.aq28q = String((($('#aq28-q') || {}).value) || '');
      render(); return;
    }
    if (act === 'aq28-sup-add') {
      ev.preventDefault();
      var name = String((($('#aq28-sn') || {}).value) || '').trim();
      var phone = String((($('#aq28-sp') || {}).value) || '').trim();
      var items = String((($('#aq28-si') || {}).value) || '').trim();
      if (!name) { bad('اكتب اسم المورد'); return; }
      suppliers().push({ id: uid2('sup'), name: name, phone: phone, items: items, at: Date.now() });
      save(); ok('اتضاف المورد'); render(); return;
    }
    if (act === 'aq28-sup-del') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      state.settings.suppliers = suppliers().filter(function (s) { return s.id !== id; });
      save(); ok('اتمسح'); render(); return;
    }
    if (act === 'aq28-sup-use') {
      ev.preventDefault();
      var id2 = t.getAttribute('data-id');
      var sup = suppliers().filter(function (s) { return s.id === id2; })[0];
      if (!sup) return;
      state.settings.stockCfg = state.settings.stockCfg || {};
      state.settings.stockCfg.supplierName = sup.name || '';
      state.settings.stockCfg.supplierPhone = sup.phone || '';
      save(); ok('المورد اتحفظ لطلب الشراء'); return;
    }
    if (act === 'aq28-calc') {
      ev.preventDefault();
      var c = calcCfg();
      c.gallon = Math.max(1, Number((($('#aq28-g') || {}).value) || 1) || 1);
      c.perWeek = Math.max(1, Number((($('#aq28-w') || {}).value) || 1) || 1);
      c.filterPrice = Math.max(1, Number((($('#aq28-f') || {}).value) || 1) || 1);
      save(); render(); return;
    }
    if (act === 'aq28-calc-save') {
      ev.preventDefault();
      var c2 = calcCfg();
      c2.gallon = Math.max(1, Number((($('#aq28-g') || {}).value) || 1) || 1);
      c2.perWeek = Math.max(1, Number((($('#aq28-w') || {}).value) || 1) || 1);
      c2.filterPrice = Math.max(1, Number((($('#aq28-f') || {}).value) || 1) || 1);
      save(); ok('اتحفظت الأرقام كافتراضي'); render(); return;
    }
    if (act === 'aq28-calc-share') {
      ev.preventDefault();
      try { navigator.clipboard.writeText(calcText()); ok('اتنسخت النتيجة'); } catch (x) { bad('مش قادر أنسخ'); }
      return;
    }
  }, false);

  window.aquaPro28 = { suppliers: suppliers, calcCfg: calcCfg, calcNums: calcNums, calcText: calcText, screens: SCREENS };
})();
