/* js/pro21.js - customer maintenance care, map links, emergency request, staff "today" */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function log(a, d) { try { if (window.aqLog) window.aqLog(a, d); } catch (x) {} }
  function meU() { try { return me() || {}; } catch (x) { return {}; } }
  function dstr(ts) { try { return new Date(ts).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (x) { return ''; } }
  function today0() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function ymd(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (Math.round(n || 0) + ' ج.م'); }
  function waConfirm(o) {
    try {
      var c = (window.aquaPro26 && window.aquaPro26.cfg) ? window.aquaPro26.cfg() : null;
      var txt = (window.aquaPro26 && window.aquaPro26.fillMsg && c) ? window.aquaPro26.fillMsg(c.autoMsg, o.code, o.total) : ('طلبك رقم ' + (o.code || ''));
      var ph = String(((state.settings || {}).phone) || '').replace(/[^\d]/g, '');
      if (!ph) return '';
      var num = ph.indexOf('0') === 0 ? '2' + ph : ph;
      return '<a style="display:inline-block;padding:6px 9px;border-radius:10px;background:#0a7d8c;color:#fff;text-decoration:none;font-size:11px" href="https://wa.me/' + num + '?text=' + encodeURIComponent(txt) + '" target="_blank" rel="noopener">تأكيد</a>';
    } catch (x) { return ''; }
  }
  function osLabel(s) { try { if (typeof ORDER_STATUS !== 'undefined' && ORDER_STATUS[s] && ORDER_STATUS[s].label) return ORDER_STATUS[s].label; } catch (x) {} var m = { new: 'جديد', confirmed: 'مؤكد', ready: 'جاهز', delivered: 'تم التسليم', cancelled: 'ملغي' }; return m[s] || s || ''; }
  function maint() { state.settings = state.settings || {}; if (!state.settings.maint) state.settings.maint = { intervalDays: 180, emergencyNote: 'الطلب الطارئ بيوصل للمسؤول فورًا وبيتسجل بأولوية عالية.' }; return state.settings.maint; }
  function myJobs() { var id = meU().id; return (state.jobs || []).filter(function (j) { return j && (j.clientId === id || j.techId === id || j.assignedTo === id); }); }
  function lastService() {
    var js = myJobs().filter(function (j) { return j.status === 'closed' || j.status === 'done' || j.doneAt; }).sort(function (a, b) { return (b.doneAt || b.createdAt || 0) - (a.doneAt || a.createdAt || 0); });
    return js[0] || null;
  }
  function nextService() {
    var m = maint();
    var last = lastService();
    var base = last ? (last.doneAt || last.createdAt || Date.now()) : today0();
    return { last: last, at: base + (Number(m.intervalDays) || 180) * 86400000, interval: Number(m.intervalDays) || 180 };
  }
  function newJob(urgent) {
    var u = meU();
    var code = 'J' + String(Math.floor(1000 + Math.random() * 9000));
    var j = {
      id: 'j_' + Math.random().toString(36).slice(2, 9),
      code: code,
      clientId: u.id || '',
      clientName: u.name || 'عميل',
      phone: u.phone || '',
      type: urgent ? 'صيانة طارئة' : 'صيانة دورية',
      date: ymd(Date.now()),
      slot: urgent ? 'في أسرع وقت' : '',
      status: 'new',
      priority: urgent ? 'urgent' : 'normal',
      note: urgent ? 'طلب من المتجر — طارئ' : 'طلب من المتجر',
      createdAt: Date.now(),
      branchId: (state.settings && state.settings.branch) || 'main',
      closedNote: '',
      rating: null
    };
    state.jobs = state.jobs || [];
    state.jobs.unshift(j);
    save(); log(urgent ? 'طلب صيانة طارئ من المتجر' : 'طلب صيانة من المتجر', code);
    try { if (window.aquaPro19 && window.aquaPro19.notifyPhone) window.aquaPro19.notifyPhone(urgent ? 'طلب صيانة طارئ' : 'طلب صيانة جديد', (u.name || '') + ' — ' + code); } catch (x) {}
    return j;
  }

  function careScreen() {
    var u = meU();
    var n = nextService();
    var days = Math.round((n.at - today0()) / 86400000);
    var isStaff = u.role === 'admin' || u.role === 'staff' || u.role === 'owner';
    var h = '<div class="aq20"><div class="c2"><h3>صيانة الفلتر</h3>'
      + '<div class="hint">' + (n.last ? 'آخر صيانة: ' + dstr(n.last.doneAt || n.last.createdAt) : 'لسه مفيش صيانة مسجلة باسمك') + ' · كل ' + n.interval + ' يوم</div>'
      + '<div style="font-size:22px;font-weight:800;margin:8px 0">' + (days > 0 ? 'فاضل ' + days + ' يوم' : (days === 0 ? 'ميعاد الصيانة النهاردة' : 'فات ميعاد الصيانة ' + Math.abs(days) + ' يوم')) + '</div>'
      + '<div class="hint">الميعاد الجاي: ' + dstr(n.at) + '</div>'
      + '<div style="margin-top:10px"><button class="b2" data-act="aq-care-ask">اطلب صيانة</button>'
      + '<button class="b2 rd" data-act="aq-care-urgent">صيانة طارئة</button></div>'
      + '<div class="hint" style="margin-top:6px">' + e(maint().emergencyNote) + '</div></div>';
    var myOrders = (state.orders || []).filter(function (o) { return o && o.clientId === u.id; }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    h += '<div class="c2"><h3>طلبات الشراء</h3>';
    if (!myOrders.length) h += '<div class="hint">مفيش طلبات شراء لسه.</div>';
    else {
      h += '<div class="scroll"><table><tr><th>رقم</th><th>التاريخ</th><th>المبلغ</th><th>الحالة</th><th></th></tr>';
      myOrders.slice(0, 10).forEach(function (o) { h += '<tr><td>' + e(o.code) + '</td><td>' + dstr(o.createdAt) + '</td><td>' + money(o.total) + '</td><td>' + e(osLabel(o.status)) + '</td><td>' + waConfirm(o) + '</td></tr>'; });
      h += '</table></div>';
    }
    h += '</div>';
    var mine = myJobs().slice(0, 8);
    h += '<div class="c2"><h3>طلبات الصيانة</h3>';
    if (!mine.length) h += '<div class="hint">مفيش طلبات لسه.</div>';
    else {
      h += '<div class="scroll"><table><tr><th>رقم</th><th>النوع</th><th>التاريخ</th><th>الحالة</th></tr>';
      mine.forEach(function (j) {
        h += '<tr><td>' + e(j.code) + '</td><td>' + e(j.type) + (j.priority === 'urgent' ? ' <span class="pill">طارئ</span>' : '') + '</td><td>' + e(j.date || '') + '</td><td>' + e(j.status) + '</td></tr>';
      });
      h += '</table></div>';
    }
    h += '</div>';
    if (isStaff) h += '<div class="c2"><h3>إعداد الميعاد</h3><div class="hint">كل قد إيه بتعمل صيانة للعميل (بالأيام)</div><input id="aq-maint-int" type="number" min="7" step="1" value="' + n.interval + '" style="width:110px;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"><button class="b2 sm" data-act="aq-maint-save" style="margin-inline-start:8px">حفظ</button></div>';
    h += '</div>';
    return h;
  }

  function mapUrl(q) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q || ''); }
  function embedUrl(q) { return 'https://maps.google.com/maps?q=' + encodeURIComponent(q || '') + '&z=14&output=embed'; }
  function mapScreen() {
    var s = state.settings || {};
    var brs = state.branches && state.branches.length ? state.branches : [{ id: 'main', name: 'الفرع الرئيسي', address: s.address || '' }];
    var pick = ui.mapPick || (brs[0] || {}).id;
    var cur = brs.filter(function (b) { return b.id === pick; })[0] || brs[0] || {};
    var q = cur.address || (cur.name + ' ' + (s.address || ''));
    var h = '<div class="aq20"><div class="c2"><h3>خريطة الفروع</h3><div class="hint">اختار الفرع تشوف مكانه، والزرار يفتحه في جوجل مابس ويوصلك منه.</div>'
      + '<div style="margin:8px 0">' + brs.map(function (b) { return '<button class="b2 sm ' + (b.id === pick ? 'on' : 'gh') + '" data-act="aq-map-pick" data-id="' + e(b.id) + '">' + e(b.name) + '</button>'; }).join('') + '</div>'
      + '<div class="hint">' + e(q || 'مفيش عنوان محفوظ للفرع — ضيفه من الإعدادات') + '</div>'
      + '<div style="margin-top:8px"><a class="b2" style="display:inline-block;text-decoration:none" href="' + e(mapUrl(q)) + '" target="_blank" rel="noopener">افتح في جوجل مابس</a></div>'
      + '<div class="hint" style="margin-top:6px">لو الزرار مش فاتح على طول، اضغط مطول على اللينك واختار "فتح في المتصفح".</div>'
      + '</div>';
    var clients = (state.users || []).filter(function (u) { return u.role === 'client' && (u.address || u.addr); });
    h += '<div class="c2"><h3>عناوين العملاء</h3>';
    if (!clients.length) h += '<div class="hint">مفيش عناوين عملاء محفوظة. العنوان بيتحفظ لما تسجله في بيانات العميل.</div>';
    else {
      h += '<div class="scroll"><table><tr><th>العميل</th><th>العنوان</th><th></th></tr>';
      clients.forEach(function (u) {
        var a = u.address || u.addr;
        h += '<tr><td>' + e(u.name) + '</td><td>' + e(a) + '</td><td><a class="b2 sm" style="text-decoration:none;display:inline-block" href="' + e(mapUrl(a)) + '" target="_blank" rel="noopener">خريطة</a></td></tr>';
      });
      h += '</table></div>';
    }
    h += '</div></div>';
    return h;
  }

  function todayScreen() {
    var u = meU();
    var t = ymd(Date.now());
    var mine = (state.jobs || []).filter(function (j) {
      if (!j) return false;
      var mine1 = j.techId === u.id || j.assignedTo === u.id;
      var when = String(j.date || '');
      return mine1 && (when === t || (!when && j.status === 'new'));
    });
    mine.sort(function (a, b) { return String(a.slot || '9').localeCompare(String(b.slot || '9')); });
    var h = '<div class="aq20"><div class="c2"><h3>النهاردة — ' + dstr(Date.now()) + '</h3><div class="hint">شغلك ومواعيدك بس. مفيش أي أرقام إدارة هنا.</div></div>';
    h += '<div class="c2"><h3>شغلي (' + mine.length + ')</h3>';
    if (!mine.length) h += '<div class="hint">مفيش شغل مخصص لك النهاردة.</div>';
    else {
      mine.forEach(function (j) {
        h += '<div style="border-bottom:1px solid rgba(0,0,0,.08);padding:8px 0">'
          + '<div style="font-weight:700">' + e(j.slot || 'من غير ميعاد') + ' · ' + e(j.type || 'صيانة') + (j.priority === 'urgent' ? ' <span class="pill">طارئ</span>' : '') + '</div>'
          + '<div class="hint">' + e(j.clientName || '') + ' · ' + e(j.code || '') + '</div>'
          + (j.phone ? '<div><a href="tel:' + e(j.phone) + '" style="color:#0a7d8c;font-size:13px;text-decoration:none">اتصل: ' + e(j.phone) + '</a></div>' : '')
          + (j.address ? '<div><a href="' + e(mapUrl(j.address)) + '" target="_blank" rel="noopener" style="color:#0a7d8c;font-size:13px;text-decoration:none">افتح العنوان</a></div>' : '')
          + '</div>';
      });
    }
    h += '</div>';
    var lv = (state.leaves || []).filter(function (l) { return l && (l.userId === u.id || l.uid === u.id); });
    h += '<div class="c2"><h3>إجازاتي</h3>';
    if (!lv.length) h += '<div class="hint">مفيش طلبات إجازة.</div>';
    else h += '<div class="scroll"><table><tr><th>من</th><th>إلى</th><th>الحالة</th></tr>' + lv.slice(0, 6).map(function (l) { return '<tr><td>' + e(l.from || '') + '</td><td>' + e(l.to || '') + '</td><td>' + e(l.status || '') + '</td></tr>'; }).join('') + '</table></div>';
    h += '</div></div>';
    return h;
  }

  function css() {
    if (document.getElementById('aq21-css')) return;
    var st = document.createElement('style'); st.id = 'aq21-css';
    st.textContent = '.aq20{display:block}.aq20 .c2{background:var(--card,#fff);border:1px solid rgba(0,0,0,.09);border-radius:14px;padding:12px;margin:10px 0}'
      + '.aq20 .c2 h3{margin:0 0 8px;font-size:15px}.aq20 .hint{font-size:12px;opacity:.65;line-height:1.6}'
      + '.aq20 .b2{border:0;border-radius:12px;padding:10px 14px;font-size:13px;font-weight:700;background:#0a7d8c;color:#fff;margin:4px 4px 4px 0;cursor:pointer}'
      + '.aq20 .b2.gh{background:transparent;color:#0a7d8c;border:1px solid #0a7d8c}.aq20 .b2.rd{background:#b3261e}.aq20 .b2.sm{padding:7px 10px;font-size:12px}'
      + '.aq20 .b2.on{background:#0a7d8c;color:#fff}.aq20 table{width:100%;border-collapse:collapse;font-size:12px}'
      + '.aq20 th,.aq20 td{border-bottom:1px solid rgba(0,0,0,.07);padding:6px 4px;text-align:right}.aq20 th{opacity:.6;font-weight:600}'
      + '.aq20 .pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;background:rgba(179,38,30,.12);color:#b3261e}'
      + '.aq20 .scroll{overflow:auto;max-height:280px}';
    document.head.appendChild(st);
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-care-ask') { ev.preventDefault(); var j = newJob(false); ok('اتسجل طلب صيانة ' + j.code); render(); return; }
    if (act === 'aq-care-urgent') {
      ev.preventDefault();
      if (t.getAttribute('data-c') !== '1') { t.setAttribute('data-c', '1'); t.textContent = 'متأكد؟ اضغط تاني'; setTimeout(function () { t.textContent = 'صيانة طارئة'; t.removeAttribute('data-c'); }, 4000); return; }
      var j2 = newJob(true); ok('اتسجل طلب طارئ ' + j2.code + ' وبيوصل للمسؤول'); render(); return;
    }
    if (act === 'aq-maint-save') {
      ev.preventDefault();
      var v = Number(($('#aq-maint-int') || {}).value);
      if (!v || v < 7) { bad('اكتب عدد أيام صحيح (٧ على الأقل)'); return; }
      maint().intervalDays = Math.round(v); save(); ok('اتحفظ: كل ' + Math.round(v) + ' يوم'); render(); return;
    }
    if (act === 'aq-map-pick') { ev.preventDefault(); ui.mapPick = t.getAttribute('data-id'); render(); return; }
  }, true);

  function injectMore() {
    var u = meU();
    if (ui.tab === 'more') {
      var main = $('#main');
      if (main && !main.querySelector('.aq21-more')) {
        var box = document.createElement('div');
        box.className = 'aq20 aq21-more';
        box.innerHTML = '<button class="row" data-act="tab" data-tab="today"><div class="thumb ok"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg></div><div class="grow"><b>النهاردة</b><small>شغلك ومواعيدك بس</small></div></button>'
          + '<button class="row" data-act="tab" data-tab="map"><div class="thumb ok"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.4 7-11a7 7 0 10-14 0c0 5.6 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg></div><div class="grow"><b>الخريطة</b><small>فروع وعناوين بتفتح في جوجل مابس</small></div></button>'
          + '<button class="row" data-act="tab" data-tab="mycare"><div class="thumb ok"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="3.2"/></svg></div><div class="grow"><b>صيانتي</b><small>ميعاد الصيانة الجاي وطلب صيانة</small></div></button>';
        main.appendChild(box);
      }
    }
    if ((ui.tab === 'account' || ui.tab === 'profile' || ui.tab === 'shop') && u.role !== 'admin') {
      var m2 = $('#main');
      if (m2 && !m2.querySelector('.aq21-carecard')) {
        var c = document.createElement('div');
        c.className = 'aq20 aq21-carecard';
        var n = nextService();
        var days = Math.round((n.at - today0()) / 86400000);
        c.innerHTML = '<div class="c2"><h3>صيانة الفلتر</h3><div class="hint">الميعاد الجاي: ' + dstr(n.at) + ' · ' + (days > 0 ? 'فاضل ' + days + ' يوم' : 'الميعاد جاي') + '</div><div><button class="b2" data-act="tab" data-tab="mycare">اعرض واطلب صيانة</button></div></div>';
        m2.insertBefore(c, m2.firstChild);
      }
    }
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro21) return;
    var prev = window.screen;
    var w = function () {
      try {
        if (ui.tab === 'mycare') return careScreen();
        if (ui.tab === 'map') return mapScreen();
        if (ui.tab === 'today') return todayScreen();
      } catch (x) {}
      return prev.apply(this, arguments);
    };
    w.__pro21 = true;
    window.screen = w;
  }
  hook();
  var mt = 0;
  function tick() { css(); try { injectMore(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 90); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 3000);
  setTimeout(tick, 1200);
  window.aquaPro21 = { newJob: newJob, nextService: nextService, maint: maint, mapUrl: mapUrl };
})();
