/* js/pro12.js - suppliers, purchase orders with stock receiving, and branches */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function cur() { return (state.settings && state.settings.currency) || 'ج.م'; }
  function suppliers() { if (!Array.isArray(state.suppliers)) state.suppliers = []; return state.suppliers; }
  function purchases() { if (!Array.isArray(state.purchases)) state.purchases = []; return state.purchases; }
  function branches() {
    state.settings = state.settings || {};
    if (!Array.isArray(state.branches) || !state.branches.length) state.branches = [{ id: 'main', name: 'الفرع الرئيسي' }];
    return state.branches;
  }
  function branchStock() { if (!state.branchStock || typeof state.branchStock !== 'object') state.branchStock = {}; return state.branchStock; }
  function curBranch() { state.settings = state.settings || {}; if (!state.settings.branch) state.settings.branch = 'main'; return state.settings.branch; }
  function branchName(id) { var b = branches().filter(function (x) { return x.id === id; })[0]; return b ? b.name : 'الفرع الرئيسي'; }
  function prods() { return (state.products || []); }
  function prodOf(id) { return prods().filter(function (p) { return p.id === id; })[0]; }
  function supOf(id) { return suppliers().filter(function (s) { return s.id === id; })[0]; }
  function branchQty(bid, pid) { var bs = branchStock(); if (!bs[bid]) return null; var v = bs[bid][pid]; return v == null ? null : Number(v); }
  function setBranchQty(bid, pid, q) { var bs = branchStock(); bs[bid] = bs[bid] || {}; bs[bid][pid] = Math.max(0, Number(q || 0)); }
  function stockFor(bid, pid) {
    if (bid === 'main') { var p = prodOf(pid); return p ? Number(p.stock || 0) : 0; }
    var v = branchQty(bid, pid);
    return v == null ? 0 : v;
  }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString('ar-EG'); } catch (x) { return ''; } }
  function uid3(p) { return p + Math.random().toString(36).slice(2, 8); }

  function supScreen() {
    var list = suppliers();
    var h = '<div class="page-head"><div><h1 class="page-title">الموردين</h1><div class="page-sub">سجل الموردين وأوامر الشراء</div></div></div>';
    h += '<div class="sec-title">الموردين</div>';
    if (!list.length) h += '<div class="empty"><h4>مفيش موردين</h4><p>ضيف أول مورد من الفورم تحت.</p></div>';
    else h += '<div class="list">' + list.map(function (s) {
      var ps = purchases().filter(function (p) { return p.supplierId === s.id; });
      var total = ps.reduce(function (a, p) { return a + Number(p.total || 0); }, 0);
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(s.name) + '</div><div class="row-sub">' + num(ps.length) + ' أمر شراء · ' + e(money(Math.round(total))) + (s.phone ? ' · ' + e(s.phone) : '') + '</div></div></div>';
    }).join('') + '</div>';
    h += '<div class="sec-title">إضافة مورد</div><div class="card"><form data-form="aq-sup">';
    h += '<div class="field"><label for="aq-sup-n">اسم المورد</label><input class="input" id="aq-sup-n" name="name" placeholder="مثال: شركة الفلاتر"></div>';
    h += '<div class="field"><label for="aq-sup-p">التليفون</label><input class="input" id="aq-sup-p" name="phone" dir="ltr" placeholder="01xxxxxxxxx"></div>';
    h += '<div class="field"><label for="aq-sup-note">ملاحظات</label><input class="input" id="aq-sup-note" name="note" placeholder="اختياري"></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ المورد</button></form></div>';
    return h;
  }

  function purScreen() {
    var list = purchases(), open = list.filter(function (p) { return !p.receivedAt; });
    var h = '<div class="page-head"><div><h1 class="page-title">أوامر الشراء</h1><div class="page-sub">أسعار الشراء واستلام يزوّد المخزون</div></div></div>';
    h += '<div class="card"><div class="stats"><div class="stat"><div class="k">أوامر مفتوحة</div><div class="v">' + num(open.length) + '</div></div><div class="stat"><div class="k">كل الأوامر</div><div class="v">' + num(list.length) + '</div></div></div></div>';
    h += '<div class="sec-title">الأوامر</div>';
    if (!list.length) h += '<div class="empty"><h4>مفيش أوامر شراء</h4><p>اعمل أمر شراء من الفورم تحت.</p></div>';
    else h += '<div class="list">' + list.slice(0, 30).map(function (p) {
      var s = supOf(p.supplierId) || {};
      var lines = (p.items || []).map(function (it) { var pr = prodOf(it.pid) || {}; return (pr.name || '') + ' × ' + it.qty; }).join(' · ');
      return '<div class="row"><div class="row-main"><div class="row-title">' + e((s.name || 'مورد') + ' · ' + money(Math.round(p.total || 0))) + '</div><div class="row-sub">' + e(lines) + ' · ' + e(branchName(p.branchId || 'main')) + ' · ' + (p.receivedAt ? 'مستلم ' + e(fmtDate(p.receivedAt)) : 'مفتوح') + '</div></div><div class="row-end">' +
        (p.receivedAt ? '<span class="pill ok">مستلم</span>' : '<button class="btn xs" data-act="aq-recv" data-id="' + e(p.id) + '">استلام</button>') +
        '</div></div>';
    }).join('') + '</div>';
    var sopts = suppliers().map(function (s) { return '<option value="' + e(s.id) + '">' + e(s.name) + '</option>'; }).join('');
    var popts = prods().map(function (p) { return '<option value="' + e(p.id) + '">' + e(p.name) + '</option>'; }).join('');
    var bopts = branches().map(function (b) { return '<option value="' + e(b.id) + '"' + (curBranch() === b.id ? ' selected' : '') + '>' + e(b.name) + '</option>'; }).join('');
    h += '<div class="sec-title">أمر شراء جديد</div><div class="card"><form data-form="aq-po">';
    h += '<div class="field"><label for="aq-po-s">المورد</label><select class="select" id="aq-po-s" name="supplierId">' + (sopts || '<option value="">ضيف مورد الأول</option>') + '</select></div>';
    h += '<div class="field"><label for="aq-po-b">الفرع</label><select class="select" id="aq-po-b" name="branchId">' + bopts + '</select></div>';
    h += '<div class="field"><label for="aq-po-p">الصنف</label><select class="select" id="aq-po-p" name="pid">' + popts + '</select></div>';
    h += '<div class="field"><label for="aq-po-q">الكمية</label><input class="input" id="aq-po-q" name="qty" inputmode="numeric" value="1"></div>';
    h += '<div class="field"><label for="aq-po-c">سعر الشراء للوحدة</label><input class="input" id="aq-po-c" name="cost" inputmode="decimal" value="0"></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ أمر الشراء</button></form>';
    h += '<div class="hint" style="margin-top:8px">لما تستلم الأمر، الكمية بتتضاف لمخزون الفرع المختار، وسعر الشراء بيتحفظ على الصنف.</div></div>';
    return h;
  }

  function brScreen() {
    var bs = branches(), cb = curBranch();
    var h = '<div class="page-head"><div><h1 class="page-title">الفروع والمخازن</h1><div class="page-sub">كل فرع مخزونه وتقدر تبدّل بينهم</div></div></div>';
    h += '<div class="sec-title">الفروع</div><div class="card">';
    h += bs.map(function (b) {
      var isCur = b.id === cb;
      return '<div class="kv"><span class="k">' + e(b.name) + (isCur ? ' · الحالي' : '') + '</span><span class="v">' + (isCur ? '<span class="pill ok">شغال</span>' : '<button class="btn xs" data-act="aq-br-switch" data-id="' + e(b.id) + '">اختار</button>') + '</span></div>';
    }).join('');
    h += '<form data-form="aq-branch" style="margin-top:12px"><div class="field"><label for="aq-br-n">إضافة فرع</label><input class="input" id="aq-br-n" name="name" placeholder="مثال: فرع السويس"></div><button class="btn btn-block" type="submit">إضافة</button></form></div>';
    h += '<div class="sec-title">مخزون ' + e(branchName(cb)) + '</div><div class="card">';
    h += prods().map(function (p) {
      var q = stockFor(cb, p.id);
      return '<div class="kv"><span class="k">' + e(p.name) + '</span><span class="v">' + num(q) + (cb === 'main' ? '' : ' <button class="btn xs" data-act="aq-br-adj" data-id="' + e(p.id) + '">تعديل</button>') + '</span></div>';
    }).join('');
    h += '</div>';
    var os = (state.orders || []);
    h += '<div class="sec-title">مبيعات الفروع</div><div class="card">';
    h += bs.map(function (b) {
      var bo = os.filter(function (o) { return (o.branchId || 'main') === b.id; });
      var tot = bo.reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
      return '<div class="kv"><span class="k">' + e(b.name) + '</span><span class="v">' + num(bo.length) + ' طلب · ' + e(money(Math.round(tot))) + '</span></div>';
    }).join('');
    h += '<div class="hint" style="margin-top:8px">الفرع الرئيسي مخزونه هو مخزون المتجر اللي العميل بيشتري منه. الفروع التانية بتتزود من أوامر الشراء أو بالتعديل اليدوي.</div></div>';
    return h;
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-pro12-more')) return;
    var host = document.getElementById('aq-pro11-more') || document.getElementById('aq-pro10-more') || document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro12-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go12" data-tab="suppliers"><div class="row-main"><div class="row-title">الموردين</div><div class="row-sub">سجل الموردين</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go12" data-tab="purchases"><div class="row-main"><div class="row-title">أوامر الشراء</div><div class="row-sub">أسعار الشراء واستلام المخزون</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go12" data-tab="branches"><div class="row-main"><div class="row-title">الفروع والمخازن</div><div class="row-sub">مخزون ومبيعات كل فرع</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-sup') {
      ev.preventDefault(); ev.stopPropagation();
      var n = ((f.querySelector('[name="name"]') || {}).value || '').trim();
      var ph = ((f.querySelector('[name="phone"]') || {}).value || '').trim();
      var nt = ((f.querySelector('[name="note"]') || {}).value || '').trim();
      if (!n) { bad('اكتب اسم المورد'); return; }
      suppliers().unshift({ id: uid3('sp'), name: n, phone: ph, note: nt, at: Date.now(), by: me().id });
      save(); ok('اتحفظ المورد');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-po') {
      ev.preventDefault(); ev.stopPropagation();
      var sid = (f.querySelector('[name="supplierId"]') || {}).value;
      var bid = (f.querySelector('[name="branchId"]') || {}).value || 'main';
      var pid = (f.querySelector('[name="pid"]') || {}).value;
      var qty = Number((f.querySelector('[name="qty"]') || {}).value || 0);
      var cost = Number((f.querySelector('[name="cost"]') || {}).value || 0);
      if (!sid) { bad('اختار مورد'); return; }
      if (!pid) { bad('اختار صنف'); return; }
      if (!(qty > 0)) { bad('الكمية لازم تكون أكبر من صفر'); return; }
      if (!(cost >= 0)) { bad('سعر الشراء غلط'); return; }
      purchases().unshift({ id: uid3('po'), supplierId: sid, branchId: bid, items: [{ pid: pid, qty: qty, cost: cost }], total: Math.round(qty * cost * 100) / 100, at: Date.now(), receivedAt: null, by: me().id });
      save(); ok('اتحفظ أمر الشراء');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-branch') {
      ev.preventDefault(); ev.stopPropagation();
      var nm = ((f.querySelector('[name="name"]') || {}).value || '').trim();
      if (!nm) { bad('اكتب اسم الفرع'); return; }
      branches().push({ id: uid3('br'), name: nm, at: Date.now(), by: me().id });
      save(); ok('اتضاف الفرع');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go12') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
    if (act === 'aq-recv') {
      ev.preventDefault(); ev.stopPropagation();
      var po = purchases().filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (!po || po.receivedAt) return;
      (po.items || []).forEach(function (it) {
        var b = po.branchId || 'main';
        if (b === 'main') { var p = prodOf(it.pid); if (p) p.stock = Number(p.stock || 0) + Number(it.qty || 0); }
        else { setBranchQty(b, it.pid, (branchQty(b, it.pid) || 0) + Number(it.qty || 0)); }
        var pr = prodOf(it.pid);
        if (pr && it.cost != null) pr.lastCost = Number(it.cost);
      });
      po.receivedAt = Date.now(); po.receivedBy = me().id;
      save(); ok('اتستلم واتزود المخزون');
      try { render(); } catch (x) {}
      return;
    }
    if (act === 'aq-br-switch') {
      ev.preventDefault(); ev.stopPropagation();
      state.settings.branch = t.getAttribute('data-id');
      save(); ok('اتغير الفرع');
      try { render(); } catch (x) {}
      return;
    }
    if (act === 'aq-br-adj') {
      ev.preventDefault(); ev.stopPropagation();
      var pid2 = t.getAttribute('data-id');
      var bid2 = curBranch();
      var v = null;
      try { v = window.prompt('الكمية في ' + branchName(bid2), String(stockFor(bid2, pid2))); } catch (x) {}
      if (v == null) return;
      var q = Number(v);
      if (!isFinite(q) || q < 0) { bad('كمية غير صحيحة'); return; }
      setBranchQty(bid2, pid2, q);
      save(); ok('اتعدل المخزون');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro12) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'suppliers') return supScreen();
        if (ui.tab === 'purchases') return purScreen();
        if (ui.tab === 'branches') return brScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro12 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro12 = { suppliers: suppliers, purchases: purchases, branches: branches, stockFor: stockFor, curBranch: curBranch };
})();
