/* js/pro15.js - KPI dashboard on home, top customers/products, month comparison */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function cur() { return (state.settings && state.settings.currency) || 'ج.م'; }
  function userOf(id) { try { return userById(id); } catch (x) { return (state.users || []).filter(function (u) { return u.id === id; })[0]; } }
  function orders() { return (state.orders || []); }
  function ym(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function dayISO(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function kpiCfg() {
    state.settings = state.settings || {};
    if (!state.settings.kpi) state.settings.kpi = {};
    var k = state.settings.kpi;
    if (!k.tiles) k.tiles = { today: true, month: true, unpaid: true, jobs: true, alerts: true };
    return k;
  }
  var TILE_LABEL = { today: 'مبيعات النهاردة', month: 'مبيعات الشهر', unpaid: 'لسه متحصلة', jobs: 'مهام مفتوحة', alerts: 'تنبيهات مهمة' };
  function stats() {
    var os = orders();
    var today = 0, month = 0, unpaidAmt = 0, unpaidN = 0;
    var m = ym(Date.now());
    os.forEach(function (o) {
      var t = Number(o.total || 0);
      if (o.createdAt && dayISO(o.createdAt) === dayISO(Date.now())) today += t;
      if (o.createdAt && ym(o.createdAt) === m) month += t;
      if (!o.paidAt && o.status !== 'canceled') { unpaidAmt += t; unpaidN += 1; }
    });
    var openJobs = (state.jobs || []).filter(function (j) { return j.status !== 'done' && j.status !== 'canceled'; }).length;
    var lowStock = Number((state.settings.pro || {}).lowStockDefault || 3);
    var lowN = (state.products || []).filter(function (p) { return Number(p.stock || 0) <= lowStock; }).length;
    return { today: today, month: month, unpaidAmt: unpaidAmt, unpaidN: unpaidN, openJobs: openJobs, alerts: lowN + unpaidN };
  }
  function kpiCard() {
    var c = kpiCfg(), s = stats(), t = c.tiles;
    var tiles = [];
    if (t.today) tiles.push('<div class="stat"><div class="k">' + e(TILE_LABEL.today) + '</div><div class="v">' + e(num(Math.round(s.today))) + '</div></div>');
    if (t.month) tiles.push('<div class="stat"><div class="k">' + e(TILE_LABEL.month) + '</div><div class="v">' + e(num(Math.round(s.month))) + '</div></div>');
    if (t.unpaid) tiles.push('<div class="stat"><div class="k">' + e(TILE_LABEL.unpaid) + '</div><div class="v">' + e(num(Math.round(s.unpaidAmt))) + '</div></div>');
    if (t.jobs) tiles.push('<div class="stat"><div class="k">' + e(TILE_LABEL.jobs) + '</div><div class="v">' + num(s.openJobs) + '</div></div>');
    if (t.alerts) tiles.push('<div class="stat"><div class="k">' + e(TILE_LABEL.alerts) + '</div><div class="v">' + num(s.alerts) + '</div></div>');
    if (!tiles.length) return '';
    return '<div class="card aq-kpi"><div class="stats">' + tiles.join('') + '</div>' +
      '<div class="hint" style="margin-top:8px">أرقام النهاردة والشهر بتتحدث لوحدها. تقدر تظبط المؤشرات من التنبيهات الذكية.</div></div>';
  }
  function injectKpi() {
    if (ui.tab !== 'home') return;
    var u = me();
    if (!u || u.role === 'client') return;
    var main = document.getElementById('main');
    if (!main) return;
    var existing = document.getElementById('aq-kpi-card');
    if (existing) {
      var fresh = kpiCard();
      if (existing.getAttribute('data-sig') !== String(stats().today) + '|' + String(stats().month) + '|' + String(stats().unpaidAmt) + '|' + String(stats().openJobs)) {
        existing.outerHTML = fresh ? fresh.replace('<div class="card aq-kpi">', '<div id="aq-kpi-card" data-sig="' + String(stats().today) + '|' + String(stats().month) + '|' + String(stats().unpaidAmt) + '|' + String(stats().openJobs) + '" class="card aq-kpi">') : '';
      }
      return;
    }
    var html = kpiCard();
    if (!html) return;
    var sig = String(stats().today) + '|' + String(stats().month) + '|' + String(stats().unpaidAmt) + '|' + String(stats().openJobs);
    html = html.replace('<div class="card aq-kpi">', '<div id="aq-kpi-card" data-sig="' + sig + '" class="card aq-kpi">');
    var head = main.querySelector('.page-head');
    if (head && head.nextSibling) head.insertAdjacentHTML('afterend', html);
    else main.insertAdjacentHTML('afterbegin', html);
  }
  function kpiSettingsCard() {
    var c = kpiCfg();
    var h = '<div class="sec-title">مؤشرات الرئيسية</div><div class="card"><form data-form="aq-kpi">';
    Object.keys(TILE_LABEL).forEach(function (k) {
      h += '<div class="field"><label for="aq-k-' + k + '">' + e(TILE_LABEL[k]) + '</label><select class="select" id="aq-k-' + k + '" name="' + k + '"><option value="1"' + (c.tiles[k] ? ' selected' : '') + '>ظاهر</option><option value="0"' + (!c.tiles[k] ? ' selected' : '') + '>مخفي</option></select></div>';
    });
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ المؤشرات</button></form></div>';
    return h;
  }
  function injectKpiSettings() {
    if (document.getElementById('aq-kpi-settings')) return;
    var anchor = document.getElementById('aq-price-card') || document.getElementById('aq-promo-card');
    if (!anchor) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-kpi-settings';
    wrap.innerHTML = kpiSettingsCard();
    anchor.insertAdjacentElement('afterend', wrap);
  }

  /* ---------- insights ---------- */
  function monthTotals(m) {
    var list = orders().filter(function (o) { return o.createdAt && ym(o.createdAt) === m; });
    var total = list.reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
    return { n: list.length, total: total };
  }
  function prevMonth(m) { var p = m.split('-'); var d = new Date(Number(p[0]), Number(p[1]) - 2, 1); return ym(d.getTime()); }
  function insScreen() {
    var m = ym(Date.now()), pm = prevMonth(m);
    var a = monthTotals(m), b = monthTotals(pm);
    var growth = b.total > 0 ? Math.round(((a.total - b.total) / b.total) * 100) : null;
    var h = '<div class="page-head"><div><h1 class="page-title">أفضل العملاء والمنتجات</h1><div class="page-sub">مقارنة الشهر باللي فات</div></div></div>';
    h += '<div class="card"><div class="stats">' +
      '<div class="stat"><div class="k">مبيعات الشهر</div><div class="v">' + e(num(Math.round(a.total))) + '</div></div>' +
      '<div class="stat"><div class="k">الشهر اللي فات</div><div class="v">' + e(num(Math.round(b.total))) + '</div></div>' +
      '<div class="stat"><div class="k">طلبات الشهر</div><div class="v">' + num(a.n) + '</div></div>' +
      '<div class="stat"><div class="k">التغير</div><div class="v">' + (growth == null ? '—' : (growth >= 0 ? '+' : '') + num(growth) + '%') + '</div></div></div>' +
      '<div class="hint" style="margin-top:8px">' + (growth == null ? 'مفيش مبيعات الشهر اللي فات للمقارنة.' : (growth >= 0 ? 'نمو ' + num(growth) + '% عن الشهر اللي فات.' : 'نزول ' + num(-growth) + '% عن الشهر اللي فات.')) + '</div></div>';
    var byUser = {};
    orders().forEach(function (o) {
      var k = o.clientId || 'unknown';
      byUser[k] = byUser[k] || { total: 0, n: 0 };
      byUser[k].total += Number(o.total || 0); byUser[k].n += 1;
    });
    var topU = Object.keys(byUser).map(function (k) { return { id: k, t: byUser[k].total, n: byUser[k].n }; }).sort(function (x, y) { return y.t - x.t; }).slice(0, 5);
    h += '<div class="sec-title">أفضل العملاء</div>';
    if (!topU.length) h += '<div class="card"><div class="hint">مفيش عملاء اشتروا لسه.</div></div>';
    else h += '<div class="list">' + topU.map(function (x, i) {
      var u = userOf(x.id) || {};
      return '<div class="row"><div class="row-main"><div class="row-title">' + num(i + 1) + '. ' + e(u.name || 'عميل') + '</div><div class="row-sub">' + num(x.n) + ' طلب · ' + e(money(Math.round(x.t))) + '</div></div></div>';
    }).join('') + '</div>';
    var byProd = {};
    orders().forEach(function (o) {
      (o.items || []).forEach(function (it) {
        var k = it.pid || it.name;
        byProd[k] = byProd[k] || { name: it.name, qty: 0, rev: 0 };
        byProd[k].qty += Number(it.qty || 0);
        byProd[k].rev += Number(it.price || 0) * Number(it.qty || 0);
      });
    });
    var topP = Object.keys(byProd).map(function (k) { return byProd[k]; }).sort(function (x, y) { return y.rev - x.rev; }).slice(0, 5);
    h += '<div class="sec-title">أفضل المنتجات</div>';
    if (!topP.length) h += '<div class="card"><div class="hint">مفيش مبيعات منتجات لسه.</div></div>';
    else h += '<div class="list">' + topP.map(function (x, i) {
      return '<div class="row"><div class="row-main"><div class="row-title">' + num(i + 1) + '. ' + e(x.name || '') + '</div><div class="row-sub">' + num(x.qty) + ' قطعة · ' + e(money(Math.round(x.rev))) + '</div></div></div>';
    }).join('') + '</div>';
    return h;
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-pro15-more')) return;
    var host = document.getElementById('aq-pro14-more') || document.getElementById('aq-pro13-more') || document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro15-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px"><button class="row" data-act="aq-go15" data-tab="insights"><div class="row-main"><div class="row-title">أفضل العملاء والمنتجات</div><div class="row-sub">مقارنة الشهر باللي فات</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute || f.getAttribute('data-form') !== 'aq-kpi') return;
    ev.preventDefault(); ev.stopPropagation();
    var c = kpiCfg();
    Object.keys(TILE_LABEL).forEach(function (k) {
      var el = f.querySelector('[name="' + k + '"]');
      if (el) c.tiles[k] = el.value === '1';
    });
    save(); ok('اتحفظت المؤشرات');
    var w = document.getElementById('aq-kpi-card'); if (w) w.remove();
    try { render(); } catch (x) {}
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    if (t.getAttribute('data-act') === 'aq-go15') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro15) return;
    var prev = window.screen;
    var w = function () {
      try { if (ui.tab === 'insights') return insScreen(); } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro15 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectKpi(); } catch (x) {} try { injectKpiSettings(); } catch (x) {} try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro15 = { stats: stats, kpiCfg: kpiCfg, insScreen: insScreen };
})();
