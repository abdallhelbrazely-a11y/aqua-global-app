/* js/pro25.js - monthly profit vs last month, low stock with quick purchase order, whatsapp templates */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(Math.round(n || 0)); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function log(a, d) { try { if (window.aqLog) window.aqLog(a, d); } catch (x) {} }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function dshort(ts) { if (!ts) return ''; try { return new Date(ts).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit' }); } catch (x) { return ''; } }
  function ymd(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ico(n, s) { try { return icon(n, s || 20); } catch (x) { return ''; } }
  function waLink(phone, text) {
    var ph = digits(phone);
    if (!ph) return '';
    if (ph.indexOf('0') === 0) ph = '2' + ph;
    return 'https://wa.me/' + ph + '?text=' + encodeURIComponent(text);
  }

  /* ============ 4) monthly profit ============ */
  function monthRange(off) {
    var d = new Date();
    d.setDate(1); d.setHours(0, 0, 0, 0);
    d.setMonth(d.getMonth() + (off || 0));
    var s = d.getTime();
    var e2 = new Date(d.getTime());
    e2.setMonth(e2.getMonth() + 1);
    return { start: s, end: e2.getTime() - 1, label: d.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }), idx: d.getMonth() };
  }
  function monthNums(off) {
    var r = monthRange(off);
    var os = (state.orders || []).filter(function (o) { return o && (o.createdAt || 0) >= r.start && (o.createdAt || 0) <= r.end && o.status !== 'cancelled'; });
    var sales = os.reduce(function (s, o) { return s + (Number(o.total) || 0); }, 0);
    var ex = (state.expenses || []).filter(function (x) { return x && (x.at || 0) >= r.start && (x.at || 0) <= r.end; }).reduce(function (s, x) { return s + (Number(x.amount) || 0); }, 0);
    var canc = (state.orders || []).filter(function (o) { return o && (o.createdAt || 0) >= r.start && (o.createdAt || 0) <= r.end && o.status === 'cancelled'; });
    var jobsDone = (state.jobs || []).filter(function (j) { var at = j.doneAt || j.updatedAt || 0; return at >= r.start && at <= r.end && (j.status === 'done' || j.status === 'closed'); }).length;
    return {
      label: r.label, start: r.start, end: r.end, orders: os.length, sales: sales, exp: ex, profit: sales - ex,
      avg: os.length ? sales / os.length : 0, canc: canc.length,
      cancVal: canc.reduce(function (s, o) { return s + (Number(o.total) || 0); }, 0), jobsDone: jobsDone
    };
  }
  function pct(a, b) { if (!b) return a ? 100 : 0; return Math.round(((a - b) / b) * 100); }
  function deltaHTML(cur, prev, goodUp) {
    var p = pct(cur, prev);
    if (!prev && !cur) return '<span class="hint">—</span>';
    var up = p >= 0;
    var good = goodUp === false ? !up : up;
    var col = p === 0 ? 'var(--muted)' : (good ? '#0a7d8c' : '#b3261e');
    return '<span style="color:' + col + ';font-weight:800;font-size:12.5px">' + (up ? '▲' : '▼') + ' ' + Math.abs(p) + '%</span>';
  }
  function monthScreen() {
    var cur = monthNums(0), prev = monthNums(-1);
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>أرباح ' + e(cur.label) + '</h3>'
      + '<div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:6px">'
      + '<div><div class="hint">المبيعات</div><div style="font-size:20px;font-weight:900">' + money(cur.sales) + '</div><div>' + deltaHTML(cur.sales, prev.sales, true) + '</div></div>'
      + '<div><div class="hint">المصروفات</div><div style="font-size:20px;font-weight:900">' + money(cur.exp) + '</div><div>' + deltaHTML(cur.exp, prev.exp, false) + '</div></div>'
      + '<div><div class="hint">صافي الربح</div><div style="font-size:20px;font-weight:900">' + money(cur.profit) + '</div><div>' + deltaHTML(cur.profit, prev.profit, true) + '</div></div>'
      + '</div>'
      + '<div class="hint" style="margin-top:10px">الطلبات: ' + num(cur.orders) + ' · متوسط الطلب: ' + money(cur.avg) + ' · أوامر شغل خلصت: ' + num(cur.jobsDone) + '</div>'
      + '<div class="hint">أوردرات ملغية: ' + num(cur.canc) + ' (' + money(cur.cancVal) + ')</div>'
      + '</div>';
    h += '<div class="c2"><h3>الشهر اللي فات — ' + e(prev.label) + '</h3>'
      + '<div class="hint">مبيعات ' + money(prev.sales) + ' · مصروفات ' + money(prev.exp) + ' · صافي ' + money(prev.profit) + '</div>'
      + '<div class="hint">طلبات ' + num(prev.orders) + ' · متوسط الطلب ' + money(prev.avg) + ' · ملغي ' + num(prev.canc) + '</div>'
      + '<div class="hint" style="margin-top:6px">الفرق في الصافي: <b>' + (cur.profit - prev.profit >= 0 ? '+' : '') + money(Math.round(cur.profit - prev.profit)) + '</b></div>'
      + '</div>';
    var months = [];
    for (var i = 5; i >= 0; i--) months.push(monthNums(-i));
    var max = months.reduce(function (m, x) { return Math.max(m, x.profit, x.sales); }, 1);
    h += '<div class="c2"><h3>آخر ٦ شهور</h3>';
    months.forEach(function (m) {
      var wp = Math.round((Math.max(0, m.profit) / max) * 100);
      var ws = Math.round((Math.max(0, m.sales) / max) * 100);
      h += '<div style="margin-top:10px"><div class="hint">' + e(m.label) + ' — صافي ' + money(m.profit) + '</div>'
        + '<div style="height:7px;border-radius:6px;background:rgba(10,125,140,.12);margin-top:3px"><div style="height:7px;border-radius:6px;background:#0a7d8c;width:' + wp + '%"></div></div>'
        + '<div style="height:5px;border-radius:6px;background:rgba(140,150,165,.10);margin-top:3px"><div style="height:5px;border-radius:6px;background:rgba(140,150,165,.55);width:' + ws + '%"></div></div></div>';
    });
    h += '<div class="hint" style="margin-top:8px">الأخضر صافي الربح، الرمادي المبيعات.</div></div></div>';
    return h;
  }

  /* ============ 5) low stock + purchase order ============ */
  function stockCfg() {
    state.settings = state.settings || {};
    if (!state.settings.stockCfg) state.settings.stockCfg = { minDefault: 3, supplierName: '', supplierPhone: '', lastAlert: '' };
    var c = state.settings.stockCfg;
    if (!(Number(c.minDefault) > 0)) c.minDefault = 3;
    if (c.lastAlert === undefined) c.lastAlert = '';
    return c;
  }
  function minOf(p) {
    var c = stockCfg();
    var m = Number(p && p.minStock);
    if (!(m > 0)) m = Number(c.minDefault) || 3;
    return m;
  }
  function lowRows() {
    return (state.products || []).filter(function (p) { return p && Number(p.stock) <= minOf(p); }).map(function (p) {
      var m = minOf(p);
      return { p: p, min: m, qty: Math.max(1, m * 2 - Number(p.stock || 0)) };
    }).sort(function (a, b) { return Number(a.p.stock) - Number(b.p.stock); });
  }
  function purchases() {
    state.settings = state.settings || {};
    if (!Array.isArray(state.settings.purchases)) state.settings.purchases = [];
    return state.settings.purchases;
  }
  function poText(items, supplier) {
    var c = stockCfg();
    var lines = ['طلب شراء — ' + ((state.settings || {}).shopName || 'أكوا جلوبال'), 'التاريخ: ' + dshort(Date.now())];
    if (supplier) lines.push('المورد: ' + supplier);
    lines.push('');
    items.forEach(function (it, i) { lines.push((i + 1) + ') ' + it.name + ' — الكمية: ' + it.qty); });
    lines.push('');
    lines.push('محتاجين التوريد في أقرب وقت. شكراً.');
    if (c.supplierPhone) lines.push('للتواصل: ' + (state.settings.phone || ''));
    return lines.join('\n');
  }
  function lowScreen() {
    var c = stockCfg();
    var rows = lowRows();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>تنبيه المخزون</h3>'
      + '<div class="hint">الأصناف اللي وصلت للحد الأدنى أو أقل. حدد الكمية وابعت طلب شراء للمورد على واتساب.</div>'
      + '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><div><label class="hint">الحد الأدنى الافتراضي</label><br><input id="aq25-min" type="number" min="1" value="' + (Number(c.minDefault) || 3) + '" style="width:90px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div><label class="hint">اسم المورد</label><br><input id="aq25-sup" value="' + e(c.supplierName) + '" style="width:150px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div><label class="hint">تليفون المورد</label><br><input id="aq25-supph" value="' + e(c.supplierPhone) + '" inputmode="tel" style="width:150px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div></div>'
      + '<div style="margin-top:10px"><button class="b2" data-act="aq25-cfg-save">حفظ الإعدادات</button></div></div>';
    h += '<div class="c2"><h3>أصناف محتاجة طلب (' + rows.length + ')</h3>';
    if (!rows.length) h += '<div class="hint">المخزون كويس، مفيش صنف تحت الحد.</div>';
    else {
      h += '<div class="scroll"><table><tr><th>الصنف</th><th>المتاح</th><th>الحد</th><th>الكمية</th></tr>';
      rows.forEach(function (r) {
        h += '<tr><td>' + e(r.p.name) + '<div class="hint">' + money(r.p.price) + '</div></td>'
          + '<td>' + num(r.p.stock) + '</td><td>' + num(r.min) + '</td>'
          + '<td><input id="aq25-q-' + e(r.p.id) + '" type="number" min="1" value="' + r.qty + '" style="width:64px;padding:6px;border-radius:8px;border:1px solid rgba(0,0,0,.15)"></td></tr>';
      });
      h += '</table></div>';
      h += '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="b2" data-act="aq25-po-make">جهّز طلب الشراء</button>'
        + '<button class="b2 gh" data-act="aq25-po-copy">انسخ الطلب</button></div>';
      var link = waLink(c.supplierPhone, '');
      if (!c.supplierPhone) h += '<div class="hint" style="margin-top:6px">حط تليفون المورد فوق عشان زرار الواتساب يشتغل.</div>';
    }
    h += '</div>';
    var ps = purchases();
    h += '<div class="c2"><h3>طلبات الشراء</h3>';
    if (!ps.length) h += '<div class="hint">لسه مفيش طلبات شراء.</div>';
    else {
      ps.slice(0, 8).forEach(function (po) {
        h += '<div style="padding:7px 0;border-bottom:1px solid rgba(140,150,165,.14)"><div style="display:flex;justify-content:space-between;gap:8px">'
          + '<div><b>' + e(dshort(po.at)) + '</b> <span class="hint">' + e(po.supplier || 'من غير مورد') + '</span></div>'
          + '<div class="hint">' + (po.items || []).length + ' صنف</div></div>'
          + '<div class="hint">' + (po.items || []).map(function (it) { return e(it.name) + ' ×' + num(it.qty); }).join(' · ') + '</div></div>';
      });
    }
    h += '</div></div>';
    return h;
  }
  function collectPO() {
    var rows = lowRows();
    var items = [];
    rows.forEach(function (r) {
      var el = $('#aq25-q-' + r.p.id);
      var q = el ? Number(el.value) : r.qty;
      if (!(q > 0)) q = r.qty;
      items.push({ id: r.p.id, name: r.p.name, qty: q });
    });
    return items;
  }

  /* ============ 6) whatsapp templates ============ */
  function tplCfg() {
    state.settings = state.settings || {};
    if (!Array.isArray(state.settings.msgTemplates) || !state.settings.msgTemplates.length) {
      state.settings.msgTemplates = [
        { id: 'remind', name: 'تذكير موعد', text: 'أهلاً {الاسم}، فاكرينك بموعد صيانة الفلتر يوم {التاريخ}. تحب نأكد الموعد؟ — {المحل}' },
        { id: 'thanks', name: 'شكر بعد الخدمة', text: '{الاسم}، شكراً لثقتك في {المحل}. لو الخدمة عجبتك قيّمنا من التطبيق، ولو في أي حاجة مش عاجباك قولنا.' },
        { id: 'offer', name: 'عرض/خصم', text: '{الاسم}، عرض خاص ليك: خصم {الخصم}% على فلتر جديد أو صيانة لحد {التاريخ}. — {المحل}' }
      ];
    }
    if (!(Number(state.settings.offerPct) > 0)) state.settings.offerPct = 10;
    return state.settings.msgTemplates;
  }
  function clients() {
    return (state.users || []).filter(function (u) { return u && u.role === 'client'; });
  }
  function nextJobDate(uid) {
    var js = (state.jobs || []).filter(function (j) { return j && j.clientId === uid && j.status !== 'done' && j.status !== 'cancelled' && j.date; })
      .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    if (js.length) { try { return new Date(js[0].date).toLocaleDateString('ar-EG', { day: '2-digit', month: 'long' }); } catch (x) { return String(js[0].date); } }
    var d = new Date(Date.now() + 3 * 86400000);
    try { return d.toLocaleDateString('ar-EG', { day: '2-digit', month: 'long' }); } catch (x) { return ''; }
  }
  function fillTpl(text, u) {
    var name = u && u.name ? String(u.name).split(' ')[0] : 'عميل';
    return String(text || '')
      .replace(/\{الاسم\}/g, name)
      .replace(/\{المحل\}/g, (state.settings || {}).shopName || 'أكوا جلوبال')
      .replace(/\{التاريخ\}/g, nextJobDate(u ? u.id : ''))
      .replace(/\{الخصم\}/g, String(Number((state.settings || {}).offerPct) || 10));
  }
  function tplScreen() {
    var ts = tplCfg();
    var cs = clients();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>قوالب واتساب</h3><div class="hint">عدّل نص القالب، اختار العميل، وابعت على واتساب. المتغيرات: {الاسم} {المحل} {التاريخ} {الخصم}.</div>'
      + '<div style="margin-top:8px"><label class="hint">نسبة الخصم في قالب العرض (%)</label><br><input id="aq25-offer" type="number" min="1" value="' + (Number((state.settings || {}).offerPct) || 10) + '" style="width:90px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div></div>';
    ts.forEach(function (t) {
      var opts = cs.map(function (c) { return '<option value="' + e(c.id) + '">' + e(c.name) + (c.phone ? ' — ' + e(c.phone) : '') + '</option>'; }).join('');
      h += '<div class="c2"><h3>' + e(t.name) + '</h3>'
        + '<textarea id="aq25-t-' + e(t.id) + '" style="width:100%;min-height:90px;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15);font-family:inherit;font-size:13px">' + e(t.text) + '</textarea>'
        + '<div style="margin-top:8px"><select id="aq25-c-' + e(t.id) + '" style="padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15);max-width:100%">' + (opts || '<option value="">مفيش عملاء</option>') + '</select></div>'
        + '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button class="b2 sm" data-act="aq25-t-save" data-t="' + e(t.id) + '">حفظ</button>'
        + '<button class="b2 sm gh" data-act="aq25-t-copy" data-t="' + e(t.id) + '">انسخ</button>'
        + '<a class="b2 sm" style="display:inline-block;text-decoration:none" data-act="aq25-t-send" data-t="' + e(t.id) + '" href="#">ابعت واتساب</a></div>'
        + '<div class="hint" id="aq25-p-' + e(t.id) + '" style="margin-top:6px"></div></div>';
    });
    return h + '</div>';
  }
  function previewTpl(tid) {
    var box = $('#aq25-t-' + tid);
    var sel = $('#aq25-c-' + tid);
    var u = sel && sel.value ? userById(sel.value) : null;
    var txt = fillTpl(box ? box.value : '', u);
    var p = $('#aq25-p-' + tid);
    if (p) p.textContent = txt;
    return { txt: txt, u: u };
  }

  /* ============ hook + nav ============ */
  function moreRows() {
    return '<div class="list" style="margin-top:10px">'
      + '<button class="row" data-act="tab" data-tab="monthrep"><div class="thumb ok">' + ico('chart', 20) + '</div><div class="row-main"><div class="row-title">تقرير الشهر</div><div class="row-sub">أرباح الشهر ده مقارنة باللي فات</div></div><span class="chev">' + ico('chev', 16) + '</span></button>'
      + '<button class="row" data-act="tab" data-tab="lowstock"><div class="thumb warn">' + ico('alert', 20) + '</div><div class="row-main"><div class="row-title">المخزون الناقص</div><div class="row-sub">تنبيه وطلب شراء سريع للمورد</div></div><span class="chev">' + ico('chev', 16) + '</span></button>'
      + '<button class="row" data-act="tab" data-tab="templates"><div class="thumb">' + ico('chat', 20) + '</div><div class="row-main"><div class="row-title">قوالب واتساب</div><div class="row-sub">تذكير موعد، شكر، عرض — بزرار إرسال</div></div><span class="chev">' + ico('chev', 16) + '</span></button>'
      + '</div>';
  }
  function stockAlertCard() {
    var n = lowRows().length;
    if (!n) return '';
    return '<div class="card" style="margin-bottom:12px;border-color:var(--warn-soft)">'
      + '<div style="display:flex;gap:10px;align-items:center"><div class="thumb warn">' + ico('alert', 20) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800;font-size:14px">' + n + ' صنف مخزونهم قليل</div><div class="hint">اطلب من المورد بضغطة</div></div></div>'
      + '<button class="btn soft block" style="margin-top:10px" data-act="tab" data-tab="lowstock">افتح المخزون الناقص</button></div>';
  }
  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro25) return;
    var prev = window.screen;
    var w = function (u) {
      try {
        if (ui.tab === 'monthrep') return monthScreen();
        if (ui.tab === 'lowstock') return lowScreen();
        if (ui.tab === 'templates') return tplScreen();
      } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') h = h + moreRows();
        if (u && u.role !== 'client' && ui.tab === 'home') h = stockAlertCard() + h;
      } catch (x) {}
      return h;
    };
    w.__pro25 = true;
    window.screen = w;
  }
  hook();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('aq25') !== 0) return;

    if (act === 'aq25-cfg-save') {
      ev.preventDefault();
      var c = stockCfg();
      c.minDefault = Math.max(1, Number((($('#aq25-min') || {}).value) || 1) || 1);
      c.supplierName = String((($('#aq25-sup') || {}).value) || '').trim();
      c.supplierPhone = String((($('#aq25-supph') || {}).value) || '').trim();
      save(); ok('اتحفظت إعدادات المخزون'); render(); return;
    }
    if (act === 'aq25-po-make') {
      ev.preventDefault();
      var items = collectPO();
      if (!items.length) { bad('مفيش أصناف محتاجة طلب'); return; }
      var c2 = stockCfg();
      var ps = purchases();
      ps.unshift({ id: 'po' + Date.now(), at: Date.now(), supplier: c2.supplierName || '', items: items, status: c2.supplierPhone ? 'sent' : 'draft' });
      state.settings.purchases = ps.slice(0, 20);
      save(); log('طلب شراء', items.length + ' صنف');
      var txt = poText(items, c2.supplierName || '');
      var link = waLink(c2.supplierPhone, txt);
      if (link) { try { window.open(link, '_blank'); } catch (x) {} ok('اتجهز طلب الشراء واتفتح واتساب'); }
      else ok('اتسجل طلب الشراء — حط تليفون المورد عشان تبعته');
      render(); return;
    }
    if (act === 'aq25-po-copy') {
      ev.preventDefault();
      var items2 = collectPO();
      if (!items2.length) { bad('مفيش أصناف محتاجة طلب'); return; }
      try { navigator.clipboard.writeText(poText(items2, stockCfg().supplierName || '')); ok('اتنسخ طلب الشراء'); } catch (x) { bad('مش قادر أنسخ'); }
      return;
    }
    if (act === 'aq25-t-save') {
      ev.preventDefault();
      var tid = t.getAttribute('data-t');
      var box = $('#aq25-t-' + tid);
      var tpl = tplCfg().filter(function (x) { return x.id === tid; })[0];
      if (!tpl || !box) return;
      tpl.text = box.value;
      var op = $('#aq25-offer'); if (op) state.settings.offerPct = Math.max(1, Number(op.value) || 10);
      save(); ok('اتحفظ القالب'); render(); return;
    }
    if (act === 'aq25-t-copy') {
      ev.preventDefault();
      var tid2 = t.getAttribute('data-t');
      var pv = previewTpl(tid2);
      try { navigator.clipboard.writeText(pv.txt); ok('اتنسخ النص'); } catch (x) { bad('مش قادر أنسخ'); }
      return;
    }
    if (act === 'aq25-t-send') {
      ev.preventDefault();
      var tid3 = t.getAttribute('data-t');
      var pv2 = previewTpl(tid3);
      if (!pv2.u) { bad('اختار عميل الأول'); return; }
      var link2 = waLink(pv2.u.phone, pv2.txt);
      if (!link2) { bad('العميل مش مسجل رقم تليفون'); return; }
      try { window.open(link2, '_blank'); } catch (x) { location.href = link2; }
      return;
    }
  }, false);

  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (!el || !el.id || el.id.indexOf('aq25-c-') !== 0) return;
    try { previewTpl(el.id.slice('aq25-c-'.length)); } catch (x) {}
  }, false);

  /* low stock alert once a day for admins */
  var tickAt = 0;
  function tick() {
    try {
      var c = stockCfg();
      var n = lowRows().length;
      if (!n) return;
      if (c.lastAlert === ymd(Date.now())) return;
      c.lastAlert = ymd(Date.now()); save();
      try { admins().forEach(function (a) { notify(a.id, 'stock', 'مخزون قليل (' + n + ' صنف)', 'أصناف وصلت للحد الأدنى — اطلب من المورد', { tab: 'lowstock' }); }); } catch (x) {}
    } catch (x) {}
  }
  setTimeout(tick, 6000);

  window.aquaPro25 = { monthNums: monthNums, lowRows: lowRows, stockCfg: stockCfg, purchases: purchases, tplCfg: tplCfg, fillTpl: fillTpl, poText: poText };
})();
