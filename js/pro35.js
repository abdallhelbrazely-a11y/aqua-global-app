/* js/pro35.js - working change-password screen (the old sheet never rendered) */
(function () {
  'use strict';

  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function meU() { try { return me() || null; } catch (x) { return null; } }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function $(id) { return document.getElementById(id); }

  function hex(buf) { return Array.from(new Uint8Array(buf)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function unhex(s) { var a = new Uint8Array(s.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(s.substr(i * 2, 2), 16); return a; }
  function canHash() { return !!(window.crypto && window.crypto.subtle && window.TextEncoder); }

  function makeHash(pass) {
    var salt = window.crypto.getRandomValues(new Uint8Array(16));
    return window.crypto.subtle.importKey('raw', new TextEncoder().encode(pass), { name: 'PBKDF2' }, false, ['deriveBits'])
      .then(function (key) { return window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' }, key, 256); })
      .then(function (bits) { return 'pbkdf2$100000$' + hex(salt) + '$' + hex(bits); });
  }

  function checkHash(pass, stored) {
    var parts = String(stored || '').split('$');
    if (parts.length !== 4 || parts[0] !== 'pbkdf2') return Promise.resolve(false);
    var iter = Number(parts[1]) || 100000;
    var salt = unhex(parts[2] || '');
    var want = String(parts[3] || '').toLowerCase();
    return window.crypto.subtle.importKey('raw', new TextEncoder().encode(pass), { name: 'PBKDF2' }, false, ['deriveBits'])
      .then(function (key) { return window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, key, want.length * 4); })
      .then(function (bits) { return hex(bits) === want; })
      .catch(function () { return false; });
  }

  function err(msg) {
    var box = $('aq35-err');
    if (box) { box.textContent = msg; box.style.display = 'block'; }
  }
  function clearErr() { var box = $('aq35-err'); if (box) { box.textContent = ''; box.style.display = 'none'; } }

  function passScreen() {
    var u = meU();
    if (!u) return '<div class="aq20"><div class="c2"><h3>تغيير كلمة السر</h3><div class="hint">سجّل دخول الأول.</div></div></div>';
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>تغيير كلمة السر</h3>'
      + '<div class="hint">لحساب: ' + e(u.name || '') + ' · ' + e(u.phone || '') + '</div>'
      + '<div id="aq35-err" class="hint" style="display:none;color:#b3261e;font-weight:700;margin-top:8px"></div>'
      + '<div style="margin-top:10px"><label class="hint">كلمة السر الحالية</label><br>'
      + '<input id="aq35-old" type="password" dir="ltr" autocomplete="current-password" style="width:100%;padding:10px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:10px"><label class="hint">كلمة السر الجديدة (4 حروف على الأقل)</label><br>'
      + '<input id="aq35-new" type="password" dir="ltr" autocomplete="new-password" style="width:100%;padding:10px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:10px"><label class="hint">تأكيد كلمة السر الجديدة</label><br>'
      + '<input id="aq35-conf" type="password" dir="ltr" autocomplete="new-password" style="width:100%;padding:10px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<button class="b2" style="margin-top:12px;width:100%" data-act="aq35-save">حفظ كلمة السر</button></div>';
    h += '<div class="c2"><h3>ملاحظات</h3><div class="hint">كلمة السر بتتخزن مشفّرة (PBKDF2) — محدش يقدر يشوفها، لا إنت ولا إحنا.</div></div>';
    h += '</div>';
    return h;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (s) { return s && s.t === 'passchange'; })) {
        list.push({ t: 'passchange', n: 'تغيير كلمة السر', d: 'غيّر باسورد حسابك', i: 'gear', r: 'all' });
      }
    } catch (x) {}
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro35) return;
    var prev = window.screen;
    var w = function (u) {
      try { if (ui.tab === 'passchange') return passScreen(); } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro35 = true;
    window.screen = w;
  }
  hook();
  register();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';

    if (act === 'pass-change') {
      setTimeout(function () {
        ui.sheet = null;
        ui.tab = 'passchange';
        try { render(); } catch (x) {}
      }, 0);
      return;
    }
    if (act.indexOf('aq35') !== 0) return;
    if (act === 'aq35-save') {
      ev.preventDefault();
      clearErr();
      var u = meU();
      if (!u) { err('سجّل دخول الأول.'); return; }
      if (!canHash()) { err('المتصفح ده مش بيدعم التشفير. جرّب متصفح تاني.'); return; }
      var oldP = String(($('aq35-old') || {}).value || '');
      var newP = String(($('aq35-new') || {}).value || '');
      var conf = String(($('aq35-conf') || {}).value || '');
      if (!oldP) { err('اكتب كلمة السر الحالية.'); return; }
      if (newP.length < 4) { err('كلمة السر الجديدة لازم 4 حروف على الأقل.'); return; }
      if (newP !== conf) { err('تأكيد كلمة السر مش مطابق.'); return; }
      if (newP === oldP) { err('كلمة السر الجديدة لازم تختلف عن القديمة.'); return; }
      var btn = t;
      btn.disabled = true;
      btn.textContent = 'بنحفظ…';
      checkHash(oldP, u.passHash).then(function (good) {
        if (!good) {
          btn.disabled = false; btn.textContent = 'حفظ كلمة السر';
          err('كلمة السر الحالية مش مظبوطة.');
          return;
        }
        return makeHash(newP).then(function (h) {
          u.passHash = h;
          u.pass = '••••••';
          u.passChangedAt = Date.now();
          save();
          ok('اتغيرت كلمة السر');
          ui.tab = 'settings';
          try { render(); } catch (x) {}
        });
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'حفظ كلمة السر';
        err('حصلت مشكلة في الحفظ. جرّب تاني.');
      });
      return;
    }
  });

  window.aquaPro35 = { checkHash: checkHash, makeHash: makeHash };
})();
