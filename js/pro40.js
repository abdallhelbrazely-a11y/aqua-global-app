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
    h += '<div style="font-size:13px;color:#7d918d;margin-top:6px">هنكلمك أول ما يتحرك.</div>';
    h += '<button class="btn" data-act="aq40-close" style="margin-top:16px;width:100%">تمام</button>';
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
