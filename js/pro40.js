/* js/pro40.js - client "طلباتي" screen + simple order confirmation */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }

  var LAB = { new: 'تم استلام الطلب', confirmed: 'جاري التجهيز', ready: 'جاهز', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var FLOW = (typeof ORDER_FLOW !== 'undefined' && ORDER_FLOW && ORDER_FLOW.length) ? ORDER_FLOW : ['new', 'confirmed', 'ready', 'delivered'];

  function myOrders() {
    var u = meU();
    return (state.orders || []).filter(function (o) { return o && o.clientId === u.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }

  function when(ts) {
    if (!ts) return '';
    try { return new Date(Number(ts)).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; }
  }

  function steps(o) {
    var hist = {};
    (o.history || []).forEach(function (h) { if (h && h.status && h.at) hist[h.status] = h.at; });
    if (!hist[o.status] && o.createdAt) hist[o.status] = o.createdAt;
    var idx = FLOW.indexOf(o.status);
    var cancelled = o.status === 'cancelled';
    var h = '<div style="margin-top:10px">';
    FLOW.forEach(function (s, i) {
      var done = !cancelled && i <= idx;
      var now = !cancelled && i === idx;
      var dot = done ? 'background:#0f4c46;color:#fff' : 'background:#e6edeb;color:#93a8a4';
      if (now) dot = 'background:#fff;color:#0f4c46;border:3px solid #0f4c46';
      h += '<div style="display:flex;gap:10px;align-items:flex-start;padding-bottom:12px;position:relative">';
      h += '<span style="flex:0 0 24px;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;' + dot + '">' + (done && !now ? '✓' : (i + 1)) + '</span>';
      h += '<div><div style="font-weight:700;font-size:13px;' + (done ? 'color:#0f4c46' : 'color:#7d918d') + '">' + e(LAB[s] || s) + '</div>';
      if (hist[s]) h += '<div style="font-size:11px;color:#7d918d;margin-top:2px">' + e(when(hist[s])) + '</div>';
      h += '</div></div>';
    });
    if (cancelled) h += '<div style="background:#fdecea;color:#8c1d18;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700">الطلب اتلغى. لو محتاج أي حاجة كلمنا.</div>';
    h += '</div>';
    return h;
  }

  function card(o) {
    var count = (o.items || []).reduce(function (s, it) { return s + Number((it && it.qty) || 1); }, 0);
    var h = '<div class="card" style="margin-bottom:12px;padding:14px">';
    h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">';
    h += '<div><div style="font-weight:800;font-size:15px">طلب #' + e(o.code || o.id) + '</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:2px">' + e(when(o.createdAt)) + '</div></div>';
    h += '<div style="text-align:left"><div style="font-weight:800;color:#0f4c46">' + money(o.total || 0) + '</div>';
    h += '<div style="font-size:11px;color:#7d918d">' + count + ' صنف</div></div></div>';
    h += steps(o);
    h += '</div>';
    return h;
  }

  function myOrdersScreen() {
    var u = meU();
    var list = myOrders();
    var h = '<div style="padding:0 0 24px">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">';
    h += '<div><div style="font-weight:800;font-size:18px">طلباتي</div><div style="font-size:12px;color:#7d918d">تابع طلباتك خطوة بخطوة</div></div>';
    h += '<button class="btn ghost" data-act="aq40-refresh" style="padding:7px 12px;font-size:12px">تحديث</button>';
    h += '</div>';
    if (!list.length) {
      h += '<div class="card" style="text-align:center;padding:26px 14px"><div style="font-weight:800;margin-bottom:6px">مفيش طلبات لسه</div><div style="font-size:12px;color:#7d918d">أول ما تعمل طلب هيظهر هنا بكل خطواته.</div>';
      h += '<button class="btn" data-act="aq40-store" style="margin-top:12px;padding:10px 16px">اتفرج على المنتجات</button></div>';
      h += '</div>';
      return h;
    }
    h += '<div class="card" style="margin-bottom:12px;background:#f2f8f6;border:1px solid #d6e8e3"><div style="font-size:12px;color:#28564d">عندك ' + list.length + ' طلب · إجمالي ' + money(list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0)) + '</div></div>';
    list.forEach(function (o) { h += card(o); });
    h += '</div>';
    return h;
  }

  /* ---------- simple confirmation after ordering ---------- */
  function confirmHtml(o) {
    var h = '<div style="text-align:center;padding:8px 4px 4px">';
    h += '<div style="width:64px;height:64px;border-radius:50%;background:#e6f4ef;color:#0f4c46;display:flex;align-items:center;justify-content:center;margin:6px auto 12px;font-size:30px">✓</div>';
    h += '<div style="font-weight:800;font-size:17px;color:#0f4c46">تم استلام الطلب وجاري التجهيز</div>';
    h += '</div>';
    return h;
  }

  function showSimple(o) {
    var old = document.getElementById('aq40-modal');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'aq40-modal';
    wrap.setAttribute('role', 'dialog');
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(8,20,18,.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px';
    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;border-radius:20px;padding:18px;width:100%;max-width:360px;position:relative;font-family:inherit';
    box.innerHTML = '<button data-act="aq40-close" aria-label="إغلاق" style="position:absolute;top:8px;inset-inline-start:8px;border:0;background:#f1f5f4;color:#33544e;width:32px;height:32px;border-radius:50%;font-size:18px;line-height:1;cursor:pointer">×</button>' + confirmHtml(o);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t === wrap || (t.closest && t.closest('[data-act="aq40-close"]'))) { wrap.remove(); }
    });
    setTimeout(function () { var m = document.getElementById('aq40-modal'); if (m) m.querySelector('[data-act="aq40-close"]').focus(); }, 60);
  }

  function isFresh(o) { return o && (Date.now() - Number(o.createdAt || 0)) < 120000; }

  function hook() {
    if (typeof window.openSheet === 'function' && !window.openSheet.__pro40) {
      var prev = window.openSheet;
      var w = function (sheet) {
        try {
          var u = meU();
          if (sheet && sheet.type === 'order' && u && u.role === 'client' && u.id !== 'guest') {
            var o = (state.orders || []).filter(function (x) { return x && x.id === sheet.id; })[0];
            if (o && o.clientId === u.id && isFresh(o)) { showSimple(o); return; }
          }
        } catch (x) {}
        return prev.apply(this, arguments);
      };
      w.__pro40 = true;
      window.openSheet = w;
    }

    if (typeof window.screen !== 'function' || window.screen.__pro40) return;
    var prevS = window.screen;
    var s = function (u) {
      try { if (ui.tab === 'myorders') return myOrdersScreen(); } catch (x) {}
      var h = prevS.apply(this, arguments);
      try {
        if (u && u.role === 'client' && ui.tab === 'home') {
          var list = myOrders();
          var top = list[0];
          var box = '<div class="card" style="margin-top:12px" data-aq40="1">';
          box += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">';
          box += '<div><div style="font-weight:800">طلباتي</div><div style="font-size:12px;color:#7d918d">' + (top ? ('آخر طلب #' + e(top.code || top.id) + ' · ' + e(LAB[top.status] || top.status)) : 'لسه مفيش طلبات') + '</div></div>';
          box += '<button class="btn" data-act="aq40-open" style="padding:8px 12px;font-size:12px">افتح</button>';
          box += '</div></div>';
          h = h + box;
        }
      } catch (x) {}
      return h;
    };
    s.__pro40 = true;
    window.screen = s;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (x) { return x && x.t === 'myorders'; })) {
        list.push({ t: 'myorders', n: 'طلباتي', d: 'كل طلباتك وحالتها لحظة بلحظة', i: 'box', r: 'all' });
      }
    } catch (x) {}
  }

  hook();
  register();
  setTimeout(hook, 1200);
  setTimeout(hook, 3500);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq40-open') { ev.preventDefault(); ui.tab = 'myorders'; try { render({ animate: true }); } catch (x) { render(); } return; }
    if (act === 'aq40-refresh') { ev.preventDefault(); try { render(); } catch (x) {} try { toast('اتحدث', 'ok'); } catch (x) {} return; }
    if (act === 'aq40-store') { ev.preventDefault(); ui.tab = 'store'; try { render({ animate: true }); } catch (x) { render(); } return; }
    if (act === 'aq40-close') {
      ev.preventDefault();
      var m = document.getElementById('aq40-modal');
      if (m) m.remove();
      return;
    }
  }, true);

  /* keep the client's screen fresh when order status changes */
  setInterval(function () {
    try { if (ui.tab === 'myorders' && meU().role === 'client') render(); } catch (x) {}
  }, 20000);

  window.aquaPro40 = { myOrders: myOrders, showSimple: showSimple, myOrdersScreen: myOrdersScreen, steps: steps };
})();

