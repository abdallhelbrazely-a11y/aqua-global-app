/* js/pro31.js - shareable customer rating link per order */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(Math.round(n || 0)); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }
  function shopName() { try { return (state.settings && state.settings.shopName) || 'أكوا جلوبال'; } catch (x) { return 'أكوا جلوبال'; } }

  var LABEL = { new: 'جديد', confirmed: 'مؤكد', preparing: 'قيد التحضير', progress: 'قيد التنفيذ', shipped: 'في الطريق', delivered: 'تم التسليم', cancelled: 'ملغي', canceled: 'ملغي' };
  function stLabel(s) { return LABEL[s] || s || 'مفتوح'; }

  function rateBase() {
    var p = String(location.pathname || '/');
    var dir = p.replace(/[^/]*$/, '');
    return location.origin + dir + 'rate.html';
  }
  function rateLink(code) { return rateBase() + '?code=' + encodeURIComponent(String(code || '')); }

  function msg(o) {
    var u = userById2(o.clientId);
    return 'أهلاً ' + (u.name || '') + ' 👋 يسعدنا نعرف رأيك في خدمتك مع ' + shopName()
      + '، التقييم بياخد ثانية: ' + rateLink(o.code || '');
  }

  function copy(txt) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt); return true; }
      var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); return true;
    } catch (x) { return false; }
  }

  function ratelinkScreen() {
    var all = (state.orders || []).filter(function (o) { return o && o.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
    var deliv = all.filter(function (o) { return String(o.status) === 'delivered'; });
    var rest = all.filter(function (o) { return String(o.status) !== 'delivered'; });
    var list = deliv.concat(rest).slice(0, 15);
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>لينك تقييم للعميل</h3>'
      + '<div class="hint">ابعت للعميل لينك يقيّم بيه الخدمة من غير ما يحتاج حساب. التقييم بيرجع لوحده في شاشة آراء العملاء.</div></div>';
    h += '<div class="c2"><h3>الأوردرات (' + num(list.length) + ')</h3>';
    if (!list.length) h += '<div class="hint">مفيش أوردرات لسه.</div>';
    list.forEach(function (o) {
      var u = userById2(o.clientId);
      var ph = waNum(u.phone || '');
      h += '<div class="row" style="width:100%;display:block">'
        + '<div style="display:flex;gap:8px;align-items:center"><div class="thumb ok">' + ico('star', 18) + '</div>'
        + '<div style="flex:1"><div style="font-weight:800">أوردر #' + e(o.code || o.id) + ' · ' + stLabel(o.status) + '</div>'
        + '<div class="hint">' + e(u.name || 'عميل') + (u.phone ? ' · ' + e(u.phone) : '') + (Number(o.rating) ? ' · اتقيّم ' + num(o.rating) + '/5' : ' · لسه ما اتقيّمش') + '</div></div></div>'
        + '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">';
      if (ph) h += '<a class="btn soft" style="flex:1;min-width:45%;text-align:center;text-decoration:none" href="https://wa.me/' + e(ph) + '?text=' + encodeURIComponent(msg(o)) + '" target="_blank" rel="noopener">ابعت واتساب</a>';
      else h += '<span class="hint" style="flex:1;min-width:45%">مفيش رقم</span>';
      h += '<button class="btn soft" style="flex:1;min-width:45%" data-act="aq31-copy" data-code="' + e(o.code || '') + '">انسخ اللينك</button>';
      h += '</div></div>';
    });
    h += '</div>';
    h += '<div class="c2"><h3>شكل اللينك</h3><div class="hint" style="word-break:break-all">' + e(rateBase()) + '?code=16504</div></div>';
    h += '</div>';
    return h;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (s) { return s && s.t === 'ratelink'; })) {
        list.push({ t: 'ratelink', n: 'لينك تقييم للعميل', d: 'ابعت لينك تقييم للعميل بضغطة', i: 'star', r: 'admin' });
      }
    } catch (x) {}
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro31) return;
    var prev = window.screen;
    var w = function (u) {
      try { if (ui.tab === 'ratelink') return ratelinkScreen(); } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') {
          h = h + '<button class="row" style="width:100%" data-act="aq31-open"><div class="thumb ok">' + ico('star', 18) + '</div>'
            + '<div class="row-main"><div class="row-title">لينك تقييم للعميل</div><div class="row-sub">ابعت لينك تقييم بضغطة واتساب</div></div><span class="chev">' + ico('chev', 16) + '</span></button>';
        }
      } catch (x) {}
      return h;
    };
    w.__pro31 = true;
    window.screen = w;
  }
  hook();
  register();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('aq31') !== 0) return;
    if (act === 'aq31-open') {
      ev.preventDefault();
      ui.tab = 'ratelink';
      try { render({ animate: true }); } catch (x) { render(); }
      return;
    }
    if (act === 'aq31-copy') {
      ev.preventDefault();
      var code = t.getAttribute('data-code');
      if (copy(rateLink(code))) ok('اتنسخ لينك التقييم');
      return;
    }
  });

  window.aquaPro31 = { rateBase: rateBase, rateLink: rateLink, msg: msg };
})();
