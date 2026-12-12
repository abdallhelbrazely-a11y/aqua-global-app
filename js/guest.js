/* Aqua Global — customer entry: browse as a guest, sign in or register at checkout */
(function () {
  'use strict';

  var pending = null;
  var pendingCart = [];

  function isGuest() {
    return !!(window.__aquaGuest && window.__aquaGuest.is && window.__aquaGuest.is());
  }

  function verifyPass(pass, user) {
    if (!user) return Promise.resolve(false);
    var hash = user.passHash;
    if (hash && hash.indexOf('pbkdf2$') === 0) {
      var parts = hash.split('$');
      var iter = Number(parts[1]) || 100000;
      var saltHex = parts[2] || '';
      var want = parts[3] || '';
      if (!(window.crypto && window.crypto.subtle && window.TextEncoder)) return Promise.resolve(false);
      var salt = new Uint8Array(saltHex.length / 2);
      for (var i = 0; i < salt.length; i++) salt[i] = parseInt(saltHex.substr(i * 2, 2), 16);
      return window.crypto.subtle.importKey('raw', new TextEncoder().encode(pass), { name: 'PBKDF2' }, false, ['deriveBits'])
        .then(function (key) {
          return window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, key, 256);
        })
        .then(function (bits) {
          return Array.prototype.map.call(new Uint8Array(bits), function (b) {
            return ('0' + b.toString(16)).slice(-2);
          }).join('') === want;
        })
        .catch(function () { return false; });
    }
    if (user.pass) return Promise.resolve(String(user.pass) === String(pass));
    return Promise.resolve(false);
  }

  function close() {
    var o = document.getElementById('aq-auth-modal');
    if (o && o.parentNode) o.parentNode.removeChild(o);
  }

  function open(mode) {
    close();
    mode = mode || 'register';
    var wrap = document.createElement('div');
    wrap.id = 'aq-auth-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(3,5,10,.78);display:flex;align-items:flex-end;justify-content:center';
    var field = function (label, id, attrs) {
      return '<label style="display:block;font-size:13px;font-weight:700;margin:10px 0 6px">' + label + '</label>' +
        '<input id="' + id + '" ' + attrs + ' style="width:100%;padding:12px;border-radius:12px;border:1px solid #232733;background:#0b0d12;color:#f2f4f8;font-size:15px;font-family:inherit">';
    };
    wrap.innerHTML =
      '<div style="width:100%;max-width:520px;background:#0d1017;border:1px solid #232733;border-radius:18px 18px 0 0;padding:18px 16px 22px;max-height:92vh;overflow:auto">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
          '<div style="font-weight:800;font-size:16px">' + (mode === 'login' ? 'دخول' : 'كمّل طلبك') + '</div>' +
          '<button id="aq-auth-x" style="background:none;border:0;color:#9aa3b2;font-size:24px;line-height:1">×</button>' +
        '</div>' +
        '<div style="font-size:12.5px;color:#9aa3b2;margin-bottom:12px">' +
          (mode === 'login' ? 'ادخل برقم الموبايل وكلمة المرور.' : 'عشان نبعت الطلب محتاجين اسمك ورقمك وكلمة مرور للحساب — مرة واحدة بس.') +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-bottom:6px">' +
          '<button data-m="register" style="flex:1;padding:9px;border-radius:10px;border:1px solid #232733;background:' + (mode === 'login' ? '#0b0d12' : '#1f7bff') + ';color:#fff;font-weight:800;font-family:inherit">حساب جديد</button>' +
          '<button data-m="login" style="flex:1;padding:9px;border-radius:10px;border:1px solid #232733;background:' + (mode === 'login' ? '#1f7bff' : '#0b0d12') + ';color:#fff;font-weight:800;font-family:inherit">عندي حساب</button>' +
        '</div>' +
        (mode === 'login' ? '' : field('الاسم', 'aq-name', 'placeholder="اسمك" autocomplete="name"')) +
        field('رقم الموبايل', 'aq-phone', 'inputmode="numeric" dir="ltr" placeholder="01xxxxxxxxx" autocomplete="tel"') +
        field('كلمة المرور', 'aq-pass', 'type="password" dir="ltr" placeholder="4 حروف على الأقل"') +
        '<div id="aq-auth-err" style="color:#ef4444;font-size:13px;margin-top:10px;min-height:18px"></div>' +
        '<button id="aq-auth-go" style="width:100%;margin-top:6px;padding:14px;border-radius:12px;border:0;background:#1f7bff;color:#fff;font-weight:800;font-size:15px;font-family:inherit">' +
          (mode === 'login' ? 'دخول' : 'أنشئ الحساب وأكمل الطلب') + '</button>' +
      '</div>';
    document.body.appendChild(wrap);

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.id === 'aq-auth-x') { close(); return; }
      var m = e.target && e.target.dataset ? e.target.dataset.m : null;
      if (m) open(m);
    });
    var go = wrap.querySelector('#aq-auth-go');
    if (go) go.addEventListener('click', function () { submit(mode); });
  }

  function err(msg) {
    var el = document.getElementById('aq-auth-err');
    if (el) el.textContent = msg;
  }

  function submit(mode) {
    var nameEl = document.getElementById('aq-name');
    var phoneEl = document.getElementById('aq-phone');
    var passEl = document.getElementById('aq-pass');
    var name = nameEl ? (nameEl.value || '').trim() : '';
    var phone = (phoneEl ? phoneEl.value : '').replace(/[\s-]/g, '');
    var pass = passEl ? passEl.value : '';
    err('');
    if (mode !== 'login' && name.length < 3) { err('اكتب اسمك (3 حروف على الأقل)'); return; }
    if (!/^01\d{9}$/.test(phone)) { err('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
    if (String(pass).length < 4) { err('كلمة المرور 4 حروف على الأقل'); return; }

    var existing = (state.users || []).filter(function (u) { return String(u.phone) === String(phone); })[0];

    if (mode === 'login') {
      if (!existing) { err('مفيش حساب بالرقم ده — اعمل حساب جديد'); return; }
      verifyPass(pass, existing).then(function (ok) {
        if (!ok) { err('كلمة المرور غلط'); return; }
        finish(existing.id);
      });
      return;
    }

    if (existing) { err('الرقم ده عليه حساب — اختار "عندي حساب" وسجّل دخول'); return; }

    var user = {
      id: (typeof uid === 'function' ? uid('u') : 'u_' + Date.now()),
      name: name, phone: phone, pass: pass, role: 'client', active: true,
      address: '', joinedAt: Date.now(), createdAt: Date.now(), source: 'signup'
    };
    state.users.push(user);
    if (typeof persistOrWarn === 'function') persistOrWarn();
    finish(user.id);
  }

  function finish(id) {
    close();
    var cart = [];
    try {
      var keys = ['guest', (state.session || {}).userId];
      Object.keys(state.carts || {}).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
      keys.forEach(function (k) {
        if (!k || !state.carts || !Array.isArray(state.carts[k])) return;
        if (state.carts[k].length) cart = state.carts[k].slice();
        if (k === 'guest') state.carts[k] = [];
      });
    } catch (e) { cart = []; }
    var data = pending;
    pending = null;
    try { if (window.__aquaAuth && window.__aquaAuth.signIn) window.__aquaAuth.signIn(id); } catch (e) {}
    var tries = 0;
    (function settle() {
      tries++;
      var m = window.me ? window.me() : null;
      var signed = !!(m && String(m.id) === String(id) && !m.guest);
      if (signed) {
        try { state.carts[id] = cart.slice(); if (typeof persistOrWarn === 'function') persistOrWarn(); } catch (e) {}
        if (typeof toast === 'function') toast('أهلاً بيك — كمّل طلبك', 'ok');
        if (data && window.forms && window.forms['checkout']) {
          setTimeout(function () {
            try { state.carts[id] = cart.slice(); } catch (e) {}
            var f = document.createElement('form');
            Object.keys(data).forEach(function (k) {
              var el2 = document.createElement('input');
              el2.name = k; el2.value = data[k]; f.appendChild(el2);
            });
            document.body.appendChild(f);
            try { window.forms['checkout'](f); } catch (e) { if (typeof toast === 'function') toast('مش قادر أكمّل الطلب', 'err'); }
            if (f.parentNode) f.parentNode.removeChild(f);
          }, 800);
        }
        return;
      }
      if (tries < 30) { setTimeout(settle, 200); return; }
      if (typeof toast === 'function') toast('حصلت مشكلة في الدخول', 'err');
    })();
  }

  function install() {
    /* while nobody is signed in, the app is the customer view, whatever the
       stored session says (the shop owner's session must not leak to a visitor) */
    var baseMe = window.me;
    window.me = function () {
      if (isGuest()) return window.__aquaGuest.user;
      return baseMe.apply(this, arguments);
    };

    if (window.forms && window.forms['checkout']) {
      var orig = window.forms['checkout'];
      window.forms['checkout'] = function (f) {
        if (isGuest()) {
          var data = {};
          Array.prototype.forEach.call(f.querySelectorAll('input,textarea,select'), function (el) {
            if (el.name) data[el.name] = el.value;
          });
          pending = data;
          try { pendingCart = window.myCart ? myCart().slice() : []; } catch (e) { pendingCart = []; }
          open('register');
          return;
        }
        return orig(f);
      };
    }

    var prevRender = window.render;
    window.render = function () {
      var r = prevRender.apply(this, arguments);
      try {
        var old = document.getElementById('aq-enter');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        if (isGuest()) {
          var hdr = document.getElementById('hdr');
          if (hdr) {
            var b = document.createElement('button');
            b.id = 'aq-enter';
            b.textContent = 'دخول المحل';
            b.style.cssText = 'position:fixed;inset-inline-start:12px;bottom:84px;z-index:5;padding:7px 13px;border-radius:999px;border:1px solid #232733;background:#0b0d12;color:#9aa3b2;font-size:12px;font-family:inherit';
            b.addEventListener('click', function () { open('login'); });
            hdr.appendChild(b);
          }
        }
      } catch (e) {}
      return r;
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  window.__aquaGuestUI = { open: open, close: close };
})();
