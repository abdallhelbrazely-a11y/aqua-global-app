/* js/pro30.js - per-order WhatsApp messages, receipt copy, weekly summary card, technician day */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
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

  var DAY = 86400000;
  var LABEL = { new: 'جديد', confirmed: 'مؤكد', preparing: 'قيد التحضير', progress: 'قيد التنفيذ', shipped: 'في الطريق', delivered: 'تم التسليم', cancelled: 'ملغي', canceled: 'ملغي' };
  function stLabel(s) { return LABEL[s] || s || 'مفتوح'; }

  function tpl() {
    state.settings = state.settings || {};
    var t = state.settings.msg30 = state.settings.msg30 || {};
    if (!t.confirm) t.confirm = 'أهلاً {name} 👋 أوردرك رقم {code} من {shop} اتأكد وبقى تحت التنفيذ. الإجمالي {total}. هنكلمك أول ما يتحرك.';
    if (!t.onway) t.onway = 'أهلاً {name}، أوردرك رقم {code} من {shop} في الطريق ليك دلوقتي 🚚 خليك متاح على الرقم ده.';
    if (!t.thanks) t.thanks = 'شكراً {name} 🌟 نورت {shop}. لو الخدمة عجبتك يهمنا رأيك، ولو في أي حاجة مش مظبوطة كلمنا على طول.';
    return t;
  }
  function fill(s, o) {
    var u = userById2(o.clientId);
    return String(s)
      .replace(/\{name\}/g, u.name || 'عميلنا')
      .replace(/\{code\}/g, String(o.code || o.id || ''))
      .replace(/\{total\}/g, money(o.total || 0))
      .replace(/\{shop\}/g, shopName());
  }
  function waTo(o, text) {
    var u = userById2(o.clientId);
    var n = waNum(u.phone || '');
    if (!n) return '';
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
  }

  function ordersSorted() {
    return (state.orders || []).slice().filter(function (o) { return o && o.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }

  function receipt(o) {
    var u = userById2(o.clientId);
    var lines = [shopName(), 'إيصال أوردر #' + (o.code || o.id), 'العميل: ' + (u.name || '')];
    (o.items || []).forEach(function (it) {
      lines.push('- ' + (it.name || '') + ' × ' + (it.qty || 1) + ' = ' + money((it.price || 0) * (it.qty || 1)));
    });
    lines.push('الإجمالي: ' + money(o.total || 0));
    if (o.address) lines.push('العنوان: ' + o.address);
    return lines.join('\n');
  }

  function ordermsgScreen() {
    var q = String(ui.aq30q || '').trim().toLowerCase();
    var list = ordersSorted().filter(function (o) {
      if (!q) return true;
      var u = userById2(o.clientId);
      return (String(o.code || '') + ' ' + (u.name || '') + ' ' + (u.phone || '')).toLowerCase().indexOf(q) > -1;
    }).slice(0, 25);
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>رسائل الأوردرات</h3>'
      + '<div class="hint">رسالة واتساب جاهزة لكل عميل بضغطة: تأكيد الأوردر، إنه في الطريق، وشكر بعد الخدمة. وكمان نسخة إيصال نصية.</div>'
      + '<div style="display:flex;gap:8px;margin-top:10px"><input id="aq30-q" value="' + e(q) + '" placeholder="كود أو اسم عميل" style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)">'
      + '<button class="b2" data-act="aq30-filter">ابحث</button></div></div>';
    h += '<div class="c2"><h3>الأوردرات (' + num(list.length) + ')</h3>';
    if (!list.length) h += '<div class="hint">مفيش أوردر مطابق.</div>';
    list.forEach(function (o) {
      var u = userById2(o.clientId);
      var c1 = waTo(o, fill(tpl().confirm, o));
      var c2 = waTo(o, fill(tpl().onway, o));
      var c3 = waTo(o, fill(tpl().thanks, o));
      h += '<div class="row" style="width:100%;display:block">'
        + '<div style="display:flex;gap:8px;align-items:center"><div class="thumb">' + ico('box', 18) + '</div>'
        + '<div style="flex:1"><div style="font-weight:800">أوردر #' + e(o.code || o.id) + ' · ' + stLabel(o.status) + '</div>'
        + '<div class="hint">' + e(u.name || 'عميل') + (u.phone ? ' · ' + e(u.phone) : '') + ' · ' + money(o.total || 0) + '</div></div></div>'
        + '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">';
      if (c1) h += '<a class="btn soft" style="flex:1;min-width:45%;text-align:center;text-decoration:none" href="' + e(c1) + '" target="_blank" rel="noopener">تأكيد</a>';
      if (c2) h += '<a class="btn soft" style="flex:1;min-width:45%;text-align:center;text-decoration:none" href="' + e(c2) + '" target="_blank" rel="noopener">في الطريق</a>';
      if (c3 && String(o.status) === 'delivered') h += '<a class="btn soft" style="flex:1;min-width:45%;text-align:center;text-decoration:none" href="' + e(c3) + '" target="_blank" rel="noopener">شكر بعد الخدمة</a>';
      h += '<button class="btn soft" style="flex:1;min-width:45%" data-act="aq30-receipt" data-id="' + e(o.id) + '">انسخ الإيصال</button>';
      h += '</div></div>';
    });
    h += '</div></div>';
    return h;
  }

  function weekStats() {
    var now = Date.now();
    var out = { cur: 0, prev: 0, n: 0, top: '' };
    var tally = {};
    (state.orders || []).forEach(function (o) {
      if (!o || !o.id) return;
      var at = Number(o.createdAt || 0);
      if (!at) return;
      if (String(o.status) === 'cancelled' || String(o.status) === 'canceled') return;
      var tot = Number(o.total || 0);
      if (at >= now - 7 * DAY) {
        out.cur += tot; out.n += 1;
        (o.items || []).forEach(function (it) { var k = it.name || '—'; tally[k] = (tally[k] || 0) + (it.qty || 1); });
      } else if (at >= now - 14 * DAY) { out.prev += tot; }
    });
    var best = '', bestN = 0;
    Object.keys(tally).forEach(function (k) { if (tally[k] > bestN) { bestN = tally[k]; best = k; } });
    out.top = best;
    out.pct = out.prev > 0 ? Math.round(((out.cur - out.prev) / out.prev) * 100) : null;
    return out;
  }

  function weekCard() {
    var s = weekStats();
    var line = s.pct === null ? (s.cur > 0 ? 'أول أسبوع فيه مبيعات' : 'لسه مفيش مبيعات') : ((s.pct >= 0 ? 'أعلى ' + num(s.pct) + '%' : 'أقل ' + num(Math.abs(s.pct)) + '%') + ' من الأسبوع اللي فات');
    return '<div class="c2"><div style="display:flex;gap:10px;align-items:center"><div class="thumb ok">' + ico('chart', 20) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800;font-size:14px">ملخص الأسبوع</div><div class="hint">آخر 7 أيام مقارنة باللي قبلهم</div></div></div>'
      + '<div style="display:flex;gap:8px;margin-top:10px">'
      + '<div class="kpi" style="flex:1"><div class="hint">مبيعات الأسبوع</div><div style="font-weight:900;font-size:18px">' + money(s.cur) + '</div></div>'
      + '<div class="kpi" style="flex:1"><div class="hint">أوردرات</div><div style="font-weight:900;font-size:18px">' + num(s.n) + '</div></div></div>'
      + '<div class="hint" style="margin-top:8px">' + e(line) + (s.top ? ' · أكثر صنف: ' + e(s.top) : '') + '</div></div>';
  }

  function todayStart() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function techJobs() {
    var out = { today: [], late: [] };
    var t0 = todayStart(), t1 = t0 + DAY;
    (state.jobs || []).forEach(function (j) {
      if (!j || !j.id) return;
      if (j.done || ['done', 'completed', 'finished', 'cancelled'].indexOf(String(j.status)) > -1) return;
      var at = Number(j.at || j.date || j.scheduledAt || 0);
      if (!at) return;
      if (at >= t0 && at < t1) out.today.push(j);
      else if (at < t0) out.late.push(j);
    });
    return out;
  }

  function jobRow(j) {
    var u = userById2(j.clientId || j.userId);
    var ph = digits(u.phone || '');
    var at = Number(j.at || j.date || j.scheduledAt || 0);
    var when = at ? new Date(at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '';
    var h = '<div class="row" style="width:100%;display:block">'
      + '<div style="display:flex;gap:8px;align-items:center"><div class="thumb">' + ico('wrench', 18) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800">' + e(j.title || j.name || 'مهمة صيانة') + (when ? ' · ' + e(when) : '') + '</div>'
      + '<div class="hint">' + e(u.name || 'عميل') + (ph ? ' · ' + e(ph) : '') + '</div></div></div>'
      + '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">';
    if (ph) {
      h += '<a class="btn soft" style="flex:1;min-width:30%;text-align:center;text-decoration:none" href="tel:' + e(ph) + '">اتصال</a>';
      h += '<a class="btn soft" style="flex:1;min-width:30%;text-align:center;text-decoration:none" href="https://wa.me/' + e(waNum(ph)) + '?text=' + encodeURIComponent('أهلاً ' + (u.name || '') + '، الفني في طريقه ليك دلوقتي من ' + shopName()) + '" target="_blank" rel="noopener">واتساب</a>';
    }
    h += '<button class="b2" style="flex:1;min-width:30%" data-act="aq30-job-done" data-id="' + e(j.id) + '">تم</button>';
    h += '</div></div>';
    return h;
  }

  function techdayScreen() {
    var j = techJobs();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>يوم الفني</h3><div class="hint">مهام النهاردة والمتأخرة في شاشة واحدة: كلّم العميل، ابعتله واتساب إن الفني في الطريق، أو علّم المهمة خلصت.</div></div>';
    h += '<div class="c2"><h3>النهاردة (' + num(j.today.length) + ')</h3>';
    if (!j.today.length) h += '<div class="hint">مفيش مهام متحددة النهاردة.</div>';
    else j.today.forEach(function (x) { h += jobRow(x); });
    h += '</div>';
    h += '<div class="c2"><h3>متأخرة (' + num(j.late.length) + ')</h3>';
    if (!j.late.length) h += '<div class="hint">مفيش مهام متأخرة.</div>';
    else j.late.forEach(function (x) { h += jobRow(x); });
    h += '</div></div>';
    return h;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list)) {
        if (!list.some(function (s) { return s && s.t === 'ordermsg'; })) list.push({ t: 'ordermsg', n: 'رسائل الأوردرات', d: 'واتساب جاهز لكل أوردر + إيصال', i: 'chat', r: 'admin' });
        if (!list.some(function (s) { return s && s.t === 'techday'; })) list.push({ t: 'techday', n: 'يوم الفني', d: 'مهام النهاردة والمتأخرة', i: 'wrench', r: 'all' });
      }
    } catch (x) {}
  }

  function navRows() {
    return '<button class="row" style="width:100%" data-act="aq30-open" data-tab="ordermsg"><div class="thumb">' + ico('chat', 18) + '</div>'
      + '<div class="row-main"><div class="row-title">رسائل الأوردرات</div><div class="row-sub">تأكيد / في الطريق / شكر + إيصال</div></div><span class="chev">' + ico('chev', 16) + '</span></button>'
      + '<button class="row" style="width:100%" data-act="aq30-open" data-tab="techday"><div class="thumb">' + ico('wrench', 18) + '</div>'
      + '<div class="row-main"><div class="row-title">يوم الفني</div><div class="row-sub">مهام النهاردة والمتأخرة</div></div><span class="chev">' + ico('chev', 16) + '</span></button>';
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro30) return;
    var prev = window.screen;
    var w = function (u) {
      try {
        if (ui.tab === 'ordermsg') return ordermsgScreen();
        if (ui.tab === 'techday') return techdayScreen();
      } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') h = h + navRows();
        if (u && u.role !== 'client' && ui.tab === 'home') h = h + weekCard();
      } catch (x) {}
      return h;
    };
    w.__pro30 = true;
    window.screen = w;
  }
  hook();
  register();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('aq30') !== 0) return;
    if (act === 'aq30-open') {
      ev.preventDefault();
      ui.tab = t.getAttribute('data-tab') || 'ordermsg';
      try { render({ animate: true }); } catch (x) { render(); }
      return;
    }
    if (act === 'aq30-filter') {
      ev.preventDefault();
      ui.aq30q = String((($('#aq30-q') || {}).value) || '');
      render();
      return;
    }
    if (act === 'aq30-receipt') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      var o = (state.orders || []).filter(function (x) { return x && x.id === id; })[0];
      if (!o) return;
      var txt = receipt(o);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
        else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      } catch (x) {}
      ok('اتنسخ الإيصال');
      return;
    }
    if (act === 'aq30-job-done') {
      ev.preventDefault();
      var jid = t.getAttribute('data-id');
      (state.jobs || []).forEach(function (j) {
        if (j && j.id === jid) { j.status = 'done'; j.done = true; j.doneAt = Date.now(); }
      });
      try { persistOrWarn(); } catch (x) {}
      ok('المهمة اتعلّمت خلصت');
      render();
      return;
    }
  });

  window.aquaPro30 = { weekStats: weekStats, techJobs: techJobs, receipt: receipt, tpl: tpl };
})();
