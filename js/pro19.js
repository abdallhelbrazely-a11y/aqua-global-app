/* js/pro19.js - phone notifications, monthly PDF report, supplier price comparison */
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
  function userOf(id) { try { return userById(id); } catch (x) { return (state.users || []).filter(function (u) { return u.id === id; })[0]; } }
  function log(a, d) { try { if (window.aqLog) window.aqLog(a, d); } catch (x) {} }
  function ym(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function fmtDay(ts) { try { return new Date(ts).toLocaleDateString('ar-EG'); } catch (x) { return ''; } }
  function prodOf(id) { return (state.products || []).filter(function (p) { return p.id === id; })[0]; }
  function supOf(id) { return (state.suppliers || []).filter(function (s) { return s.id === id; })[0]; }

  /* ---------- phone notifications ---------- */
  function nCfg() {
    state.settings = state.settings || {};
    if (!state.settings.push) state.settings.push = { active: false, orders: true, jobs: true, stock: true };
    return state.settings.push;
  }
  function seenKey() { return 'aqua-seen-' + ((me() || {}).id || 'anon'); }
  function seen() { try { return JSON.parse(localStorage.getItem(seenKey()) || '{}'); } catch (x) { return {}; } }
  function setSeen(o) { try { localStorage.setItem(seenKey(), JSON.stringify(o)); } catch (x) {} }
  function notifyPhone(title, body) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) { try { reg.showNotification(title, { body: body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', dir: 'rtl', lang: 'ar' }); } catch (x) {} });
        return;
      }
      new Notification(title, { body: body, dir: 'rtl', lang: 'ar' });
    } catch (x) {}
  }
  function checkNew() {
    var c = nCfg();
    if (!c.active) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var s = seen();
    var os = state.orders || [];
    var js = state.jobs || [];
    var changed = false;
    if (c.orders) {
      os.slice(0, 5).forEach(function (o) {
        if (!s['o' + o.id]) { s['o' + o.id] = 1; changed = true; if (s.__init) notifyPhone('طلب جديد #' + (o.code || ''), (userOf(o.clientId) || {}).name + ' — ' + Math.round(o.total || 0) + ' ' + cur()); }
      });
    }
    if (c.jobs) {
      js.slice(0, 5).forEach(function (j) {
        if (!s['j' + j.id]) { s['j' + j.id] = 1; changed = true; if (s.__init) notifyPhone('مهمة جديدة', (j.type || '') + ' — ' + (j.date || '')); }
      });
    }
    if (c.stock) {
      var low = Number((state.settings.pro || {}).lowStockDefault || 3);
      (state.products || []).forEach(function (p) {
        var k = 'p' + p.id;
        var isLow = Number(p.stock || 0) <= low;
        if (isLow && !s[k]) { s[k] = 1; changed = true; if (s.__init) notifyPhone('مخزون خلص', p.name + ' — فاضل ' + num(p.stock)); }
        if (!isLow && s[k]) { delete s[k]; changed = true; }
      });
    }
    if (!s.__init) { s.__init = 1; changed = true; }
    if (changed) setSeen(s);
  }
  function pushScreen() {
    var c = nCfg();
    var perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    var h = '<div class="page-head"><div><h1 class="page-title">إشعارات التليفون</h1><div class="page-sub">طلب جديد، مهمة جديدة، ومخزون خلص</div></div></div>';
    h += '<div class="card"><div class="kv"><span class="k">حالة إذن الإشعارات</span><span class="v">' + e(perm === 'granted' ? 'مسموح' : (perm === 'denied' ? 'مرفوض من المتصفح' : (perm === 'unsupported' ? 'المتصفح مايدعمهاش' : 'لسه مطلوب'))) + '</span></div>';
    if (perm !== 'granted' && perm !== 'unsupported') h += '<button class="btn btn-primary btn-block" style="margin-top:10px" data-act="aq-push-ask">اسمح بالإشعارات</button>';
    h += '<div class="hint" style="margin-top:8px">الإشعار بيظهر على تليفونه لما التطبيق مفتوح أو في الخلفية. لو التطبيق مقفول خالص، وصول الإشعار محتاج خدمة مدفوعة (Firebase Blaze أو خدمة إشعارات)، وده قراره لو حب يدفع.</div></div>';
    h += '<div class="sec-title">الإعدادات</div><div class="card"><form data-form="aq-push">';
    h += '<div class="field"><label for="aq-pu-a">تشغيل الإشعارات</label><select class="select" id="aq-pu-a" name="active"><option value="0"' + (!c.active ? ' selected' : '') + '>متوقفة</option><option value="1"' + (c.active ? ' selected' : '') + '>شغالة</option></select></div>';
    h += '<div class="field"><label for="aq-pu-o">طلب جديد</label><select class="select" id="aq-pu-o" name="orders"><option value="1"' + (c.orders ? ' selected' : '') + '>يبعت</option><option value="0"' + (!c.orders ? ' selected' : '') + '>مايبعتش</option></select></div>';
    h += '<div class="field"><label for="aq-pu-j">مهمة جديدة</label><select class="select" id="aq-pu-j" name="jobs"><option value="1"' + (c.jobs ? ' selected' : '') + '>يبعت</option><option value="0"' + (!c.jobs ? ' selected' : '') + '>مايبعتش</option></select></div>';
    h += '<div class="field"><label for="aq-pu-s">مخزون خلص</label><select class="select" id="aq-pu-s" name="stock"><option value="1"' + (c.stock ? ' selected' : '') + '>يبعت</option><option value="0"' + (!c.stock ? ' selected' : '') + '>مايبعتش</option></select></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ</button></form>';
    h += '<button class="btn btn-block" style="margin-top:10px" data-act="aq-push-test">جرّب إشعار دلوقتي</button></div>';
    return h;
  }

  /* ---------- monthly report ---------- */
  function monthSums(m) {
    var os = (state.orders || []).filter(function (o) { return o.createdAt && ym(o.createdAt) === m; });
    var ex = (state.expenses || []).filter(function (x) { return x.at && ym(x.at) === m; });
    var gross = os.reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
    var exp = ex.reduce(function (a, x) { return a + Number(x.amount || 0); }, 0);
    var rate = Number((state.settings || {}).taxRate || 0);
    var net = rate > 0 ? gross / (1 + rate / 100) : gross;
    var byU = {}, byP = {};
    os.forEach(function (o) {
      byU[o.clientId] = (byU[o.clientId] || 0) + Number(o.total || 0);
      (o.items || []).forEach(function (it) { byP[it.name || it.pid] = (byP[it.name || it.pid] || 0) + Number(it.price || 0) * Number(it.qty || 0); });
    });
    var topU = Object.keys(byU).map(function (k) { return { name: (userOf(k) || {}).name || 'عميل', v: byU[k] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    var topP = Object.keys(byP).map(function (k) { return { name: k, v: byP[k] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    return { n: os.length, gross: gross, net: net, tax: gross - net, exp: exp, profit: net - exp, topU: topU, topP: topP };
  }
  function repScreen() {
    var m = ui.repMonth || ym(Date.now());
    var s = monthSums(m);
    var shop = (state.settings && state.settings.shopName) || 'أكوا جلوبال';
    var h = '<div class="page-head"><div><h1 class="page-title">تقرير الأداء الشهري</h1><div class="page-sub">جاهز للطباعة أو الإرسال PDF</div></div></div>';
    h += '<div class="seg" style="margin-bottom:12px"><button data-act="aq-rep-m" data-d="-1">‹ السابق</button><button aria-pressed="true">' + e(m) + '</button><button data-act="aq-rep-m" data-d="1">التالي ›</button></div>';
    h += '<div class="card"><div id="aq-rep-body">';
    h += '<div style="text-align:center;font-weight:800;font-size:18px;margin-bottom:6px">' + e(shop) + '</div>';
    h += '<div style="text-align:center;font-weight:700;margin-bottom:10px">تقرير أداء شهر ' + e(m) + '</div>';
    h += '<div class="kv"><span class="k">عدد الطلبات</span><span class="v">' + num(s.n) + '</span></div>';
    h += '<div class="kv"><span class="k">المبيعات</span><span class="v">' + e(money(Math.round(s.gross))) + '</span></div>';
    h += '<div class="kv"><span class="k">الضريبة</span><span class="v">' + e(money(Math.round(s.tax))) + '</span></div>';
    h += '<div class="kv"><span class="k">المصروفات</span><span class="v">' + e(money(Math.round(s.exp))) + '</span></div>';
    h += '<div class="kv"><span class="k">صافي الربح</span><span class="v">' + e(money(Math.round(s.profit))) + '</span></div>';
    h += '<div class="sec-title">أفضل العملاء</div>';
    h += s.topU.length ? s.topU.map(function (x) { return '<div class="kv"><span class="k">' + e(x.name) + '</span><span class="v">' + e(money(Math.round(x.v))) + '</span></div>'; }).join('') : '<div class="hint">مفيش</div>';
    h += '<div class="sec-title">أفضل المنتجات</div>';
    h += s.topP.length ? s.topP.map(function (x) { return '<div class="kv"><span class="k">' + e(x.name) + '</span><span class="v">' + e(money(Math.round(x.v))) + '</span></div>'; }).join('') : '<div class="hint">مفيش</div>';
    h += '</div>';
    h += '<button class="btn btn-primary btn-block" style="margin-top:12px" data-act="aq-rep-print">طباعة / حفظ PDF</button>';
    h += '<button class="btn btn-block" style="margin-top:8px" data-act="aq-rep-copy">نسخ نص التقرير</button></div>';
    return h;
  }

  /* ---------- supplier price comparison ---------- */
  function supCompare() {
    var ps = state.purchases || [];
    var out = {};
    ps.forEach(function (p) {
      (p.items || []).forEach(function (it) {
        var k = it.pid;
        out[k] = out[k] || {};
        var sid = p.supplierId;
        var rec = out[k][sid];
        var at = Number(p.at || 0);
        if (!rec) out[k][sid] = { last: Number(it.cost || 0), prev: null, at: at };
        else if (at > rec.at) { rec.prev = rec.last; rec.last = Number(it.cost || 0); rec.at = at; }
      });
    });
    return out;
  }
  function supScreen() {
    var cmp = supCompare();
    var keys = Object.keys(cmp);
    var h = '<div class="page-head"><div><h1 class="page-title">مقارنة أسعار الموردين</h1><div class="page-sub">الأرخص لكل صنف وتنبيه لو السعر اتغير</div></div></div>';
    if (!keys.length) return h + '<div class="empty"><h4>مفيش أوامر شراء لسه</h4><p>سجّل أمر شراء من شاشة أوامر الشراء عشان تبدأ المقارنة.</p></div>';
    h += '<div class="list">' + keys.map(function (pid) {
      var p = prodOf(pid) || { name: 'صنف' };
      var rows = Object.keys(cmp[pid]).map(function (sid) {
        var r = cmp[pid][sid];
        var s = supOf(sid) || {};
        var change = r.prev != null && r.prev !== r.last ? (r.last > r.prev ? 'غلى' : 'رخّص') : '';
        return { name: s.name || 'مورد', cost: r.last, change: change };
      }).sort(function (a, b) { return a.cost - b.cost; });
      var cheapest = rows[0];
      return '<div class="card"><div class="sec-title" style="margin-top:0">' + e(p.name) + '</div>' +
        rows.map(function (r, i) {
          return '<div class="kv"><span class="k">' + e(r.name) + (i === 0 ? ' <span class="pill ok">الأرخص</span>' : '') + (r.change ? ' <span class="pill">' + e(r.change) + '</span>' : '') + '</span><span class="v">' + e(money(r.cost)) + '</span></div>';
        }).join('') +
        (cheapest ? '<div class="hint" style="margin-top:8px">أرخص مورد: ' + e(cheapest.name) + ' بـ ' + e(money(cheapest.cost)) + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    return h;
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-pro19-more')) return;
    var host = document.getElementById('aq-pro18-more') || document.getElementById('aq-pro17-more') || document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro19-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go19" data-tab="push"><div class="row-main"><div class="row-title">إشعارات التليفون</div><div class="row-sub">طلب أو مهمة جديدة ومخزون خلص</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go19" data-tab="monthreport"><div class="row-main"><div class="row-title">تقرير الأداء الشهري</div><div class="row-sub">جاهز PDF للإرسال</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go19" data-tab="supcompare"><div class="row-main"><div class="row-title">مقارنة أسعار الموردين</div><div class="row-sub">الأرخص لكل صنف وتنبيه التغيير</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute || f.getAttribute('data-form') !== 'aq-push') return;
    ev.preventDefault(); ev.stopPropagation();
    var c = nCfg();
    c.active = (f.querySelector('[name="active"]') || {}).value === '1';
    c.orders = (f.querySelector('[name="orders"]') || {}).value === '1';
    c.jobs = (f.querySelector('[name="jobs"]') || {}).value === '1';
    c.stock = (f.querySelector('[name="stock"]') || {}).value === '1';
    save(); ok('اتحفظت الإعدادات');
    try { render(); } catch (x) {}
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go19') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
    if (act === 'aq-push-ask') {
      ev.preventDefault(); ev.stopPropagation();
      try {
        Notification.requestPermission().then(function (p) {
          if (p === 'granted') { var c = nCfg(); c.active = true; save(); ok('اتفتحت الإشعارات'); }
          else bad('الإشعارات مرفوضة من المتصفح');
          try { render(); } catch (x) {}
        });
      } catch (x) { bad('المتصفح مايدعمش الإشعارات'); }
      return;
    }
    if (act === 'aq-push-test') {
      ev.preventDefault(); ev.stopPropagation();
      notifyPhone('أكوا جلوبال', 'ده إشعار تجريبي — الإشعارات شغالة تمام.');
      ok('اتبعت إشعار تجريبي');
      return;
    }
    if (act === 'aq-rep-m') {
      ev.preventDefault(); ev.stopPropagation();
      var d = Number(t.getAttribute('data-d') || 0);
      var p = (ui.repMonth || ym(Date.now())).split('-');
      var dt = new Date(Number(p[0]), Number(p[1]) - 1 + d, 1);
      ui.repMonth = ym(dt.getTime());
      render(); return;
    }
    if (act === 'aq-rep-print') {
      ev.preventDefault(); ev.stopPropagation();
      var st = document.createElement('style');
      st.id = 'aq-rep-print-style';
      st.textContent = '@media print{body *{visibility:hidden!important}#aq-rep-body,#aq-rep-body *{visibility:visible!important}#aq-rep-body{position:absolute;top:0;left:0;width:100%}}';
      document.head.appendChild(st);
      try { window.print(); log('طباعة تقرير شهري', ui.repMonth || ''); save(); } catch (x) { bad('الطباعة مش متاحة'); }
      setTimeout(function () { var s2 = document.getElementById('aq-rep-print-style'); if (s2) s2.remove(); }, 1500);
      return;
    }
    if (act === 'aq-rep-copy') {
      ev.preventDefault(); ev.stopPropagation();
      var m2 = ui.repMonth || ym(Date.now());
      var s3 = monthSums(m2);
      var txt = 'تقرير شهر ' + m2 + '\nعدد الطلبات: ' + s3.n + '\nالمبيعات: ' + Math.round(s3.gross) + '\nالضريبة: ' + Math.round(s3.tax) + '\nالمصروفات: ' + Math.round(s3.exp) + '\nصافي الربح: ' + Math.round(s3.profit);
      try { navigator.clipboard.writeText(txt); ok('اتنسخ التقرير'); } catch (x) { bad('مش قادر أنسخ'); }
      return;
    }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro19) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'push') return pushScreen();
        if (ui.tab === 'monthreport') return repScreen();
        if (ui.tab === 'supcompare') return supScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro19 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectMore(); } catch (x) {} try { checkNew(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 3000);
  setTimeout(tick, 1500);
  window.aquaPro19 = { nCfg: nCfg, notifyPhone: notifyPhone, monthSums: monthSums, supCompare: supCompare };
})();
