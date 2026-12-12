/* js/pro36.js - bring the guest login/register modal in line with the app brand (green, light card) */
(function () {
  'use strict';

  var CSS = ''
    + '#aq-auth-modal{background:rgba(6,26,24,.55)!important;}'
    + '#aq-auth-modal>div{background:#fff!important;color:#16211f!important;border-radius:20px 20px 0 0!important;box-shadow:0 -12px 34px rgba(6,26,24,.18);border:1px solid rgba(15,76,70,.10);border-bottom:0!important;}'
    + '#aq-auth-modal input{background:#f7faf9!important;color:#16211f!important;border:1px solid #d8e2e0!important;border-radius:12px!important;padding:12px!important;font-family:inherit!important;}'
    + '#aq-auth-modal input::placeholder{color:#93a5a1!important;}'
    + '#aq-auth-modal #aq-auth-go{background:#0f4c46!important;color:#fff!important;border-radius:14px!important;box-shadow:0 6px 16px rgba(15,76,70,.22);}'
    + '#aq-auth-modal button[data-m]{border-radius:12px!important;font-family:inherit!important;}';

  function injectCSS() {
    if (document.getElementById('aq36-css')) return;
    var st = document.createElement('style');
    st.id = 'aq36-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function isBlue(btn) {
    var s = String(btn.getAttribute('style') || '');
    return /#1f7bff/i.test(s) || /31,\s*123,\s*255/.test(s);
  }

  function paint() {
    var modal = document.getElementById('aq-auth-modal');
    if (!modal) return;
    injectCSS();
    Array.prototype.forEach.call(modal.querySelectorAll('button[data-m]'), function (b) {
      var on = isBlue(b);
      b.style.setProperty('background', on ? '#0f4c46' : '#eef4f3', 'important');
      b.style.setProperty('color', on ? '#fff' : '#0f4c46', 'important');
      b.style.setProperty('border', '1px solid ' + (on ? '#0f4c46' : '#d8e2e0'), 'important');
    });
    var go = document.getElementById('aq-auth-go');
    if (go) {
      go.style.setProperty('background', '#0f4c46', 'important');
      go.style.setProperty('color', '#fff', 'important');
    }
    Array.prototype.forEach.call(modal.querySelectorAll('button'), function (b) {
      var txt = (b.textContent || '').trim();
      if (!txt || /^[×✕✖xX]$/.test(txt)) {
        b.style.setProperty('background', '#eef4f3', 'important');
        b.style.setProperty('color', '#0f4c46', 'important');
      }
    });
    Array.prototype.forEach.call(modal.querySelectorAll('div,span,label,p,strong,b'), function (el) {
      if (el.children.length) return;
      var c = String(el.getAttribute('style') || '');
      if (/#fff|#ffffff/i.test(c)) el.style.setProperty('color', '#16211f', 'important');
      else if (/#9ca3af|#6b7280|#94a3b8/i.test(c)) el.style.setProperty('color', '#5d6f6b', 'important');
    });
  }

  function start() {
    injectCSS();
    try { new MutationObserver(paint).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    paint();
    setInterval(paint, 700);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.aquaPro36 = { paint: paint };
})();
