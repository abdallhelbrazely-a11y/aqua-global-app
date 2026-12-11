/* Aqua Global — safety net: repairs records that came back without their arrays
   (Firebase drops empty arrays) and shows a small message instead of blanking. */
(function () {
  'use strict';

  var repairedOnce = false;
  var toasted = {};

  function arr(v) { return Array.isArray(v) ? v : []; }

  function sanitize() {
    if (typeof state === 'undefined' || !state || !state.settings) return;
    arr(state.threads).forEach(function (t) {
      if (!t) return;
      if (!Array.isArray(t.users)) t.users = [];
      if (!Array.isArray(t.messages)) t.messages = [];
      t.messages = t.messages.filter(Boolean);
    });
    arr(state.orders).forEach(function (o) {
      if (!o) return;
      if (!Array.isArray(o.items)) o.items = [];
      if (!Array.isArray(o.history)) o.history = [];
    });
    arr(state.jobs).forEach(function (j) {
      if (!j) return;
      if (!Array.isArray(j.parts)) j.parts = [];
      if (!Array.isArray(j.history)) j.history = [];
    });
    arr(state.users).forEach(function (u) {
      if (!u) return;
      if (u.name == null) u.name = 'مستخدم';
      if (!u.role) u.role = 'client';
    });
    if (!Array.isArray(state.notifications)) state.notifications = [];
    if (!state.settings.crm || typeof state.settings.crm !== 'object') state.settings.crm = {};
    if (!state.settings.crm.contacts || typeof state.settings.crm.contacts !== 'object') state.settings.crm.contacts = {};
    if (!Array.isArray(state.settings.crm.complaints)) state.settings.crm.complaints = [];
    if (!state.settings.ops || typeof state.settings.ops !== 'object') state.settings.ops = {};
    if (!Array.isArray(state.settings.ops.shifts)) state.settings.ops.shifts = [];
    if (!Array.isArray(state.settings.payments)) state.settings.payments = [];
    if (!Array.isArray(state.settings.stockMoves)) state.settings.stockMoves = [];
    repairedOnce = true;
  }

  function installSafeHelpers() {
    window.lastMsgAt = function (t) {
      var m = (t && Array.isArray(t.messages) && t.messages.length) ? t.messages[t.messages.length - 1] : null;
      return (m && m.at) || 0;
    };
    window.myThreads = function () {
      var u = (typeof me === 'function') ? me() : null;
      if (!u) return [];
      return arr(state.threads).filter(function (t) {
        return t && Array.isArray(t.users) && t.users.indexOf(u.id) > -1;
      }).sort(function (a, b) { return window.lastMsgAt(b) - window.lastMsgAt(a); });
    };
    window.unreadThread = function (t, uid) {
      var u = uid || ((typeof me === 'function' && me()) ? me().id : null);
      var n = 0;
      arr(t && t.messages).forEach(function (m) {
        if (!m) return;
        if (m.from !== u && !(m.readBy && m.readBy[u])) n++;
      });
      return n;
    };
    window.unreadMessages = function () {
      return window.myThreads().reduce(function (n, t) { return n + window.unreadThread(t); }, 0);
    };
  }

  function note(msg) {
    if (toasted[msg]) return;
    toasted[msg] = 1;
    try { if (typeof toast === 'function') toast(msg, 'err'); } catch (e) {}
  }

  function fallback(err) {
    var main = document.getElementById('main');
    var nav = document.getElementById('nav');
    if (nav) nav.innerHTML = '';
    if (!main) return;
    main.innerHTML = '<div class="card" style="margin:16px;padding:18px">' +
      '<div style="font-weight:800;font-size:16px;margin-bottom:6px">حصلت مشكلة في الشاشة دي</div>' +
      '<div style="font-size:13px;color:var(--muted);line-height:1.7">باقي التطبيق شغال. جرّب تحدّث الصفحة، ولو المشكلة فضلت ابعت الرسالة اللي تحت لصاحب التطبيق.</div>' +
      '<div style="margin-top:10px;direction:ltr;text-align:left;font-size:11px;color:var(--muted);word-break:break-all">' +
        String((err && (err.message || err)) || 'unknown').replace(/[<>&]/g, '') + '</div>' +
      '<div class="btn-row" style="margin-top:12px"><button class="btn" onclick="location.reload()">حدّث الصفحة</button>' +
      '<button class="btn soft" onclick="location.href=\'app.html\'">الرئيسية</button></div>' +
    '</div>';
  }

  function install() {
    installSafeHelpers();
    sanitize();

    var prevRender = window.render;
    if (typeof prevRender === 'function') {
      window.render = function (opts) {
        try {
          if (!repairedOnce) sanitize();
          return prevRender.apply(this, arguments);
        } catch (err) {
          try { console.error('render failed:', err); } catch (e) {}
          try { fallback(err); } catch (e) {}
          return undefined;
        }
      };
    }

    window.addEventListener('error', function (e) {
      try { console.error('uncaught:', e.message, e.filename, e.lineno); } catch (x) {}
      note('حصلت مشكلة صغيرة — باقي التطبيق شغال');
    });
    window.addEventListener('unhandledrejection', function (e) {
      try { console.error('unhandled rejection:', e.reason); } catch (x) {}
    });
  }

  install();

  window.__aquaGuard = { sanitize: sanitize };
})();
