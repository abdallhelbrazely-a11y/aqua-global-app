/* Aqua Global — keeps every Realtime Database path inside the shop tree.
   Loaded before js/sync.js: relative refs (users/..., orders/..., .info/... excluded)
   are resolved under /shops/aqua, which is where the security rules allow access. */
(function () {
  'use strict';
  if (typeof firebase === 'undefined' || !firebase.database) return;
  var proto = firebase.database.Database.prototype;
  var origRef = proto.ref;
  proto.ref = function (path) {
    if (typeof path === 'string' && path.charAt(0) !== '/' && path.indexOf('.info') !== 0) {
      path = '/shops/aqua/' + path;
    }
    return origRef.call(this, path);
  };
})();
