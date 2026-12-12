/* js/pro27.js - floating whatsapp button on every screen */
(function () {
  'use strict';
  var FALLBACK = '201212196436';
  var el = null, css = false;

  function num() {
    var p = String(((state || {}).settings || {}).waPhone || '').replace(/[^\d]/g, '');
    if (!p) p = FALLBACK;
    if (p.indexOf('00') === 0) p = p.slice(2);
    if (p.indexOf('0') === 0) p = '2' + p;
    return p;
  }
  function msg() {
    var name = ((state || {}).settings || {}).shopName || 'أكوا جلوبال';
    return 'مرحباً ' + name + '، عايز أستفسر عن الفلاتر والصيانة.';
  }
  function link() { return 'https://wa.me/' + num() + '?text=' + encodeURIComponent(msg()); }

  function glyph() {
    return '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false">'
      + '<path fill="#ffffff" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>'
      + '</svg>';
  }

  function ensure() {
    if (!css) {
      try {
        var st = document.createElement('style');
        st.id = 'aq27-css';
        st.textContent = '#main{padding-bottom:96px}';
        document.head.appendChild(st);
        css = true;
      } catch (x) {}
    }
    if (el && el.parentNode) return;
    el = document.createElement('a');
    el.id = 'aq27-wa';
    el.target = '_blank';
    el.rel = 'noopener';
    el.setAttribute('aria-label', 'كلّمنا على واتساب');
    el.setAttribute('title', 'كلّمنا على واتساب');
    el.innerHTML = glyph();
    el.style.cssText = 'position:fixed;left:14px;bottom:18px;width:56px;height:56px;border-radius:50%;'
      + 'background:#25D366;display:flex;align-items:center;justify-content:center;'
      + 'box-shadow:0 8px 22px rgba(0,0,0,.30),0 0 0 2px rgba(255,255,255,.85);'
      + 'z-index:70;text-decoration:none;border:0;padding:0;transition:transform .15s ease';
    el.addEventListener('mousedown', function () { el.style.transform = 'scale(.94)'; });
    el.addEventListener('mouseup', function () { el.style.transform = 'scale(1)'; });
    el.addEventListener('mouseleave', function () { el.style.transform = 'scale(1)'; });
    document.body.appendChild(el);
  }

  function place() {
    try {
      ensure();
      if (!el) return;
      var blocked = !!(document.querySelector('.sheet') || document.querySelector('#aq24-modal') || document.querySelector('#aq26-modal') || document.querySelector('#aq-auth-modal'));
      var tab = (window.ui && ui.tab) ? ui.tab : '';
      if (tab === 'messages') blocked = true;
      el.style.display = blocked ? 'none' : 'flex';
      var cart = document.getElementById('cart-host');
      var ch = cart ? cart.offsetHeight : 0;
      el.style.bottom = (18 + (ch > 4 ? ch : 0)) + 'px';
      el.href = link();
      guardLowStock();
      waEditor();
    } catch (x) {}
  }

  var t = 0;
  if (window.MutationObserver) {
    try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(place, 120); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {}
  }
  setInterval(place, 2500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place); else place();
  setTimeout(place, 800);

  /* ---- low stock: keep the purchase button locked until the supplier phone exists ---- */
  function guardLowStock() {
    try {
      if (!window.ui || ui.tab !== "lowstock") return;
      var c = (((state || {}).settings || {}).stockCfg) || {};
      var has = String(c.supplierPhone || "").trim();
      var btn = document.querySelector("[data-act=aq25-po-make]");
      if (!btn) return;
      if (!has) {
        btn.setAttribute("disabled", "disabled");
        btn.textContent = "حط رقم المورد الأول";
        btn.style.opacity = ".6";
      }
    } catch (x) {}
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("[data-act=aq25-po-make]") : null;
    if (!t) return;
    var c = (((state || {}).settings || {}).stockCfg) || {};
    if (!String(c.supplierPhone || "").trim()) {
      ev.preventDefault(); ev.stopPropagation();
      try { toast("حط رقم المورد الأول من فوق", "err"); } catch (x) {}
    }
  }, true);

  function waEditor() {
    try {
      if (!window.ui || ui.tab !== 'sharepage') return;
      if (document.getElementById('aq27-wanum')) return;
      var main = document.getElementById('main');
      if (!main) return;
      var cur = String(((state || {}).settings || {}).waPhone || FALLBACK);
      var box = document.createElement('div');
      box.className = 'c2';
      box.innerHTML = '<h3>رقم واتساب الزرار العائم</h3>'
        + '<div class="hint">الزرار الأخضر اللي تحت بيفتح واتساب على الرقم ده برسالة جاهزة، في كل شاشات التطبيق.</div>'
        + '<input id="aq27-wanum" value="' + cur + '" inputmode="tel" style="margin-top:8px;width:100%;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15);direction:ltr;text-align:left">'
        + '<div style="margin-top:10px"><button class="b2" data-act="aq27-save-wa">حفظ الرقم</button></div>';
      main.appendChild(box);
    } catch (x) {}
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act=aq27-save-wa]') : null;
    if (!t) return;
    ev.preventDefault();
    var inp = document.getElementById('aq27-wanum');
    var v = String((inp && inp.value) || '').replace(/[^\d]/g, '');
    if (v.length < 8) { try { toast('اكتب رقم صحيح', 'err'); } catch (x) {} return; }
    state.settings = state.settings || {};
    state.settings.waPhone = v;
    try { persistOrWarn(); } catch (x) {}
    try { toast('اتحفظ رقم واتساب', 'ok'); } catch (x) {}
    place();
  }, false);

  window.aquaPro27 = { link: link, num: num, place: place, guardLowStock: guardLowStock };
})();
