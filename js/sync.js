/* ==========================================================================
   Aqua Global — Firebase Realtime Database sync layer
   Keeps the whole app working as before (state object + saveState()), adds:
     - anonymous Firebase auth (rules require a signed-in client)
     - one realtime listener on the shop tree
     - per-record diff push so two devices converge instead of clobbering
     - localStorage stays the offline cache; nothing typed is lost offline
     - user passwords never leave the device in plain text (salted PBKDF2)
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.AQUA_FB_CONFIG || null;
  var BASE = '/shops/aqua';
  var MASK = '\u2022\u2022\u2022\u2022\u2022\u2022'; /* shown instead of a saved password */
  var COLLECTIONS = ['users', 'products', 'orders', 'jobs', 'threads', 'notifications'];
  var SINGLES = ['settings', 'counters'];

  var db = null, app = null;
  var status = 'init';           /* init | connecting | online | offline | error */
  var initialDone = false;
  var applyingRemote = false;
  var snap = {};                 /* path -> JSON of what the server has (as far as we know) */
  var pushTimer = null;
  var origSaveState = null;
  var lastError = '';
  var lastSyncAt = 0;

  /* ---------- helpers ---------- */
  function log() {
    if (window.console && console.log) console.log.apply(console, ['[sync]'].concat([].slice.call(arguments)));
  }
  function setStatus(s, note) {
    if (status === s) return;
    status = s;
    if (note) lastError = note;
    if (window.__aquaSync) window.__aquaSync.status = s;
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('data-sync', s);
    }
    if (s === 'online') {
      lastSyncAt = Date.now();
      if (typeof toast === 'function' && !window.__aquaSyncSilent) toast('متصل بالسيرفر — البيانات بتتزامن بين الأجهزة', 'ok');
    } else if (s === 'offline') {
      if (typeof toast === 'function') toast('مفيش اتصال بالسيرفر — شغال على النسخة المحلية وهيتزامن لما يرجع', 'err');
    }
  }
  function stamp(rec) {
    if (!rec) return 0;
    return rec.updatedAt || rec.createdAt || rec.at || rec.joinedAt || 0;
  }
  function arrToMap(arr) {
    var out = {};
    (arr || []).forEach(function (rec) { if (rec && rec.id) out[rec.id] = rec; });
    return out;
  }
  function mapToArr(map) {
    if (!map) return [];
    return Object.keys(map).map(function (k) {
      var v = map[k];
      if (v && typeof v === 'object') { if (!v.id) v.id = k; return v; }
      return null;
    }).filter(Boolean);
  }
  function sortBy(field, dir) {
    return function (a, b) { return (a[field] || 0) - (b[field] || 0); };
  }

  /* ---------- password hashing (never store plain text) ---------- */
  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function hashPassword(pass) {
    if (!pass || pass === MASK) return Promise.resolve(null);
    if (!(window.crypto && window.crypto.subtle && window.TextEncoder)) return Promise.resolve(null);
    var salt = window.crypto.getRandomValues(new Uint8Array(16));
    var enc = new TextEncoder();
    return window.crypto.subtle.importKey('raw', enc.encode(pass), { name: 'PBKDF2' }, false, ['deriveBits'])
      .then(function (key) {
        return window.crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' }, key, 256);
      })
      .then(function (bits) {
        return 'pbkdf2$100000$' + toHex(salt) + '$' + toHex(bits);
      })
      .catch(function () { return null; });
  }
  function sanitizeUsers() {
    var users = (state && state.users) || [];
    var jobs = [];
    users.forEach(function (u) {
      if (u.pass && u.pass !== MASK) {
        jobs.push(hashPassword(u.pass).then(function (h) {
          if (h) u.passHash = h;
          u.pass = MASK;
        }));
      }
    });
    return Promise.all(jobs);
  }

  /* ---------- push ---------- */
  function queuePush() {
    if (!initialDone || applyingRemote) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { pushTimer = null; pushAll(); }, 350);
  }

  function setPath(path, value, json) {
    return db.ref(BASE + '/' + path).set(value).then(function () {
      if (json === null) delete snap[path]; else snap[path] = json;
    });
  }
  function removePath(path) {
    return db.ref(BASE + '/' + path).remove().then(function () { delete snap[path]; });
  }
    return db.ref(path).remove().then(function () { delete snap[path]; });
  }

  function payloadFor(node, rec) {
    if (node !== 'users') return rec;
    var copy = {};
    Object.keys(rec).forEach(function (k) { if (k !== 'pass') copy[k] = rec[k]; });
    return copy;
  }

  function pushCollection(node, list) {
    var map = arrToMap(list);
    var prefix = node + '/';
    var ids = Object.keys(map);
    var chain = Promise.resolve();
    ids.forEach(function (id) {
      var payload = payloadFor(node, map[id]);
      var json = JSON.stringify(payload);
      var path = prefix + id;
      if (snap[path] !== json) {
        chain = chain.then(function () { return setPath(path, payload, json); });
      }
    });
    Object.keys(snap).forEach(function (path) {
      if (path.indexOf(prefix) !== 0) return;
      var id = path.slice(prefix.length);
      if (id && id.indexOf('/') < 0 && ids.indexOf(id) < 0) {
        chain = chain.then(function () { return removePath(path); });
      }
    });
    return chain;
  }
  function pushSingle(node, value) {
    if (!value) return Promise.resolve();
    var json = JSON.stringify(value);
    if (snap[node] === json) return Promise.resolve();
    return setPath(node, value, json);
  }

  function pushAll() {
    if (!db || !initialDone) return Promise.resolve();
    return sanitizeUsers().then(function () {
      var chain = Promise.resolve();
      COLLECTIONS.forEach(function (node) {
        chain = chain.then(function () { return pushCollection(node, state[node]); });
      });
      SINGLES.forEach(function (node) {
        chain = chain.then(function () { return pushSingle(node, state[node]); });
      });
      return chain;
    }).then(function () {
      setStatus('online');
    }).catch(function (e) {
      setStatus('offline', (e && e.message) || 'push failed');
    });
  }

  /* ---------- pull / merge ---------- */
  function rebuildSnap(remote) {
    snap = {};
    COLLECTIONS.forEach(function (node) {
      var map = (remote && remote[node]) || {};
      Object.keys(map).forEach(function (id) {
        snap[node + '/' + id] = JSON.stringify(map[id]);
      });
    });
    SINGLES.forEach(function (node) {
      if (remote && remote[node]) snap[node] = JSON.stringify(remote[node]);
    });
  }

  function mergeList(localList, remoteMap, remoteFirst) {
    var local = arrToMap(localList || {});
    var out = {};
    Object.keys(remoteMap || {}).forEach(function (id) { out[id] = remoteMap[id]; });
    Object.keys(local).forEach(function (id) {
      if (!out[id]) out[id] = local[id];
      else if (stamp(local[id]) > stamp(out[id])) out[id] = local[id];
    });
    return Object.keys(out).map(function (k) { return out[k]; });
  }

  function applyRemote(remote, initial) {
    if (!remote || !state) return;
    applyingRemote = true;
    try {
      COLLECTIONS.forEach(function (node) {
        var remoteMap = remote[node] || {};
        if (initial) {
          state[node] = mergeList(state[node], remoteMap);
        } else {
          state[node] = mapToArr(remoteMap);
        }
      });
      if (initial) {
        var settings = Object.assign({}, remote.settings || {}, state.settings || {});
        /* local theme/notify choices stay local */
        settings.theme = state.settings.theme;
        settings.notify = state.settings.notify;
        state.settings = settings;
        var counters = Object.assign({}, state.counters || {});
        Object.keys(remote.counters || {}).forEach(function (k) {
          counters[k] = Math.max(counters[k] || 0, remote.counters[k] || 0);
        });
        state.counters = counters;
      } else {
        if (remote.settings) {
          var s2 = Object.assign({}, remote.settings);
          s2.theme = state.settings.theme;
          s2.notify = state.settings.notify;
          state.settings = s2;
        }
        if (remote.counters) state.counters = Object.assign({}, state.counters, remote.counters);
      }
      /* keep masked passwords for records that only carry a hash */
      state.users.forEach(function (u) { if (!u.pass) u.pass = MASK; });
      state = normalize(state);
      rebuildSnap(remote);
      if (origSaveState) origSaveState();   /* refresh the offline cache without re-pushing */
      if (typeof render === 'function') render({ animate: false });
      lastSyncAt = Date.now();
    } catch (e) {
      log('apply failed', e);
    } finally {
      applyingRemote = false;
    }
  }

  /* ---------- boot ---------- */
  function start() {
    if (!CFG) { setStatus('error', 'no config'); log('no firebase config'); return; }
    if (typeof firebase === 'undefined' || !firebase.initializeApp) {
      setStatus('error', 'sdk missing');
      log('firebase sdk not loaded — staying on the local cache');
      return;
    }
    setStatus('connecting');
    try {
      if (!firebase.apps || !firebase.apps.length) app = firebase.initializeApp(CFG);
      else app = firebase.app();
      db = firebase.database();
      if (firebase.auth) {
        firebase.auth().onAuthStateChanged(function (user) {
          if (user) { attach(); return; }
          firebase.auth().signInAnonymously().catch(function (e) {
            setStatus('error', (e && e.message) || 'auth failed');
            log('anonymous auth failed', e && e.code, e && e.message);
          });
        });
      } else {
        attach();
      }
    } catch (e) {
      setStatus('error', (e && e.message) || 'init failed');
      log('init failed', e);
    }
  }

  var attached = false;
  function attach() {
    if (attached) return;
    attached = true;
    var ref = db.ref(BASE);
    ref.once('value').then(function (snapshot) {
      var remote = snapshot.val();
      var empty = !remote || (!remote.users && !remote.orders && !remote.products);
      if (empty) {
        rebuildSnap({});
        initialDone = true;
        setStatus('online');
        return pushAll();
      }
      initialDone = true;
      applyRemote(remote, true);
      setStatus('online');
      ref.on('value', function (snapNow) {
        if (!initialDone || applyingRemote) return;
        applyRemote(snapNow.val(), false);
      }, function (err) {
        setStatus('offline', (err && err.message) || 'listener failed');
      });
      return null;
    }).catch(function (e) {
      attached = false;
      setStatus('offline', (e && e.message) || 'read failed');
      log('initial read failed', e && e.code, e && e.message);
      /* retry when the browser comes back online */
      window.addEventListener('online', function once() {
        window.removeEventListener('online', once);
        attach();
      });
    });

    /* also watch the first successful write to flip the status */
    db.ref('.info/connected').on('value', function (s) {
      if (s.val() === true) {
        if (initialDone) setStatus('online');
        if (pushTimer === null && initialDone) {
          /* flush anything that queued while we were offline */
          var dirty = Object.keys(snap).length === 0;
          if (!dirty) pushAll();
        }
      } else if (initialDone) {
        setStatus('offline');
      }
    });
  }

  /* ---------- install ---------- */
  function install() {
    if (typeof saveState === 'function') {
      origSaveState = saveState;
      window.saveState = function () {
        var res = origSaveState.apply(this, arguments);
        queuePush();
        return res;
      };
    }
    window.addEventListener('online', function () { if (initialDone) pushAll(); });
    window.__aquaSync = {
      status: status,
      push: function () { return pushAll(); },
      pull: function () {
        return db.ref(BASE).once('value').then(function (s) { applyRemote(s.val(), false); return true; });
      },
      base: BASE,
      config: function () { return CFG; },
      lastSyncAt: function () { return lastSyncAt; }
    };
    start();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
