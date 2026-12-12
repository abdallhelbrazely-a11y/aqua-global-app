/* js/pro26.js - customer landing page, shareable store link, booking confirmation message */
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
  function isGuest() { try { return !!(window.__aquaGuest && window.__aquaGuest.is && window.__aquaGuest.is()); } catch (x) { return false; } }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }

  function cfg() {
    state.settings = state.settings || {};
    var c = state.settings.customerPage;
    if (!c || typeof c !== 'object') c = state.settings.customerPage = {};
    if (!c.headline) c.headline = 'فلاتر مياه نضيفة، تركيب وصيانة لحد باب البيت';
    if (!c.autoMsg) c.autoMsg = 'أهلاً {الاسم}، استلمنا طلبك رقم {الكود} بمبلغ {المبلغ}. هنكلمك على طول لتأكيد الميعاد. — {المحل}';
    if (c.autoOn === undefined) c.autoOn = true;
    return c;
  }
  function linkNow() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
  function fillMsg(text, code, total) {
    var u = meU();
    var s = state.settings || {};
    return String(text || '')
      .replace(/\{الاسم\}/g, (u && u.name) ? String(u.name).split(' ')[0] : 'عميلنا')
      .replace(/\{الكود\}/g, String(code || ''))
      .replace(/\{المبلغ\}/g, money(total || 0))
      .replace(/\{المحل\}/g, s.shopName || 'أكوا جلوبال')
      .replace(/\{التاريخ\}/g, new Date().toLocaleDateString('ar-EG', { day: '2-digit', month: 'long' }));
  }
  function runAct(act, attrs) {
    var b = document.createElement('button');
    b.setAttribute('data-act', act);
    if (attrs) Object.keys(attrs).forEach(function (k) { b.setAttribute('data-' + k, attrs[k]); });
    b.style.display = 'none';
    document.body.appendChild(b);
    try { b.click(); } catch (x) {}
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 60);
  }

  function tile(p) {
    var qty = 0;
    try { myCart().forEach(function (l) { if (l.pid === p.id) qty = l.qty; }); } catch (x) {}
    var out = Number(p.stock) <= 0;
    return '<div class="prod">'
      + '<button class="prod-tile" data-act="product-info" data-id="' + e(p.id) + '" aria-label="' + e(p.name) + '">' + ico(p.icon || 'filter', 30) + '</button>'
      + '<div class="prod-name">' + e(p.name) + '</div>'
      + '<div class="prod-foot"><div><div class="prod-price">' + money(p.price) + '</div>'
      + '<div class="prod-stock' + (out ? ' out' : '') + '">' + (out ? 'خلص من المخزن' : 'متاح ' + num(p.stock)) + '</div></div>'
      + (out ? '<button class="add-btn" disabled aria-label="خلص">' + ico('x', 17) + '</button>'
        : qty ? '<div class="qty"><button data-act="cart-dec" data-id="' + e(p.id) + '" aria-label="تقليل">' + ico('minus', 15) + '</button><span>' + num(qty) + '</span><button data-act="cart-inc" data-id="' + e(p.id) + '" aria-label="زيادة">' + ico('plus', 15) + '</button></div>'
          : '<button class="add-btn" data-act="cart-add" data-id="' + e(p.id) + '" aria-label="أضف ' + e(p.name) + ' للسلة">' + ico('plus', 18) + '</button>')
      + '</div></div>';
  }
  function landing() {
    var s = state.settings || {};
    var c = cfg();
    var ph = digits(s.phone);
    var prods = (state.products || []).filter(function (p) { return p && Number(p.stock) > 0; }).slice(0, 6);
    var h = '<div class="hero">'
      + '<h2>' + e(s.shopName || 'أكوا جلوبال') + '</h2>'
      + '<p>' + e(c.headline) + '</p>'
      + '<div class="hero-actions">'
      + '<button class="btn on-grad" data-act="tab" data-tab="store">' + ico('store', 18) + ' تسوق المنتجات</button>'
      + '<button class="btn on-grad" data-act="aq26-book">' + ico('wrench', 18) + ' احجز صيانة</button>'
      + '</div></div>';
    h += '<div class="card" style="margin-top:12px;display:flex;gap:6px;justify-content:space-between;text-align:center;font-size:11.5px">'
      + '<div style="flex:1">' + ico('check', 17) + '<div style="margin-top:4px">دفع عند الاستلام</div></div>'
      + '<div style="flex:1">' + ico('shield', 17) + '<div style="margin-top:4px">ضمان التركيب</div></div>'
      + '<div style="flex:1">' + ico('clock', 17) + '<div style="margin-top:4px">توصيل سريع</div></div>'
      + '</div>';
    if (prods.length) {
      h += '<div class="sec-title">منتجاتنا</div><div class="grid">' + prods.map(tile).join('') + '</div>'
        + '<button class="btn soft block" style="margin-top:10px" data-act="tab" data-tab="store">شوف كل المنتجات</button>';
    }
    h += '<div class="sec-title">تتبع طلبك</div><div class="card">'
      + '<div class="hint">اكتب رقم الطلب اللي وصلك في الفاتورة وشوف وصل لفين.</div>'
      + '<div style="margin-top:8px;display:flex;gap:6px"><input id="aq26-code" inputmode="numeric" placeholder="رقم الطلب" style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)">'
      + '<button class="b2" data-act="aq26-track">تتبع</button></div></div>';
    h += '<div class="sec-title">تواصل معنا</div><div class="list">';
    if (ph) {
      h += '<a class="row card" style="text-decoration:none;color:inherit" href="tel:' + e(ph) + '"><div class="thumb ok">' + ico('phone', 18) + '</div>'
        + '<div class="row-main"><div class="row-title">اتصل بينا</div><div class="row-sub">' + e(ph) + '</div></div></a>';
      h += '<a class="row card" style="text-decoration:none;color:inherit" href="https://wa.me/' + waNum(ph) + '?text=' + encodeURIComponent('مرحباً، عايز أستفسر عن ' + (s.shopName || 'المنتجات')) + '" target="_blank" rel="noopener"><div class="thumb">' + ico('chat', 18) + '</div>'
        + '<div class="row-main"><div class="row-title">كلّمنا على واتساب</div><div class="row-sub">رد سريع في مواعيد العمل</div></div></a>';
    }
    if (s.address) h += '<div class="row card"><div class="thumb">' + ico('pin', 18) + '</div><div class="row-main"><div class="row-title">العنوان</div><div class="row-sub">' + e(s.address) + '</div></div></div>';
    if (s.hours) h += '<div class="row card"><div class="thumb">' + ico('clock', 18) + '</div><div class="row-main"><div class="row-title">مواعيد العمل</div><div class="row-sub">' + e(s.hours) + '</div></div></div>';
    h += '</div>';
    h += '<p class="hint" style="text-align:center;margin:16px 0 6px">' + e(s.shopName || 'أكوا جلوبال') + (ph ? ' · ' + e(ph) : '') + '</p>'
      + '<div style="text-align:center;margin-bottom:10px"><button class="b2 sm gh" data-act="aq26-login">دخول المحل</button></div>';
    return h;
  }

  function shareScreen() {
    var s = state.settings || {};
    var c = cfg();
    var link = linkNow();
    var share = 'اتفضل صفحة ' + (s.shopName || 'المتجر') + ' — تطلب أو تحجز صيانة من غير ما تنزل: ' + link;
    var ph = digits(s.phone);
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>لينك المتجر للعميل</h3>'
      + '<div class="hint">ابعت اللينك ده لأي عميل. يفتح على صفحة المتجر: يشوف المنتجات ويطلب، يحجز صيانة، ويتابع طلبه — من غير ما ينزل تطبيق.</div>'
      + '<input readonly id="aq26-link" value="' + e(link) + '" style="margin-top:8px;width:100%;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15);direction:ltr;text-align:left;font-size:12px">'
      + '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">'
      + '<button class="b2" data-act="aq26-copy">انسخ اللينك</button>'
      + '<a class="b2" style="display:inline-block;text-decoration:none" href="https://wa.me/?text=' + encodeURIComponent(share) + '" target="_blank" rel="noopener">ابعته على واتساب</a>'
      + '<button class="b2 gh" data-act="open-qr" data-id="shop">كود QR</button>'
      + '</div></div>';
    h += '<div class="c2"><h3>رسالة التأكيد بعد الحجز</h3>'
      + '<div class="hint">بتظهر للعميل تلقائي بعد ما يطلب أو يحجز، وبتبعتله بضغطة على واتساب.</div>'
      + '<textarea id="aq26-msg" style="margin-top:8px;width:100%;min-height:90px;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15);font-family:inherit;font-size:13px">' + e(c.autoMsg) + '</textarea>'
      + '<div class="hint" style="margin-top:6px">متاح: {الاسم} {الكود} {المبلغ} {المحل} {التاريخ}</div>'
      + '<div style="margin-top:8px"><label class="hint"><input type="checkbox" id="aq26-on" ' + (c.autoOn ? 'checked' : '') + '> شغالة</label></div>'
      + '<div style="margin-top:10px"><button class="b2" data-act="aq26-save">حفظ الرسالة</button></div>'
      + '<div class="hint" style="margin-top:10px">مثال: ' + e(fillMsg(c.autoMsg, '1024', 500)) + '</div></div>';
    h += '<div class="c2"><h3>صفحة العميل</h3><div class="hint">اللي العميل بيشوفه أول ما يفتح اللينك: اسم المحل، المنتجات، حجز صيانة، تتبع الطلب، والتواصل' + (ph ? '' : ' — ضيف تليفون المحل من إعدادات المتجر عشان أزرار الاتصال تظهر') + '.</div>'
      + '<div style="margin-top:8px"><label class="hint">عنوان الصفحة (سطر تحت اسم المحل)</label><br><input id="aq26-head" value="' + e(c.headline) + '" style="width:100%;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:10px"><button class="b2" data-act="aq26-save">حفظ</button></div></div>';
    return h + '</div>';
  }

  function modal(inner) {
    closeModal();
    var wrap = document.createElement('div');
    wrap.id = 'aq26-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:92;background:rgba(2,4,8,.66);display:flex;align-items:center;justify-content:center;padding:14px';
    wrap.innerHTML = '<div class="card" style="max-width:440px;width:100%;max-height:86vh;overflow:auto">' + inner + '</div>';
    document.body.appendChild(wrap);
    return wrap;
  }
  function closeModal() { var m = document.getElementById('aq26-modal'); if (m && m.parentNode) m.parentNode.removeChild(m); }

  function showConfirm(f) {
    var c = cfg();
    var s = state.settings || {};
    var txt = fillMsg(c.autoMsg, f.code, f.total || 0);
    var ph = digits(s.phone);
    var wa = ph ? 'https://wa.me/' + waNum(ph) + '?text=' + encodeURIComponent(txt) : '';
    var html = '<h3 style="margin:0 0 4px">' + (f.kind === 'order' ? 'تم استلام طلبك' : 'تم استلام حجز الصيانة') + '</h3>'
      + '<div class="hint">رقم ' + e(f.code) + (f.total ? ' · ' + money(f.total) : '') + '</div>'
      + '<div style="margin-top:10px;padding:10px;border-radius:12px;background:rgba(10,125,140,.10);font-size:13px;line-height:1.7">' + e(txt) + '</div>'
      + '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">'
      + (wa ? '<a class="b2" style="display:inline-block;text-decoration:none" href="' + e(wa) + '" target="_blank" rel="noopener">ابعت التأكيد على واتساب</a>' : '')
      + '<button class="b2 gh" data-act="aq26-close">تمام</button></div>'
      + '<div class="hint" style="margin-top:10px">تقدر تتابع طلبك في أي وقت من "تتبع طلبك".</div>';
    modal(html);
  }

  var shown = {};
  function checkBookings() {
    try {
      if (!cfg().autoOn) return;
      var u = meU();
      if (!u || !u.id || u.role !== 'client' || isGuest()) return;
      var now = Date.now();
      var fresh = [];
      (state.orders || []).forEach(function (o) {
        if (!o || o.clientId !== u.id || shown['o' + o.id]) return;
        if (!(Number(o.createdAt) > now - 6 * 60000)) return;
        fresh.push({ kind: 'order', id: o.id, code: o.code, total: o.total });
      });
      (state.jobs || []).forEach(function (j) {
        if (!j || j.clientId !== u.id || shown['j' + j.id]) return;
        if (!(Number(j.createdAt) > now - 6 * 60000)) return;
        fresh.push({ kind: 'job', id: j.id, code: j.code, type: j.type });
      });
      var __sheetOpen = !!(document.querySelector('.sheet') || document.querySelector('#aq26-modal') || document.querySelector('#aq24-modal') || document.querySelector('#aq-auth-modal'));
      if (__sheetOpen) fresh = fresh.filter(function (f) { return f.kind !== 'order'; });
      if (!fresh.length) return;
      fresh.forEach(function (f) { shown[(f.kind === 'order' ? 'o' : 'j') + f.id] = 1; });
      showConfirm(fresh[fresh.length - 1]);
    } catch (x) {}
  }

  function navRows() {
    return '<div class="list" style="margin-top:10px">'
      + '<button class="row" data-act="tab" data-tab="sharepage"><div class="thumb ok">' + ico('share', 20) + '</div>'
      + '<div class="row-main"><div class="row-title">لينك المتجر للعميل</div><div class="row-sub">لينك تبعته لأي عميل + رسالة التأكيد</div></div><span class="chev">' + ico('chev', 16) + '</span></button>'
      + '</div>';
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro26) return;
    var prev = window.screen;
    var w = function (u) {
      try {
        if (ui.tab === 'sharepage') return shareScreen();
        if (ui.tab === 'home' && isGuest()) return landing();
      } catch (x) {}
      var h = prev.apply(this, arguments);
      try { if (u && u.role === 'admin' && ui.tab === 'more') h = h + navRows(); } catch (x) {}
      return h;
    };
    w.__pro26 = true;
    window.screen = w;
  }
  hook();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('aq26') !== 0) return;

    if (act === 'aq26-book') {
      ev.preventDefault();
      if (isGuest()) {
        bad('سجل رقمك الأول عشان نحجز لك');
        try { if (window.__aquaGuestUI && window.__aquaGuestUI.open) window.__aquaGuestUI.open('login'); } catch (x) {}
        return;
      }
      runAct('new-job'); return;
    }
    if (act === 'aq26-login') {
      ev.preventDefault();
      try { if (window.__aquaGuestUI && window.__aquaGuestUI.open) window.__aquaGuestUI.open('login'); } catch (x) {}
      return;
    }
    if (act === 'aq26-track') {
      ev.preventDefault();
      var code = String((($('#aq26-code') || {}).value) || '').trim();
      if (!code) { bad('اكتب رقم الطلب'); return; }
      ui.aq24Track = code; ui.tab = 'track';
      render({ animate: true }); return;
    }
    if (act === 'aq26-close') { ev.preventDefault(); closeModal(); return; }
    if (act === 'aq26-copy') {
      ev.preventDefault();
      var el = $('#aq26-link');
      try { navigator.clipboard.writeText((el && el.value) || linkNow()); ok('اتنسخ اللينك'); } catch (x) { bad('مش قادر أنسخ'); }
      return;
    }
    if (act === 'aq26-save') {
      ev.preventDefault();
      var c = cfg();
      var m = $('#aq26-msg'); if (m) c.autoMsg = String(m.value || '').trim() || c.autoMsg;
      var hd = $('#aq26-head'); if (hd) c.headline = String(hd.value || '').trim() || c.headline;
      var on = $('#aq26-on'); if (on) c.autoOn = !!on.checked;
      save(); ok('اتحفظ'); render(); return;
    }
  }, false);

  setInterval(checkBookings, 3000);
  setTimeout(checkBookings, 4000);

  window.aquaPro26 = { landing: landing, shareScreen: shareScreen, cfg: cfg, fillMsg: fillMsg, isGuest: isGuest, checkBookings: checkBookings, showConfirm: showConfirm };
})();
