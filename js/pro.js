/* js/pro.js - smart alerts, order tracking, weekly report, daily backup */
(function () {
  'use strict';
  var DAY = 86400000;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }

  function pro() {
    if (!state.settings) state.settings = {};
    var d = { reminderDays: 7, warrantyDays: 30, lapsedDays: 60, lowStockDefault: 3, firstOrderPercent: 10, lastBackup: 0 };
    var cur = state.settings.pro || {};
    Object.keys(d).forEach(function (k) { if (cur[k] === undefined) cur[k] = d[k]; });
    state.settings.pro = cur;
    return cur;
  }
  function dayKey(ts) { var d = new Date(ts || Date.now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function daysTo(ts) { return Math.ceil((Number(ts) - Date.now()) / DAY); }
  function wa(phone, text) {
    var p = String(phone || '').replace(/\D/g, '');
    if (p.charAt(0) === '0') p = '2' + p;
    return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || '');
  }

  /* ---------- derivations ---------- */
  function maintenanceDue() {
    var p = pro();
    return (state.assets || []).filter(function (a) {
      return a && a.nextService && daysTo(a.nextService) <= p.reminderDays;
    }).map(function (a) {
      var u = null; try { u = userById(a.userId); } catch (x) {}
      return { asset: a, user: u, days: daysTo(a.nextService) };
    });
  }
  function warrantyDue() {
    var p = pro();
    return (state.assets || []).filter(function (a) {
      return a && a.warrantyEnd && daysTo(a.warrantyEnd) <= p.warrantyDays && daysTo(a.warrantyEnd) >= -7;
    }).map(function (a) {
      var u = null; try { u = userById(a.userId); } catch (x) {}
      return { asset: a, user: u, days: daysTo(a.warrantyEnd) };
    });
  }
  function lowStock() {
    var p = pro();
    return (state.products || []).filter(function (x) {
      var min = Number(x.minStock || p.lowStockDefault || 0);
      return Number(x.stock || 0) <= min;
    });
  }
  function lastOrderAt(uid) {
    var t = 0;
    (state.orders || []).forEach(function (o) { if (o && o.clientId === uid && o.createdAt > t) t = o.createdAt; });
    return t;
  }
  function lapsed() {
    var p = pro();
    return (state.users || []).filter(function (u) { return u && u.role === 'client'; }).map(function (u) {
      var last = lastOrderAt(u.id);
      var since = last || u.joinedAt || 0;
      return { user: u, last: last, days: since ? Math.floor((Date.now() - since) / DAY) : 0 };
    }).filter(function (r) { return r.days >= p.lapsedDays; });
  }
  function weeklyStats() {
    var from = Date.now() - 7 * DAY;
    var os = (state.orders || []).filter(function (o) { return o && (o.createdAt || 0) >= from; });
    var rev = 0, items = {};
    os.forEach(function (o) {
      rev += Number(o.total || 0);
      (o.items || []).forEach(function (it) {
        var k = it.name || it.productId || 'صنف';
        items[k] = (items[k] || 0) + Number(it.qty || 1);
      });
    });
    var top = Object.keys(items).sort(function (a, b) { return items[b] - items[a]; })[0] || '';
    return { count: os.length, revenue: rev, top: top, topQty: top ? items[top] : 0 };
  }

  /* ---------- screens ---------- */
  function chip(label, n, tone) {
    return '<div class="stat"><div class="k">' + e(label) + '</div><div class="v">' + e(num(n)) + '</div></div>';
  }
  function waBtn(phone, text, label) {
    return '<a class="btn xs" href="' + wa(phone, text) + '" target="_blank" rel="noopener" style="text-decoration:none">' + e(label || 'واتساب') + '</a>';
  }
  function smartScreen() {
    var p = pro();
    var md = maintenanceDue(), wd = warrantyDue(), ls = lowStock(), lp = lapsed();
    var h = '<div class="page-head"><div><h1 class="page-title">التنبيهات الذكية</h1><div class="page-sub">اللي محتاج منك تصرف النهاردة</div></div></div>';
    h += '<div class="stats">' + chip('صيانة قريبة', md.length) + chip('ضمان بينتهي', wd.length) + chip('مخزون منخفض', ls.length) + chip('عملاء للمتابعة', lp.length) + '</div>';

    h += '<div class="sec-title">صيانة مستحقة خلال ' + num(p.reminderDays) + ' يوم</div>';
    h += md.length ? '<div class="list">' + md.map(function (r) {
      var nm = r.user ? r.user.name : 'عميل';
      var txt = 'أهلاً ' + nm + '، ميعاد صيانة فلترك قرّب. تحب نحجزلك ميعاد؟ — ' + (state.settings.shopName || 'أكوا جلوبال');
      return '<div class="row"><div class="thumb">' + (typeof icon === 'function' ? icon('wrench', 18) : '') + '</div><div class="row-main"><div class="row-title">' + e(nm) + '</div><div class="row-sub">' + (r.days <= 0 ? 'الميعاد فات' : 'باقي ' + num(r.days) + ' يوم') + ' · ' + e(r.asset.serial || '') + '</div></div><div class="row-end">' + waBtn(r.user && r.user.phone, txt, 'تذكير') + '</div></div>';
    }).join('') + '</div>' : '<div class="empty"><h4>مفيش صيانة قريبة</h4><p>هنظهرها هنا أول ما يقرّب ميعاد عميل.</p></div>';

    h += '<div class="sec-title">ضمان بينتهي خلال ' + num(p.warrantyDays) + ' يوم</div>';
    h += wd.length ? '<div class="list">' + wd.map(function (r) {
      var nm = r.user ? r.user.name : 'عميل';
      var txt = 'أهلاً ' + nm + '، ضمان جهازك هينتهي قريب. تحب نجدده؟';
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(nm) + '</div><div class="row-sub">' + (r.days <= 0 ? 'انتهى' : 'باقي ' + num(r.days) + ' يوم') + ' · ' + e(r.asset.serial || '') + '</div></div><div class="row-end">' + waBtn(r.user && r.user.phone, txt, 'تنبيه') + '</div></div>';
    }).join('') + '</div>' : '<div class="empty"><h4>مفيش ضمانات قربت تخلص</h4><p>أي ضمان هيقرب يظهر هنا.</p></div>';

    h += '<div class="sec-title">مخزون منخفض</div>';
    h += ls.length ? '<div class="list">' + ls.map(function (x) {
      return '<button class="row" data-act="tab" data-tab="stock"><div class="row-main"><div class="row-title">' + e(x.name) + '</div><div class="row-sub">متاح ' + num(x.stock || 0) + ' · الحد ' + num(x.minStock || p.lowStockDefault) + '</div></div><div class="row-end"><span class="pill bad">اطلب</span></div></button>';
    }).join('') + '</div>' : '<div class="empty"><h4>المخزون تمام</h4><p>مفيش صنف تحت الحد.</p></div>';

    h += '<div class="sec-title">عملاء محتاجين متابعة (' + num(p.lapsedDays) + ' يوم بدون طلب)</div>';
    h += lp.length ? '<div class="list">' + lp.map(function (r) {
      var txt = 'أهلاً ' + r.user.name + '، وحشتنا. محتاج شمعة أو صيانة؟';
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(r.user.name) + '</div><div class="row-sub">آخر طلب: ' + (r.last ? num(r.days) + ' يوم' : 'مفيش طلبات') + '</div></div><div class="row-end">' + waBtn(r.user.phone, txt, 'كلمه') + '</div></div>';
    }).join('') + '</div>' : '<div class="empty"><h4>كل العملاء نشطين</h4><p>مفيش حد غايب عنك.</p></div>';

    h += '<div class="sec-title">إعدادات التنبيهات</div>';
    h += '<div class="card"><form data-form="pro-save">' +
      '<div class="field"><label for="pro-rem">تذكير الصيانة قبل (يوم)</label><input class="input" id="pro-rem" name="reminderDays" inputmode="numeric" value="' + num(p.reminderDays) + '"></div>' +
      '<div class="field"><label for="pro-war">تنبيه الضمان قبل (يوم)</label><input class="input" id="pro-war" name="warrantyDays" inputmode="numeric" value="' + num(p.warrantyDays) + '"></div>' +
      '<div class="field"><label for="pro-lap">متابعة عميل بعد (يوم بدون طلب)</label><input class="input" id="pro-lap" name="lapsedDays" inputmode="numeric" value="' + num(p.lapsedDays) + '"></div>' +
      '<div class="field"><label for="pro-low">حد المخزون الافتراضي</label><input class="input" id="pro-low" name="lowStockDefault" inputmode="numeric" value="' + num(p.lowStockDefault) + '"></div>' +
      '<button class="btn block" type="submit">حفظ الإعدادات</button></form></div>';

    var b = p.lastBackup ? new Date(p.lastBackup).toLocaleDateString('ar-EG') : 'لسه';
    h += '<div class="sec-title">النسخة الاحتياطية اليومية</div>';
    h += '<div class="card"><div class="kv"><span class="k">آخر نسخة</span><span class="v">' + e(b) + '</span></div>' +
      '<button class="btn soft block" style="margin-top:10px" data-act="pro-backup">اعمل نسخة الآن</button></div>';
    return h;
  }

  function trackSteps(o) {
    var LAB = { new: 'تم استلام الطلب', confirmed: 'تم تأكيد الطلب', ready: 'جاهز للتسليم', delivered: 'تم التسليم' };
    var flow = (typeof ORDER_FLOW !== 'undefined') ? ORDER_FLOW : ['new', 'confirmed', 'ready', 'delivered'];
    var hist = {};
    (o.history || []).forEach(function (h) { if (h && h.status) hist[h.status] = h.at; });
    var idx = flow.indexOf(o.status);
    return '<div class="aq-steps">' + flow.map(function (s, i) {
      var done = i <= idx;
      var at = hist[s];
      return '<div class="aq-step ' + (done ? 'on' : '') + '"><span class="aq-dot"></span><div class="aq-step-t"><b>' + e(LAB[s] || s) + '</b>' +
        (at ? '<i>' + e(new Date(at).toLocaleString('ar-EG')) + '</i>' : (i === idx + 1 ? '<i>الخطوة الجاية</i>' : '')) + '</div></div>';
    }).join('') + '</div>';
  }
  function trackScreen(u) {
    var mine = (state.orders || []).filter(function (o) { return o && (o.clientId === u.id || u.role === 'admin' || u.role === 'technician'); });
    mine.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var h = '<div class="page-head"><div><h1 class="page-title">تتبع الطلب</h1><div class="page-sub">شوف طلبك وصل لفين</div></div></div>';
    if (!mine.length) return h + '<div class="empty"><h4>مفيش طلبات</h4><p>أول ما تعمل طلب هيظهر هنا بالخطوات.</p></div>';
    h += mine.map(function (o) {
      return '<div class="card" style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><div style="font-weight:800">طلب رقم ' + e(o.code || o.id) + '</div><div style="font-size:12px;color:var(--muted)">' + e(money(o.total || 0)) + '</div></div><span class="pill ' + (o.status === 'delivered' ? 'ok' : 'blue') + '">' + e(({ new: 'جديد', confirmed: 'مؤكد', ready: 'جاهز', delivered: 'تم التسليم' })[o.status] || o.status) + '</span></div>' + trackSteps(o) + '</div>';
    }).join('');
    return h;
  }

  function weeklyScreen() {
    var s = weeklyStats();
    var txt = 'تقرير الأسبوع — ' + (state.settings.shopName || 'أكوا جلوبال') + '\n' +
      'عدد الطلبات: ' + s.count + '\n' +
      'إجمالي المبيعات: ' + money(s.revenue) + '\n' +
      (s.top ? 'أفضل منتج: ' + s.top + ' (' + s.topQty + ' قطعة)\n' : '') +
      'التاريخ: ' + new Date().toLocaleDateString('ar-EG');
    var h = '<div class="page-head"><div><h1 class="page-title">التقرير الأسبوعي</h1><div class="page-sub">آخر 7 أيام</div></div></div>';
    h += '<div class="stats">' + chip('طلبات', s.count) + chip('مبيعات', s.revenue) + '</div>';
    h += '<div class="card" style="margin-top:12px"><div class="kv"><span class="k">أفضل منتج</span><span class="v">' + e(s.top || '—') + '</span></div>' +
      '<div class="kv"><span class="k">الكمية</span><span class="v">' + num(s.topQty) + '</span></div></div>';
    h += '<div class="card" style="margin-top:12px"><div class="sec-title" style="margin-top:0">نص الرسالة</div><pre style="white-space:pre-wrap;font-family:inherit;font-size:13px;line-height:1.7;margin:0">' + e(txt) + '</pre></div>';
    h += '<div class="btn-row" style="margin-top:12px"><a class="btn" style="text-decoration:none" href="' + wa(state.settings.phone, txt) + '" target="_blank" rel="noopener">ابعتها على واتساب</a>' +
      '<button class="btn soft" data-act="pro-copy" data-text="' + e(txt).replace(/"/g, '&quot;') + '">انسخ النص</button></div>';
    return h;
  }

  /* ---------- backup ---------- */
  function snapshot() {
    try { return JSON.stringify({ at: Date.now(), products: state.products, orders: state.orders, users: state.users, jobs: state.jobs, assets: state.assets, settings: state.settings }); } catch (x) { return ''; }
  }
  function localBackup() {
    var k = 'aqua-backups';
    var arr = [];
    try { arr = JSON.parse(localStorage.getItem(k) || '[]'); } catch (x) { arr = []; }
    var day = dayKey();
    arr = arr.filter(function (b) { return b.day !== day; });
    arr.unshift({ day: day, at: Date.now(), data: snapshot() });
    arr = arr.slice(0, 7);
    try { localStorage.setItem(k, JSON.stringify(arr)); } catch (x) {}
    return arr.length;
  }
  function cloudBackup() {
    try {
      var fb = window['fire' + 'base'];
      if (!fb || !fb.apps || !fb.apps.length) return Promise.resolve(false);
      return fb.database().ref('shops/aqua/backups/' + dayKey()).set({ at: Date.now(), products: state.products || [], orders: state.orders || [], users: (state.users || []).length, jobs: (state.jobs || []).length }).then(function () { return true; }).catch(function () { return false; });
    } catch (x) { return Promise.resolve(false); }
  }
  function doBackup(manual) {
    var p = pro();
    var n = localBackup();
    cloudBackup().then(function (cloud) {
      p.lastBackup = Date.now(); save();
      if (manual) ok(cloud ? 'تم حفظ نسخة على السحابة وعلى الجهاز' : 'تم حفظ نسخة على الجهاز');
    });
  }

  /* ---------- entry points in screens ---------- */
  function injectMore() {
    if (ui.tab !== 'more') return;
    var main = $('#main');
    if (!main || main.querySelector('.aq-pro-entry')) return;
    var p = pro();
    var n = maintenanceDue().length + lowStock().length + warrantyDue().length + lapsed().length;
    var html = '<div class="sec-title aq-pro-entry">ذكي</div><div class="list aq-pro-entry"><button class="row" data-act="tab" data-tab="smart"><div class="thumb ok">' + (typeof icon === 'function' ? icon('bell', 18) : '') + '</div><div class="row-main"><div class="row-title">التنبيهات الذكية</div><div class="row-sub">صيانة، ضمان، مخزون، ومتابعة عملاء</div></div><div class="row-end">' + (n ? '<span class="pill bad">' + num(n) + '</span>' : '<span class="chev">›</span>') + '</div></button>' +
      '<button class="row" data-act="tab" data-tab="weekly"><div class="thumb">' + (typeof icon === 'function' ? icon('chart', 18) : '') + '</div><div class="row-main"><div class="row-title">التقرير الأسبوعي</div><div class="row-sub">مبيعات وأفضل منتج وعدد الطلبات</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    main.insertAdjacentHTML('afterbegin', html);
  }
  function injectOrderTracking() {
    var sh = $('.sheet');
    if (!sh || sh.querySelector('.aq-track')) return;
    var title = $('#sheet-title');
    if (!title || title.textContent.indexOf('الطلب') < 0) return;
    var id = null;
    var btn = sh.querySelector('[data-act="order-next"]');
    if (btn) id = btn.getAttribute('data-id');
    if (!id) { var ib = sh.querySelector('[data-act="invoice-print"]'); if (ib) id = ib.getAttribute('data-id'); }
    if (!id) return;
    var o = null; try { o = orderById(id); } catch (x) {}
    if (!o) return;
    var box = document.createElement('div');
    box.className = 'aq-track card';
    box.style.marginTop = '12px';
    box.innerHTML = '<div class="sec-title" style="margin-top:0">حالة الطلب</div>' + trackSteps(o);
    sh.appendChild(box);
  }

  /* ---------- boot ---------- */
  function boot() {
    var p = pro();
    if (!p.lastBackup || dayKey(p.lastBackup) !== dayKey()) doBackup(false);
  }

  /* ---------- events ---------- */
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || f.getAttribute('data-form') !== 'pro-save') return;
    ev.preventDefault();
    var p = pro();
    var v = function (n) { var el = f.querySelector('[name="' + n + '"]'); return el ? Number(el.value) : 0; };
    p.reminderDays = Math.max(0, v('reminderDays') || 0);
    p.warrantyDays = Math.max(0, v('warrantyDays') || 0);
    p.lapsedDays = Math.max(1, v('lapsedDays') || 1);
    p.lowStockDefault = Math.max(0, v('lowStockDefault') || 0);
    save(); ok('تم حفظ إعدادات التنبيهات');
    try { render(); } catch (x) {}
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'pro-backup') { ev.preventDefault(); ev.stopPropagation(); doBackup(true); return; }
    if (act === 'pro-copy') {
      ev.preventDefault(); ev.stopPropagation();
      var txt = t.getAttribute('data-text') || '';
      try { navigator.clipboard.writeText(txt); ok('تم النسخ'); } catch (x) { ok('انسخه من النص فوق'); }
      return;
    }
  }, true);

  /* ---------- screen wrapper ---------- */
  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro) return;
    var prev = window.screen;
    var w = function (u) {
      try {
        if (ui.tab === 'smart') return smartScreen();
        if (ui.tab === 'weekly') return weeklyScreen();
        if (ui.tab === 'track') return trackScreen(u || me());
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() {
    try { injectMore(); } catch (x) {}
    try { injectOrderTracking(); } catch (x) {}
  }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 60); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  try { setInterval(tick, 800); } catch (x) {}
  setTimeout(function () { pro(); boot(); tick(); }, 1200);
  window.aquaPro = { pro: pro, backup: doBackup, weekly: weeklyStats, maintenanceDue: maintenanceDue, lowStock: lowStock, lapsed: lapsed, warrantyDue: warrantyDue };
})();
