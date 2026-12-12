/* js/pro5.js - automatic discounts: first-order coupon + temporary category promo */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function ps() { state.settings = state.settings || {}; state.settings.pro = state.settings.pro || {}; return state.settings.pro; }
  function saveAll() { try { if (typeof save === 'function') save(); else if (typeof persistOrWarn === 'function') persistOrWarn(); } catch (x) {} }
  function ok(m) { try { toast(m, 'ok'); } catch (x) {} }
  function bad(m) { try { toast(m, 'err'); } catch (x) {} }

  function priorOrders(uid) {
    return (state.orders || []).filter(function (o) { return o.clientId === uid && o.status !== 'canceled'; }).length;
  }
  function cartLines() { try { return myCart() || []; } catch (x) { return []; } }
  function promoLive(p) {
    if (!p || !p.active) return false;
    if (p.endsAt) { var end = new Date(p.endsAt + 'T23:59:59').getTime(); if (isFinite(end) && Date.now() > end) return false; }
    return Number(p.percent || 0) > 0 && !!p.category;
  }
  function promoBase(p) {
    var base = 0;
    cartLines().forEach(function (l) {
      var pr = null;
      try { pr = prodById(l.pid); } catch (x) {}
      if (pr && (pr.cat || pr.category) === p.category) base += Number(pr.price || 0) * Number(l.qty || 0);
    });
    return base;
  }
  function compute(uid, subtotal) {
    var s = ps(), best = null;
    var fp = Number(s.firstOrderPercent || 0);
    if (fp > 0 && priorOrders(uid) === 0) {
      best = { code: 'FIRST' + fp, label: 'خصم أول طلب', amount: Math.round(subtotal * fp) / 100 };
    }
    var p = s.promo;
    if (promoLive(p)) {
      var base = promoBase(p);
      if (base > 0) {
        var amt = Math.round(base * Number(p.percent)) / 100;
        if (!best || amt > best.amount) best = { code: 'PROMO' + Number(p.percent), label: 'عرض ' + p.category, amount: amt };
      }
    }
    if (!best) return null;
    best.amount = Math.max(0, Math.min(best.amount, Number(subtotal || 0)));
    return best;
  }

  function hookCoupon() {
    if (!window.__aquaCoupon || window.__aquaCoupon.__pro5) return;
    var prev = window.__aquaCoupon.forOrder;
    var w = function (uid, subtotal) {
      var manual = null;
      try { manual = prev.apply(this, arguments); } catch (x) {}
      if (manual) return manual;
      try { return compute(uid, subtotal); } catch (x) { return null; }
    };
    w.__pro5 = true;
    window.__aquaCoupon.forOrder = w;
  }
  hookCoupon();
  setInterval(hookCoupon, 1200);

  function cats() {
    var seen = {}, out = [];
    (state.products || []).forEach(function (p) { var c = p.cat || p.category; if (c && !seen[c]) { seen[c] = 1; out.push(c); } });
    return out;
  }
  function promoCard() {
    var s = ps(), p = s.promo || {};
    var list = cats();
    var h = '<div class="sec-title">عرض مؤقت على قسم</div><div class="card"><form data-form="aq-promo">' +
      '<div class="field"><label for="aq-pr-act">تشغيل العرض</label><select class="select" id="aq-pr-act" name="active"><option value="0"' + (!p.active ? ' selected' : '') + '>متوقف</option><option value="1"' + (p.active ? ' selected' : '') + '>شغال</option></select></div>' +
      '<div class="field"><label for="aq-pr-cat">القسم</label><select class="select" id="aq-pr-cat" name="category"><option value="">اختار القسم</option>';
    list.forEach(function (c) { h += '<option value="' + e(c) + '"' + (p.category === c ? ' selected' : '') + '>' + e(c) + '</option>'; });
    h += '</select></div>' +
      '<div class="field"><label for="aq-pr-pct">نسبة الخصم %</label><input class="input" id="aq-pr-pct" name="percent" inputmode="decimal" value="' + e(p.percent == null ? 15 : p.percent) + '"></div>' +
      '<div class="field"><label for="aq-pr-end">ينتهي في</label><input class="input" id="aq-pr-end" name="endsAt" type="date" value="' + e(p.endsAt || '') + '"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">حفظ العرض</button></form>' +
      '<div class="hint" style="margin-top:8px">الخصم بيتحسب لوحده في السلة على أصناف القسم ده، ولو عند العميل خصم أول طلب بياخد الأكبر منهم مش الاتنين.</div></div>';
    return h;
  }
  function inject() {
    var f = $('form[data-form="pro-save"]');
    if (!f) return;
    if (document.getElementById('aq-promo-card')) return;
    var card = f.closest('.card') || f;
    var wrap = document.createElement('div');
    wrap.id = 'aq-promo-card';
    wrap.innerHTML = promoCard();
    card.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute || f.getAttribute('data-form') !== 'aq-promo') return;
    ev.preventDefault(); ev.stopPropagation();
    var act = f.querySelector('[name="active"]');
    var cat = f.querySelector('[name="category"]');
    var pct = f.querySelector('[name="percent"]');
    var end = f.querySelector('[name="endsAt"]');
    var v = Number(pct ? pct.value : 0);
    if (!isFinite(v) || v <= 0 || v > 90) { bad('النسبة لازم تكون بين 1 و 90'); return; }
    var c = cat ? cat.value : '';
    if (act && act.value === '1' && !c) { bad('اختار القسم الأول'); return; }
    ps().promo = { active: !!(act && act.value === '1'), category: c, percent: v, endsAt: end ? end.value : '', updatedAt: Date.now() };
    saveAll(); ok('تم حفظ العرض');
    try { render(); } catch (x) {}
  }, true);

  function tagOrders() {
    var boxes = Array.prototype.slice.call(document.querySelectorAll('.sheet .row, .sheet .kv'));
    boxes.forEach(function (b) {
      if (b.getAttribute('data-aq-disc')) return;
      var t = b.textContent || '';
      var m = t.match(/FIRST(\d+)/);
      var m2 = t.match(/PROMO(\d+)/);
      if (m) { b.setAttribute('data-aq-disc', '1'); b.insertAdjacentHTML('afterend', '<div class="hint">خصم أول طلب ' + e(m[1]) + '%</div>'); }
      else if (m2) { b.setAttribute('data-aq-disc', '1'); b.insertAdjacentHTML('afterend', '<div class="hint">خصم عرض القسم ' + e(m2[1]) + '%</div>'); }
    });
  }

  var t = 0;
  function tick() { try { inject(); } catch (x) {} try { tagOrders(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(tick, 80); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro5 = { compute: compute, promoLive: promoLive };
})();
