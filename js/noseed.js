/* Aqua Global — no demo data.
   A device with no local state starts from an empty shop (the real data comes
   from the database), with one owner account so the shop can always be opened. */
(function () {
  'use strict';
  if (typeof window.seedData !== 'function') return;
  window.seedData = function () {
    return {
      version: (typeof DB_VERSION !== 'undefined' ? DB_VERSION : 4),
      settings: {
        theme: 'dark', notify: false, banner: false, installHidden: false,
        shopName: 'أكوا جلوبال', phone: '', address: '', hours: '', currency: 'ج.م',
        taxRate: 0, invoiceNote: ''
      },
      session: { userId: 'u_owner' },
      users: [{ id: 'u_owner', name: 'صاحب المحل', phone: '01000000001', pass: '1234', role: 'admin', active: true, joinedAt: Date.now() }],
      products: [],
      orders: [],
      jobs: [],
      threads: [],
      notifications: [],
      counters: { order: 1000, job: 300 }
    };
  };
})();