/* js/pro41.js - order tools with a drawer, reorder from طلباتي, new-order alert */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function num(n) { try { return fmtNum(n); } catch (x) { return String(n); } }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }
  function shopName() { try { return (state.settings && state.settings.shopName) || 'أكوا جلوبال'; } catch (x) { return 'أكوا جلوبال'; } }
  function shopPhone() { try { return (state.settings && state.settings.phone) || ''; } catch (x) { return ''; } }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }

  var LAB = { new: 'تم استلام الطلب', confirmed: 'جاري التجهيز', ready: 'جاهز', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var ST = { new: 'جديد', confirmed: 'مؤكد', ready: 'جاهز للتسليم', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var FLOW = (typeof ORDER_FLOW !== 'undefined' && ORDER_FLOW && ORDER_FLOW.length) ? ORDER_FLOW : ['new', 'confirmed', 'ready', 'delivered'];

  function stLabel(s) { return ST[s] || s || 'جديد'; }
  function when(ts) {
    if (!ts) return '';
    try { return new Date(Number(ts)).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; }
  }

  function ordersSorted() {
    return (state.orders || []).slice().filter(function (o) { return o && o.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }
  function myOrders() {
    var u = meU();
    return ordersSorted().filter(function (o) { return o.clientId === u.id; });
  }
  function match(o, q) {
    if (!q) return true;
    var u = userById2(o.clientId);
    var hay = [o.code, o.id, o.address, o.note, u.name, u.phone].join(' ').toLowerCase();
    return hay.indexOf(String(q).toLowerCase()) >= 0;
  }
  function monthKey(ts) { var d = new Date(Number(ts || 0)); return d.getFullYear() + '-' + (d.getMonth() + 1); }
  function monthName(key) {
    if (key === 'all') return 'كل الأوردرات';
    var p = key.split('-');
    try { return new Date(Number(p[0]), Number(p[1]) - 1, 1).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }); } catch (x) { return key; }
  }
  function monthsList() {
    var seen = {};
    ordersSorted().forEach(function (o) { seen[monthKey(o.createdAt)] = 1; });
    var arr = Object.keys(seen).sort().reverse();
    arr.unshift('all');
    return arr;
  }
  function filtered(key, q) {
    return ordersSorted().filter(function (o) {
      if (key !== 'all' && monthKey(o.createdAt) !== key) return false;
      return match(o, q);
    });
  }

  /* ---------- steps + cards (shared) ---------- */
  function steps(o) {
    var hist = {};
    (o.history || []).forEach(function (h) { if (h && h.status && h.at) hist[h.status] = h.at; });
    if (!hist[o.status] && o.createdAt) hist[o.status] = o.createdAt;
    var idx = FLOW.indexOf(o.status);
    var cancelled = o.status === 'cancelled';
    var h = '<div style="margin-top:10px">';
    FLOW.forEach(function (s, i) {
      var done = !cancelled && i <= idx;
      var now = !cancelled && i === idx;
      var dot = done ? 'background:#0f4c46;color:#fff' : 'background:#e6edeb;color:#93a8a4';
      if (now) dot = 'background:#fff;color:#0f4c46;border:3px solid #0f4c46';
      h += '<div style="display:flex;gap:10px;align-items:flex-start;padding-bottom:12px">';
      h += '<span style="flex:0 0 24px;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;' + dot + '">' + (done && !now ? '✓' : (i + 1)) + '</span>';
      h += '<div><div style="font-weight:700;font-size:13px;' + (done ? 'color:#0f4c46' : 'color:#7d918d') + '">' + e(LAB[s] || s) + '</div>';
      if (hist[s]) h += '<div style="font-size:11px;color:#7d918d;margin-top:2px">' + e(when(hist[s])) + '</div>';
      h += '</div></div>';
    });
    if (cancelled) h += '<div style="background:#fdecea;color:#8c1d18;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700">الطلب اتلغى. لو محتاج أي حاجة كلمنا.</div>';
    h += '</div>';
    return h;
  }

  function myCard(o) {
    var count = (o.items || []).reduce(function (s, it) { return s + Number((it && it.qty) || 1); }, 0);
    var h = '<div class="card" style="margin-bottom:12px;padding:14px">';
    h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">';
    h += '<div><div style="font-weight:800;font-size:15px">طلب #' + e(o.code || o.id) + '</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:2px">' + e(when(o.createdAt)) + '</div></div>';
    h += '<div style="text-align:left"><div style="font-weight:800;color:#0f4c46">' + money(o.total || 0) + '</div>';
    h += '<div style="font-size:11px;color:#7d918d">' + count + ' صنف</div></div></div>';
    h += steps(o);
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">';
    if (o.status !== 'cancelled') h += '<button class="btn" data-act="aq41-again" data-id="' + e(o.id) + '" style="flex:1;min-width:120px;padding:10px;font-size:13px">اطلب تاني</button>';
    if (o.status === 'delivered') h += '<a class="btn ghost" href="rate.html?code=' + encodeURIComponent(o.code || o.id) + '" style="flex:1;min-width:120px;padding:10px;font-size:13px;text-decoration:none;text-align:center">قيّم الخدمة</a>';
    h += '<button class="btn ghost" data-act="aq41-ask" data-id="' + e(o.id) + '" style="flex:1;min-width:120px;padding:10px;font-size:13px">استفسار واتساب</button>';
    h += '</div></div>';
    return h;
  }

  function myOrdersScreen() {
    var list = myOrders();
    var h = '<div style="padding:0 0 24px">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">';
    h += '<div><div style="font-weight:800;font-size:18px">طلباتي</div><div style="font-size:12px;color:#7d918d">تابع طلباتك خطوة بخطوة</div></div>';
    h += '<button class="btn ghost" data-act="aq40-refresh" style="padding:7px 12px;font-size:12px">تحديث</button>';
    h += '</div>';
    if (!list.length) {
      h += '<div class="card" style="text-align:center;padding:26px 14px"><div style="font-weight:800;margin-bottom:6px">مفيش طلبات لسه</div><div style="font-size:12px;color:#7d918d">أول ما تعمل طلب هيظهر هنا بكل خطواته.</div>';
      h += '<button class="btn" data-act="aq40-store" style="margin-top:12px;padding:10px 16px">اتفرج على المنتجات</button></div></div>';
      return h;
    }
    h += '<div class="card" style="margin-bottom:12px;background:#f2f8f6;border:1px solid #d6e8e3"><div style="font-size:12px;color:#28564d">عندك ' + list.length + ' طلب · إجمالي ' + money(list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0)) + '</div></div>';
    list.forEach(function (o) { h += myCard(o); });
    h += '</div>';
    return h;
  }

  /* ---------- order tools with drawer ---------- */
  function editForm(o) {
    var u = userById2(o.clientId);
    var h = '<div class="card" style="margin-bottom:12px;border:1px solid #cfe3dd">';
    h += '<div style="font-weight:800;margin-bottom:8px">تعديل أوردر #' + e(o.code || o.id) + ' - ' + e(u.name || '') + '</div>';
    h += '<div style="font-size:11px;color:#7d918d;margin-bottom:6px">العنوان</div>';
    h += '<input id="aq39-addr" value="' + e(o.address || '') + '" style="width:100%;padding:10px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div style="font-size:11px;color:#7d918d;margin:8px 0 6px">ملاحظة داخلية</div>';
    h += '<input id="aq39-note" value="' + e(o.note || '') + '" style="width:100%;padding:10px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div style="display:flex;gap:8px;margin-top:10px">';
    h += '<button class="btn" data-act="aq39-save" data-id="' + e(o.id) + '" style="flex:1">حفظ التعديل</button>';
    h += '<button class="btn ghost" data-act="aq39-cancel" style="flex:0 0 90px">إلغاء</button>';
    h += '</div></div>';
    return h;
  }

  function alertOn() { try { return (state.settings || {}).newOrderAlert !== false; } catch (x) { return true; } }

  function drawer() {
    var q = String(ui.aq39q || '');
    var key = String(ui.aq39m || 'all');
    var h = '<div data-act="aq41-drawer-close" style="position:fixed;inset:0;background:rgba(8,20,18,.42);z-index:9000"></div>';
    h += '<div style="position:fixed;top:0;bottom:0;inset-inline-start:0;width:82%;max-width:330px;background:#fff;z-index:9001;padding:16px;overflow:auto;box-shadow:0 0 30px rgba(0,0,0,.25)">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">';
    h += '<div style="font-weight:800;font-size:16px">فلترة وتصدير</div>';
    h += '<button data-act="aq41-drawer-close" style="border:0;background:#f1f5f4;color:#33544e;width:34px;height:34px;border-radius:50%;font-size:18px;line-height:1;cursor:pointer">×</button>';
    h += '</div>';
    h += '<div style="font-size:11px;color:#7d918d;margin-bottom:6px">بحث</div>';
    h += '<input id="aq39-q" value="' + e(q) + '" placeholder="كود أو اسم أو رقم" style="width:100%;padding:11px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div style="font-size:11px;color:#7d918d;margin:14px 0 6px">الشهر</div>';
    monthsList().forEach(function (m) {
      var on = m === key;
      h += '<button data-act="aq39-month" data-m="' + e(m) + '" style="display:block;width:100%;text-align:right;margin-bottom:8px;padding:11px 12px;border-radius:12px;border:1px solid ' + (on ? '#0f4c46' : '#dbe7e4') + ';background:' + (on ? '#0f4c46' : '#fff') + ';color:' + (on ? '#fff' : '#28564d') + ';font-family:inherit;font-weight:700;font-size:13px;cursor:pointer">' + e(monthName(m)) + '</button>';
    });
    h += '<div style="font-size:11px;color:#7d918d;margin:14px 0 6px">التنبيه</div>';
    h += '<button data-act="aq41-alert" style="display:block;width:100%;text-align:right;padding:11px 12px;border-radius:12px;border:1px solid ' + (alertOn() ? '#0f4c46' : '#dbe7e4') + ';background:' + (alertOn() ? '#eaf4f1' : '#fff') + ';color:#28564d;font-family:inherit;font-weight:700;font-size:13px;cursor:pointer">تنبيه الأوردر الجديد: ' + (alertOn() ? 'شغال' : 'مقفول') + '</button>';
    h += '<div style="font-size:11px;color:#7d918d;margin:14px 0 6px">تصدير</div>';
    h += '<button class="btn" data-act="aq39-csv" style="width:100%;padding:12px">تنزيل CSV</button>';
    h += '<div style="font-size:11px;color:#7d918d;margin-top:10px;line-height:1.7">الملف بينزل بالفلتر الحالي (الشهر + البحث).</div>';
    h += '</div>';
    return h;
  }

  function toolsScreen() {
    var q = String(ui.aq39q || '');
    var key = String(ui.aq39m || 'all');
    var list = filtered(key, q);
    var editing = ui.aq39edit ? ordersSorted().filter(function (o) { return o.id === ui.aq39edit; })[0] : null;

    var h = '<div style="padding:0 0 24px">';
    h += '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">';
    h += '<button data-act="aq41-drawer" aria-label="فلترة وتصدير" style="width:42px;height:42px;border-radius:12px;border:1px solid #dbe7e4;background:#fff;color:#0f4c46;font-size:20px;line-height:1;cursor:pointer">☰</button>';
    h += '<div style="flex:1"><div style="font-weight:800;font-size:17px">أدوات الأوردر</div>';
    h += '<div style="font-size:12px;color:#7d918d">' + num(list.length) + ' أوردر · ' + money(list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0)) + ' · ' + e(monthName(key)) + '</div></div>';
    h += '</div>';
    if (editing) h += editForm(editing);
    if (!list.length) h += '<div class="card"><div style="font-size:12px;color:#7d918d">مفيش أوردرات بالفلتر ده. افتح الشريط من ☰ وغيّر الفلتر.</div></div>';
    list.slice(0, 40).forEach(function (o) {
      var u = userById2(o.clientId);
      h += '<div class="card" style="margin-bottom:10px;padding:12px">';
      h += '<div style="font-weight:800">#' + e(o.code || o.id) + ' · ' + e(u.name || '') + '</div>';
      h += '<div style="font-size:12px;color:#7d918d;margin-top:2px">' + e(stLabel(o.status)) + ' · ' + money(o.total || 0) + (o.address ? ' · ' + e(String(o.address).slice(0, 34)) : '') + '</div>';
      h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap">';
      h += '<button class="btn ghost" data-act="aq39-edit" data-id="' + e(o.id) + '" style="flex:1;min-width:100px;padding:9px">تعديل</button>';
      h += '<button class="btn ghost" data-act="aq39-copy" data-id="' + e(o.id) + '" style="flex:1;min-width:100px;padding:9px">نسخ الملخص</button>';
      h += '</div>';
      if (o.note) h += '<div style="font-size:11px;color:#7d918d;margin-top:6px">ملاحظة: ' + e(o.note) + '</div>';
      h += '</div>';
    });
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }

  var LAB = { new: 'تم استلام الطلب', confirmed: 'جاري التجهيز', ready: 'جاهز', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var FLOW = (typeof ORDER_FLOW !== 'undefined' && ORDER_FLOW && ORDER_FLOW.length) ? ORDER_FLOW : ['new', 'confirmed', 'ready', 'delivered'];

  function myOrders() {
    var u = meU();
    return (state.orders || []).filter(function (o) { return o && o.clientId === u.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }

  function when(ts) {
    if (!ts) return '';
    try { return new Date(Number(ts)).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; }
  }

  function steps(o) {
    var hist = {};
    (o.history || []).forEach(function (h) { if (h && h.status && h.at) hist[h.status] = h.at; });
    if (!hist[o.status] && o.createdAt) hist[o.status] = o.createdAt;
    var idx = FLOW.indexOf(o.status);
    var cancelled = o.status === 'cancelled';
    var h = '<div style="margin-top:10px">';
    FLOW.forEach(function (s, i) {
      var done = !cancelled && i <= idx;
      var now = !cancelled && i === idx;
      var dot = done ? 'background:#0f4c46;color:#fff' : 'background:#e6edeb;color:#93a8a4';
      if (now) dot = 'background:#fff;color:#0f4c46;border:3px solid #0f4c46';
      h += '<div style="display:flex;gap:10px;align-items:flex-start;padding-bottom:12px;position:relative">';
      h += '<span style="flex:0 0 24px;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;' + dot + '">' + (done && !now ? '✓' : (i + 1)) + '</span>';
      h += '<div><div style="font-weight:700;font-size:13px;' + (done ? 'color:#0f4c46' : 'color:#7d918d') + '">' + e(LAB[s] || s) + '</div>';
      if (hist[s]) h += '<div style="font-size:11px;color:#7d918d;margin-top:2px">' + e(when(hist[s])) + '</div>';
      h += '</div></div>';
    });
    if (cancelled) h += '<div style="background:#fdecea;color:#8c1d18;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700">الطلب اتلغى. لو محتاج أي حاجة كلمنا.</div>';
    h += '</div>';
    return h;
  }

  function card(o) {
    var count = (o.items || []).reduce(function (s, it) { return s + Number((it && it.qty) || 1); }, 0);
    var h = '<div class="card" style="margin-bottom:12px;padding:14px">';
    h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">';
    h += '<div><div style="font-weight:800;font-size:15px">طلب #' + e(o.code || o.id) + '</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:2px">' + e(when(o.createdAt)) + '</div></div>';
    h += '<div style="text-align:left"><div style="font-weight:800;color:#0f4c46">' + money(o.total || 0) + '</div>';
    h += '<div style="font-size:11px;color:#7d918d">' + count + ' صنف</div></div></div>';
    h += steps(o);
    h += '</div>';
    return h;
  }

  function myOrdersScreen() {
    var u = meU();
    var list = myOrders();
    var h = '<div style="padding:0 0 24px">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">';
    h += '<div><div style="font-weight:800;font-size:18px">طلباتي</div><div style="font-size:12px;color:#7d918d">تابع طلباتك خطوة بخطوة</div></div>';
    h += '<button class="btn ghost" data-act="aq40-refresh" style="padding:7px 12px;font-size:12px">تحديث</button>';
    h += '</div>';
    if (!list.length) {
      h += '<div class="card" style="text-align:center;padding:26px 14px"><div style="font-weight:800;margin-bottom:6px">مفيش طلبات لسه</div><div style="font-size:12px;color:#7d918d">أول ما تعمل طلب هيظهر هنا بكل خطواته.</div>';
      h += '<button class="btn" data-act="aq40-store" style="margin-top:12px;padding:10px 16px">اتفرج على المنتجات</button></div>';
      h += '</div>';
      return h;
    }
    h += '<div class="card" style="margin-bottom:12px;background:#f2f8f6;border:1px solid #d6e8e3"><div style="font-size:12px;color:#28564d">عندك ' + list.length + ' طلب · إجمالي ' + money(list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0)) + '</div></div>';
    list.forEach(function (o) { h += card(o); });
    h += '</div>';
    return h;
  }

  /* ---------- simple confirmation after ordering ---------- */
  function confirmHtml(o) {
    var h = '<div style="text-align:center;padding:8px 4px 4px">';
    h += '<div style="width:64px;height:64px;border-radius:50%;background:#e6f4ef;color:#0f4c46;display:flex;align-items:center;justify-content:center;margin:6px auto 12px;font-size:30px">✓</div>';
    h += '<div style="font-weight:800;font-size:17px;color:#0f4c46">تم استلام الطلب وجاري التجهيز</div>';
    h += '</div>';
    return h;
  }

  function showSimple(o) {
    var old = document.getElementById('aq40-modal');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'aq40-modal';
    wrap.setAttribute('role', 'dialog');
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(8,20,18,.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px';
    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;border-radius:20px;padding:18px;width:100%;max-width:360px;position:relative;font-family:inherit';
    box.innerHTML = '<button data-act="aq40-close" aria-label="إغلاق" style="position:absolute;top:8px;inset-inline-start:8px;border:0;background:#f1f5f4;color:#33544e;width:32px;height:32px;border-radius:50%;font-size:18px;line-height:1;cursor:pointer">×</button>' + confirmHtml(o);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t === wrap || (t.closest && t.closest('[data-act="aq40-close"]'))) { wrap.remove(); }
    });
    setTimeout(function () { var m = document.getElementById('aq40-modal'); if (m) m.querySelector('[data-act="aq40-close"]').focus(); }, 60);
  }

  function isFresh(o) { return o && (Date.now() - Number(o.createdAt || 0)) < 120000; }

  function hook() {
    if (typeof window.openSheet === 'function' && !window.openSheet.__pro40) {
      var prev = window.openSheet;
      var w = function (sheet) {
        try {
          var u = meU();
          if (sheet && sheet.type === 'order' && u && u.role === 'client' && u.id !== 'guest') {
            var o = (state.orders || []).filter(function (x) { return x && x.id === sheet.id; })[0];
            if (o && o.clientId === u.id && isFresh(o)) { showSimple(o); return; }
          }
        } catch (x) {}
        return prev.apply(this, arguments);
      };
      w.__pro40 = true;
      window.openSheet = w;
    }

    if (typeof window.screen !== 'function' || window.screen.__pro40) return;
    var prevS = window.screen;
    var s = function (u) {
      try { if (ui.tab === 'myorders') return myOrdersScreen(); } catch (x) {}
      var h = prevS.apply(this, arguments);
      try {
        if (u && u.role === 'client' && ui.tab === 'home') {
          var list = myOrders();
          var top = list[0];
          var box = '<div class="card" style="margin-top:12px" data-aq40="1">';
          box += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">';
          box += '<div><div style="font-weight:800">طلباتي</div><div style="font-size:12px;color:#7d918d">' + (top ? ('آخر طلب #' + e(top.code || top.id) + ' · ' + e(LAB[top.status] || top.status)) : 'لسه مفيش طلبات') + '</div></div>';
          box += '<button class="btn" data-act="aq40-open" style="padding:8px 12px;font-size:12px">افتح</button>';
          box += '</div></div>';
          h = h + box;
        }
      } catch (x) {}
      return h;
    };
    s.__pro40 = true;
    window.screen = s;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (x) { return x && x.t === 'myorders'; })) {
        list.push({ t: 'myorders', n: 'طلباتي', d: 'كل طلباتك وحالتها لحظة بلحظة', i: 'box', r: 'all' });
      }
    } catch (x) {}
  }

  hook();
  register();
  setTimeout(hook, 1200);
  setTimeout(hook, 3500);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq40-open') { ev.preventDefault(); ui.tab = 'myorders'; try { render({ animate: true }); } catch (x) { render(); } return; }
    if (act === 'aq40-refresh') { ev.preventDefault(); try { render(); } catch (x) {} try { toast('اتحدث', 'ok'); } catch (x) {} return; }
    if (act === 'aq40-store') { ev.preventDefault(); ui.tab = 'store'; try { render({ animate: true }); } catch (x) { render(); } return; }
    if (act === 'aq40-close') {
      ev.preventDefault();
      var m = document.getElementById('aq40-modal');
      if (m) m.remove();
      return;
    }
  }, true);

  /* keep the client's screen fresh when order status changes */
  setInterval(function () {
    try { if (ui.tab === 'myorders' && meU().role === 'client') render(); } catch (x) {}
  }, 20000);

  window.aquaPro40 = { myOrders: myOrders, showSimple: showSimple, myOrdersScreen: myOrdersScreen, steps: steps };
})();

