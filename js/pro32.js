/* js/pro32.js - orders waiting for confirmation + top customers */
(function () {
  'use strict';

  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(Math.round(n || 0)); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }
  function shopName() { try { return (state.settings && state.settings.shopName) || 'أكوا جلوبال'; } catch (x) { return 'أكوا جلوبال'; } }
  function save() { try { persistOrWarn(); } catch (x) {} }

  var DAY = 86400000;

  function pending() {
    return (state.orders || []).filter(function (o) { return o && o.id && String(o.status || '') === 'new'; })
      .sort(function (a, b) { return Number(a.createdAt || 0) - Number(b.createdAt || 0); });
  }
  function age(o) {
    var at = Number(o.createdAt || 0);
    if (!at) return '';
    var mins = Math.floor((Date.now() - at) / 60000);
    if (mins < 60) return 'من ' + num(mins) + ' دقيقة';
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return 'من ' + num(hrs) + ' ساعة';
    return 'من ' + num(Math.floor(hrs / 24)) + ' يوم';
  }
  function confirmMsg(o) {
    var u = userById2(o.clientId);
    return 'أهلاً ' + (u.name || '') + ' 👋 أوردرك رقم ' + (o.code || '') + ' من ' + shopName() + ' اتأكد وبقى تحت التنفيذ، الإجمالي ' + money(o.total || 0) + '. هنكلمك أول ما يتحرك.';
  }

  function confirmRow(o) {
    var u = userById2(o.clientId);
    var ph = waNum(u.phone || '');
    var h = '<div class="row" style="width:100%;display:block">'
      + '<div style="display:flex;gap:8px;align-items:center"><div class="thumb warn">' + ico('box', 18) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800">أوردر #' + e(o.code || o.id) + ' · ' + money(o.total || 0) + '</div>'
      + '<div class="hint">' + e(u.name || 'عميل') + (u.phone ? ' · ' + e(u.phone) : '') + (age(o) ? ' · ' + age(o) : '') + '</div></div></div>'
      + '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">'
      + '<button class="b2" style="flex:1;min-width:45%" data-act="aq32-confirm" data-id="' + e(o.id) + '">أكد الأوردر</button>';
    if (ph) h += '<a class="btn soft" style="flex:1;min-width:45%;text-align:center;text-decoration:none" href="https://wa.me/' + e(ph) + '?text=' + encodeURIComponent(confirmMsg(o)) + '" target="_blank" rel="noopener">واتساب تأكيد</a>';
    h += '</div></div>';
    return h;
  }

  function confirmqScreen() {
    var list = pending();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>أوردرات محتاجة تأكيد</h3><div class="hint">كل أوردر جديد لسه ما اتأكدش. أكده بضغطة، أو ابعت للعميل رسالة تأكيد على واتساب.</div>'
      + '<div class="kpi" style="margin-top:10px"><div class="hint">مستنية تأكيد</div><div style="font-weight:900;font-size:20px">' + num(list.length) + '</div></div></div>';
    h += '<div class="c2"><h3>الأوردرات (' + num(list.length) + ')</h3>';
    if (!list.length) h += '<div class="hint">مفيش أوردرات مستنية تأكيد. تمام.</div>';
    else list.forEach(function (o) { h += confirmRow(o); });
    h += '</div></div>';
    return h;
  }

  function topCustomers(days) {
    var since = Date.now() - (days || 90) * DAY;
    var tally = {};
    (state.orders || []).forEach(function (o) {
      if (!o || !o.id || !o.clientId) return;
      if (String(o.status) === 'cancelled' || String(o.status) === 'canceled') return;
      if (Number(o.createdAt || 0) < since) return;
      var t = tally[o.clientId] || { id: o.clientId, total: 0, n: 0 };
      t.total += Number(o.total || 0); t.n += 1;
      tally[o.clientId] = t;
    });
    var arr = Object.keys(tally).map(function (k) { return tally[k]; });
    arr.sort(function (a, b) { return b.total - a.total; });
    return arr.slice(0, 5).map(function (r) { var u = userById2(r.id); r.name = u.name || 'عميل'; r.phone = u.phone || ''; return r; });
  }

  function topCard() {
    var top = topCustomers(90);
    if (!top.length) return '';
    var h = '<div class="c2"><div style="display:flex;gap:10px;align-items:center"><div class="thumb ok">' + ico('users', 20) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800;font-size:14px">أفضل العملاء</div><div class="hint">آخر 90 يوم</div></div></div>';
    top.slice(0, 3).forEach(function (r) {
      h += '<div style="display:flex;gap:8px;align-items:center;margin-top:10px">'
        + '<div style="flex:1"><div style="font-weight:700;font-size:13px">' + e(r.name) + '</div><div class="hint">' + num(r.n) + ' أوردر</div></div>'
        + '<div style="font-weight:800">' + money(r.total) + '</div></div>';
    });
    h += '<button class="btn soft block" style="margin-top:10px" data-act="aq32-top">شوف كل العملاء</button></div>';
    return h;
  }

  function topScreen() {
    var top = topCustomers(365);
    var h = '<div class="aq20"><div class="c2"><h3>أفضل العملاء</h3><div class="hint">مرتبين بإجمالي اللي دفعوه في آخر سنة (بدون الأوردرات الملغية).</div></div>';
    h += '<div class="c2">';
    if (!top.length) h += '<div class="hint">لسه مفيش أوردرات.</div>';
    top.forEach(function (r) {
      var ph = waNum(r.phone || '');
      h += '<div class="row" style="width:100%;display:block"><div style="display:flex;gap:8px;align-items:center">'
        + '<div class="thumb">' + ico('users', 18) + '</div>'
        + '<div style="flex:1"><div style="font-weight:800">' + e(r.name) + '</div><div class="hint">' + num(r.n) + ' أوردر' + (r.phone ? ' · ' + e(r.phone) : '') + '</div></div>'
        + '<div style="font-weight:800">' + money(r.total) + '</div></div>';
      if (ph) h += '<div style="margin-top:8px"><a class="btn soft block" style="text-align:center;text-decoration:none" href="https://wa.me/' + e(ph) + '?text=' + encodeURIComponent('شكراً ليك على ثقتك في ' + shopName() + ' 🌟') + '" target="_blank" rel="noopener">ابعتله شكر واتساب</a></div>';
      h += '</div>';
    });
    h += '</div></div>';
    return h;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list)) {
        if (!list.some(function (s) { return s && s.t === 'confirmq'; })) list.push({ t: 'confirmq', n: 'أوردرات محتاجة تأكيد', d: 'أكد الأوردرات الجديدة بضغطة', i: 'box', r: 'admin' });
        if (!list.some(function (s) { return s && s.t === 'topcust'; })) list.push({ t: 'topcust', n: 'أفضل العملاء', d: 'أكبر العملاء وأكثرهم شراء', i: 'users', r: 'admin' });
      }
    } catch (x) {}
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro32) return;
    var prev = window.screen;
    var w = function (u) {
      try {
        if (ui.tab === 'confirmq') return confirmqScreen();
        if (ui.tab === 'topcust') return topScreen();
      } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') {
          h = h + '<button class="row" style="width:100%" data-act="aq32-open" data-tab="confirmq"><div class="thumb warn">' + ico('box', 18) + '</div>'
            + '<div class="row-main"><div class="row-title">أوردرات محتاجة تأكيد</div><div class="row-sub">أكد بضغطة أو ابعت واتساب</div></div><span class="chev">' + ico('chev', 16) + '</span></button>'
            + '<button class="row" style="width:100%" data-act="aq32-open" data-tab="topcust"><div class="thumb ok">' + ico('users', 18) + '</div>'
            + '<div class="row-main"><div class="row-title">أفضل العملاء</div><div class="row-sub">مين بيشتري أكتر</div></div><span class="chev">' + ico('chev', 16) + '</span></button>';
        }
        if (u && u.role !== 'client' && ui.tab === 'home') h = h + topCard();
      } catch (x) {}
      return h;
    };
    w.__pro32 = true;
    window.screen = w;
  }
  hook();
  register();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('aq32') !== 0) return;
    if (act === 'aq32-open') {
      ev.preventDefault();
      ui.tab = t.getAttribute('data-tab') || 'confirmq';
      try { render({ animate: true }); } catch (x) { render(); }
      return;
    }
    if (act === 'aq32-top') {
      ev.preventDefault();
      ui.tab = 'topcust';
      try { render({ animate: true }); } catch (x) { render(); }
      return;
    }
    if (act === 'aq32-confirm') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      var u = meU();
      (state.orders || []).forEach(function (o) {
        if (o && o.id === id && String(o.status) === 'new') {
          o.status = 'confirmed';
          o.history = Array.isArray(o.history) ? o.history : [];
          o.history.push({ at: Date.now(), by: u.id || 'owner', status: 'confirmed' });
        }
      });
      save();
      ok('الأوردر اتأكد');
      render();
      return;
    }
  });

  window.aquaPro32 = { pending: pending, topCustomers: topCustomers, confirmMsg: confirmMsg };
})();
