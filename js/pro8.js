/* js/pro8.js - staff discount ceiling, manager approval, and a log of every discount */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function pro() { state.settings = state.settings || {}; state.settings.pro = state.settings.pro || {}; if (state.settings.pro.discountCeiling == null) state.settings.pro.discountCeiling = 10; return state.settings.pro; }
  function reqs() { if (!Array.isArray(state.discountRequests)) state.discountRequests = []; return state.discountRequests; }
  function log() { if (!Array.isArray(state.discountLog)) state.discountLog = []; return state.discountLog; }
  function orderById2(id) { try { return orderById(id); } catch (x) { return (state.orders || []).filter(function (o) { return o.id === id; })[0]; } }
  function ceilingOf(u) {
    var own = u && u.discountCeiling != null ? Number(u.discountCeiling) : null;
    if (own != null && isFinite(own)) return own;
    return Number(pro().discountCeiling || 0);
  }
  function canApprove() { var r = (me() || {}).role; return r === 'admin' || r === 'manager'; }
  function applyDiscount(o, pct, by, approvedBy) {
    var amount = Math.round(Number(o.total || 0) * pct) / 100;
    amount = Math.max(0, Math.min(amount, Number(o.total || 0)));
    o.extraDiscount = Number(o.extraDiscount || 0) + amount;
    o.total = Math.max(0, Math.round((Number(o.total || 0) - amount) * 100) / 100);
    o.history = o.history || [];
    o.history.push({ status: 'discount', at: Date.now(), by: by });
    log().unshift({ at: Date.now(), orderId: o.id, code: o.code, pct: pct, amount: amount, by: by, approvedBy: approvedBy || null });
    return amount;
  }

  /* ---------- card inside the order sheet ---------- */
  function injectOrderCard() {
    var sh = $('.sheet');
    if (!sh || sh.querySelector('.aq-disc-card')) return;
    var u = me();
    if (!u || u.role === 'client') return;
    var title = $('#sheet-title');
    if (!title || title.textContent.indexOf('الطلب') < 0) return;
    var id = null;
    var btn = sh.querySelector('[data-act="order-next"]');
    if (btn) id = btn.getAttribute('data-id');
    if (!id) { var ib = sh.querySelector('[data-act="invoice-print"]'); if (ib) id = ib.getAttribute('data-id'); }
    if (!id) return;
    var o = orderById2(id);
    if (!o) return;
    var ceil = ceilingOf(u);
    var box = document.createElement('div');
    box.className = 'aq-disc-card card';
    box.style.marginTop = '12px';
    box.innerHTML = '<div class="sec-title" style="margin-top:0">خصم على الطلب</div>' +
      (o.extraDiscount ? '<div class="hint" style="margin-bottom:8px">فيه خصم متطبق: ' + e(money(Math.round(o.extraDiscount))) + '</div>' : '') +
      '<form data-form="aq-disc"><input type="hidden" name="oid" value="' + e(o.id) + '">' +
      '<div class="field"><label for="aq-d-pct">نسبة الخصم %</label><input class="input" id="aq-d-pct" name="pct" inputmode="decimal" placeholder="0"></div>' +
      '<div class="field"><label for="aq-d-reason">السبب (اختياري)</label><input class="input" id="aq-d-reason" name="reason" placeholder="عميل قديم، تعويض..."></div>' +
      '<button class="btn btn-primary btn-block" type="submit">تطبيق الخصم</button></form>' +
      '<div class="hint" style="margin-top:8px">الحد المسموح ليك من غير موافقة: ' + e(num(ceil)) + '%. أي خصم أكبر بيروح لموافقة المدير.</div>';
    sh.appendChild(box);
  }

  /* ---------- approvals screen ---------- */
  function screen() {
    var list = reqs(), lg = log();
    var pend = list.filter(function (r) { return r.status === 'pending'; });
    var h = '<div class="page-head"><div><h1 class="page-title">الخصومات والموافقات</h1><div class="page-sub">حد كل موظف، موافقات المدير، وسجل كل خصم</div></div></div>';
    h += '<div class="card"><div class="stats"><div class="stat"><div class="k">مستنية موافقة</div><div class="v">' + num(pend.length) + '</div></div><div class="stat"><div class="k">خصومات مسجلة</div><div class="v">' + num(lg.length) + '</div></div></div>' +
      '<div class="hint" style="margin-top:8px">الحد الافتراضي للموظف: ' + e(num(pro().discountCeiling)) + '% — بيتغير من الإعدادات، ولكل موظف حد خاص من ملفه.</div></div>';
    h += '<div class="sec-title">طلبات مستنية موافقة</div>';
    if (!pend.length) h += '<div class="empty"><h4>مفيش طلبات</h4><p>أي خصم أكبر من حد الموظف هيظهر هنا.</p></div>';
    else h += '<div class="list">' + pend.map(function (r) {
      var o = orderById2(r.orderId) || {};
      return '<div class="row"><div class="row-main"><div class="row-title">طلب #' + e(o.code || '-') + ' · خصم ' + e(num(r.pct)) + '%</div><div class="row-sub">' + e(r.byName || r.by || '') + (r.reason ? ' · ' + e(r.reason) : '') + '</div></div><div class="row-end">' +
        (canApprove() ? '<button class="btn btn-primary" data-act="aq-dok" data-id="' + e(r.id) + '">موافقة</button><button class="btn" data-act="aq-dno" data-id="' + e(r.id) + '">رفض</button>' : '<span class="pill">مستنية</span>') +
        '</div></div>';
    }).join('') + '</div>';
    h += '<div class="sec-title">سجل الخصومات</div>';
    if (!lg.length) h += '<div class="empty"><h4>مفيش خصومات لسه</h4><p>كل خصم بيتسجل هنا باسم اللي عمله.</p></div>';
    else h += '<div class="list">' + lg.slice(0, 40).map(function (x) {
      var d = new Date(x.at);
      return '<div class="row"><div class="row-main"><div class="row-title">#' + e(x.code || '-') + ' · ' + e(num(x.pct)) + '% = ' + e(money(Math.round(x.amount))) + '</div><div class="row-sub">' + e(d.toLocaleDateString('ar-EG')) + ' · ' + e(x.byName || x.by || '') + (x.approvedBy ? ' · بموافقة ' + e(x.approvedBy) : '') + '</div></div></div>';
    }).join('') + '</div>';
    return h;
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-disc-more')) return;
    var host = document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var pend = reqs().filter(function (r) { return r.status === 'pending'; }).length;
    var wrap = document.createElement('div');
    wrap.id = 'aq-disc-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px"><button class="row" data-act="aq-go-disc"><div class="row-main"><div class="row-title">الخصومات والموافقات</div><div class="row-sub">حد كل موظف وسجل الخصومات</div></div><div class="row-end">' + (pend ? '<span class="pill bad">' + num(pend) + '</span>' : '<span class="chev">›</span>') + '</div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  /* ---------- events ---------- */
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute || f.getAttribute('data-form') !== 'aq-disc') return;
    ev.preventDefault(); ev.stopPropagation();
    var oid = (f.querySelector('[name="oid"]') || {}).value;
    var pct = Number((f.querySelector('[name="pct"]') || {}).value || 0);
    var reason = ((f.querySelector('[name="reason"]') || {}).value || '').trim();
    if (!oid) { bad('الطلب مش محدد'); return; }
    if (!isFinite(pct) || pct <= 0 || pct > 90) { bad('النسبة لازم تكون بين 1 و 90'); return; }
    var o = orderById2(oid);
    if (!o) { bad('الطلب مش موجود'); return; }
    var u = me();
    var ceil = ceilingOf(u);
    if (pct <= ceil) {
      var amt = applyDiscount(o, pct, u.id, null);
      var last = log()[0]; if (last) last.byName = u.name;
      save(); ok('اتطبق خصم ' + pct + '% (' + Math.round(amt) + ')');
      try { closeSheet(); } catch (x) {}
      try { render(); } catch (x) {}
      return;
    }
    reqs().unshift({ id: 'dr' + Math.random().toString(36).slice(2, 8), orderId: o.id, pct: pct, reason: reason, by: u.id, byName: u.name, at: Date.now(), status: 'pending' });
    save(); ok('الخصم أكبر من حدك، اتبعت لموافقة المدير');
    try { closeSheet(); } catch (x) {}
    try { render(); } catch (x) {}
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go-disc') {
      ev.preventDefault(); ev.stopPropagation();
      ui.tab = 'discounts'; render(); return;
    }
    if (act === 'aq-dok' || act === 'aq-dno') {
      ev.preventDefault(); ev.stopPropagation();
      if (!canApprove()) { bad('الموافقة للمدير أو الإدارة بس'); return; }
      var id = t.getAttribute('data-id');
      var r = reqs().filter(function (x) { return x.id === id; })[0];
      if (!r) return;
      if (act === 'aq-dno') { r.status = 'rejected'; r.decidedAt = Date.now(); r.decidedBy = me().id; save(); render(); return; }
      var o = orderById2(r.orderId);
      if (!o) { bad('الطلب مش موجود'); return; }
      applyDiscount(o, Number(r.pct), r.by, me().name || me().id);
      var lg = log()[0]; if (lg) { lg.byName = r.byName; }
      r.status = 'approved'; r.decidedAt = Date.now(); r.decidedBy = me().id;
      save(); ok('اتوافق على الخصم واتطبق'); render(); return;
    }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro8) return;
    var prev = window.screen;
    var w = function () {
      try { if (ui.tab === 'discounts') return screen(); } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro8 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectOrderCard(); } catch (x) {} try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro8 = { ceilingOf: ceilingOf, applyDiscount: applyDiscount, reqs: reqs, log: log, screen: screen };
})();