/* js/pro41.js - order tools with a drawer, reorder from طلباتي, new-order alert */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function num(n) { try { return fmtNum(n); } catch (x) { return String(n); } }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }
  function shopName() { try { return (state.settings && state.settings.shopName) || 'أكوا جلوبال'; } catch (x) { return 'أكوا جلوبال'; } }
  function shopPhone() { try { return (state.settings && state.settings.phone) || ''; } catch (x) { return ''; } }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }

  var LAB = { new: 'تم استلام الطلب', confirmed: 'جاري التجهيز', ready: 'جاهز', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var ST = { new: 'جديد', confirmed: 'مؤكد', ready: 'جاهز للتسليم', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var FLOW = (typeof ORDER_FLOW !== 'undefined' && ORDER_FLOW && ORDER_FLOW.length) ? ORDER_FLOW : ['new', 'confirmed', 'ready', 'delivered'];

  function stLabel(s) { return ST[s] || s || 'جديد'; }
  function when(ts) {
    if (!ts) return '';
    try { return new Date(Number(ts)).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; }
  }

  function ordersSorted() {
    return (state.orders || []).slice().filter(function (o) { return o && o.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }
  function myOrders() {
    var u = meU();
    return ordersSorted().filter(function (o) { return o.clientId === u.id; });
  }
  function match(o, q) {
    if (!q) return true;
    var u = userById2(o.clientId);
    var hay = [o.code, o.id, o.address, o.note, u.name, u.phone].join(' ').toLowerCase();
    return hay.indexOf(String(q).toLowerCase()) >= 0;
  }
  function monthKey(ts) { var d = new Date(Number(ts || 0)); return d.getFullYear() + '-' + (d.getMonth() + 1); }
  function monthName(key) {
    if (key === 'all') return 'كل الأوردرات';
    var p = key.split('-');
    try { return new Date(Number(p[0]), Number(p[1]) - 1, 1).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }); } catch (x) { return key; }
  }
  function monthsList() {
    var seen = {};
    ordersSorted().forEach(function (o) { seen[monthKey(o.createdAt)] = 1; });
    var arr = Object.keys(seen).sort().reverse();
    arr.unshift('all');
    return arr;
  }
  function filtered(key, q) {
    return ordersSorted().filter(function (o) {
      if (key !== 'all' && monthKey(o.createdAt) !== key) return false;
      return match(o, q);
    });
  }

  /* ---------- steps + cards (shared) ---------- */
  function steps(o) {
    var hist = {};
    (o.history || []).forEach(function (h) { if (h && h.status && h.at) hist[h.status] = h.at; });
    if (!hist[o.status] && o.createdAt) hist[o.status] = o.createdAt;
    var idx = FLOW.indexOf(o.status);
    var cancelled = o.status === 'cancelled';
    var h = '<div style="margin-top:10px">';
    FLOW.forEach(function (s, i) {
      var done = !cancelled && i <= idx;
      var now = !cancelled && i === idx;
      var dot = done ? 'background:#0f4c46;color:#fff' : 'background:#e6edeb;color:#93a8a4';
      if (now) dot = 'background:#fff;color:#0f4c46;border:3px solid #0f4c46';
      h += '<div style="display:flex;gap:10px;align-items:flex-start;padding-bottom:12px">';
      h += '<span style="flex:0 0 24px;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;' + dot + '">' + (done && !now ? '✓' : (i + 1)) + '</span>';
      h += '<div><div style="font-weight:700;font-size:13px;' + (done ? 'color:#0f4c46' : 'color:#7d918d') + '">' + e(LAB[s] || s) + '</div>';
      if (hist[s]) h += '<div style="font-size:11px;color:#7d918d;margin-top:2px">' + e(when(hist[s])) + '</div>';
      h += '</div></div>';
    });
    if (cancelled) h += '<div style="background:#fdecea;color:#8c1d18;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700">الطلب اتلغى. لو محتاج أي حاجة كلمنا.</div>';
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }

  var LAB = { new: 'تم استلام الطلب', confirmed: 'جاري التجهيز', ready: 'جاهز', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var FLOW = (typeof ORDER_FLOW !== 'undefined' && ORDER_FLOW && ORDER_FLOW.length) ? ORDER_FLOW : ['new', 'confirmed', 'ready', 'delivered'];

  function myOrders() {
    var u = meU();
    return (state.orders || []).filter(function (o) { return o && o.clientId === u.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }

  function when(ts) {
    if (!ts) return '';
    try { return new Date(Number(ts)).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; }
  }

  function steps(o) {
    var hist = {};
    (o.history || []).forEach(function (h) { if (h && h.status && h.at) hist[h.status] = h.at; });
    if (!hist[o.status] && o.createdAt) hist[o.status] = o.createdAt;
    var idx = FLOW.indexOf(o.status);
    var cancelled = o.status === 'cancelled';
    var h = '<div style="margin-top:10px">';
    FLOW.forEach(function (s, i) {
      var done = !cancelled && i <= idx;
      var now = !cancelled && i === idx;
      var dot = done ? 'background:#0f4c46;color:#fff' : 'background:#e6edeb;color:#93a8a4';
      if (now) dot = 'background:#fff;color:#0f4c46;border:3px solid #0f4c46';
      h += '<div style="display:flex;gap:10px;align-items:flex-start;padding-bottom:12px;position:relative">';
      h += '<span style="flex:0 0 24px;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;' + dot + '">' + (done && !now ? '✓' : (i + 1)) + '</span>';
      h += '<div><div style="font-weight:700;font-size:13px;' + (done ? 'color:#0f4c46' : 'color:#7d918d') + '">' + e(LAB[s] || s) + '</div>';
      if (hist[s]) h += '<div style="font-size:11px;color:#7d918d;margin-top:2px">' + e(when(hist[s])) + '</div>';
      h += '</div></div>';
    });
    if (cancelled) h += '<div style="background:#fdecea;color:#8c1d18;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700">الطلب اتلغى. لو محتاج أي حاجة كلمنا.</div>';
    h += '</div>';
    return h;
  }

  function card(o) {
    var count = (o.items || []).reduce(function (s, it) { return s + Number((it && it.qty) || 1); }, 0);
    var h = '<div class="card" style="margin-bottom:12px;padding:14px">';
    h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">';
    h += '<div><div style="font-weight:800;font-size:15px">طلب #' + e(o.code || o.id) + '</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:2px">' + e(when(o.createdAt)) + '</div></div>';
    h += '<div style="text-align:left"><div style="font-weight:800;color:#0f4c46">' + money(o.total || 0) + '</div>';
    h += '<div style="font-size:11px;color:#7d918d">' + count + ' صنف</div></div></div>';
    h += steps(o);
    h += '</div>';
    return h;
  }

  function myOrdersScreen() {
    var u = meU();
    var list = myOrders();
    var h = '<div style="padding:0 0 24px">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">';
    h += '<div><div style="font-weight:800;font-size:18px">طلباتي</div><div style="font-size:12px;color:#7d918d">تابع طلباتك خطوة بخطوة</div></div>';
    h += '<button class="btn ghost" data-act="aq40-refresh" style="padding:7px 12px;font-size:12px">تحديث</button>';
    h += '</div>';
    if (!list.length) {
      h += '<div class="card" style="text-align:center;padding:26px 14px"><div style="font-weight:800;margin-bottom:6px">مفيش طلبات لسه</div><div style="font-size:12px;color:#7d918d">أول ما تعمل طلب هيظهر هنا بكل خطواته.</div>';
      h += '<button class="btn" data-act="aq40-store" style="margin-top:12px;padding:10px 16px">اتفرج على المنتجات</button></div>';
      h += '</div>';
      return h;
    }
    h += '<div class="card" style="margin-bottom:12px;background:#f2f8f6;border:1px solid #d6e8e3"><div style="font-size:12px;color:#28564d">عندك ' + list.length + ' طلب · إجمالي ' + money(list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0)) + '</div></div>';
    list.forEach(function (o) { h += card(o); });
    h += '</div>';
    return h;
  }

  /* ---------- simple confirmation after ordering ---------- */
  function confirmHtml(o) {
    var h = '<div style="text-align:center;padding:8px 4px 4px">';
    h += '<div style="width:64px;height:64px;border-radius:50%;background:#e6f4ef;color:#0f4c46;display:flex;align-items:center;justify-content:center;margin:6px auto 12px;font-size:30px">✓</div>';
    h += '<div style="font-weight:800;font-size:17px;color:#0f4c46">تم استلام الطلب وجاري التجهيز</div>';
    h += '</div>';
    return h;
  }

  function showSimple(o) {
    var old = document.getElementById('aq40-modal');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'aq40-modal';
    wrap.setAttribute('role', 'dialog');
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(8,20,18,.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px';
    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;border-radius:20px;padding:18px;width:100%;max-width:360px;position:relative;font-family:inherit';
    box.innerHTML = '<button data-act="aq40-close" aria-label="إغلاق" style="position:absolute;top:8px;inset-inline-start:8px;border:0;background:#f1f5f4;color:#33544e;width:32px;height:32px;border-radius:50%;font-size:18px;line-height:1;cursor:pointer">×</button>' + confirmHtml(o);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t === wrap || (t.closest && t.closest('[data-act="aq40-close"]'))) { wrap.remove(); }
    });
    setTimeout(function () { var m = document.getElementById('aq40-modal'); if (m) m.querySelector('[data-act="aq40-close"]').focus(); }, 60);
  }

  function isFresh(o) { return o && (Date.now() - Number(o.createdAt || 0)) < 120000; }

  function hook() {
    if (typeof window.openSheet === 'function' && !window.openSheet.__pro40) {
      var prev = window.openSheet;
      var w = function (sheet) {
        try {
          var u = meU();
          if (sheet && sheet.type === 'order' && u && u.role === 'client' && u.id !== 'guest') {
            var o = (state.orders || []).filter(function (x) { return x && x.id === sheet.id; })[0];
            if (o && o.clientId === u.id && isFresh(o)) { showSimple(o); return; }
          }
        } catch (x) {}
        return prev.apply(this, arguments);
      };
      w.__pro40 = true;
      window.openSheet = w;
    }

    if (typeof window.screen !== 'function' || window.screen.__pro40) return;
    var prevS = window.screen;
    var s = function (u) {
      try { if (ui.tab === 'myorders') return myOrdersScreen(); } catch (x) {}
      var h = prevS.apply(this, arguments);
      try {
        if (u && u.role === 'client' && ui.tab === 'home') {
          var list = myOrders();
          var top = list[0];
          var box = '<div class="card" style="margin-top:12px" data-aq40="1">';
          box += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">';
          box += '<div><div style="font-weight:800">طلباتي</div><div style="font-size:12px;color:#7d918d">' + (top ? ('آخر طلب #' + e(top.code || top.id) + ' · ' + e(LAB[top.status] || top.status)) : 'لسه مفيش طلبات') + '</div></div>';
          box += '<button class="btn" data-act="aq40-open" style="padding:8px 12px;font-size:12px">افتح</button>';
          box += '</div></div>';
          h = h + box;
        }
      } catch (x) {}
      return h;
    };
    s.__pro40 = true;
    window.screen = s;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (x) { return x && x.t === 'myorders'; })) {
        list.push({ t: 'myorders', n: 'طلباتي', d: 'كل طلباتك وحالتها لحظة بلحظة', i: 'box', r: 'all' });
      }
    } catch (x) {}
  }

  hook();
  register();
  setTimeout(hook, 1200);
  setTimeout(hook, 3500);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq40-open') { ev.preventDefault(); ui.tab = 'myorders'; try { render({ animate: true }); } catch (x) { render(); } return; }
    if (act === 'aq40-refresh') { ev.preventDefault(); try { render(); } catch (x) {} try { toast('اتحدث', 'ok'); } catch (x) {} return; }
    if (act === 'aq40-store') { ev.preventDefault(); ui.tab = 'store'; try { render({ animate: true }); } catch (x) { render(); } return; }
    if (act === 'aq40-close') {
      ev.preventDefault();
      var m = document.getElementById('aq40-modal');
      if (m) m.remove();
      return;
    }
  }, true);

  /* keep the client's screen fresh when order status changes */
  setInterval(function () {
    try { if (ui.tab === 'myorders' && meU().role === 'client') render(); } catch (x) {}
  }, 20000);

  window.aquaPro40 = { myOrders: myOrders, showSimple: showSimple, myOrdersScreen: myOrdersScreen, steps: steps };
})();

