/* ==========================================================================
   Aqua Global — login per employee
   Wraps the app (no edits to the existing screens): nothing renders until
   someone signs in with their phone + password, the owner keeps every screen,
   and an employee loses the money screens and the account switcher.
   ========================================================================== */
(function () {
  'use strict';

  var SKEY = 'aqua-session-v1';
  var MASK = '\u2022\u2022\u2022\u2022\u2022\u2022';
  var currentId = null;
  var busy = false;
  var error = '';

  /* ---------- session storage ---------- */
  function remember(id) {
    try { window.localStorage.setItem(SKEY, id); } catch (e) {}
  }
  function remembered() {
    try { return window.localStorage.getItem(SKEY); } catch (e) { return null; }
  }
  function forget() {
    try { window.localStorage.removeItem(SKEY); } catch (e) {}
  }

  function userByIdLocal(id) {
    var list = (state && state.users) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function signedIn() {
    if (!currentId) {
      var saved = remembered();
      if (saved && userByIdLocal(saved)) currentId = saved;
    }
    if (!currentId) return null;
    var u = userByIdLocal(currentId);
    if (!u || !u.active) { currentId = null; forget(); return null; }
    return u;
  }

  /* ---------- password check (same PBKDF2 format sync.js writes) ---------- */
  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function verify(pass, user) {
    if (!pass) return Promise.resolve(false);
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
        .then(function (bits) { return toHex(bits) === want; })
        .catch(function () { return false; });
    }
    if (user.pass && user.pass !== MASK) return Promise.resolve(String(user.pass) === String(pass));
    return Promise.resolve(false);
  }

  /* ---------- login screen ---------- */
  function loginHTML() {
    return '<div class="page-head" style="justify-content:center;text-align:center">' +
        '<div><h1 class="page-title">أكوا جلوبال</h1>' +
        '<div class="page-sub">ادخل برقم الموبايل وكلمة المرور</div></div>' +
      '</div>' +
      '<div class="card" style="max-width:420px;margin:0 auto">' +
        '<form id="aq-login" autocomplete="on">' +
          '<div class="field"><label for="aq-phone">رقم الموبايل</label>' +
            '<input class="input" id="aq-phone" name="phone" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx" dir="ltr"></div>' +
          '<div class="field"><label for="aq-pass">كلمة المرور</label>' +
            '<input class="input" id="aq-pass" name="pass" type="password" placeholder="••••" dir="ltr"></div>' +
          (error ? '<div class="field-error" role="alert">' + esc(error) + '</div>' : '') +
          '<button class="btn" type="submit" style="width:100%;margin-top:6px"' + (busy ? ' disabled' : '') + '>' +
            (busy ? 'بيدخل…' : 'دخول') + '</button>' +
        '</form>' +
      '</div>' +
      '<div class="card" style="max-width:420px;margin:12px auto 0">' +
        '<div class="kv"><span class="k">نسيت كلمة المرور؟</span><span class="v" style="max-width:60%">كلّم صاحب المحل يعيّن لك كلمة مرور جديدة من شاشة المستخدمين.</span></div>' +
      '</div>';
  }

  function paintLogin() {
    var hdr = document.getElementById('hdr');
    var nav = document.getElementById('nav');
    var main = document.getElementById('main');
    var cart = document.getElementById('cart-host');
    var layers = document.getElementById('layers');
    if (hdr) hdr.innerHTML = '';
    if (nav) nav.innerHTML = '';
    if (cart) cart.innerHTML = '';
    if (layers) layers.innerHTML = '';
    if (main) { main.className = ''; main.innerHTML = loginHTML(); }
  }

  function submitLogin(form) {
    if (busy) return;
    var phoneEl = form.querySelector('[name=phone]');
    var passEl = form.querySelector('[name=pass]');
    var phone = (phoneEl && phoneEl.value || '').replace(/[\s-]/g, '');
    var pass = passEl && passEl.value || '';
    error = '';
    if (!/^01\d{9}$/.test(phone)) { error = 'اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01)'; paintLogin(); return; }
    if (!pass) { error = 'اكتب كلمة المرور'; paintLogin(); return; }
    var user = null, list = (state && state.users) || [];
    for (var i = 0; i < list.length; i++) if (String(list[i].phone).replace(/[\s-]/g, '') === phone) user = list[i];
    if (!user) { error = 'مفيش حساب بالرقم ده'; paintLogin(); return; }
    if (!user.active) { error = 'الحساب ده موقوف، كلّم صاحب المحل'; paintLogin(); return; }
    busy = true; paintLogin();
    verify(pass, user).then(function (ok) {
      busy = false;
      if (!ok) { error = 'كلمة المرور غلط'; paintLogin(); return; }
      currentId = user.id;
      remember(user.id);
      state.session = { userId: user.id };
      if (typeof saveState === 'function') saveState();
      ui.tab = 'home';
      ui.threadId = null; ui.sheet = null; ui.profileId = null;
      render({ animate: true, announce: 'دخلت بحساب ' + user.name });
      if (typeof toast === 'function') toast('أهلاً ' + user.name, 'ok');
    });
  }

  /* ---------- gate ---------- */
  var origRender = null;
  function install() {
    origRender = window.render;
    window.render = function (opts) {
      var u = signedIn();
      if (!u) { paintLogin(); return; }
      return origRender.apply(this, arguments);
    };

    document.addEventListener('submit', function (e) {
      var f = e.target;
      if (f && f.id === 'aq-login') { e.preventDefault(); submitLogin(f); }
    }, true);

    /* owner-only: the profit/report screen, the report link, and account switching */
    var origReport = window.reportScreen;
    window.reportScreen = function (u) {
      if (!u || u.role !== 'admin') {
        return emptyBox('lock', 'مش متاح', 'شاشة التقارير والأرباح للمالك بس.');
      }
      var html = origReport ? origReport(u) : '';
      if (typeof window.profitSection === 'function') html += window.profitSection(u);
      return html;
    };

    var origMore = window.moreScreen;
    window.moreScreen = function (u) {
      var html = origMore ? origMore(u) : '';
      if (u && u.role !== 'admin') {
        html = html.replace(/<button class="row" data-act="tab" data-tab="report">[\s\S]*?<\/button>/, '');
      }
      return html;
    };

    var origSettings = window.settingsScreen;
    window.settingsScreen = function (u) {
      var html = origSettings ? origSettings(u) : '';
      if (u && u.role !== 'admin') {
        html = html.replace(/<button class="row" data-act="switch-user"[\s\S]*?<\/button>/g, '');
      }
      html += '<div class="sec-title">الحساب</div><div class="card">' +
        '<div class="kv"><span class="k">مسجل دخول</span><span class="v">' + esc(u ? u.name : '') + ' · ' + esc(u ? ROLE[u.role] : '') + '</span></div>' +
        '<div class="btn-row" style="margin-top:10px">' +
          '<button class="btn danger" data-act="logout">تسجيل الخروج</button>' +
        '</div></div>';
      return html;
    };

    var origSwitch = actions['switch-user'];
    actions['switch-user'] = function (el) {
      var meNow = me();
      if (!meNow || meNow.role !== 'admin') { toast('مش مسموح تغيّر الحساب', 'err'); return; }
      return origSwitch ? origSwitch(el) : null;
    };

    actions['logout'] = function () {
      currentId = null;
      forget();
      ui.tab = 'home'; ui.threadId = null; ui.sheet = null; ui.profileId = null;
      render({ animate: false });
      toast('خرجت من الحساب');
    };

    /* restore a remembered session, then repaint */
    var saved = remembered();
    if (saved && userByIdLocal(saved)) {
      currentId = saved;
      state.session = { userId: saved };
    }
    render({ animate: false });
  }

  window.__aquaAuth = {
    current: function () { return signedIn(); },
    logout: function () { actions['logout'](); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
