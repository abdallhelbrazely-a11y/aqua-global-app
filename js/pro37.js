/* js/pro37.js - order tracking page link, follow-up card, product image fallback */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function num(n) { try { return fmtNum(n); } catch (x) { return String(n); } }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }
  function shopName() { try { return (state.settings && state.settings.shopName) || 'أكوا جلوبال'; } catch (x) { return 'أكوا جلوبال'; } }
  function shopPhone() { try { return (state.settings && state.settings.phone) || ''; } catch (x) { return ''; } }

  var HOUR = 3600000;
  var LABEL = { new: 'جديد', confirmed: 'مؤكد', ready: 'جاهز للتسليم', delivered: 'تم التسليم', cancelled: 'ملغي' };
  function stLabel(s) { return LABEL[s] || s || 'جديد'; }
  function stColor(s) {
    if (s === 'delivered') return '#0f4c46';
    if (s === 'ready') return '#1c7a68';
    if (s === 'confirmed') return '#2f8f7c';
    if (s === 'cancelled') return '#b3261e';
    return '#b26a00';
  }

  function trackUrl(code) {
    var base = location.origin + location.pathname.replace(/[^\/]*$/, '');
    return base + 'follow.html?code=' + encodeURIComponent(String(code || ''));
  }

  function copyText(txt, msg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
      else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      ok(msg || 'اتنسخ');
    } catch (x) { ok('مش قادر أنسخ، انسخ اللينك بإيدك'); }
  }

  function ordersSorted() {
    return (state.orders || []).slice().filter(function (o) { return o && o.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }
  function hoursSince(ts) { return Math.max(0, (Date.now() - Number(ts || 0)) / HOUR); }
  function fmtHours(h) {
    if (h < 1) return 'أقل من ساعة';
    if (h < 24) return num(Math.round(h)) + ' ساعة';
    return num(Math.round(h / 24)) + ' يوم';
  }

  /* ---------- feature 1: متابعة الطلب screen ---------- */
  function row(o) {
    var u = userById2(o.clientId);
    var h = '<div class="card" style="margin-bottom:10px;padding:12px">';
    h += '<div style="display:flex;align-items:center;gap:10px;justify-content:space-between">';
    h += '<div><div style="font-weight:800;font-size:15px">أوردر #' + e(o.code || o.id) + '</div>';
    h += '<div class="hint" style="margin-top:2px">' + e(u.name || 'عميل') + ' · ' + money(o.total || 0) + '</div></div>';
    h += '<span style="background:' + stColor(o.status) + ';color:#fff;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700">' + e(stLabel(o.status)) + '</span>';
    h += '</div>';
    h += '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">';
    h += '<button class="btn" data-act="aq37-open" data-code="' + e(o.code || '') + '" style="flex:1;min-width:120px">فتح صفحة المتابعة</button>';
    h += '<button class="btn ghost" data-act="aq37-copy" data-code="' + e(o.code || '') + '" style="flex:1;min-width:110px">نسخ اللينك</button>';
    if (waNum(u.phone || '')) h += '<button class="btn ghost" data-act="aq37-wa" data-id="' + e(o.id) + '" style="flex:1;min-width:110px">إرسال واتساب</button>';
    h += '</div></div>';
    return h;
  }

  function trackScreen() {
    var list = ordersSorted();
    var h = '<div style="padding:0 0 24px">';
    h += '<div class="card" style="margin-bottom:12px">';
    h += '<div style="font-weight:800;font-size:17px">متابعة الطلب</div>';
    h += '<div class="hint" style="margin-top:4px">ابعت للعميل لينك يتابع بيه أوردره بنفسه: المرحلة اللي وصلها والتاريخ. اللينك شغال من غير تسجيل دخول.</div>';
    h += '</div>';
    if (!list.length) h += '<div class="card"><div class="hint">مفيش أوردرات لسه.</div></div>';
    list.forEach(function (o) { h += row(o); });
    h += '</div>';
    return h;
  }

  /* ---------- feature 2: follow-up card on home ---------- */
  function lateOrders() {
    return ordersSorted().filter(function (o) {
      return (o.status === 'new' || o.status === 'confirmed') && hoursSince(o.createdAt) >= 24;
    });
  }

  function followCard() {
    var list = lateOrders();
    if (!list.length) return '';
    var h = '<div class="card" style="margin-top:12px;border:1px solid #f0d3a8;background:#fff8ee">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">';
    h += '<div style="font-weight:800">' + ico('bell', 16) + ' طلبات محتاجة متابعة (' + num(list.length) + ')</div>';
    h += '<button class="btn ghost" data-act="aq37-open" data-tab="track" style="padding:6px 10px;font-size:12px">متابعة</button>';
    h += '</div>';
    list.slice(0, 5).forEach(function (o) {
      var u = userById2(o.clientId);
      h += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed #ecd9bb">';
      h += '<div style="font-size:13px"><b>#' + e(o.code || o.id) + '</b> ' + e(u.name || '') + ' · مستني ' + e(fmtHours(hoursSince(o.createdAt))) + '</div>';
      if (waNum(u.phone || '')) h += '<button class="btn ghost" data-act="aq37-call" data-id="' + e(o.id) + '" style="padding:5px 9px;font-size:12px">اتصل</button>';
      h += '</div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------- feature 3: product image fallback ---------- */
  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '؟';
    if (parts.length === 1) return parts[0].slice(0, 2);
    return (parts[0].charAt(0) + parts[1].charAt(0));
  }
  function fallbackSrc(label) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160">'
      + '<rect width="200" height="160" fill="#eef4f3"/>'
      + '<circle cx="100" cy="70" r="34" fill="#ffffff" stroke="#0f4c46" stroke-width="4"/>'
      + '<text x="100" y="82" text-anchor="middle" font-family="Tahoma,Arial" font-size="30" font-weight="700" fill="#0f4c46">' + label + '</text>'
      + '<text x="100" y="136" text-anchor="middle" font-family="Tahoma,Arial" font-size="15" fill="#5b7a75">أكوا جلوبال</text>'
      + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function paintImgs() {
    var imgs = document.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (!im || im.dataset.aq37done === '1') continue;
      if (!im.getAttribute('src')) {
        im.dataset.aq37done = '1';
        im.src = fallbackSrc(initials(im.getAttribute('alt') || ''));
      }
    }
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro37) return;
    var prev = window.screen;
    var w = function (u) {
      try { if (ui.tab === 'track') return trackScreen(); } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'home') h = h + followCard();
      } catch (x) {}
      return h;
    };
    w.__pro37 = true;
    window.screen = w;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (s) { return s && s.t === 'track'; })) {
        list.push({ t: 'track', n: 'متابعة الطلب', d: 'لينك للعميل يتابع بيه أوردره', i: 'pin', r: 'all' });
      }
    } catch (x) {}
  }

  hook();
  register();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (!act || act.indexOf('aq37-') !== 0) return;

    if (act === 'aq37-open') {
      ev.preventDefault();
      var tab = t.getAttribute('data-tab');
      if (tab) { ui.tab = tab; try { render({ animate: true }); } catch (x) { render(); } return; }
      var code = t.getAttribute('data-code');
      window.open(trackUrl(code), '_blank');
      return;
    }
    if (act === 'aq37-copy') {
      ev.preventDefault();
      copyText(trackUrl(t.getAttribute('data-code')), 'اتنسخ لينك المتابعة');
      return;
    }
    if (act === 'aq37-wa') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      var o = (state.orders || []).filter(function (x) { return x && x.id === id; })[0];
      if (!o) return;
      var u = userById2(o.clientId);
      var n = waNum(u.phone || '');
      if (!n) { ok('مفيش رقم للعميل'); return; }
      var txt = 'أهلاً ' + (u.name || '') + ' 👋 تقدر تتابع أوردرك رقم ' + (o.code || o.id) + ' من ' + shopName() + ' من اللينك ده:\n' + trackUrl(o.code || o.id);
      window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(txt), '_blank');
      return;
    }
    if (act === 'aq37-call') {
      ev.preventDefault();
      var oid = t.getAttribute('data-id');
      var oo = (state.orders || []).filter(function (x) { return x && x.id === oid; })[0];
      if (!oo) return;
      var uu = userById2(oo.clientId);
      var tel = digits(uu.phone || '');
      if (tel) window.location.href = 'tel:' + tel;
      else ok('مفيش رقم للعميل');
      return;
    }
  }, true);

  document.addEventListener('error', function (ev) {
    var im = ev.target;
    if (!im || im.tagName !== 'IMG' || im.dataset.aq37done === '1') return;
    im.dataset.aq37done = '1';
    im.src = fallbackSrc(initials(im.getAttribute('alt') || ''));
  }, true);

  setInterval(function () { try { paintImgs(); } catch (x) {} }, 2000);
  if (document.readyState !== 'loading') { try { paintImgs(); } catch (x) {} }

  window.aquaPro37 = { trackUrl: trackUrl, lateOrders: lateOrders, followCard: followCard, initials: initials };
})();
