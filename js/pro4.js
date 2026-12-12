/* js/pro4.js - staff roles: manager, accountant, technician */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }

  try {
    if (window.ROLE) {
      if (!window.ROLE.manager) window.ROLE.manager = 'مدير';
      if (!window.ROLE.accountant) window.ROLE.accountant = 'محاسب';
    }
  } catch (x) {}

  var ALL = ['home', 'orders', 'jobs', 'people', 'messages', 'more', 'notifs', 'settings', 'report', 'stock', 'billing', 'customers', 'ops', 'pricing', 'extras', 'smart', 'weekly', 'clients', 'customer', 'money', 'store', 'savings', 'faults', 'device', 'about', 'contact', 'qrscan', 'track'];
  var ALLOW = {
    admin: ALL,
    manager: ALL.filter(function (t) { return t !== 'billing'; }),
    accountant: ['home', 'orders', 'customers', 'clients', 'customer', 'money', 'report', 'weekly', 'messages', 'notifs', 'more', 'settings', 'smart'],
    technician: ['home', 'jobs', 'messages', 'notifs', 'stock', 'more', 'settings', 'track'],
    client: ['store', 'savings', 'faults', 'device', 'about', 'contact', 'qrscan', 'track', 'settings', 'notifs', 'messages']
  };
  function allowed(tab, role) {
    var list = ALLOW[role] || ALLOW.client;
    if (!tab) return true;
    if (list === ALL) return true;
    return list.indexOf(tab) > -1;
  }
  function deniedScreen(tab) {
    return '<div class="page-head"><div><h1 class="page-title">الشاشة دي مش متاحة لحسابك</h1><div class="page-sub">صلاحيتك ما بتسمحش تفتحها</div></div></div>' +
      '<div class="empty"><h4>اطلب من الإدارة</h4><p>لو محتاج صلاحية إضافية، كلم صاحب المحل.</p></div>';
  }

  /* add the two new roles to the user sheet */
  function injectRoles() {
    var f = $('form[data-form="user-save"]');
    if (!f) return;
    var seg = f.querySelector('.seg');
    if (!seg || seg.querySelector('[data-role="manager"]')) return;
    seg.insertAdjacentHTML('beforeend', '<button type="button" data-act="form-role" data-role="manager" aria-pressed="false">مدير</button>' +
      '<button type="button" data-act="form-role" data-role="accountant" aria-pressed="false">محاسب</button>');
    var hid = f.querySelector('input[name="role"]');
    var cur = hid ? hid.value : '';
    $$('[data-act="form-role"]', seg).forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-role') === cur ? 'true' : 'false');
    });
  }

  /* hide drawer rows the role cannot use */
  function pruneDrawer() {
    var d = document.getElementById('aq-drawer');
    if (!d) return;
    var u = me();
    if (!u) return;
    $$('.aq-drawer-row', d).forEach(function (row) {
      var tab = row.getAttribute('data-tab');
      if (tab && !allowed(tab, u.role)) row.style.display = 'none';
    });
  }

  function pruneMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u) return;
    $$('#main [data-tab]').forEach(function (b) {
      var tab = b.getAttribute('data-tab');
      if (tab && !allowed(tab, u.role)) {
        var row = b.closest('.row') || b;
        row.style.display = 'none';
      }
    });
  }

  function pruneSubnav() {
    var u = me();
    if (!u) return;
    $$('.aq-sub-btn').forEach(function (b) {
      var tab = b.getAttribute('data-tab');
      if (tab && !allowed(tab, u.role)) b.style.display = 'none';
    });
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro4) return;
    var prev = window.screen;
    var w = function (u) {
      var meU = null; try { meU = u || me(); } catch (x) {}
      try {
        if (meU && meU.role && meU.role !== 'client' && ui.tab && !allowed(ui.tab, meU.role)) return deniedScreen(ui.tab);
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro4 = true;
    window.screen = w;
  }
  hook();

  var mt = 0;
  function tick() {
    try { injectRoles(); } catch (x) {}
    try { pruneDrawer(); } catch (x) {}
    try { pruneMore(); } catch (x) {}
    try { pruneSubnav(); } catch (x) {}
  }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 60); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  try { setInterval(tick, 700); } catch (x) {}
  setTimeout(tick, 900);
  window.aquaPro4 = { allowed: allowed, allow: ALLOW };
})();
