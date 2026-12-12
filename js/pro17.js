/* js/pro17.js - warranty reminders, invoice template, QR poster */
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
  function waLink(phone, text) { var p = String(phone || '').replace(/\D/g, ''); if (p.charAt(0) === '0') p = '2' + p; return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || ''); }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString('ar-EG'); } catch (x) { return ''; } }
  function warrantyDays() { return Number((state.settings.pro || {}).warrantyDays || 30); }
  function warrantyOf(o) {
    var months = Number((state.settings.invoice || {}).warrantyMonths || 12);
    var base = Number(o.deliveredAt || o.updatedAt || o.createdAt || Date.now());
    var end = new Date(base); end.setMonth(end.getMonth() + months);
    return { end: end.getTime(), days: Math.ceil((end.getTime() - Date.now()) / 86400000) };
  }
  function warScreen() {
    var list = (state.orders || []).filter(function (o) { return o.status === 'delivered' || o.deliveredAt; });
    var soon = [], later = [];
    list.forEach(function (o) { var w = warrantyOf(o); if (w.days <= warrantyDays()) soon.push({ o: o, w: w }); else later.push({ o: o, w: w }); });
    soon.sort(function (a, b) { return a.w.days - b.w.days; });
    var h = '<div class="page-head"><div><h1 class="page-title">تذكير الضمان</h1><div class="page-sub">ضمانات قربت تخلص مع زرار واتساب</div></div></div>';
    h += '<div class="card"><div class="stats"><div class="stat"><div class="k">قرب يخلص</div><div class="v">' + num(soon.length) + '</div></div><div class="stat"><div class="k">ضمانات شغالة</div><div class="v">' + num(list.length) + '</div></div></div>' +
      '<div class="hint" style="margin-top:8px">مدة الضمان والتذكير قبل كام يوم بيتظبطوا من الإعدادات وتقرير المحاسب.</div></div>';
    h += '<div class="sec-title">ضمانات قربت تخلص</div>';
    if (!soon.length) h += '<div class="empty"><h4>مفيش ضمانات قربت تخلص</h4><p>هيظهر هنا أي ضمان داخل آخر ' + e(num(warrantyDays())) + ' يوم.</p></div>';
    else h += '<div class="list">' + soon.map(function (x) {
      var u = userOf(x.o.clientId) || {};
      var txt = 'أهلاً ' + (u.name || '') + '، ضمان طلبك #' + x.o.code + ' بيخلص ' + fmtDate(x.w.end) + ' (باقي ' + Math.max(0, x.w.days) + ' يوم). تحب نجدده أو نعمل صيانة؟ أكوا جلوبال';
      return '<div class="row"><div class="row-main"><div class="row-title">#' + e(x.o.code) + ' · ' + e(u.name || '') + '</div><div class="row-sub">ينتهي ' + e(fmtDate(x.w.end)) + ' · باقي ' + num(Math.max(0, x.w.days)) + ' يوم</div></div><div class="row-end">' +
        '<a class="btn xs" style="text-decoration:none" target="_blank" href="' + e(waLink(u.phone, txt)) + '">تذكير</a></div></div>';
    }).join('') + '</div>';
    if (later.length) {
      h += '<div class="sec-title">ضمانات لسه بدري عليها</div><div class="card">' + later.slice(0, 10).map(function (x) {
        var u = userOf(x.o.clientId) || {};
        return '<div class="kv"><span class="k">#' + e(x.o.code) + ' · ' + e(u.name || '') + '</span><span class="v">' + e(fmtDate(x.w.end)) + '</span></div>';
      }).join('') + '</div>';
    }
    return h;
  }

  function invCfg() {
    state.settings = state.settings || {};
    if (!state.settings.invoice) state.settings.invoice = {};
    var c = state.settings.invoice;
    if (c.logoUrl == null) c.logoUrl = '';
    if (c.taxNumber == null) c.taxNumber = '';
    if (c.warrantyMonths == null) c.warrantyMonths = 12;
    if (c.footer == null) c.footer = 'شكراً لتعاملكم معنا';
    return c;
  }
  function invScreen() {
    var c = invCfg();
    var shop = (state.settings && state.settings.shopName) || 'أكوا جلوبال';
    var h = '<div class="page-head"><div><h1 class="page-title">قالب الفاتورة والبوستر</h1><div class="page-sub">شعار ورقم ضريبي وبوستر QR للطباعة</div></div></div>';
    h += '<div class="card"><form data-form="aq-inv">';
    h += '<div class="field"><label for="aq-i-logo">رابط الشعار (اختياري)</label><input class="input" id="aq-i-logo" name="logoUrl" dir="ltr" placeholder="https://..." value="' + e(c.logoUrl) + '"></div>';
    h += '<div class="field"><label for="aq-i-tax">الرقم الضريبي</label><input class="input" id="aq-i-tax" name="taxNumber" dir="ltr" value="' + e(c.taxNumber) + '"></div>';
    h += '<div class="field"><label for="aq-i-war">مدة الضمان (شهور)</label><input class="input" id="aq-i-war" name="warrantyMonths" inputmode="numeric" value="' + e(c.warrantyMonths) + '"></div>';
    h += '<div class="field"><label for="aq-i-foot">تذييل الفاتورة</label><input class="input" id="aq-i-foot" name="footer" value="' + e(c.footer) + '"></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ القالب</button></form>';
    h += '<div class="hint" style="margin-top:8px">ده بيظهر في فاتورة الطلب وفي ملف الفاتورة اللي بيتبعت للعميل.</div></div>';
    h += '<div class="sec-title">معاينة الفاتورة</div><div class="card aq-inv-prev" style="text-align:center">';
    if (c.logoUrl) h += '<img src="' + e(c.logoUrl) + '" alt="" style="max-height:70px;margin:0 auto 8px">';
    h += '<div style="font-weight:800;font-size:18px">' + e(shop) + '</div>';
    if (c.taxNumber) h += '<div class="hint">الرقم الضريبي: ' + e(c.taxNumber) + '</div>';
    h += '<div class="hint">' + e(c.footer) + '</div></div>';
    var popts = (state.products || []).map(function (p) { return '<option value="' + e(p.id) + '">' + e(p.name) + '</option>'; }).join('');
    h += '<div class="sec-title">بوستر QR للطباعة</div><div class="card"><form data-form="aq-poster">';
    h += '<div class="field"><label for="aq-p-prod">المنتج</label><select class="select" id="aq-p-prod" name="pid">' + popts + '</select></div>';
    h += '<button class="btn btn-block" type="submit">اعمل البوستر</button></form><div id="aq-poster-out" style="margin-top:12px"></div></div>';
    return h;
  }
  function makePoster(pid) {
    var p = (state.products || []).filter(function (x) { return x.id === pid; })[0];
    if (!p) { bad('اختار منتج'); return; }
    var shop = (state.settings && state.settings.shopName) || 'أكوا جلوبال';
    var phone = (state.settings && state.settings.phone) || '';
    var base = location.origin + location.pathname;
    var text = base + '#p=' + encodeURIComponent(p.sku || p.id);
    var qrHtml = '';
    try {
      var qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      qrHtml = qr.createImgTag(6, 8);
    } catch (x) { qrHtml = '<div class="hint">تعذر توليد QR</div>'; }
    var out = document.getElementById('aq-poster-out');
    if (!out) return;
    out.innerHTML = '<div class="aq-poster" style="border:2px solid #0b3d33;border-radius:16px;padding:16px;text-align:center;background:#fff">' +
      '<div style="font-weight:800;font-size:20px;color:#0b3d33">' + e(shop) + '</div>' +
      '<div style="margin:6px 0;font-weight:700">' + e(p.name) + '</div>' +
      '<div style="font-weight:800;font-size:22px;color:#0b3d33;margin-bottom:8px">' + e(money(p.price)) + '</div>' +
      '<div class="aq-qr">' + qrHtml + '</div>' +
      '<div class="hint" style="margin-top:8px">امسح الكود تفتح المنتج وتحجزه</div>' +
      (phone ? '<div style="font-weight:700;margin-top:6px">' + e(phone) + '</div>' : '') + '</div>' +
      '<button class="btn btn-primary btn-block" style="margin-top:10px" data-act="aq-print">طباعة البوستر</button>';
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-pro17-more')) return;
    var host = document.getElementById('aq-pro16-more') || document.getElementById('aq-pro15-more') || document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro17-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go17" data-tab="warranty"><div class="row-main"><div class="row-title">تذكير الضمان</div><div class="row-sub">ضمانات قربت تخلص</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go17" data-tab="invoice"><div class="row-main"><div class="row-title">قالب الفاتورة والبوستر</div><div class="row-sub">شعار ورقم ضريبي وبوستر QR</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-inv') {
      ev.preventDefault(); ev.stopPropagation();
      var c = invCfg();
      c.logoUrl = ((f.querySelector('[name="logoUrl"]') || {}).value || '').trim();
      c.taxNumber = ((f.querySelector('[name="taxNumber"]') || {}).value || '').trim();
      c.warrantyMonths = Math.max(1, Number((f.querySelector('[name="warrantyMonths"]') || {}).value || 12));
      c.footer = ((f.querySelector('[name="footer"]') || {}).value || '').trim();
      if (window.aqLog) window.aqLog('تعديل قالب الفاتورة', c.taxNumber ? 'رقم ضريبي' : '');
      save(); ok('اتحفظ القالب');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-poster') {
      ev.preventDefault(); ev.stopPropagation();
      makePoster((f.querySelector('[name="pid"]') || {}).value);
      return;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go17') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
    if (act === 'aq-print') {
      ev.preventDefault(); ev.stopPropagation();
      var st = document.createElement('style');
      st.id = 'aq-print-style';
      st.textContent = '@media print{body *{visibility:hidden!important}.aq-poster,.aq-poster *{visibility:visible!important}.aq-poster{position:absolute;top:0;left:0;width:100%}}';
      document.head.appendChild(st);
      try { window.print(); } catch (x) { bad('الطباعة مش متاحة'); }
      setTimeout(function () { var s2 = document.getElementById('aq-print-style'); if (s2) s2.remove(); }, 1500);
      return;
    }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro17) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'warranty') return warScreen();
        if (ui.tab === 'invoice') return invScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro17 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro17 = { warScreen: warScreen, invScreen: invScreen, makePoster: makePoster, invCfg: invCfg };
})();
