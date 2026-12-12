/* js/pro34.js - daily briefing hub that pulls counts from the other tools */
(function () {
  'use strict';

  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(Math.round(n || 0)); }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }

  var DAY = 86400000;

  function safe(fn, dflt) { try { var v = fn(); return (v === undefined || v === null) ? dflt : v; } catch (x) { return dflt; } }

  function counts() {
    var out = {};
    out.pending = safe(function () { return window.aquaPro32 ? window.aquaPro32.pending().length : 0; }, 0);
    out.overdue = safe(function () { return window.aquaPro29 ? window.aquaPro29.orderRows().length + window.aquaPro29.jobRows().length : 0; }, 0);
    out.lapsed = safe(function () { return window.aquaPro33 ? window.aquaPro33.rows().length : 0; }, 0);
    out.lowstock = safe(function () {
      return (state.products || []).filter(function (p) { return p && Number(p.minQty || 0) > 0 && Number(p.qty || 0) <= Number(p.minQty || 0); }).length;
    }, 0);
    out.lowreviews = safe(function () {
      var n = 0;
      (state.orders || []).forEach(function (o) { if (o && Number(o.rating) > 0 && Number(o.rating) <= 3) n++; });
      (state.jobs || []).forEach(function (j) { if (j && Number(j.rating) > 0 && Number(j.rating) <= 3) n++; });
      return n;
    }, 0);
    out.today = safe(function () {
      var t0 = new Date(); t0.setHours(0, 0, 0, 0);
      var start = t0.getTime(), end = start + DAY;
      return (state.jobs || []).filter(function (j) { if (!j || !j.id || j.done) return false; var at = Number(j.at || j.date || j.scheduledAt || 0); return at >= start && at < end; }).length;
    }, 0);
    out.total = out.pending + out.overdue + out.lapsed + out.lowstock + out.lowreviews + out.today;
    return out;
  }

  function itemRow(tab, icon, title, sub, n) {
    var badge = n ? '<span style="font-weight:900;color:#0f4c46">' + num(n) + '</span>' : '<span class="hint">تمام</span>';
    return '<button class="row" style="width:100%" data-act="aq34-go" data-tab="' + e(tab) + '"><div class="thumb' + (n ? ' warn' : '') + '">' + ico(icon, 18) + '</div>'
      + '<div class="row-main"><div class="row-title">' + e(title) + '</div><div class="row-sub">' + e(sub) + '</div></div>' + badge + '</button>';
  }

  function briefingScreen() {
    var c = counts();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>المتابعة اليومية</h3><div class="hint">كل حاجة محتاجة منك النهاردة في شاشة واحدة. دوس على أي سطر تروح له.</div>'
      + '<div style="display:flex;gap:8px;margin-top:10px"><div class="kpi" style="flex:1"><div class="hint">محتاج تدخل</div><div style="font-weight:900;font-size:22px">' + num(c.total) + '</div></div>'
      + '<div class="kpi" style="flex:1"><div class="hint">مهام النهاردة</div><div style="font-weight:900;font-size:22px">' + num(c.today) + '</div></div></div></div>';
    h += '<div class="c2"><h3>اللي محتاج تدخل</h3>';
    h += itemRow('confirmq', 'box', 'أوردرات محتاجة تأكيد', 'أوردرات جديدة لسه ما اتأكدتش', c.pending);
    h += itemRow('overdue', 'alert', 'متأخرات', 'أوردرات وصيانات عدّت ميعادها', c.overdue);
    h += itemRow('lowstock', 'alert', 'مخزون ناقص', 'أصناف تحت الحد الأدنى', c.lowstock);
    h += itemRow('lapsed', 'users', 'عملاء غايبين', 'بقالهم فترة مجابوش', c.lapsed);
    h += itemRow('reviews', 'star', 'تقييمات محتاجة متابعة', 'تقييم 3 نجوم أو أقل', c.lowreviews);
    h += itemRow('techday', 'wrench', 'يوم الفني', 'مهام النهاردة والمتأخرة', c.today);
    h += '</div></div>';
    return h;
  }

  function homeCard() {
    var c = counts();
    if (!c.total) return '';
    return '<div class="c2"><div style="display:flex;gap:10px;align-items:center"><div class="thumb">' + ico('grid', 20) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800;font-size:14px">المتابعة اليومية</div><div class="hint">' + num(c.total) + ' حاجة محتاجة منك</div></div></div>'
      + '<button class="btn soft block" style="margin-top:10px" data-act="aq34-go" data-tab="briefing">افتح المتابعة</button></div>';
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (s) { return s && s.t === 'briefing'; })) {
        list.push({ t: 'briefing', n: 'المتابعة اليومية', d: 'كل حاجة محتاجة منك النهاردة في شاشة', i: 'grid', r: 'admin' });
      }
    } catch (x) {}
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro34) return;
    var prev = window.screen;
    var w = function (u) {
      try { if (ui.tab === 'briefing') return briefingScreen(); } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') {
          h = h + '<button class="row" style="width:100%" data-act="aq34-go" data-tab="briefing"><div class="thumb">' + ico('grid', 18) + '</div>'
            + '<div class="row-main"><div class="row-title">المتابعة اليومية</div><div class="row-sub">كل اللي محتاج تدخل في شاشة واحدة</div></div><span class="chev">' + ico('chev', 16) + '</span></button>';
        }
        if (u && u.role !== 'client' && ui.tab === 'home') h = h + homeCard();
      } catch (x) {}
      return h;
    };
    w.__pro34 = true;
    window.screen = w;
  }
  hook();
  register();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    if ((t.getAttribute('data-act') || '') !== 'aq34-go') return;
    ev.preventDefault();
    ui.tab = t.getAttribute('data-tab') || 'briefing';
    try { render({ animate: true }); } catch (x) { render(); }
  });

  window.aquaPro34 = { counts: counts };
})();