/* js/pro41.js - order tools with a drawer, reorder from طلباتي, new-order alert */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function num(n) { try { return fmtNum(n); } catch (x) { return String(n); } }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }
  function shopName() { try { return (state.settings && state.settings.shopName) || 'أكوا جلوبال'; } catch (x) { return 'أكوا جلوبال'; } }
  function shopPhone() { try { return (state.settings && state.settings.phone) || ''; } catch (x) { return ''; } }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }

  var LAB = { new: 'تم استلام الطلب', confirmed: 'جاري التجهيز', ready: 'جاهز', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var ST = { new: 'جديد', confirmed: 'مؤكد', ready: 'جاهز للتسليم', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var FLOW = (typeof ORDER_FLOW !== 'undefined' && ORDER_FLOW && ORDER_FLOW.length) ? ORDER_FLOW : ['new', 'confirmed', 'ready', 'delivered'];

  function stLabel(s) { return ST[s] || s || 'جديد'; }
  function when(ts) {
    if (!ts) return '';
    try { return new Date(Number(ts)).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; }
  }

  function ordersSorted() {
    return (state.orders || []).slice().filter(function (o) { return o && o.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }
  function myOrders() {
    var u = meU();
    return ordersSorted().filter(function (o) { return o.clientId === u.id; });
  }
  function match(o, q) {
    if (!q) return true;
    var u = userById2(o.clientId);
    var hay = [o.code, o.id, o.address, o.note, u.name, u.phone].join(' ').toLowerCase();
    return hay.indexOf(String(q).toLowerCase()) >= 0;
  }
  function monthKey(ts) { var d = new Date(Number(ts || 0)); return d.getFullYear() + '-' + (d.getMonth() + 1); }
  function monthName(key) {
    if (key === 'all') return 'كل الأوردرات';
    var p = key.split('-');
    try { return new Date(Number(p[0]), Number(p[1]) - 1, 1).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }); } catch (x) { return key; }
  }
  function monthsList() {
    var seen = {};
    ordersSorted().forEach(function (o) { seen[monthKey(o.createdAt)] = 1; });
    var arr = Object.keys(seen).sort().reverse();
    arr.unshift('all');
    return arr;
  }
  function filtered(key, q) {
    return ordersSorted().filter(function (o) {
      if (key !== 'all' && monthKey(o.createdAt) !== key) return false;
      return match(o, q);
    });
  }

  /* ---------- steps + cards (shared) ---------- */
  function steps(o) {
    var hist = {};
    (o.history || []).forEach(function (h) { if (h && h.status && h.at) hist[h.status] = h.at; });
    if (!hist[o.status] && o.createdAt) hist[o.status] = o.createdAt;
    var idx = FLOW.indexOf(o.status);
    var cancelled = o.status === 'cancelled';
    var h = '<div style="margin-top:10px">';
    FLOW.forEach(function (s, i) {
      var done = !cancelled && i <= idx;
      var now = !cancelled && i === idx;
      var dot = done ? 'background:#0f4c46;color:#fff' : 'background:#e6edeb;color:#93a8a4';
      if (now) dot = 'background:#fff;color:#0f4c46;border:3px solid #0f4c46';
      h += '<div style="display:flex;gap:10px;align-items:flex-start;padding-bottom:12px">';
      h += '<span style="flex:0 0 24px;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;' + dot + '">' + (done && !now ? '✓' : (i + 1)) + '</span>';
      h += '<div><div style="font-weight:700;font-size:13px;' + (done ? 'color:#0f4c46' : 'color:#7d918d') + '">' + e(LAB[s] || s) + '</div>';
      if (hist[s]) h += '<div style="font-size:11px;color:#7d918d;margin-top:2px">' + e(when(hist[s])) + '</div>';
      h += '</div></div>';
    });
    if (cancelled) h += '<div style="background:#fdecea;color:#8c1d18;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700">الطلب اتلغى. لو محتاج أي حاجة كلمنا.</div>';
    h += '</div>';
    return h;
  }

  function myCard(o) {
    var count = (o.items || []).reduce(function (s, it) { return s + Number((it && it.qty) || 1); }, 0);
    var h = '<div class="card" style="margin-bottom:12px;padding:14px">';
    h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">';
    h += '<div><div style="font-weight:800;font-size:15px">طلب #' + e(o.code || o.id) + '</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:2px">' + e(when(o.createdAt)) + '</div></div>';
    h += '<div style="text-align:left"><div style="font-weight:800;color:#0f4c46">' + money(o.total || 0) + '</div>';
    h += '<div style="font-size:11px;color:#7d918d">' + count + ' صنف</div></div></div>';
    h += steps(o);
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">';
    if (o.status !== 'cancelled') h += '<button class="btn" data-act="aq41-again" data-id="' + e(o.id) + '" style="flex:1;min-width:120px;padding:10px;font-size:13px">اطلب تاني</button>';
    if (o.status === 'delivered') h += '<a class="btn ghost" href="rate.html?code=' + encodeURIComponent(o.code || o.id) + '" style="flex:1;min-width:120px;padding:10px;font-size:13px;text-decoration:none;text-align:center">قيّم الخدمة</a>';
    h += '<button class="btn ghost" data-act="aq41-ask" data-id="' + e(o.id) + '" style="flex:1;min-width:120px;padding:10px;font-size:13px">استفسار واتساب</button>';
    h += '</div></div>';
    return h;
  }

  function myOrdersScreen() {
    var list = myOrders();
    var h = '<div style="padding:0 0 24px">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">';
    h += '<div><div style="font-weight:800;font-size:18px">طلباتي</div><div style="font-size:12px;color:#7d918d">تابع طلباتك خطوة بخطوة</div></div>';
    h += '<button class="btn ghost" data-act="aq40-refresh" style="padding:7px 12px;font-size:12px">تحديث</button>';
    h += '</div>';
    if (!list.length) {
      h += '<div class="card" style="text-align:center;padding:26px 14px"><div style="font-weight:800;margin-bottom:6px">مفيش طلبات لسه</div><div style="font-size:12px;color:#7d918d">أول ما تعمل طلب هيظهر هنا بكل خطواته.</div>';
      h += '<button class="btn" data-act="aq40-store" style="margin-top:12px;padding:10px 16px">اتفرج على المنتجات</button></div></div>';
      return h;
    }
    h += '<div class="card" style="margin-bottom:12px;background:#f2f8f6;border:1px solid #d6e8e3"><div style="font-size:12px;color:#28564d">عندك ' + list.length + ' طلب · إجمالي ' + money(list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0)) + '</div></div>';
    list.forEach(function (o) { h += myCard(o); });
    h += '</div>';
    return h;
  }

  /* ---------- order tools with drawer ---------- */
  function editForm(o) {
    var u = userById2(o.clientId);
    var h = '<div class="card" style="margin-bottom:12px;border:1px solid #cfe3dd">';
    h += '<div style="font-weight:800;margin-bottom:8px">تعديل أوردر #' + e(o.code || o.id) + ' - ' + e(u.name || '') + '</div>';
    h += '<div style="font-size:11px;color:#7d918d;margin-bottom:6px">العنوان</div>';
    h += '<input id="aq39-addr" value="' + e(o.address || '') + '" style="width:100%;padding:10px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div style="font-size:11px;color:#7d918d;margin:8px 0 6px">ملاحظة داخلية</div>';
    h += '<input id="aq39-note" value="' + e(o.note || '') + '" style="width:100%;padding:10px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div style="display:flex;gap:8px;margin-top:10px">';
    h += '<button class="btn" data-act="aq39-save" data-id="' + e(o.id) + '" style="flex:1">حفظ التعديل</button>';
    h += '<button class="btn ghost" data-act="aq39-cancel" style="flex:0 0 90px">إلغاء</button>';
    h += '</div></div>';
    return h;
  }

  function alertOn() { try { return (state.settings || {}).newOrderAlert !== false; } catch (x) { return true; } }

  function drawer() {
    var q = String(ui.aq39q || '');
    var key = String(ui.aq39m || 'all');
    var h = '<div data-act="aq41-drawer-close" style="position:fixed;inset:0;background:rgba(8,20,18,.42);z-index:9000"></div>';
    h += '<div style="position:fixed;top:0;bottom:0;inset-inline-start:0;width:82%;max-width:330px;background:#fff;z-index:9001;padding:16px;overflow:auto;box-shadow:0 0 30px rgba(0,0,0,.25)">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">';
    h += '<div style="font-weight:800;font-size:16px">فلترة وتصدير</div>';
    h += '<button data-act="aq41-drawer-close" style="border:0;background:#f1f5f4;color:#33544e;width:34px;height:34px;border-radius:50%;font-size:18px;line-height:1;cursor:pointer">×</button>';
    h += '</div>';
    h += '<div style="font-size:11px;color:#7d918d;margin-bottom:6px">بحث</div>';
    h += '<input id="aq39-q" value="' + e(q) + '" placeholder="كود أو اسم أو رقم" style="width:100%;padding:11px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div style="font-size:11px;color:#7d918d;margin:14px 0 6px">الشهر</div>';
    monthsList().forEach(function (m) {
      var on = m === key;
      h += '<button data-act="aq39-month" data-m="' + e(m) + '" style="display:block;width:100%;text-align:right;margin-bottom:8px;padding:11px 12px;border-radius:12px;border:1px solid ' + (on ? '#0f4c46' : '#dbe7e4') + ';background:' + (on ? '#0f4c46' : '#fff') + ';color:' + (on ? '#fff' : '#28564d') + ';font-family:inherit;font-weight:700;font-size:13px;cursor:pointer">' + e(monthName(m)) + '</button>';
    });
    h += '<div style="font-size:11px;color:#7d918d;margin:14px 0 6px">التنبيه</div>';
    h += '<button data-act="aq41-alert" style="display:block;width:100%;text-align:right;padding:11px 12px;border-radius:12px;border:1px solid ' + (alertOn() ? '#0f4c46' : '#dbe7e4') + ';background:' + (alertOn() ? '#eaf4f1' : '#fff') + ';color:#28564d;font-family:inherit;font-weight:700;font-size:13px;cursor:pointer">تنبيه الأوردر الجديد: ' + (alertOn() ? 'شغال' : 'مقفول') + '</button>';
    h += '<div style="font-size:11px;color:#7d918d;margin:14px 0 6px">تصدير</div>';
    h += '<button class="btn" data-act="aq39-csv" style="width:100%;padding:12px">تنزيل CSV</button>';
    h += '<div style="font-size:11px;color:#7d918d;margin-top:10px;line-height:1.7">الملف بينزل بالفلتر الحالي (الشهر + البحث).</div>';
    h += '</div>';
    return h;
  }

  function toolsScreen() {
    var q = String(ui.aq39q || '');
    var key = String(ui.aq39m || 'all');
    var list = filtered(key, q);
    var editing = ui.aq39edit ? ordersSorted().filter(function (o) { return o.id === ui.aq39edit; })[0] : null;

    var h = '<div style="padding:0 0 24px">';
    h += '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">';
    h += '<button data-act="aq41-drawer" aria-label="فلترة وتصدير" style="width:42px;height:42px;border-radius:12px;border:1px solid #dbe7e4;background:#fff;color:#0f4c46;font-size:20px;line-height:1;cursor:pointer">☰</button>';
    h += '<div style="flex:1"><div style="font-weight:800;font-size:17px">أدوات الأوردر</div>';
    h += '<div style="font-size:12px;color:#7d918d">' + num(list.length) + ' أوردر · ' + money(list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0)) + ' · ' + e(monthName(key)) + '</div></div>';
    h += '</div>';
    if (editing) h += editForm(editing);
    if (!list.length) h += '<div class="card"><div style="font-size:12px;color:#7d918d">مفيش أوردرات بالفلتر ده. افتح الشريط من ☰ وغيّر الفلتر.</div></div>';
    list.slice(0, 40).forEach(function (o) {
      var u = userById2(o.clientId);
      h += '<div class="card" style="margin-bottom:10px;padding:12px">';
      h += '<div style="font-weight:800">#' + e(o.code || o.id) + ' · ' + e(u.name || '') + '</div>';
      h += '<div style="font-size:12px;color:#7d918d;margin-top:2px">' + e(stLabel(o.status)) + ' · ' + money(o.total || 0) + (o.address ? ' · ' + e(String(o.address).slice(0, 34)) : '') + '</div>';
      h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap">';
      h += '<button class="btn ghost" data-act="aq39-edit" data-id="' + e(o.id) + '" style="flex:1;min-width:100px;padding:9px">تعديل</button>';
      h += '<button class="btn ghost" data-act="aq39-copy" data-id="' + e(o.id) + '" style="flex:1;min-width:100px;padding:9px">نسخ الملخص</button>';
      h += '</div>';
      if (o.note) h += '<div style="font-size:11px;color:#7d918d;margin-top:6px">ملاحظة: ' + e(o.note) + '</div>';
      h += '</div>';
    });
    h += '</div>';
    if (ui.aq41drawer) h += drawer();
    return h;
  }

  /* ---------- reorder ---------- */
  function addToCart(items) {
    var u = meU();
    if (!u || !u.id) return 0;
    state.carts = state.carts || {};
    var cart = state.carts[u.id] = state.carts[u.id] || [];
    var added = 0;
    (items || []).forEach(function (it) {
      if (!it) return;
      var pid = it.pid || it.id;
      var qty = Number(it.qty || 1);
      var found = cart.filter(function (c) { return (c.pid || c.id) === pid; })[0];
      if (found) { found.qty = Number(found.qty || 0) + qty; added++; }
      else { cart.push({ pid: pid, name: it.name, price: Number(it.price || 0), qty: qty }); added++; }
    });
    try { if (typeof persistOrWarn === 'function') persistOrWarn(); } catch (x) {}
    return added;
  }
  function reorder(orderId) {
    var o = (state.orders || []).filter(function (x) { return x && x.id === orderId; })[0];
    if (!o) return 0;
    return addToCart(o.items || []);
  }

  /* ---------- new order alert ---------- */
  var seen = null;
  function beep() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.06;
      o.connect(g); g.connect(ctx.destination);
      o.start();
      setTimeout(function () { try { o.frequency.value = 1180; } catch (x) {} }, 160);
      setTimeout(function () { try { o.stop(); ctx.close(); } catch (x) {} }, 380);
    } catch (x) {}
  }
  function watchOrders() {
    var list = (state.orders || []).filter(function (o) { return o && o.id; });
    var ids = list.map(function (o) { return o.id; });
    if (seen === null) { seen = ids; return; }
    var fresh = list.filter(function (o) { return seen.indexOf(o.id) < 0; });
    seen = ids;
    var u = meU();
    if (!fresh.length || !u || u.role === 'client' || u.role === 'guest') return;
    if (!alertOn()) return;
    beep();
    fresh.forEach(function (o) { try { toast('طلب جديد رقم ' + (o.code || o.id), 'ok'); } catch (x) {} });
    try { render(); } catch (x) {}
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro41) return;
    var prev = window.screen;
    var s = function (u) {
      try { if (ui.tab === 'myorders') return myOrdersScreen(); } catch (x) {}
      try { if (ui.tab === 'ordertools') return toolsScreen(); } catch (x) {}
      return prev.apply(this, arguments);
    };
    s.__pro41 = true;
    window.screen = s;
  }

  hook();
  setTimeout(hook, 1500);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');

    if (act === 'aq41-drawer') { ev.preventDefault(); ui.aq41drawer = true; render(); return; }
    if (act === 'aq41-drawer-close') { ev.preventDefault(); ui.aq41drawer = false; render(); return; }

    if (act === 'aq41-again') {
      ev.preventDefault();
      var n = reorder(t.getAttribute('data-id'));
      if (!n) { ok('مش قادر أضيف للسلة'); return; }
      ok('اتضاف ' + num(n) + ' صنف للسلة');
      var cartBtn = document.querySelector('[data-act="open-cart"]');
      if (cartBtn) cartBtn.click(); else { try { render(); } catch (x) {} }
      return;
    }
    if (act === 'aq41-ask') {
      ev.preventDefault();
      var o = (state.orders || []).filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (!o) return;
      var ph = waNum(shopPhone());
      if (!ph) { ok('مفيش رقم للمحل'); return; }
      var txt = 'أهلاً ' + shopName() + '، بستفسر عن طلبي رقم ' + (o.code || o.id);
      window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(txt), '_blank');
      return;
    }
    if (act === 'aq41-alert') {
      ev.preventDefault();
      state.settings = state.settings || {};
      state.settings.newOrderAlert = !alertOn();
      try { if (typeof persistOrWarn === 'function') persistOrWarn(); } catch (x) {}
      ok(alertOn() ? 'التنبيه شغال' : 'التنبيه مقفول');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  setInterval(function () { try { watchOrders(); } catch (x) {} }, 9000);

  window.aquaPro41 = { reorder: reorder, addToCart: addToCart, beep: beep, watchOrders: watchOrders, myOrders: myOrders, alertOn: alertOn, toolsScreen: toolsScreen, drawer: drawer };
})();

