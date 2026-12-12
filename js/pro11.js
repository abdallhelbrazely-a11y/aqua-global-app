/* js/pro11.js - team: attendance per job, productivity, leaves, shift handover */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function userOf(id) { try { return userById(id); } catch (x) { return (state.users || []).filter(function (u) { return u.id === id; })[0]; } }
  function staff() { return (state.users || []).filter(function (u) { return u && u.role !== 'client'; }); }
  function jobs() { return (state.jobs || []); }
  function leaves() { if (!Array.isArray(state.leaves)) state.leaves = []; return state.leaves; }
  function handovers() { if (!Array.isArray(state.handovers)) state.handovers = []; return state.handovers; }
  function dayISO(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString('ar-EG'); } catch (x) { return ''; } }
  function hm(ms) { var m = Math.round(ms / 60000); return m < 60 ? num(m) + ' د' : num(Math.round(m / 6) / 10) + ' س'; }
  function canApprove() { var r = (me() || {}).role; return r === 'admin' || r === 'manager'; }

  function teamScreen() {
    var js = jobs();
    var monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    var rows = staff().filter(function (u) { return u.role === 'technician' || u.role === 'manager' || u.role === 'accountant'; }).map(function (u) {
      var mine = js.filter(function (j) { return j.techId === u.id && (j.checkOutAt || j.checkInAt); });
      var done = js.filter(function (j) { return j.techId === u.id && j.status === 'done'; });
      var mins = 0;
      mine.forEach(function (j) { if (j.checkInAt && j.checkOutAt && j.checkOutAt > j.checkInAt) mins += (j.checkOutAt - j.checkInAt); });
      return { u: u, visits: mine.length, done: done.length, mins: mins };
    });
    var h = '<div class="page-head"><div><h1 class="page-title">حضور الفريق والإنتاجية</h1><div class="page-sub">وقت الوصول والخروج لكل مهمة وإنتاجية كل فني</div></div></div>';
    h += '<div class="card"><div class="hint">الفني بيسجل وصوله وخروجه من شاشة المهمة، وهنا بيتحسب وقته وعدد زياراته.</div></div>';
    h += '<div class="sec-title">إنتاجية الفريق</div>';
    if (!rows.length) h += '<div class="empty"><h4>مفيش فنيين</h4><p>ضيف فني من المستخدمين الأول.</p></div>';
    else h += '<div class="list">' + rows.map(function (r) {
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(r.u.name) + '</div><div class="row-sub">' + num(r.visits) + ' زيارة · ' + num(r.done) + ' مكتملة · ' + e(hm(r.mins)) + ' وقت شغل</div></div></div>';
    }).join('') + '</div>';
    var open = js.filter(function (j) { return j.status !== 'done' && j.status !== 'canceled'; });
    h += '<div class="sec-title">مهام مفتوحة</div>';
    if (!open.length) h += '<div class="card"><div class="hint">مفيش مهام مفتوحة دلوقتي.</div></div>';
    else h += '<div class="list">' + open.slice(0, 12).map(function (j) {
      var t = userOf(j.techId) || {};
      var state2 = j.checkInAt ? (j.checkOutAt ? 'خلص ' + e(hm(j.checkOutAt - j.checkInAt)) : 'داخل من ' + e(fmtDate(j.checkInAt))) : 'لسه مبدأش';
      var btn = j.checkInAt ? (j.checkOutAt ? '' : '<button class="btn xs" data-act="aq-out" data-id="' + e(j.id) + '">تسجيل خروج</button>') : '<button class="btn xs" data-act="aq-in" data-id="' + e(j.id) + '">تسجيل وصول</button>';
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(j.type || j.desc || 'مهمة') + '</div><div class="row-sub">' + e(t.name || 'من غير فني') + ' · ' + e(state2) + '</div></div><div class="row-end">' + btn + '</div></div>';
    }).join('') + '</div>';
    return h;
  }

  function leaveScreen() {
    var ls = leaves();
    var pend = ls.filter(function (l) { return l.status === 'pending'; });
    var h = '<div class="page-head"><div><h1 class="page-title">الإجازات</h1><div class="page-sub">طلبات الإجازة والموافقة عليها وتقويم الشهر</div></div></div>';
    h += '<div class="card"><div class="stats"><div class="stat"><div class="k">مستنية موافقة</div><div class="v">' + num(pend.length) + '</div></div><div class="stat"><div class="k">إجازات مسجلة</div><div class="v">' + num(ls.length) + '</div></div></div></div>';
    h += '<div class="sec-title">طلبات مستنية</div>';
    if (!pend.length) h += '<div class="card"><div class="hint">مفيش طلبات مستنية.</div></div>';
    else h += '<div class="list">' + pend.map(function (l) {
      var u = userOf(l.userId) || {};
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(u.name || 'موظف') + ' · ' + e(l.type || 'إجازة') + '</div><div class="row-sub">' + e(fmtDate(l.from)) + ' ← ' + e(fmtDate(l.to)) + '</div></div><div class="row-end">' +
        (canApprove() ? '<button class="btn btn-primary" data-act="aq-lok" data-id="' + e(l.id) + '">موافقة</button><button class="btn" data-act="aq-lno" data-id="' + e(l.id) + '">رفض</button>' : '<span class="pill">مستنية</span>') +
        '</div></div>';
    }).join('') + '</div>';
    h += '<div class="sec-title">تقويم الشهر</div><div class="card">';
    var approved = ls.filter(function (l) { return l.status === 'approved'; });
    if (!approved.length) h += '<div class="hint">مفيش إجازات معتمدة.</div>';
    else h += approved.slice(0, 20).map(function (l) {
      var u = userOf(l.userId) || {};
      return '<div class="kv"><span class="k">' + e(fmtDate(l.from)) + ' ← ' + e(fmtDate(l.to)) + '</span><span class="v">' + e(u.name || '') + '</span></div>';
    }).join('');
    h += '</div>';
    var uopts = staff().map(function (u) { return '<option value="' + e(u.id) + '">' + e(u.name) + '</option>'; }).join('');
    h += '<div class="sec-title">طلب إجازة</div><div class="card"><form data-form="aq-leave">';
    h += '<div class="field"><label for="aq-lv-u">الموظف</label><select class="select" id="aq-lv-u" name="userId">' + uopts + '</select></div>';
    h += '<div class="field"><label for="aq-lv-t">النوع</label><select class="select" id="aq-lv-t" name="type"><option>إجازة سنوية</option><option>مرضي</option><option>عارضة</option></select></div>';
    h += '<div class="field"><label for="aq-lv-f">من</label><input class="input" id="aq-lv-f" name="from" type="date" value="' + e(dayISO(Date.now())) + '"></div>';
    h += '<div class="field"><label for="aq-lv-to">إلى</label><input class="input" id="aq-lv-to" name="to" type="date" value="' + e(dayISO(Date.now())) + '"></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">إرسال الطلب</button></form></div>';
    return h;
  }

  function shiftScreen() {
    var hs = handovers();
    var today = dayISO(Date.now());
    var todayH = hs.filter(function (x) { return dayISO(x.at) === today; });
    var os = (state.orders || []).filter(function (o) { return o.createdAt && dayISO(o.createdAt) === today; });
    var js2 = jobs().filter(function (j) { return (j.checkInAt && dayISO(j.checkInAt) === today) || (j.checkOutAt && dayISO(j.checkOutAt) === today); });
    var sales = os.reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
    var h = '<div class="page-head"><div><h1 class="page-title">تسليم الوردية</h1><div class="page-sub">ملاحظات التسليم وتقرير الوردية</div></div></div>';
    h += '<div class="card"><div class="stats"><div class="stat"><div class="k">طلبات النهاردة</div><div class="v">' + num(os.length) + '</div></div><div class="stat"><div class="k">مبيعات</div><div class="v">' + e(num(Math.round(sales))) + '</div></div><div class="stat"><div class="k">زيارات</div><div class="v">' + num(js2.length) + '</div></div><div class="stat"><div class="k">ملاحظات</div><div class="v">' + num(todayH.length) + '</div></div></div></div>';
    h += '<div class="sec-title">ملاحظات التسليم</div>';
    if (!hs.length) h += '<div class="card"><div class="hint">مفيش ملاحظات لسه.</div></div>';
    else h += '<div class="list">' + hs.slice(0, 20).map(function (x) {
      var u = userOf(x.by) || {};
      return '<div class="row"><div class="row-main"><div class="row-title">' + e(x.note || '') + '</div><div class="row-sub">' + e(u.name || '') + ' · ' + e(fmtDate(x.at)) + ' · ' + e(x.shift || '') + '</div></div></div>';
    }).join('') + '</div>';
    h += '<div class="sec-title">إضافة ملاحظة</div><div class="card"><form data-form="aq-hand">';
    h += '<div class="field"><label for="aq-h-shift">الوردية</label><select class="select" id="aq-h-shift" name="shift"><option>صباحية</option><option>مسائية</option></select></div>';
    h += '<div class="field"><label for="aq-h-note">الملاحظة</label><textarea class="input" id="aq-h-note" name="note" rows="3" placeholder="حاجة محتاجة متابعة، عميل مستني، قطعة ناقصة..."></textarea></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ الملاحظة</button></form></div>';
    return h;
  }

  function injectMore() {
    if (ui.tab !== 'more') return;
    var u = me();
    if (!u || u.role === 'client') return;
    if (document.getElementById('aq-pro11-more')) return;
    var host = document.getElementById('aq-pro10-more') || document.getElementById('aq-disc-more') || $('#main .list');
    if (!host) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-pro11-more';
    wrap.innerHTML = '<div class="list" style="margin-top:10px">' +
      '<button class="row" data-act="aq-go11" data-tab="team"><div class="row-main"><div class="row-title">حضور الفريق والإنتاجية</div><div class="row-sub">وقت كل زيارة وإنتاجية كل فني</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go11" data-tab="leaves"><div class="row-main"><div class="row-title">الإجازات</div><div class="row-sub">طلبات وموافقات وتقويم</div></div><div class="row-end"><span class="chev">›</span></div></button>' +
      '<button class="row" data-act="aq-go11" data-tab="shift"><div class="row-main"><div class="row-title">تسليم الوردية</div><div class="row-sub">ملاحظات وتقرير الوردية</div></div><div class="row-end"><span class="chev">›</span></div></button></div>';
    host.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute) return;
    var kind = f.getAttribute('data-form');
    if (kind === 'aq-leave') {
      ev.preventDefault(); ev.stopPropagation();
      var uid = (f.querySelector('[name="userId"]') || {}).value;
      var typ = (f.querySelector('[name="type"]') || {}).value;
      var from = (f.querySelector('[name="from"]') || {}).value;
      var to = (f.querySelector('[name="to"]') || {}).value;
      if (!uid || !from || !to) { bad('اكتب البيانات كاملة'); return; }
      if (to < from) { bad('تاريخ النهاية قبل البداية'); return; }
      leaves().unshift({ id: 'lv' + Math.random().toString(36).slice(2, 8), userId: uid, type: typ, from: new Date(from + 'T00:00:00').getTime(), to: new Date(to + 'T00:00:00').getTime(), status: 'pending', at: Date.now(), by: me().id });
      save(); ok('اترسل الطلب');
      try { render(); } catch (x) {}
      return;
    }
    if (kind === 'aq-hand') {
      ev.preventDefault(); ev.stopPropagation();
      var note = ((f.querySelector('[name="note"]') || {}).value || '').trim();
      var shift = (f.querySelector('[name="shift"]') || {}).value;
      if (!note) { bad('اكتب الملاحظة'); return; }
      handovers().unshift({ id: 'hd' + Math.random().toString(36).slice(2, 8), at: Date.now(), by: me().id, shift: shift, note: note });
      save(); ok('اتحفظت الملاحظة');
      try { render(); } catch (x) {}
      return;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-go11') { ev.preventDefault(); ev.stopPropagation(); ui.tab = t.getAttribute('data-tab'); render(); return; }
    if (act === 'aq-in' || act === 'aq-out') {
      ev.preventDefault(); ev.stopPropagation();
      var j = jobs().filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (!j) return;
      if (act === 'aq-in') { j.checkInAt = Date.now(); j.checkInBy = me().id; }
      else { j.checkOutAt = Date.now(); j.checkOutBy = me().id; }
      save(); ok(act === 'aq-in' ? 'اتسجل الوصول' : 'اتسجل الخروج');
      try { render(); } catch (x) {}
      return;
    }
    if (act === 'aq-lok' || act === 'aq-lno') {
      ev.preventDefault(); ev.stopPropagation();
      if (!canApprove()) { bad('الموافقة للمدير أو الإدارة بس'); return; }
      var l = leaves().filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (!l) return;
      l.status = act === 'aq-lok' ? 'approved' : 'rejected';
      l.decidedAt = Date.now(); l.decidedBy = me().id;
      save(); render(); return;
    }
  }, true);

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro11) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'team') return teamScreen();
        if (ui.tab === 'leaves') return leaveScreen();
        if (ui.tab === 'shift') return shiftScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro11 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro11 = { leaves: leaves, handovers: handovers, teamScreen: teamScreen, leaveScreen: leaveScreen, shiftScreen: shiftScreen };
})();
