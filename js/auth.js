/* ==========================================================================
   Aqua Global — login per employee, and guest browsing for customers
   Nothing renders behind a password wall for a visitor: they browse the shop
   as a guest, and only ordering asks them to sign in or create an account.
   ========================================================================== */
(function () {
  'use strict';

  var SKEY = 'aqua-session-v1';
  var MASK = '\u2022\u2022\u2022\u2022\u2022\u2022';
  var currentId = null;
  var busy = false;
  var error = '';

  /* ---------- guest mode: browse as a customer, sign in only to order ---------- */
  var GUEST = { id: 'guest', name: 'زائر', role: 'client', phone: '', active: true, guest: true };
  var baseMe = window.me;
  window.me = function () {
    var u = null;
    try { u = baseMe.apply(this, arguments); } catch (e) { u = null; }
    if (u) return u;
    if (currentId === 'guest') return GUEST;
    return null;
  };
  function isGuest() { return currentId === 'guest'; }
  window.__aquaGuest = { user: GUEST, is: isGuest };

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
    if (!currentId) {
      currentId = 'guest';
      if (state) state.session = { userId: 'guest' };
      return GUEST;
    }
    if (currentId === 'guest') {
      if (state) state.session = { userId: 'guest' };
      return GUEST;
    }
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
    if (user.pass) return Promise.resolve(String(user.pass) === String(pass));
    return Promise.resolve(false);
  }

  /* ---------- login screen (used from the customer view) ---------- */
  function paintLogin() {
    var u = null;
    var html = '<div class="page-head"><div><h1 class="page-title">دخول المحل</h1>' +
      '<div class="page-sub">ادخل برقم الموبايل وكلمة المرور</div></div></div>' +
      '<div class="card">' +
        '<form id="aq-login" novalidate>' +
          '<div class="field"><label for="lg-phone">رقم الموبايل</label>' +
            '<input class="input" id="lg-phone" name="phone" inputmode="numeric" dir="ltr" placeholder="01xxxxxxxxx" autocomplete="username"></div>' +
          '<div class="field"><label for="lg-pass">كلمة المرور</label>' +
            '<input class="input" id="lg-pass" name="pass" type="password" dir="ltr" placeholder="••••" autocomplete="current-password"></div>' +
          (error ? '<div class="field-error">' + error + '</div>' : '') +
          '<button class="btn block" type="submit"' + (busy ? ' disabled' : '') + '>' + (busy ? 'بيدخل…' : 'دخول') + '</button>' +
        '</form>' +
      '</div>' +
      '<div class="card" style="margin-top:12px"><div style="font-size:12.5px;color:var(--muted)">' +
        'نسيت كلمة المرور؟ كلّم صاحب المحل يعيّن لك كلمة مرور جديدة من شاشة المستخدمين.</div></div>';
    var main = document.getElementById('main');
    if (main) main.innerHTML = html;
  }

  function submitLogin(f) {
    if (busy) return;
    var phone = ((f.querySelector('#lg-phone') || {}).value || '').replace(/[\s-]/g, '');
    var pass = (f.querySelector('#lg-pass') || {}).value || '';
    error = '';
    var user = null;
    for (var i = 0; i < (state.users || []).length; i++) {
      if (String(state.users[i].phone) === String(phone)) { user = state.users[i]; break; }
    }
    if (!user) { error = 'مفيش حساب بالرقم ده'; paintLogin(); return; }
    busy = true;
    paintLogin();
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
      if (u && u.guest) return html;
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
    logout: function () { actions['logout'](); },
    signIn: function (id) {
      var u = userByIdLocal(id);
      if (!u) return false;
      currentId = u.id;
      remember(u.id);
      state.session = { userId: u.id };
      if (typeof saveState === 'function') saveState();
      ui.tab = 'home'; ui.threadId = null; ui.sheet = null; ui.profileId = null;
      render({ animate: true });
      return true;
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