/* js/pro42.js - publish a safe public status record per order (no names, phones, addresses, totals) */
(function () {
  'use strict';

  var last = {};

  function publicRec(o) {
    if (!o || !o.id) return null;
    var hist = (Array.isArray(o.history) ? o.history : []).filter(function (h) { return h && h.status && h.at; })
      .map(function (h) { return { status: h.status, at: Number(h.at) }; });
    if (!hist.length && o.createdAt) hist = [{ status: o.status || 'new', at: Number(o.createdAt) }];
    return { code: String(o.code == null ? '' : o.code), status: o.status || 'new', createdAt: Number(o.createdAt || 0), history: hist };
  }

  function publish() {
    try {
      var fb = window['fire' + 'base'];
      if (!fb || !fb.apps || !fb.apps.length) return 0;
      var root = fb.database().ref('/shops/aqua/public');
      var n = 0;
      (state.orders || []).forEach(function (o) {
        var rec = publicRec(o);
        if (!rec) return;
        var sig = JSON.stringify(rec);
        if (last[o.id] === sig) return;
        last[o.id] = sig;
        n++;
        try { root.child(o.id).set(rec).catch(function () {}); } catch (x) {}
      });
      return n;
    } catch (x) { return 0; }
  }

  function boot() {
    publish();
    setTimeout(publish, 5000);
    setTimeout(publish, 15000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setInterval(function () { try { publish(); } catch (x) {} }, 25000);

  window.aquaPro42 = { publish: publish, publicRec: publicRec };
})();

/* js/pro45.js - help screen + order history viewer (read-only, staff) */
(function () {
  'use strict';

  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { try { return fmtNum(n); } catch (x) { return String(n); } }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function when(ts) {
    if (!ts) return '';
    try { return new Date(Number(ts)).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; }
  }
  var LAB = { new: 'تم استلام الطلب', confirmed: 'جاري التجهيز', ready: 'جاهز', delivered: 'تم التسليم', cancelled: 'ملغي' };

  function helpScreen() {
    var secs = [
      { t: 'الطلبات', d: 'شوف الطلبات، غيّر الحالة (جديد ← مؤكد ← جاهز ← تم التسليم)، وافتح تفاصيل أي طلب.' },
      { t: 'أدوات الأوردر', d: 'من المزيد: دوّر بكود الأوردر أو اسم العميل أو رقمه، عدّل العنوان أو الملاحظة، انسخ ملخص الأوردر، ونزّل كل الأوردرات ملف CSV. الفلاتر والتصدير جوه الشريط ☰.' },
      { t: 'متابعة الطلب', d: 'من المزيد: ابعت للعميل لينك يتابع بيه حالة أوردره بنفسه، أو ابعت اللينك على واتساب من نفس الشاشة.' },
      { t: 'سجل الأوردر', d: 'من المزيد: اختار أوردر وشوف كل اللي حصل فيه بالتاريخ — مين غيّر الحالة وامتى، وأي تعديل على العنوان أو الملاحظة.' },
      { t: 'المستخدمين والصلاحيات', d: 'من المستخدمين: ضيف عميل أو فني، وحدد مين يشوف إيه. تغيير كلمة السر بقى من الملف الشخصي.' },
      { t: 'المخزون', d: 'أي منتج قرب يخلص بيظهر في تنبيه المخزون على الرئيسية، ومن هناك تقدر تفتح قائمة الناقص.' },
      { t: 'التقارير', d: 'تقرير الشهر مقارنة بالشهر اللي فات، والتقرير الأسبوعي، وأفضل العملاء — كلهم من المزيد.' },
      { t: 'المساعدة السريعة', d: 'لو حصل خطأ في الشبكة، جرّب تحديث الصفحة الأول. لو الأوردر مش ظاهر، دوّر عليه بكوده من أدوات الأوردر.' }
    ];
    var h = '<div style="padding:0 0 24px">';
    h += '<div class="card" style="margin-bottom:12px"><div style="font-weight:800;font-size:17px">مساعدة سريعة</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:4px">كل قسم في التطبيق بيعمل إيه، في صفحة واحدة.</div></div>';
    secs.forEach(function (s) {
      h += '<div class="card" style="margin-bottom:10px;padding:12px">';
      h += '<div style="font-weight:800;font-size:14px">' + e(s.t) + '</div>';
      h += '<div style="font-size:12.5px;color:#546b67;margin-top:4px;line-height:1.8">' + e(s.d) + '</div>';
      h += '</div>';
    });
    h += '</div>';
    return h;
  }

  function ordersSorted() {
    return (state.orders || []).slice().filter(function (o) { return o && o.id; })
      .sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
  }

  function historyScreen() {
    var sel = ui.aq45id ? ordersSorted().filter(function (o) { return o.id === ui.aq45id; })[0] : null;
    var h = '<div style="padding:0 0 24px">';
    h += '<div class="card" style="margin-bottom:12px"><div style="font-weight:800;font-size:17px">سجل الأوردر</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:4px">كل حركة على الأوردر بالتاريخ. للقراءة بس.</div></div>';

    if (!sel) {
      h += '<div class="card" style="margin-bottom:12px"><div style="font-size:12px;color:#7d918d">اختار أوردر من القائمة:</div></div>';
      ordersSorted().slice(0, 40).forEach(function (o) {
        var u = userById2(o.clientId);
        h += '<button data-act="aq45-pick" data-id="' + e(o.id) + '" style="display:block;width:100%;text-align:right;background:#fff;border:1px solid #dbe7e4;border-radius:14px;padding:11px 12px;margin-bottom:8px;font-family:inherit;cursor:pointer">';
        h += '<div style="font-weight:800;font-size:13px">#' + e(o.code || o.id) + ' · ' + e(u.name || '') + '</div>';
        h += '<div style="font-size:11px;color:#7d918d;margin-top:2px">' + e(LAB[o.status] || o.status) + ' · ' + money(o.total || 0) + '</div>';
        h += '</button>';
      });
      h += '</div>';
      return h;
    }

    var u = userById2(sel.clientId);
    var hist = Array.isArray(sel.history) ? sel.history.slice() : [{ status: sel.status, at: sel.createdAt }];
    hist.sort(function (a, b) { return Number((b && b.at) || 0) - Number((a && a.at) || 0); });
    h += '<div class="card" style="margin-bottom:12px">';
    h += '<div style="font-weight:800">#' + e(sel.code || sel.id) + ' · ' + e(u.name || '') + '</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:4px">' + money(sel.total || 0) + ' · ' + e(LAB[sel.status] || sel.status) + '</div>';
    h += '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">';
    if (digits(u.phone || '')) {
      h += '<button class="btn ghost" data-act="aq45-copy" data-phone="' + e(digits(u.phone)) + '" style="flex:1;min-width:110px;padding:9px;font-size:12px">انسخ الرقم</button>';
      h += '<a class="btn ghost" href="tel:' + e(digits(u.phone)) + '" style="flex:1;min-width:110px;padding:9px;font-size:12px;text-align:center;text-decoration:none">اتصل</a>';
    }
    h += '<button class="btn ghost" data-act="aq45-back" style="flex:1;min-width:110px;padding:9px;font-size:12px">أوردر تاني</button>';
    h += '</div></div>';

    h += '<div class="card">';
    h += '<div style="font-weight:800;margin-bottom:8px">آخر التحركات (' + num(hist.length) + ')</div>';
    hist.forEach(function (x) {
      if (!x) return;
      h += '<div style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed #e3ecea">';
      h += '<span style="flex:0 0 10px;width:10px;height:10px;border-radius:50%;background:#0f4c46;margin-top:6px"></span>';
      h += '<div><div style="font-weight:700;font-size:12.5px">' + e(LAB[x.status] || x.status || 'تحديث') + (x.note ? ' — ' + e(x.note) : '') + '</div>';
      h += '<div style="font-size:11px;color:#7d918d;margin-top:2px">' + e(when(x.at)) + '</div></div></div>';
    });
    h += '</div></div>';
    return h;
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro45) return;
    var prev = window.screen;
    var s = function (u) {
      try { if (ui.tab === 'help') return helpScreen(); } catch (x) {}
      try { if (ui.tab === 'ordhist') return historyScreen(); } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') {
          h = h + '<button class="row" style="width:100%" data-act="aq45-open" data-tab="ordhist"><div class="thumb">' + (typeof icon === 'function' ? icon('clock', 18) : '') + '</div>'
            + '<div class="row-main"><div class="row-title">سجل الأوردر</div><div class="row-sub">كل حركة على الأوردر بالتاريخ</div></div><span class="chev">›</span></button>'
            + '<button class="row" style="width:100%" data-act="aq45-open" data-tab="help"><div class="thumb">' + (typeof icon === 'function' ? icon('help', 18) : '') + '</div>'
            + '<div class="row-main"><div class="row-title">مساعدة سريعة</div><div class="row-sub">كل قسم بيعمل إيه</div></div><span class="chev">›</span></button>';
        }
      } catch (x) {}
      return h;
    };
    s.__pro45 = true;
    window.screen = s;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (!Array.isArray(list)) return;
      if (!list.some(function (x) { return x && x.t === 'help'; })) list.push({ t: 'help', n: 'مساعدة سريعة', d: 'شرح كل قسم', i: 'help', r: 'all' });
      if (!list.some(function (x) { return x && x.t === 'ordhist'; })) list.push({ t: 'ordhist', n: 'سجل الأوردر', d: 'كل حركة على الأوردر بالتاريخ', i: 'clock', r: 'admin' });
    } catch (x) {}
  }

  hook();
  register();
  setTimeout(hook, 1500);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq45-open') { ev.preventDefault(); ui.tab = t.getAttribute('data-tab'); ui.aq45id = null; try { render({ animate: true }); } catch (x) { render(); } return; }
    if (act === 'aq45-pick') { ev.preventDefault(); ui.aq45id = t.getAttribute('data-id'); render(); return; }
    if (act === 'aq45-back') { ev.preventDefault(); ui.aq45id = null; render(); return; }
    if (act === 'aq45-copy') {
      ev.preventDefault();
      var ph = t.getAttribute('data-phone') || '';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ph);
        else { var ta = document.createElement('textarea'); ta.value = ph; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
        ok('اتنسخ الرقم');
      } catch (x) { ok('مش قادر أنسخ'); }
      return;
    }
  }, true);

  window.aquaPro45 = { helpScreen: helpScreen, historyScreen: historyScreen };
})();


