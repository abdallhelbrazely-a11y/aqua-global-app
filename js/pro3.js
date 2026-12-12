/* js/pro3.js - customer files (notes, calls, history) and expenses/profit */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function uid2(p) { return p + Math.random().toString(36).slice(2, 9); }
  function wa(phone, text) {
    var p = String(phone || '').replace(/\D/g, '');
    if (p.charAt(0) === '0') p = '2' + p;
    return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || '');
  }
  function notesMap() { if (!state.crmNotes || typeof state.crmNotes !== 'object') state.crmNotes = {}; return state.crmNotes; }
  function expenses() { if (!Array.isArray(state.expenses)) state.expenses = []; return state.expenses; }
  function monthKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1); }
  function ordersOf(uid) { return (state.orders || []).filter(function (o) { return o && o.clientId === uid; }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }); }

  /* ---------- clients list ---------- */
  function clientsScreen() {
    var cs = (state.users || []).filter(function (u) { return u && u.role === 'client'; });
    var h = '<div class="page-head"><div><h1 class="page-title">ملفات العملاء</h1><div class="page-sub">ملاحظات، مكالمات، وتاريخ الشراء</div></div></div>';
    if (!cs.length) return h + '<div class="empty"><h4>مفيش عملاء</h4><p>أول عميل يسجل هيظهر هنا.</p></div>';
    h += '<div class="list">' + cs.map(function (u) {
      var os = ordersOf(u.id);
      var spent = os.reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
      return '<button class="row" data-act="aq-client" data-id="' + e(u.id) + '"><div class="row-main"><div class="row-title">' + e(u.name) + '</div><div class="row-sub">' + num(os.length) + ' طلب · ' + e(money(spent)) + '</div></div><div class="row-end"><span class="chev">›</span></div></button>';
    }).join('') + '</div>';
    return h;
  }

  /* ---------- one customer ---------- */
  function customerScreen() {
    var id = ui.customerId;
    var u = null; try { u = userById(id); } catch (x) {}
    if (!u) return '<div class="page-head"><div><h1 class="page-title">ملف العميل</h1></div></div><div class="empty"><h4>اختار عميل</h4><p>افتح الملف من قائمة ملفات العملاء.</p></div>';
    var os = ordersOf(u.id);
    var spent = os.reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
    var nm = notesMap()[u.id] || [];
    var h = '<div class="page-head"><div><h1 class="page-title">' + e(u.name) + '</h1><div class="page-sub">' + (u.phone ? e(u.phone) : 'بدون رقم') + (u.address ? ' · ' + e(u.address) : '') + '</div></div></div>';
    h += '<div class="stats">' +
      '<div class="stat"><div class="k">طلبات</div><div class="v">' + num(os.length) + '</div></div>' +
      '<div class="stat"><div class="k">إجمالي الشراء</div><div class="v">' + e(money(spent)) + '</div></div></div>';
    h += '<div class="btn-row" style="margin-top:12px">' +
      (u.phone ? '<a class="btn" style="text-decoration:none" href="' + wa(u.phone, 'أهلاً ' + u.name + '، معاك ' + (state.settings.shopName || 'أكوا جلوبال')) + '" target="_blank" rel="noopener">واتساب</a>' : '') +
      (u.phone ? '<a class="btn soft" style="text-decoration:none" href="tel:' + e(u.phone) + '">اتصال</a>' : '') + '</div>';

    h += '<div class="sec-title">ملاحظات ومكالمات</div>';
    h += '<div class="card"><form data-form="aq-note"><div class="field"><label for="aq-note-t">إضافة ملاحظة أو مكالمة</label><input class="input" id="aq-note-t" name="text" placeholder="مثال: اتصلت بيه، طلب شمعات الشهر الجاي"></div>' +
      '<div class="field"><label for="aq-note-k">النوع</label><select class="select" id="aq-note-k" name="kind"><option value="note">ملاحظة</option><option value="call">مكالمة</option></select></div>' +
      '<button class="btn block" type="submit">حفظ</button></form></div>';
    h += nm.length ? '<div class="list" style="margin-top:10px">' + nm.slice().reverse().map(function (n, i) {
      var idx = nm.length - 1 - i;
      return '<div class="row"><div class="thumb ' + (n.kind === 'call' ? 'ok' : '') + '">' + (n.kind === 'call' ? '☎' : '✎') + '</div><div class="row-main"><div class="row-title" style="font-weight:600;font-size:13.5px;white-space:normal">' + e(n.text) + '</div><div class="row-sub">' + e(new Date(n.at).toLocaleString('ar-EG')) + '</div></div><div class="row-end"><button class="btn xs soft" data-act="aq-note-del" data-i="' + idx + '">مسح</button></div></div>';
    }).join('') + '</div>' : '<div class="hint">مفيش ملاحظات لسه.</div>';

    h += '<div class="sec-title">تاريخ الشراء</div>';
    h += os.length ? '<div class="list">' + os.map(function (o) {
      return '<button class="row" data-act="open-order" data-id="' + e(o.id) + '"><div class="row-main"><div class="row-title">طلب ' + e(o.code || o.id) + '</div><div class="row-sub">' + e(new Date(o.createdAt).toLocaleDateString('ar-EG')) + ' · ' + e(money(o.total || 0)) + '</div></div><div class="row-end"><span class="pill ' + (o.status === 'delivered' ? 'ok' : 'blue') + '">' + e(({ new: 'جديد', confirmed: 'مؤكد', ready: 'جاهز', delivered: 'تم التسليم' })[o.status] || o.status) + '</span></div></button>';
    }).join('') + '</div>' : '<div class="hint">مفيش طلبات لسه.</div>';
    return h;
  }

  /* ---------- money ---------- */
  function moneyScreen() {
    var ex = expenses();
    var mk = monthKey(Date.now());
    var monthOrders = (state.orders || []).filter(function (o) { return o && monthKey(o.createdAt || 0) === mk; });
    var sales = monthOrders.reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
    var spend = ex.filter(function (x) { return monthKey(x.at) === mk; }).reduce(function (a, x) { return a + Number(x.amount || 0); }, 0);
    var profit = sales - spend;
    var h = '<div class="page-head"><div><h1 class="page-title">المصروفات والأرباح</h1><div class="page-sub">الشهر الحالي</div></div></div>';
    h += '<div class="stats"><div class="stat"><div class="k">مبيعات</div><div class="v">' + e(money(sales)) + '</div></div>' +
      '<div class="stat"><div class="k">مصروفات</div><div class="v">' + e(money(spend)) + '</div></div>' +
      '<div class="stat"><div class="k">ربح</div><div class="v">' + e(money(profit)) + '</div></div>' +
      '<div class="stat"><div class="k">طلبات</div><div class="v">' + num(monthOrders.length) + '</div></div></div>';
    h += '<div class="sec-title">إضافة مصروف</div><div class="card"><form data-form="aq-expense">' +
      '<div class="field"><label for="aq-ex-amt">المبلغ (ج.م)</label><input class="input" id="aq-ex-amt" name="amount" inputmode="decimal" placeholder="0"></div>' +
      '<div class="field"><label for="aq-ex-cat">البند</label><select class="select" id="aq-ex-cat" name="cat"><option>قطع غيار</option><option>مواصلات</option><option>رواتب</option><option>إيجار</option><option>تسويق</option><option>أخرى</option></select></div>' +
      '<div class="field"><label for="aq-ex-note">ملاحظة (اختياري)</label><input class="input" id="aq-ex-note" name="note" placeholder="تفاصيل"></div>' +
      '<button class="btn block" type="submit">تسجيل المصروف</button></form></div>';
    h += '<div class="sec-title">آخر المصروفات</div>';
    var recent = ex.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 20);
    h += recent.length ? '<div class="list">' + recent.map(function (x) {
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(x.cat) + (x.note ? ' · ' + e(x.note) : '') + '</div><div class="row-sub">' + e(new Date(x.at).toLocaleDateString('ar-EG')) + '</div></div><div class="row-end"><b>' + e(money(x.amount)) + '</b> <button class="btn xs soft" data-act="aq-ex-del" data-id="' + e(x.id) + '">مسح</button></div></div>';
    }).join('') + '</div>' : '<div class="hint">مفيش مصروفات مسجلة.</div>';
    return h;
  }

  /* ---------- entries in المزيد ---------- */
  function injectMore() {
    if (ui.tab !== 'more') return;
    var main = $('#main');
    if (!main || main.querySelector('.aq-p3')) return;
    main.insertAdjacentHTML('afterbegin', '<div class="sec-title aq-p3">حساب العملاء والفلوس</div><div class="list aq-p3">' +
      '<button class="row" data-act="tab" data-tab="clients"><div class="thumb">' + (typeof icon === 'function' ? icon('user', 18) : '') + '</div><div class="row-main"><div class="row-title">ملفات العملاء</div><div class="row-sub">ملاحظات ومكالمات وتاريخ الشراء</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="tab" data-tab="money"><div class="thumb ok">' + (typeof icon === 'function' ? icon('chart', 18) : '') + '</div><div class="row-main"><div class="row-title">المصروفات والأرباح</div><div class="row-sub">مصروفات الشهر جنب المبيعات</div></div><div class="row-end"><span class="chev">›</span></div></button></div>');
  }
  function injectUserFile() {
    var f = $('form[data-form="user-save"]');
    if (!f || f.querySelector('.aq-userfile')) return;
    var idEl = f.querySelector('input[name="id"]');
    var id = idEl ? idEl.value : '';
    if (!id) return;
    var last = $$('.field', f).pop();
    var html = '<div class="field aq-userfile"><button type="button" class="btn soft block" data-act="aq-open-client" data-id="' + e(id) + '">افتح ملف العميل</button></div>';
    if (last) last.insertAdjacentHTML('afterend', html); else f.insertAdjacentHTML('afterbegin', html);
  }

  /* ---------- events ---------- */
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-note') {
      ev.preventDefault();
      var t = f.querySelector('[name="text"]');
      var k = f.querySelector('[name="kind"]');
      var txt = t ? t.value.trim() : '';
      if (!txt) { bad('اكتب الملاحظة'); return; }
      var map = notesMap();
      map[ui.customerId] = map[ui.customerId] || [];
      map[ui.customerId].push({ at: Date.now(), text: txt, kind: k ? k.value : 'note', by: me().id });
      save(); ok('تم الحفظ');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-expense') {
      ev.preventDefault();
      var a = f.querySelector('[name="amount"]');
      var amt = a ? Number(a.value) : 0;
      if (!amt || amt <= 0) { bad('اكتب مبلغ صحيح'); return; }
      var c = f.querySelector('[name="cat"]');
      var n = f.querySelector('[name="note"]');
      expenses().push({ id: uid2('x'), at: Date.now(), amount: amt, cat: c ? c.value : 'أخرى', note: n ? n.value.trim() : '', by: me().id });
      save(); ok('تم تسجيل المصروف');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-client' || act === 'aq-open-client') {
      ev.preventDefault(); ev.stopPropagation();
      ui.customerId = t.getAttribute('data-id');
      try { closeSheet(); } catch (x) {}
      ui.tab = 'customer'; render();
      return;
    }
    if (act === 'aq-note-del') {
      ev.preventDefault(); ev.stopPropagation();
      var i = Number(t.getAttribute('data-i'));
      var map = notesMap();
      if (map[ui.customerId] && map[ui.customerId][i]) { map[ui.customerId].splice(i, 1); save(); render(); }
      return;
    }
    if (act === 'aq-ex-del') {
      ev.preventDefault(); ev.stopPropagation();
      state.expenses = expenses().filter(function (x) { return x.id !== t.getAttribute('data-id'); });
      save(); render();
      return;
    }
  }, true);

  /* ---------- screen wrapper ---------- */
  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro3) return;
    var prev = window.screen;
    var w = function (u) {
      try {
        if (ui.tab === 'clients') return clientsScreen();
        if (ui.tab === 'customer') return customerScreen();
        if (ui.tab === 'money') return moneyScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro3 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() {
    try { injectMore(); } catch (x) {}
    try { injectUserFile(); } catch (x) {}
  }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 60); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  try { setInterval(tick, 800); } catch (x) {}
  setTimeout(tick, 900);
  window.aquaPro3 = { expenses: expenses, notes: notesMap, moneyScreen: moneyScreen };
})();
