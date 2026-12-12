/* js/pro38.js - account created-date repair: every user gets a real createdAt */
(function () {
  'use strict';

  function stamp(u) {
    if (!u) return 0;
    var c = Number(u.createdAt || 0);
    if (c > 0) return c;
    var j = Number(u.joinedAt || 0);
    return j > 0 ? j : 0;
  }

  function repair() {
    var changed = 0;
    try {
      (state.users || []).forEach(function (u) {
        if (!u) return;
        if (!(Number(u.createdAt || 0) > 0)) {
          var s = stamp(u);
          if (s > 0) { u.createdAt = s; changed++; }
        }
      });
    } catch (x) {}
    if (changed && typeof persistOrWarn === 'function') {
      try { persistOrWarn(); } catch (x) {}
    }
    return changed;
  }

  function userCreated(u) { var s = stamp(u); return s > 0 ? new Date(s) : null; }

  function label(u) {
    var d = userCreated(u);
    if (!d) return '—';
    try { return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (x) { return d.toISOString().slice(0, 10); }
  }

  var runs = 0;
  function boot() {
    runs++;
    var n = repair();
    if (n) { try { render(); } catch (x) {} }
    if (n === 0 && runs > 3) return;
    if (runs < 40) setTimeout(boot, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 1200); });
  else setTimeout(boot, 1200);

  window.aquaPro38 = { repair: repair, userCreated: userCreated, label: label, stamp: stamp };
})();
