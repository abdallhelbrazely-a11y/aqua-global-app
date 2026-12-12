/* js/pro7.js - price lists (retail/wholesale/distributor) and quantity discounts */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  var LISTS = [['retail', 'قطاعي'], ['wholesale', 'جملة'], ['distributor', 'موزع']];

  function cfg() {
    state.settings = state.settings || {};
    if (!state.settings.priceLists) state.settings.priceLists = { retail: 0, wholesale: 10, distributor: 20 };
    if (!Array.isArray(state.settings.qtyTiers)) state.settings.qtyTiers = [{ min: 3, pct: 5 }, { min: 5, pct: 10 }];
    return { lists: state.settings.priceLists, tiers: state.settings.qtyTiers };
  }
  function userOf(uid) { try { return userById(uid); } catch (x) { return (state.users || []).filter(function (u) { return u.id === uid; })[0]; } }
  function listOf(uid) { var u = userOf(uid); return (u && u.priceList) || 'retail'; }
  function cartQty() {
    var q = 0;
    try { (myCart() || []).forEach(function (l) { q += Number(l.qty || 0); }); } catch (x) {}
    return q;
  }
  function compute(uid, subtotal) {
    var c = cfg(), best = { pct: 0, code: null };
    var lp = Number(c.lists[listOf(uid)] || 0);
    if (lp > 0) best = { pct: lp, code: 'LIST' + lp };
    var q = cartQty();
    c.tiers.forEach(function (t) {
      var min = Number(t.min || 0), pct = Number(t.pct || 0);
      if (min > 0 && pct > 0 && q >= min && pct > best.pct) best = { pct: pct, code: 'QTY' + pct };
    });
    if (!best.pct) return null;
    return { code: best.code, label: 'خصم قائمة/كمية', amount: Math.max(0, Math.min(Math.round(Number(subtotal || 0) * best.pct) / 100, Number(subtotal || 0))) };
  }
  function hookCoupon() {
    if (!window.__aquaCoupon || !window.__aquaCoupon.forOrder || window.__aquaCoupon.forOrder.__pro7) return;
    var prev = window.__aquaCoupon.forOrder;
    var w = function (uid, subtotal) {
      var inner = null;
      try { inner = prev.apply(this, arguments); } catch (x) {}
      var mine = null;
      try { mine = compute(uid, subtotal); } catch (x) {}
      if (mine && (!inner || mine.amount > inner.amount)) return mine;
      return inner;
    };
    w.__pro7 = true;
    window.__aquaCoupon.forOrder = w;
  }
  hookCoupon();
  setInterval(hookCoupon, 1200);

  /* settings card */
  function priceCard() {
    var c = cfg();
    var h = '<div class="sec-title">قوائم الأسعار والخصم بالكمية</div><div class="card"><form data-form="aq-prices">';
    LISTS.forEach(function (l) {
      h += '<div class="field"><label for="aq-pl-' + l[0] + '">خصم ' + l[1] + ' %</label><input class="input" id="aq-pl-' + l[0] + '" name="' + l[0] + '" inputmode="decimal" value="' + e(c.lists[l[0]] || 0) + '"></div>';
    });
    h += '<div class="field"><label for="aq-t1">خصم من عدد القطع</label><div style="display:flex;gap:8px"><input class="input" id="aq-t1" name="t1min" inputmode="numeric" value="' + e(c.tiers[0] ? c.tiers[0].min : 3) + '" placeholder="عدد"><input class="input" id="aq-t1p" name="t1pct" inputmode="decimal" value="' + e(c.tiers[0] ? c.tiers[0].pct : 5) + '" placeholder="%"></div></div>';
    h += '<div class="field"><label for="aq-t2">خصم من عدد أكبر</label><div style="display:flex;gap:8px"><input class="input" id="aq-t2" name="t2min" inputmode="numeric" value="' + e(c.tiers[1] ? c.tiers[1].min : 5) + '" placeholder="عدد"><input class="input" id="aq-t2p" name="t2pct" inputmode="decimal" value="' + e(c.tiers[1] ? c.tiers[1].pct : 10) + '" placeholder="%"></div></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ القوائم</button></form>' +
      '<div class="hint" style="margin-top:8px">كل عميل ليه قائمة (قطاعي، جملة، موزع) بتتظبط من ملفه. الخصم بيتحسب لوحده في السلة، ولو فيه خصم تاني أكبر بياخد الأكبر بس.</div></div>';
    return h;
  }
  function injectPriceCard() {
    if (document.getElementById('aq-price-card')) return;
    var anchor = document.getElementById('aq-promo-card');
    if (!anchor) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-price-card';
    wrap.innerHTML = priceCard();
    anchor.insertAdjacentElement('afterend', wrap);
  }

  /* customer file: price list select */
  function injectCustomerList() {
    if (ui.tab !== 'customer') return;
    if (document.getElementById('aq-cust-plist')) return;
    var main = document.getElementById('main');
    if (!main || !ui.customerId) return;
    var cur = listOf(ui.customerId);
    var wrap = document.createElement('div');
    wrap.id = 'aq-cust-plist';
    var opts = LISTS.map(function (l) { return '<option value="' + l[0] + '"' + (cur === l[0] ? ' selected' : '') + '>' + e(l[1]) + '</option>'; }).join('');
    wrap.innerHTML = '<div class="card"><form data-form="aq-plist"><div class="field"><label for="aq-cpl">قائمة أسعار العميل</label><select class="select" id="aq-cpl" name="list">' + opts + '</select></div><button class="btn btn-primary btn-block" type="submit">حفظ القائمة</button></form></div>';
    var head = main.querySelector('.page-head');
    if (head && head.nextSibling) main.insertBefore(wrap, head.nextSibling); else main.appendChild(wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-prices') {
      ev.preventDefault(); ev.stopPropagation();
      var c = cfg();
      var v = {};
      LISTS.forEach(function (l) { var el = f.querySelector('[name="' + l[0] + '"]'); v[l[0]] = Math.max(0, Math.min(60, Number(el ? el.value : 0) || 0)); });
      var t1min = Number((f.querySelector('[name="t1min"]') || {}).value || 0);
      var t1pct = Number((f.querySelector('[name="t1pct"]') || {}).value || 0);
      var t2min = Number((f.querySelector('[name="t2min"]') || {}).value || 0);
      var t2pct = Number((f.querySelector('[name="t2pct"]') || {}).value || 0);
      if (t1pct < 0 || t1pct > 60 || t2pct < 0 || t2pct > 60) { bad('نسبة الخصم لازم تكون بين 0 و 60'); return; }
      state.settings.priceLists = v;
      state.settings.qtyTiers = [];
      if (t1min > 0 && t1pct > 0) state.settings.qtyTiers.push({ min: t1min, pct: t1pct });
      if (t2min > 0 && t2pct > 0) state.settings.qtyTiers.push({ min: t2min, pct: t2pct });
      save(); ok('تم حفظ القوائم');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-plist') {
      ev.preventDefault(); ev.stopPropagation();
      var u = userOf(ui.customerId);
      if (!u) { bad('اختار عميل'); return; }
      var sel = f.querySelector('[name="list"]');
      u.priceList = sel ? sel.value : 'retail';
      save(); ok('اتحفظت قائمة الأسعار');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  var mt = 0;
  function tick() { try { injectPriceCard(); } catch (x) {} try { injectCustomerList(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro7 = { compute: compute, listOf: listOf, cfg: cfg };
})();