/* js/pro46.js - header menu icon as three lines, and no routine "connected" toast */
(function () {
  'use strict';

  var BURGER_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">'
    + '<line x1="4" y1="7" x2="20" y2="7"></line>'
    + '<line x1="4" y1="12" x2="20" y2="12"></line>'
    + '<line x1="4" y1="17" x2="20" y2="17"></line></svg>';

  function paintBurger() {
    var btns = document.querySelectorAll('[data-act="drawer-open"], button.aq-burger');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!b || b.dataset.aq46 === '1') continue;
      b.innerHTML = BURGER_SVG;
      b.dataset.aq46 = '1';
      b.setAttribute('aria-label', 'القائمة');
    }
  }

  /* the routine sync success toast is noise; real failures must stay visible */
  function quiet() {
    if (typeof window.toast !== 'function' || window.toast.__aq46) return;
    var prev = window.toast;
    var w = function (msg, kind) {
      var m = String(msg == null ? '' : msg);
      var k = String(kind || 'ok');
      if (k === 'ok' && (m.indexOf('متصل بالسيرفر') >= 0 || m.indexOf('البيانات بتزامن') >= 0)) return;
      return prev.apply(this, arguments);
    };
    w.__aq46 = true;
    window.toast = w;
  }

  function boot() { try { quiet(); } catch (x) {} try { paintBurger(); } catch (x) {} }

  boot();
  setTimeout(boot, 800);
  setTimeout(boot, 2500);
  setInterval(function () { try { paintBurger(); } catch (x) {} }, 2000);

  window.aquaPro46 = { paintBurger: paintBurger, quiet: quiet };
})();


