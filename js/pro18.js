/* js/pro18.js - team chat, internal order/job comments, maintenance reminders, credit limits */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function userOf(id) { try { return userById(id); } catch (x) { return (state.users || []).filter(function (u) { return u.id === id; })[0]; } }
  function staff() { return (state.users || []).filter(function (u) { return u && u.role !== 'client'; }); }
  function waLink(phone, text) { var p = String(phone || '').replace(/\D/g, ''); if (p.charAt(0) === '0') p = '2' + p; return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || ''); }
  function fmtDate(ts) { try { return new Date(ts).toLocaleString('ar-EG'); } catch (x) { return ''; } }
  function fmtDay(ts) { try { return new Date(ts).toLocaleDateString('ar-EG'); } catch (x) { return ''; } }
  function log(a, d) { try { if (window.aqLog) window.aqLog(a, d); } catch (x) {} }
  function uid5(p) { return p + Math.random().toString(36).slice(2, 8); }
  function chat() { if (!Array.isArray(state.chat)) state.chat = []; return state.chat; }
  function isStaff() { var u = null; try { u = me(); } catch (x) {} return !!(u && u.role !== 'client'); }

  /* ---------- team chat ---------- */
  function chatScreen() {
    var list = chat().slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
    var h = '<div class="page-head"><div><h1 class="page-title">شات الفريق</h1><div class="page-sub">كلام داخلي بين الفريق بس</div></div></div>';
    h += '<div class="card"><div class="hint">الشات ده للفريق فقط، العميل مايشوفهوش. تقدر تربط أي رسالة بطلب أو مهمة من جوه الطلب نفسه.</div></div>';
    h += '<div class="list" style="margin-top:10px">';
    if (!list.length) h += '<div class="empty"><h4>مفيش رسايل</h4><p>ابدأ الكلام من الفورم تحت.</p></div>';
    else h += list.slice(-60).map(function (m) {
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(m.text) + '</div><div class="row-sub">' + e(m.byName || '') + ' · ' + e(fmtDate(m.at)) + (m.ref ? ' · ' + e(m.ref) : '') + '</div></div></div>';
    }).join('');
    h += '</div>';
    h += '<div class="card" style="margin-top:10px"><form data-form="aq-chat"><div class="field"><label for="aq-ch-t">رسالة للفريق</label><textarea class="input" id="aq-ch-t" name="text" rows="2" placeholder="اكتب رسالة..."></textarea></div><button class="btn btn-primary btn-block" type="submit">إرسال</button></form></div>';
    return h;
  }
  function commentsOf(kind, id) { return chat().filter(function (m) { return m.kind === kind && m.targetId === id; }); }
  function commentCard(kind, obj) {
    var list = commentsOf(kind, obj.id);
    var h = '<div class="sec-title" style="margin-top:0">تعليقات الفريق</div>';
    if (!list.length) h += '<div class="hint">مفيش تعليقات. الكلام هنا للفريق بس، العميل مايشوفهوش.</div>';
    else h += list.slice(-8).map(function (m) {
      return '<div class="kv" style="align-items:flex-start"><span class="k" style="flex:1">' + e(m.text) + '<div class="hint">' + e(m.byName || '') + ' · ' + e(fmtDay(m.at)) + '</div></span></div>';
    }).join('');
    h += '<form data-form="aq-comment" style="margin-top:10px"><input type="hidden" name="kind" value="' + e(kind) + '"><input type="hidden" name="targetId" value="' + e(obj.id) + '">' +
      '<div class="field"><label for="aq-cm-' + e(obj.id) + '">تعليق داخلي</label><input class="input" id="aq-cm-' + e(obj.id) + '" name="text" placeholder="اكتب تعليق للفريق"></div>' +
      '<button class="btn btn-block" type="submit">إضافة تعليق</button></form>';
    return h;
  }
  function injectComments() {
    if (!isStaff()) return;
    var sh = $('.sheet');
    if (!sh || sh.querySelector('.aq-comments')) return;
    var title = $('#sheet-title');
    if (!title) return;
    var isOrder = title.textContent.indexOf('الطلب') > -1;
    var isJob = title.textContent.indexOf('المهمة') > -1 || title.textContent.indexOf('الزيارة') > -1;
    if (!isOrder && !isJob) return;
    var id = null;
    var b = sh.querySelector('[data-act="order-next"]') || sh.querySelector('[data-act="invoice-print"]');
    if (b) id = b.getAttribute('data-id');
    if (!id) { var jb = sh.querySelector('[data-act="job-close"], [data-act="open-job"]'); if (jb) id = jb.getAttribute('data-id'); }
    if (!id) return;
    var box = document.createElement('div');
    box.className = 'card aq-comments';
    box.style.marginTop = '12px';
    box.innerHTML = commentCard(isOrder ? 'order' : 'job', { id: id });
    sh.appendChild(box);
  }

  /* ---------- maintenance reminders ---------- */
  function mtCfg() { state.settings = state.settings || {}; state.settings.pro = state.settings.pro || {}; if (state.settings.pro.maintenanceMonths == null) state.settings.pro.maintenanceMonths = 6; if (state.settings.pro.maintenanceRemindDays == null) state.settings.pro.maintenanceRemindDays = 14; return state.settings.pro; }
  function nextService(customerId) {
    var c = mtCfg();
    var js = (state.jobs || []).filter(function (j) { return j.clientId === customerId && j.status === 'done'; }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    if (!js.length) return null;
    var last = js[0];
    var base = new Date((last.date || '') + 'T00:00:00').getTime();
    if (!isFinite(base)) base = Number(last.createdAt || Date.now());
    var next = new Date(base); next.setMonth(next.getMonth() + Number(c.maintenanceMonths || 6));
    return { last: last, next: next.getTime(), days: Math.ceil((next.getTime() - Date.now()) / 86400000) };
  }
  function mtScreen() {
    var c = mtCfg();
    var rows = (state.users || []).filter(function (u) { return u.role === 'client'; }).map(function (u) { return { u: u, s: nextService(u.id) }; }).filter(function (x) { return x.s; });
    rows.sort(function (a, b) { return a.s.days - b.s.days; });
    var due = rows.filter(function (x) { return x.s.days <= Number(c.maintenanceRemindDays || 14); });
    var h = '<div class="page-head"><div><h1 class="page-title">الصيانة الدورية</h1><div class="page-sub">مواعيد الصيانة الجاية لكل عميل</div></div></div>';
    h += '<div class="card"><div class="stats"><div class="stat"><div class="k">مستحقة قريب</div><div class="v">' + num(due.length) + '</div></div><div class="stat"><div class="k">عملاء عندهم صيانة</div><div class="v">' + num(rows.length) + '</div></div></div>' +
      '<div class="hint" style="margin-top:8px">الميعاد بيتحسب من آخر صيانة مكتملة + كل ' + e(num(c.maintenanceMonths)) + ' شهر، والتنبيه قبل ' + e(num(c.maintenanceRemindDays)) + ' يوم.</div></div>';
    h += '<div class="sec-title">المواعيد</div>';
    if (!rows.length) h += '<div class="empty"><h4>مفيش صيانات مكتملة لسه</h4><p>أول ما تقفل مهمة صيانة، الميعاد الجاي هيظهر هنا.</p></div>';
    else h += '<div class="list">' + rows.map(function (x) {
      var txt = 'أهلاً ' + (x.u.name || '') + '، ميعاد الصيانة الدورية لجهازك قرّب (' + fmtDay(x.s.next) + '). تحب نحجزلك زيارة؟ أكوا جلوبال';
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(x.u.name) + '</div><div class="row-sub">آخر صيانة ' + e(x.s.last.date || fmtDay(x.s.last.createdAt)) + ' · الجاية ' + e(fmtDay(x.s.next)) + ' · ' + (x.s.days >= 0 ? 'باقي ' + num(x.s.days) + ' يوم' : 'متأخرة ' + num(-x.s.days) + ' يوم') + '</div></div><div class="row-end"><a class="btn xs" style="text-decoration:none" target="_blank" href="' + e(waLink(x.u.phone, txt)) + '">تذكير</a></div></div>';
    }).join('') + '</div>';
    var f = mtCfg();
    h += '<div class="sec-title">الإعدادات</div><div class="card"><form data-form="aq-mt">' +
      '<div class="field"><label for="aq-mt-m">كل كام شهر صيانة</label><input class="input" id="aq-mt-m" name="months" inputmode="numeric" value="' + e(f.maintenanceMonths) + '"></div>' +
      '<div class="field"><label for="aq-mt-d">التنبيه قبل كام يوم</label><input class="input" id="aq-mt-d" name="days" inputmode="numeric" value="' + e(f.maintenanceRemindDays) + '"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">حفظ</button></form></div>';
    return h;
  }

  /* ---------- credit limits ---------- */
  function creditCfg() { state.settings = state.settings || {}; state.settings.pro = state.settings.pro || {}; if (state.settings.pro.defaultCreditLimit == null) state.settings.pro.defaultCreditLimit = 5000; if (state.settings.pro.creditWarnPct == null) state.settings.pro.creditWarnPct = 80; return state.settings.pro; }
  function unpaidOf(uid) { return (state.orders || []).filter(function (o) { return o.clientId === uid && !o.paidAt && o.status !== 'canceled'; }).reduce(function (a, o) { return a + Number(o.total || 0); }, 0); }
  function limitOf(uid) { var u = userOf(uid) || {}; var v = u.creditLimit != null ? Number(u.creditLimit) : Number(creditCfg().defaultCreditLimit || 0); return v; }
  function creditInfo(uid) {
    var lim = limitOf(uid), used = unpaidOf(uid);
    var pct = lim > 0 ? Math.round((used / lim) * 100) : 0;
    return { limit: lim, used: used, left: Math.max(0, lim - used), pct: pct, over: lim > 0 && used >= lim, warn: lim > 0 && pct >= Number(creditCfg().creditWarnPct || 80) };
  }
  window.aqCreditCheck = function (uid, addAmount) {
    var c = creditInfo(uid);
    if (c.limit <= 0) return { ok: true, c: c };
    var total = c.used + Number(addAmount || 0);
    return { ok: total <= c.limit, c: c, total: total };
  };
  function creditScreen() {
    var list = (state.users || []).filter(function (u) { return u.role === 'client'; }).map(function (u) { return { u: u, c: creditInfo(u.id) }; });
    list.sort(function (a, b) { return b.c.used - a.c.used; });
    var h = '<div class="page-head"><div><h1 class="page-title">البيع الآجل وحدود الائتمان</h1><div class="page-sub">حد لكل عميل ومنع الأوردر اللي يعديه</div></div></div>';
    h += '<div class="card"><div class="hint">الحد الافتراضي ' + e(num(creditCfg().defaultCreditLimit)) + ' ج.م لكل عميل، والتحذير عند ' + e(num(creditCfg().creditWarnPct)) + '% من الحد. تقدر تحدد حد مختلف لكل عميل.</div></div>';
    h += '<div class="sec-title">العملاء</div>';
    if (!list.length) h += '<div class="empty"><h4>مفيش عملاء</h4><p>أول عميل يسجل هيظهر هنا.</p></div>';
    else h += '<div class="list">' + list.map(function (x) {
      var pill = x.c.limit <= 0 ? '<span class="pill">مفتوح</span>' : (x.c.over ? '<span class="pill bad">وصل الحد</span>' : (x.c.warn ? '<span class="pill">قرب الحد</span>' : '<span class="pill ok">تمام</span>'));
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(x.u.name) + ' · ' + e(money(Math.round(x.c.used))) + '</div><div class="row-sub">الحد ' + e(num(x.c.limit)) + ' · فاضل ' + e(num(Math.round(x.c.left))) + '</div></div><div class="row-end">' + pill + '</div></div>';
    }).join('') + '</div>';
    var uopts = (state.users || []).filter(function (u) { return u.role === 'client'; }).map(function (u) { return '<option value="' + e(u.id) + '">' + e(u.name) + '</option>'; }).join('');
    h += '<div class="sec-title">تحديد حد لعميل</div><div class="card"><form data-form="aq-credit">' +
      '<div class="field"><label for="aq-cr-u">العميل</label><select class="select" id="aq-cr-u" name="userId">' + (uopts || '<option value="">مفيش عملاء</option>') + '</select></div>' +
      '<div class="field"><label for="aq-cr-l">الحد (0 = مفتوح)</label><input class="input" id="aq-cr-l" name="limit" inputmode="decimal" value="' + e(creditCfg().defaultCreditLimit) + '"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">حفظ الحد</button></form>' +
      '<form data-form="aq-credit-def" style="margin-top:12px"><div class="field"><label for="aq-cr-def">الحد الافتراضي لكل العملاء</label><input class="input" id="aq-cr-def" name="limit" inputmode="decimal" value="' + e(creditCfg().defaultCreditLimit) + '"></div>' +
      '<div class="field"><label for="aq-cr-w">نسبة التحذير %</label><input class="input" id="aq-cr-w" name="warn" inputmode="numeric" value="' + e(creditCfg().creditWarnPct) + '"></div>' +
      '<button class="btn btn-block" type="submit">حفظ الافتراضي</button></form></div>';
    return h;
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    if (!isStaff()) return;
    if (document.getElementById('aq-pro18-more')) return;
    var host = document.getElementById('aq-pro17-more') || document.getElementById('aq-pro16-more') || document.getElementById('aq-pro6-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro18-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go18" data-tab="teamchat"><div class="row-main"><div class="row-title">شات الفريق</div><div class="row-sub">كلام داخلي وتعليقات على الطلبات</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go18" data-tab="maintenance"><div class="row-main"><div class="row-title">الصيانة الدورية</div><div class="row-sub">مواعيد الصيانة الجاية لكل عميل</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go18" data-tab="credit"><div class="row-main"><div class="row-title">البيع الآجل وحدود الائتمان</div><div class="row-sub">حد لكل عميل ومنع تجاوزه</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-chat') {
      ev.preventDefault(); ev.stopPropagation();
      var t = ((f.querySelector('[name="text"]') || {}).value || '').trim();
      if (!t) { bad('اكتب رسالة'); return; }
      var u = me();
      chat().push({ id: uid5('cm'), at: Date.now(), by: u.id, byName: u.name, text: t });
      save();
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-comment') {
      ev.preventDefault(); ev.stopPropagation();
      var kind2 = (f.querySelector('[name="kind"]') || {}).value;
      var tid = (f.querySelector('[name="targetId"]') || {}).value;
      var tx = ((f.querySelector('[name="text"]') || {}).value || '').trim();
      if (!tx) { bad('اكتب تعليق'); return; }
      var u2 = me();
      chat().push({ id: uid5('cm'), at: Date.now(), by: u2.id, byName: u2.name, text: tx, kind: kind2, targetId: tid, ref: (kind2 === 'order' ? 'طلب' : 'مهمة') });
      save(); ok('اتضاف التعليق');
      var bx = document.querySelector('.aq-comments'); if (bx) bx.remove();
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-mt') {
      ev.preventDefault(); ev.stopPropagation();
      var m = Number((f.querySelector('[name="months"]') || {}).value || 6);
      var d = Number((f.querySelector('[name="days"]') || {}).value || 14);
      if (!(m >= 1 && m <= 36)) { bad('المدة لازم تكون بين 1 و 36 شهر'); return; }
      if (!(d >= 0 && d <= 90)) { bad('التنبيه لازم يكون بين 0 و 90 يوم'); return; }
      mtCfg().maintenanceMonths = m; mtCfg().maintenanceRemindDays = d;
      save(); ok('اتحفظت الإعدادات');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-credit') {
      ev.preventDefault(); ev.stopPropagation();
      var uid = (f.querySelector('[name="userId"]') || {}).value;
      var lim = Number((f.querySelector('[name="limit"]') || {}).value || 0);
      var uu = userOf(uid);
      if (!uu) { bad('اختار عميل'); return; }
      uu.creditLimit = Math.max(0, lim);
      log('تحديد حد ائتمان', (uu.name || '') + ' · ' + lim);
      save(); ok('اتحفظ الحد');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-credit-def') {
      ev.preventDefault(); ev.stopPropagation();
      var lim2 = Number((f.querySelector('[name="limit"]') || {}).value || 0);
      var w2 = Number((f.querySelector('[name="warn"]') || {}).value || 80);
      creditCfg().defaultCreditLimit = Math.max(0, lim2);
      creditCfg().creditWarnPct = Math.min(100, Math.max(1, w2));
      save(); ok('اتحفظ الافتراضي');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    if (t.getAttribute('data-act') === 'aq-go18') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro18) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'teamchat') return chatScreen();
        if (ui.tab === 'maintenance') return mtScreen();
        if (ui.tab === 'credit') return creditScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro18 = true;
    window.screen = w;
  }
  hook();
  var mt2 = 0;
  function tick() { try { injectMore(); } catch (x) {} try { injectComments(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt2); mt2 = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro18 = { chat: chat, creditInfo: creditInfo, nextService: nextService, mtScreen: mtScreen };
})();
