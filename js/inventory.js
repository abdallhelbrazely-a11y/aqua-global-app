/* ==========================================================================
   Aqua Global — inventory
   Minimum level per item with alerts, parts issued to a job (stock drops),
   barcode stock-take, supplier + purchase price, and unique order numbers
   (reserved in blocks from the database so two devices never repeat one).
   ========================================================================== */
(function () {
  'use strict';

  var sec = 'list';
  var scanHit = null;

  function products() { return state.products || []; }
  function cur() { return state.settings.currency || 'ج.م'; }
  function fmtNum(n) { return Number(n || 0).toLocaleString('en-US'); }
  function fmtMoney(n) { return fmtNum(n) + ' ' + cur(); }
  function moves() {
    if (!Array.isArray(state.settings.stockMoves)) state.settings.stockMoves = [];
    return state.settings.stockMoves;
  }
  function lowList() {
    return products().filter(function (p) {
      var min = Number(p.minStock || 0);
      return min > 0 && Number(p.stock || 0) <= min;
    });
  }
  function stockValue() {
    return products().reduce(function (s, p) { return s + Number(p.stock || 0) * Number(p.cost || 0); }, 0);
  }

  /* ---------- unique order numbers ---------- */
  var seq = { from: 0, next: 0, to: 0 };
  var seqReady = false;
  var reserving = false;

  function reserveBlock() {
    if (reserving) return;
    if (typeof firebase === 'undefined' || !firebase.database) return;
    reserving = true;
    try {
      var ref = firebase.database().ref('/shops/aqua/seq/order');
      ref.transaction(function (curVal) {
        var base = Number(curVal) || 1000;
        return base + 100;
      }, function (err, committed, snap) {
        reserving = false;
        if (err || !committed) return;
        var top = Number(snap.val()) || 0;
        seq = { from: top - 99, next: top - 99, to: top };
        seqReady = true;
      });
    } catch (e) { reserving = false; }
  }

  function nextUniqueCode() {
    if (!seqReady || seq.next > seq.to) return null;
    var code = seq.next++;
    if (seq.to - seq.next < 15) reserveBlock();
    return code;
  }

  /* any order without a code, or with a code another order already has, gets a fresh one */
  function fixOrderCodes() {
    var seen = {};
    var changed = false;
    var orders = (state.orders || []).slice().sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    orders.forEach(function (o) {
      var code = Number(o.code || 0);
      if (!code || seen[code]) {
        var fresh = nextUniqueCode();
        if (fresh) { o.code = fresh; changed = true; }
      }
      seen[Number(o.code || 0)] = true;
    });
    if (changed && typeof persistOrWarn === 'function') persistOrWarn();
    return changed;
  }

  /* ---------- screen ---------- */
  function segBtn(id, label) {
    return '<button aria-pressed="' + (sec === id) + '" data-act="stock-tab" data-sec="' + id + '">' + label + '</button>';
  }

  function listSection(u) {
    var low = lowList();
    var h = '<div class="stats">' +
      statCard('عدد الأصناف', fmtNum(products().length)) +
      statCard('تحت الحد الأدنى', fmtNum(low.length), low.length ? 'محتاج طلب' : 'تمام') +
      statCard('قيمة المخزون (بالتكلفة)', fmtMoney(stockValue())) +
    '</div>';
    if (low.length) {
      h += '<div class="card" style="margin-top:12px;border-color:#7a2b2b">' +
        '<div style="font-weight:800;margin-bottom:6px">⚠ أصناف وصلت للحد الأدنى</div>' +
        low.map(function (p) {
          return '<div class="kv"><span class="k">' + esc(p.name) + '</span><span class="v">' + fmtNum(p.stock) + ' / حد ' + fmtNum(p.minStock) + '</span></div>';
        }).join('') + '</div>';
    }
    h += '<div class="sec-title">الأصناف</div>';
    h += products().map(function (p) {
      var min = Number(p.minStock || 0);
      var isLow = min > 0 && Number(p.stock || 0) <= min;
      return '<div class="card" style="padding:12px;margin-bottom:8px' + (isLow ? ';border-color:#7a2b2b' : '') + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<div><div style="font-weight:800">' + esc(p.name) + (isLow ? ' <span class="pill bad">تحت الحد</span>' : '') + '</div>' +
          '<div style="font-size:12px;color:var(--muted)">' + esc(p.sku || 'بدون باركود') + ' · متاح ' + fmtNum(p.stock) + ' · بيع ' + fmtMoney(p.price) + '</div></div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px">' +
          '<input class="input" id="min-' + esc(p.id) + '" inputmode="numeric" placeholder="الحد الأدنى" value="' + esc(min || '') + '">' +
          '<input class="input" id="cost-' + esc(p.id) + '" inputmode="decimal" placeholder="سعر الشراء" value="' + esc(p.cost || '') + '">' +
          '<input class="input" id="sup-' + esc(p.id) + '" placeholder="المورد" value="' + esc(p.supplier || '') + '">' +
          '<input class="input" id="bar-' + esc(p.id) + '" placeholder="باركود" value="' + esc(p.barcode || '') + '">' +
        '</div>' +
        '<div class="btn-row" style="margin-top:8px">' +
          '<button class="btn xs" data-act="stock-save-item" data-id="' + esc(p.id) + '">حفظ</button>' +
          '<button class="btn xs soft" data-act="stock-add" data-id="' + esc(p.id) + '">إضافة للمخزون</button>' +
        '</div>' +
      '</div>';
    }).join('');
    return h;
  }

  function scanSection(u) {
    var h = '<div class="card">' +
      '<div class="field"><label for="scan-code">باركود أو كود الصنف</label>' +
        '<input class="input" id="scan-code" dir="ltr" placeholder="AQ-F5 أو الباركود" autocomplete="off"></div>' +
      '<div class="btn-row"><button class="btn" data-act="stock-scan">ابحث</button></div>' +
      '<div class="hint" style="margin-top:6px">اكتب أو امسح الباركود بكاميرا الموبايل، وبعدها اكتب العدد الفعلي واحفظ.</div>' +
    '</div>';
    if (scanHit) {
      var p = scanHit;
      h += '<div class="card" style="margin-top:12px">' +
        '<div style="font-weight:800">' + esc(p.name) + '</div>' +
        '<div style="font-size:12px;color:var(--muted)">' + esc(p.sku || '') + ' · في النظام ' + fmtNum(p.stock) + '</div>' +
        '<div class="field" style="margin-top:8px"><label for="count-val">العدد الفعلي بعد الجرد</label>' +
          '<input class="input" id="count-val" inputmode="numeric" value="' + esc(p.stock) + '" dir="ltr"></div>' +
        '<div class="btn-row"><button class="btn" data-act="stock-count" data-id="' + esc(p.id) + '">حفظ الجرد</button></div>' +
      '</div>';
    }
    h += '<div class="sec-title">آخر حركات المخزون</div><div class="card">' +
      (moves().length ? moves().slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 8).map(function (m) {
        var p = prodById(m.productId) || { name: 'صنف محذوف' };
        var kind = m.kind === 'job' ? 'صرف لمهمة' : (m.kind === 'count' ? 'جرد' : 'إضافة');
        return '<div class="kv"><span class="k">' + esc(kind) + ' · ' + esc(p.name) + '</span><span class="v">' + (m.qty > 0 ? '+' : '') + fmtNum(m.qty) + '</span></div>';
      }).join('') : '<div class="kv"><span class="k">مفيش حركات لسه</span><span class="v">—</span></div>') +
    '</div>';
    return h;
  }

  function issueSection(u) {
    var openJobs = (state.jobs || []).filter(function (j) { return j.status !== 'done' && j.status !== 'cancelled'; });
    var h = '<div class="card">' +
      '<div class="field"><label for="iss-job">المهمة</label><select class="input" id="iss-job">' +
        openJobs.map(function (j) {
          var c = userById(j.clientId);
          return '<option value="' + esc(j.id) + '">' + esc(j.code) + ' — ' + esc((c ? c.name : 'عميل')) + ' — ' + esc(j.type || '') + '</option>';
        }).join('') + '</select></div>' +
      '<div class="field"><label for="iss-prod">الصنف</label><select class="input" id="iss-prod">' +
        products().map(function (p) {
          return '<option value="' + esc(p.id) + '">' + esc(p.name) + ' (' + fmtNum(p.stock) + ')</option>';
        }).join('') + '</select></div>' +
      '<div class="field"><label for="iss-qty">الكمية المستخدمة</label><input class="input" id="iss-qty" inputmode="numeric" value="1" dir="ltr"></div>' +
      '<div class="btn-row"><button class="btn" data-act="stock-issue">صرف من المخزون</button></div>' +
      '<div class="hint" style="margin-top:6px">الكمية بتتخصم من المخزون وبتتسجل على المهمة.</div>' +
    '</div>';
    if (!openJobs.length) h += emptyBox('wrench', 'مفيش مهام مفتوحة', 'لما تكون فيه مهمة شغالة تقدر تصرف لها قطع.');
    return h;
  }

  function stockHTML(u) {
    if (!u || (u.role !== 'admin' && u.role !== 'technician')) return emptyBox('lock', 'مش متاح', 'المخزون للإدارة والفنيين.');
    var low = lowList().length;
    var h = '<div class="page-head"><div><h1 class="page-title">المخزون</h1>' +
      '<div class="page-sub">الحد الأدنى، صرف قطع، وجرد بالباركود</div></div>' +
      (low ? '<span class="pill bad" style="margin-inline-start:auto">' + fmtNum(low) + ' تحت الحد</span>' : '') + '</div>';
    h += '<div class="seg" style="margin-bottom:14px">' +
      segBtn('list', 'الأصناف') + segBtn('scan', 'جرد بالباركود') + segBtn('issue', 'صرف لمهمة') + '</div>';
    if (sec === 'scan') return h + scanSection(u);
    if (sec === 'issue') return h + issueSection(u);
    return h + listSection(u);
  }

  /* ---------- actions ---------- */
  function num(v) { return Number(String(v || '').replace(/[^\d.\-]/g, '')) || 0; }

  function saveItem(el) {
    var id = el && el.dataset ? el.dataset.id : '';
    var p = prodById(id);
    if (!p) return;
    var minEl = document.getElementById('min-' + id);
    var costEl = document.getElementById('cost-' + id);
    var supEl = document.getElementById('sup-' + id);
    var barEl = document.getElementById('bar-' + id);
    p.minStock = Math.max(0, num(minEl && minEl.value));
    p.cost = Math.max(0, num(costEl && costEl.value));
    p.supplier = ((supEl && supEl.value) || '').trim();
    p.barcode = ((barEl && barEl.value) || '').trim();
    persistOrWarn();
    render();
    toast('اتحفظت بيانات الصنف', 'ok');
  }

  function addStock(el) {
    var id = el && el.dataset ? el.dataset.id : '';
    var p = prodById(id);
    if (!p) return;
    var raw = window.prompt('كام قطعة اتضافت للمخزون؟', '1');
    var qty = num(raw);
    if (!(qty > 0)) return;
    p.stock = Number(p.stock || 0) + qty;
    moves().push({ id: uid('mv'), productId: p.id, qty: qty, kind: 'in', at: Date.now(), by: me() ? me().id : null });
    persistOrWarn();
    render();
    toast('اتضاف ' + fmtNum(qty) + ' للمخزون', 'ok');
  }

  function scan() {
    var val = ((document.getElementById('scan-code') || {}).value || '').trim().toLowerCase();
    if (!val) { toast('اكتب أو امسح الباركود', 'err'); return; }
    var hit = products().filter(function (p) {
      return String(p.barcode || '').toLowerCase() === val || String(p.sku || '').toLowerCase() === val;
    })[0];
    if (!hit) {
      hit = products().filter(function (p) { return String(p.name).toLowerCase().indexOf(val) > -1; })[0];
    }
    if (!hit) { scanHit = null; render(); toast('مفيش صنف بالباركود ده', 'err'); return; }
    scanHit = hit;
    render();
  }

  function count(el) {
    var id = el && el.dataset ? el.dataset.id : '';
    var p = prodById(id);
    if (!p) return;
    var val = num((document.getElementById('count-val') || {}).value);
    if (val < 0) return;
    var diff = val - Number(p.stock || 0);
    p.stock = val;
    moves().push({ id: uid('mv'), productId: p.id, qty: diff, kind: 'count', at: Date.now(), by: me() ? me().id : null });
    persistOrWarn();
    scanHit = null;
    render();
    toast('اتجرد: ' + fmtNum(val) + (diff ? ' (' + (diff > 0 ? '+' : '') + fmtNum(diff) + ')' : ''), 'ok');
  }

  function issue() {
    var jobId = (document.getElementById('iss-job') || {}).value;
    var pid = (document.getElementById('iss-prod') || {}).value;
    var qty = num((document.getElementById('iss-qty') || {}).value);
    var j = jobById(jobId), p = prodById(pid);
    if (!j || !p) { toast('اختار مهمة وصنف', 'err'); return; }
    if (!(qty > 0)) { toast('اكتب كمية صحيحة', 'err'); return; }
    if (Number(p.stock || 0) < qty) { toast('المتاح من ' + p.name + ' هو ' + fmtNum(p.stock) + ' بس', 'err'); return; }
    p.stock = Number(p.stock || 0) - qty;
    moves().push({ id: uid('mv'), productId: p.id, qty: -qty, kind: 'job', jobId: j.id, at: Date.now(), by: me() ? me().id : null });
    j.parts = j.parts || [];
    j.parts.push({ pid: p.id, name: p.name, qty: qty, at: Date.now(), by: me() ? me().id : null });
    persistOrWarn();
    render();
    toast('اتصرف ' + fmtNum(qty) + ' ' + p.name + ' لمهمة ' + j.code, 'ok');
  }

  /* ---------- wire in ---------- */
  function install() {
    var origNext = window.nextCode;
    if (typeof origNext === 'function') {
      window.nextCode = function (kind) {
        if (kind === 'order') {
          var c = nextUniqueCode();
          if (c) return c;
        }
        return origNext.apply(this, arguments);
      };
    }

    actions['stock-tab'] = function (el) { sec = el.dataset.sec || 'list'; render(); };
    actions['stock-save-item'] = saveItem;
    actions['stock-add'] = addStock;
    actions['stock-scan'] = scan;
    actions['stock-count'] = count;
    actions['stock-issue'] = issue;

    var prevRender = window.render;
    window.render = function (opts) {
      if (ui.tab === 'stock') {
        var keep = ui.tab;
        ui.tab = 'home';
        prevRender.call(this, { animate: false });
        ui.tab = keep;
        var main = document.getElementById('main');
        if (main) main.innerHTML = stockHTML(me());
        return;
      }
      return prevRender.apply(this, arguments);
    };

    var prevMore = window.moreScreen;
    window.moreScreen = function (u) {
      var html = prevMore ? prevMore(u) : '';
      if (u && (u.role === 'admin' || u.role === 'technician')) {
        var low = lowList().length;
        var row = '<div class="sec-title">المخزون</div><div class="list">' +
          '<button class="row" data-act="tab" data-tab="stock"><div class="thumb warn">' + icon('box', 20) + '</div>' +
          '<div class="row-main"><div class="row-title">المخزون</div><div class="row-sub">الحد الأدنى، صرف قطع، جرد بالباركود</div></div>' +
          '<div class="row-end">' + (low ? '<span class="pill bad">' + nfmt(low) + '</span>' : '') + '<span class="chev">' + icon('chev', 16) + '</span></div></button></div>';
        html = html.replace('<div class="sec-title">أدوات</div>', row + '<div class="sec-title">أدوات</div>');
      }
      return html;
    };

    var startSeq = function () {
      reserveBlock();
      setTimeout(function () {
        reserveBlock();
        setTimeout(function () {
          if (fixOrderCodes()) toast('اتصلحت أرقام طلبات مكررة', 'ok');
        }, 1200);
      }, 1500);
    };
    setTimeout(startSeq, 2500);

    setTimeout(function () {
      var low = lowList().length;
      if (low && !window.__aquaStockAlerted) {
        window.__aquaStockAlerted = true;
        toast('في ' + low + ' صنف وصل للحد الأدنى — بص على المخزون', 'err');
      }
    }, 5000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  window.__aquaStock = {
    low: lowList,
    seq: function () { return seq; },
    fixCodes: fixOrderCodes
  };
})();