/* js/pro47.js - keep the header menu icon as three lines after every re-render */
(function () {
  'use strict';

  var SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">'
    + '<line x1="4" y1="7" x2="20" y2="7"></line>'
    + '<line x1="4" y1="12" x2="20" y2="12"></line>'
    + '<line x1="4" y1="17" x2="20" y2="17"></line></svg>';

  function paint() {
    var btns = document.querySelectorAll('[data-act="drawer-open"]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!b) continue;
      if (b.querySelector('line') && !b.querySelector('rect')) continue;
      b.innerHTML = SVG;
      b.dataset.aq46 = '1';
      b.setAttribute('aria-label', 'القائمة');
    }
  }

  function start() {
    paint();
    try {
      var mo = new MutationObserver(function () {
        clearTimeout(window.__aq47t);
        window.__aq47t = setTimeout(paint, 40);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (x) {}
    setInterval(paint, 400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.aquaPro47 = { paint: paint };
})();

/* js/pro49.js - client sessions cannot open staff-only screens (registry 'r' flag was not enforced) */
(function () {
  'use strict';

  var ID = 'aq49-block';

  function role() { try { return (me() || {}).role || ''; } catch (x) { return ''; } }
  function adminScreens() {
    var list = (window.aquaPro28 && window.aquaPro28.screens) || [];
    var out = {};
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s && s.t && s.r === 'admin') out[s.t] = true;
    }
    return out;
  }

  function blockedTab() {
    if (role() !== 'client') return null;
    var t = ui && ui.tab;
    if (!t) return null;
    if (t === 'ordhist') return t;
    return adminScreens()[t] ? t : null;
  }

  function show() {
    var old = document.getElementById(ID);
    if (old) return;
    var d = document.createElement('div');
    d.id = ID;
    d.style.cssText = 'position:fixed;inset:0;background:#f5f8f7;z-index:9500;display:flex;align-items:center;justify-content:center;padding:24px';
    d.innerHTML = '<div style="background:#fff;border:1px solid #dbe7e4;border-radius:18px;padding:22px;max-width:340px;text-align:center;font-family:inherit">'
      + '<div style="font-weight:800;margin-bottom:8px">الصفحة دي للموظفين بس</div>'
      + '<div style="font-size:12.5px;color:#7d918d;line-height:1.8">الشاشة دي بتعرض بيانات كل العملاء، فمش متاحة من حساب العميل.</div>'
      + '<button id="aq49-back" style="margin-top:14px;width:100%;padding:11px;border:0;border-radius:12px;background:#0f4c46;color:#fff;font-family:inherit;font-weight:800;cursor:pointer">رجوع للرئيسية</button>'
      + '</div>';
    document.body.appendChild(d);
    var b = document.getElementById('aq49-back');
    if (b) b.addEventListener('click', function () { try { ui.tab = 'home'; render(); } catch (x) {} });
  }

  function hide() {
    var old = document.getElementById(ID);
    if (old) old.remove();
  }

  function tick() {
    try { if (blockedTab()) show(); else hide(); } catch (x) {}
  }

  tick();
  setInterval(tick, 400);
  try {
    var mo = new MutationObserver(function () { clearTimeout(window.__aq49t); window.__aq49t = setTimeout(tick, 60); });
    mo.observe(document.body, { childList: true, subtree: true });
  } catch (x) {}

  window.aquaPro49 = { blockedTab: blockedTab, tick: tick, adminScreens: adminScreens };
})();

/* js/pro50.js - product tools: search by name/SKU, copy SKU, data-quality flags, export CSV
   Reads state.products only. No customer data, no database writes. */
(function () {
  'use strict';

  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { try { return fmtNum(n); } catch (x) { return String(n); } }
  function money(n) { try { return fmtMoney(n); } catch (x) { return String(Math.round(n || 0)) + ' ج.م'; } }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function copy(txt, msg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
      else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      ok(msg || 'اتنسخ');
    } catch (x) { ok('مش قادر أنسخ'); }
  }

  function products() {
    return (state.products || []).slice().filter(function (p) { return p && p.id; });
  }
  function match(p, q) {
    if (!q) return true;
    var hay = [p.name, p.sku, p.cat, p.desc].join(' ').toLowerCase();
    return hay.indexOf(String(q).toLowerCase()) >= 0;
  }
  function flags(p) {
    var f = [];
    if (!String(p.sku || '').trim()) f.push('من غير كود');
    if (!String(p.image || '').trim()) f.push('من غير صورة');
    if (!(Number(p.price) > 0)) f.push('من غير سعر');
    if (Number(p.stock || 0) <= 0) f.push('مخزون صفر');
    return f;
  }
  function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
  function buildCsv(list) {
    var head = ['كود المنتج', 'الاسم', 'التصنيف', 'السعر', 'المخزون', 'الوصف'];
    var rows = [head.map(csvCell).join(',')];
    list.forEach(function (p) {
      rows.push([p.sku || '', p.name || '', p.cat || '', Number(p.price || 0), Number(p.stock || 0), p.desc || ''].map(csvCell).join(','));
    });
    return '\uFEFF' + rows.join('\r\n');
  }
  function download(name, text) {
    try {
      var blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
      return true;
    } catch (x) { return false; }
  }

  function screen() {
    var q = String(ui.aq50q || '');
    var onlyIssues = ui.aq50issues === true;
    var all = products();
    var list = all.filter(function (p) { return match(p, q); });
    if (onlyIssues) list = list.filter(function (p) { return flags(p).length > 0; });

    var h = '<div style="padding:0 0 24px">';
    h += '<div class="card" style="margin-bottom:12px">';
    h += '<div style="font-weight:800;font-size:17px">أدوات المنتجات</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:4px">ابحث بالاسم أو الكود، انسخ الكود، وشوف المنتجات اللي ناقصة بيانات. وتقدر تنزّل كل المنتجات ملف CSV.</div>';
    h += '<input id="aq50-q" value="' + e(q) + '" placeholder="ابحث باسم المنتج أو الكود" style="width:100%;margin-top:10px;padding:11px;border:1px solid #dbe7e4;border-radius:12px;font-family:inherit">';
    h += '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">';
    h += '<button class="btn ' + (onlyIssues ? '' : 'ghost') + '" data-act="aq50-issues" style="padding:8px 12px;font-size:12px">' + (onlyIssues ? 'كل المنتجات' : 'اللي ناقصة بيانات') + '</button>';
    h += '<button class="btn" data-act="aq50-csv" style="padding:8px 12px;font-size:12px">تنزيل CSV</button>';
    h += '</div>';
    h += '<div style="font-size:12px;color:#7d918d;margin-top:10px">' + num(list.length) + ' منتج من ' + num(all.length) + '</div>';
    h += '</div>';

    if (!list.length) h += '<div class="card"><div style="font-size:12px;color:#7d918d">مفيش منتجات بالفلتر ده.</div></div>';
    list.slice(0, 60).forEach(function (p) {
      var f = flags(p);
      h += '<div class="card" style="margin-bottom:10px;padding:12px">';
      h += '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">';
      h += '<div><div style="font-weight:800;font-size:14px">' + e(p.name || 'منتج') + '</div>';
      h += '<div style="font-size:12px;color:#7d918d;margin-top:2px">' + e(p.cat || '—') + ' · ' + money(p.price || 0) + ' · مخزون ' + num(p.stock || 0) + '</div></div>';
      h += '<div style="font-size:11px;color:#546b67;white-space:nowrap">' + e(p.sku || 'من غير كود') + '</div>';
      h += '</div>';
      if (f.length) h += '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">' + f.map(function (x) { return '<span style="background:#fff4e5;color:#8a5a12;border-radius:999px;padding:3px 9px;font-size:11px">' + e(x) + '</span>'; }).join('') + '</div>';
      h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap">';
      if (String(p.sku || '').trim()) h += '<button class="btn ghost" data-act="aq50-sku" data-sku="' + e(p.sku) + '" style="flex:1;min-width:110px;padding:9px;font-size:12px">انسخ الكود</button>';
      h += '<button class="btn ghost" data-act="aq50-copy" data-id="' + e(p.id) + '" style="flex:1;min-width:110px;padding:9px;font-size:12px">انسخ بيانات المنتج</button>';
      h += '</div></div>';
    });
    h += '</div>';
    return h;
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro50) return;
    var prev = window.screen;
    var s = function (u) {
      try { if (ui.tab === 'prodtools') return screen(); } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') {
          h = h + '<button class="row" style="width:100%" data-act="aq50-open"><div class="thumb">' + (typeof icon === 'function' ? icon('box', 18) : '') + '</div>'
            + '<div class="row-main"><div class="row-title">أدوات المنتجات</div><div class="row-sub">بحث بالكود، نواقص البيانات، تصدير CSV</div></div><span class="chev">›</span></button>';
        }
      } catch (x) {}
      return h;
    };
    s.__pro50 = true;
    window.screen = s;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (x) { return x && x.t === 'prodtools'; })) {
        list.push({ t: 'prodtools', n: 'أدوات المنتجات', d: 'بحث وتصدير ونواقص البيانات', i: 'box', r: 'admin' });
      }
    } catch (x) {}
  }

  hook();
  register();
  setTimeout(hook, 1400);

  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (!t || t.id !== 'aq50-q') return;
    ui.aq50q = t.value;
    clearTimeout(window.__aq50t);
    window.__aq50t = setTimeout(function () { try { render(); } catch (x) {} }, 450);
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq50-open') { ev.preventDefault(); ui.tab = 'prodtools'; try { render({ animate: true }); } catch (x) { render(); } return; }
    if (act === 'aq50-issues') { ev.preventDefault(); ui.aq50issues = ui.aq50issues === true ? false : true; render(); return; }
    if (act === 'aq50-sku') { ev.preventDefault(); copy(t.getAttribute('data-sku'), 'اتنسخ كود المنتج'); return; }
    if (act === 'aq50-copy') {
      ev.preventDefault();
      var p = products().filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (!p) return;
      var txt = [p.name || '', p.sku ? 'كود: ' + p.sku : '', p.cat ? 'تصنيف: ' + p.cat : '', 'السعر: ' + money(p.price || 0), 'المخزون: ' + num(p.stock || 0), p.desc || ''].filter(Boolean).join('\n');
      copy(txt, 'اتنسخت بيانات المنتج');
      return;
    }
    if (act === 'aq50-csv') {
      ev.preventDefault();
      var q = String(ui.aq50q || '');
      var list = products().filter(function (p) { return match(p, q); });
      if (ui.aq50issues === true) list = list.filter(function (p) { return flags(p).length > 0; });
      if (download('aqua-products.csv', buildCsv(list))) ok('نزّل الملف: aqua-products.csv');
      else ok('مش قادر أنزّل الملف');
      return;
    }
  }, true);

  window.aquaPro50 = { screen: screen, buildCsv: buildCsv, flags: flags, products: products };
})();
