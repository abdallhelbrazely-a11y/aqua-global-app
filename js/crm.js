/* Aqua Global — customers and follow-up (core: contact log, filter reminders, referrals) */
(function () {
  'use strict';
  var sec = 'list', q = '', DAY = 86400000;

  function crm() {
    var s = state.settings;
    if (!s.crm || typeof s.crm !== 'object') s.crm = {};
    var c = s.crm;
    if (!c.contacts || typeof c.contacts !== 'object') c.contacts = {};
    if (!Array.isArray(c.complaints)) c.complaints = [];
    if (!c.referrals || typeof c.referrals !== 'object') c.referrals = {};
    if (!c.filterMonths) c.filterMonths = 6;
    if (!c.referralPercent) c.referralPercent = 10;
    return c;
  }
  function clients() { return (state.users || []).filter(function (u) { return u.role === 'client'; }); }
  function ordersOf(id) {
    return (state.orders || []).filter(function (o) { return o.clientId === id && o.status !== 'cancelled'; });
  }
  function jobsOf(id) { return (state.jobs || []).filter(function (j) { return j.clientId === id; }); }
  function lastOrder(id) {
    var l = ordersOf(id).slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    return l[0] || null;
  }
  function spentOf(id) { return ordersOf(id).reduce(function (s, o) { return s + Number(o.total || 0); }, 0); }
  function ratingOf(id) {
    var r = jobsOf(id).filter(function (j) { return j.rating; }).map(function (j) { return Number(j.rating); });
    return r.length ? r.reduce(function (a, b) { return a + b; }, 0) / r.length : 0;
  }
  function contactsOf(id) {
    var c = crm().contacts[id];
    return Array.isArray(c) ? c.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }) : [];
  }
  function complaintsOf(id) { return crm().complaints.filter(function (c) { return c.clientId === id; }); }
  function openComplaints() { return crm().complaints.filter(function (c) { return c.status !== 'closed'; }); }

  function isFilterItem(it) {
    var p = prodById(it.pid) || {};
    var name = String(it.name || p.name || ''), cat = String(p.cat || '');
    return /فلتر|شمعة|شمعات|غشاء|RO/i.test(name) || /فلاتر|شمعات/.test(cat);
  }
  function dueOf(id) {
    var months = Number(crm().filterMonths || 6);
    var withFilter = ordersOf(id).filter(function (o) {
      return Array.isArray(o.items) && o.items.some(isFilterItem);
    }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    if (!withFilter.length) return null;
    return { order: withFilter[0], due: (withFilter[0].createdAt || 0) + months * 30 * DAY };
  }
  function dueList() {
    var now = Date.now();
    var endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).getTime();
    return clients().map(function (c) {
      var d = dueOf(c.id);
      return d ? { client: c, due: d.due, order: d.order } : null;
    }).filter(function (x) { return x && x.due <= endOfMonth; })
      .sort(function (a, b) { return a.due - b.due; })
      .map(function (x) { return { client: x.client, due: x.due, order: x.order, overdue: x.due < now }; });
  }
  function winbackList() {
    var cut = Date.now() - 365 * DAY;
    return clients().map(function (c) { return { client: c, last: lastOrder(c.id) }; })
      .filter(function (x) { return !x.last || (x.last.createdAt || 0) < cut; })
      .sort(function (a, b) { return ((a.last && a.last.createdAt) || 0) - ((b.last && b.last.createdAt) || 0); });
  }

  function refCode(c) { return 'AQ' + String(c.phone || c.id || '').replace(/\D/g, '').slice(-4); }
  function syncReferrals() {
    var c = crm(), changed = false, pct = Number(c.referralPercent || 10);
    clients().forEach(function (cl) {
      var code = refCode(cl);
      if (!c.referrals[code] || c.referrals[code].ownerId !== cl.id) {
        c.referrals[code] = { code: code, ownerId: cl.id, percent: pct };
        changed = true;
      }
    });
    if (changed) persistOrWarn();
  }

  function segBtn(id, label, badge) {
    return '<button aria-pressed="' + (sec === id) + '" data-act="crm-tab" data-sec="' + id + '">' +
      label + (badge ? ' <span class="pill ' + (id === 'due' ? 'warn' : 'blue') + '">' + nfmt(badge) + '</span>' : '') + '</button>';
  }
  function stars(r) {
    if (!r) return '<span style="color:var(--muted);font-size:12px">مفيش تقييم</span>';
    var out = '';
    for (var i = 1; i <= 5; i++) out += '<span style="color:' + (i <= Math.round(r) ? 'var(--warn)' : 'var(--surface-4)') + '">★</span>';
    return out + ' <span style="font-size:12px;color:var(--muted)">' + r.toFixed(1) + '</span>';
  }

  function clientCard(c) {
    var l = lastOrder(c.id), due = dueOf(c.id), log = contactsOf(c.id);
    var openC = complaintsOf(c.id).filter(function (x) { return x.status !== 'closed'; }).length;
    var refUses = (state.orders || []).filter(function (o) { return String(o.refCode || '') === refCode(c); }).length;
    var h = '<div class="card" style="padding:12px;margin-bottom:8px">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">' +
      '<div><div style="font-weight:800">' + esc(c.name) + (openC ? ' <span class="pill bad">' + nfmt(openC) + ' شكوى</span>' : '') + '</div>' +
      '<div style="font-size:12px;color:var(--muted)">' + phoneHTML(c.phone) + ' · ' + nfmt(ordersOf(c.id).length) + ' طلب · ' + money(spentOf(c.id)) + '</div></div>' +
      '<div style="text-align:end">' + stars(ratingOf(c.id)) + '</div></div>' +
      '<div class="kv"><span class="k">آخر طلب</span><span class="v">' + (l ? fmtDay(l.createdAt) + ' · ' + money(l.total) : 'مفيش طلبات') + '</span></div>' +
      '<div class="kv"><span class="k">تغيير الفلتر الجاي</span><span class="v">' +
        (due ? (due.due < Date.now() ? '<span style="color:var(--bad)">متأخر — </span>' : '') + fmtDay(due.due) : 'مش مسجل فلتر') + '</span></div>' +
      '<div class="kv"><span class="k">آخر تواصل</span><span class="v">' +
        (log.length ? fmtDay(log[0].at) + ' · ' + esc(log[0].kind === 'call' ? 'مكالمة' : (log[0].kind === 'visit' ? 'زيارة' : 'ملاحظة')) : 'مفيش') + '</span></div>' +
      '<div class="kv"><span class="k">كود الإحالة</span><span class="v">' + esc(refCode(c)) + (refUses ? ' · استخدمه ' + nfmt(refUses) : '') + '</span></div>' +
      (l ? '<div class="kv"><span class="k">رقم آخر طلب</span><span class="v">' + esc(String(l.code || '')) + '</span></div>' : '') +
      '<div class="btn-row" style="margin-top:8px;flex-wrap:wrap">' +
        '<button class="btn xs" data-act="crm-log" data-id="' + esc(c.id) + '">سجل تواصل</button>' +
        '<button class="btn xs soft" data-act="crm-complaint" data-id="' + esc(c.id) + '">شكوى</button>' +
        '<button class="btn xs soft" data-act="crm-ref" data-id="' + esc(c.id) + '">كود إحالة</button>' +
        (l ? '<button class="btn xs soft" data-act="crm-track" data-id="' + esc(l.id) + '">لينك تتبع</button>' : '') +
        '<button class="btn xs soft" data-act="crm-wa" data-id="' + esc(c.id) + '">واتساب</button>' +
      '</div>';
    if (log.length) {
      h += '<div style="margin-top:8px;border-top:1px solid var(--line);padding-top:6px">' +
        log.slice(0, 3).map(function (e) {
          return '<div class="kv"><span class="k">' + esc(e.kind === 'call' ? 'مكالمة' : (e.kind === 'visit' ? 'زيارة' : 'ملاحظة')) + ' · ' + fmtDay(e.at) + '</span><span class="v" style="font-weight:400">' + esc(e.text) + '</span></div>';
        }).join('') + '</div>';
    }
    return h + '</div>';
  }

  function listSection() {
    var all = clients().filter(function (c) {
      if (!q) return true;
      return String(c.name).indexOf(q) > -1 || String(c.phone).indexOf(q) > -1;
    });
    var h = '<div class="card"><div class="field"><label for="crm-q">دور على عميل</label>' +
      '<input class="input" id="crm-q" value="' + esc(q) + '" placeholder="اسم أو رقم" data-act="crm-search"></div></div>';
    h += '<div class="sec-title">العملاء (' + nfmt(all.length) + ')</div>';
    if (!all.length) return h + emptyBox('people', 'مفيش عملاء', 'ضيف عميل أو استوردهم من ملف.');
    return h + all.map(clientCard).join('');
  }

  function dueSection() {
    var list = dueList();
    var h = '<div class="card"><div class="field"><label for="crm-months">كل كام شهر يتغير الفلتر</label>' +
      '<input class="input" id="crm-months" inputmode="numeric" value="' + esc(crm().filterMonths) + '" dir="ltr"></div>' +
      '<div class="hint">بيتحسب من تاريخ آخر طلب فيه فلتر أو شمعة.</div>' +
      '<div class="btn-row"><button class="btn xs" data-act="crm-save-months">حفظ</button></div></div>';
    h += '<div class="sec-title">مستحقين التغيير (' + nfmt(list.length) + ')</div>';
    if (!list.length) return h + emptyBox('bell', 'مفيش حد مستحق', 'محدش عليه تغيير فلتر الشهر ده.');
    return h + list.map(function (x) {
      var wa = 'https://wa.me/2' + String(x.client.phone).replace(/\D/g, '') + '?text=' + encodeURIComponent('أهلاً ' + x.client.name + '، موعد تغيير فلتر المياه عندك. تحب نحجزلك ميعاد؟');
      return '<div class="card" style="padding:12px;margin-bottom:8px">' +
        '<div style="font-weight:800">' + esc(x.client.name) + (x.overdue ? ' <span class="pill bad">متأخر</span>' : '') + '</div>' +
        '<div style="font-size:12px;color:var(--muted)">' + phoneHTML(x.client.phone) + ' · مستحق ' + fmtDay(x.due) + '</div>' +
        '<div class="btn-row" style="margin-top:8px"><a class="btn xs" href="' + wa + '" target="_blank" rel="noopener">واتساب</a>' +
        '<button class="btn xs soft" data-act="crm-log" data-id="' + esc(x.client.id) + '">سجل تواصل</button></div></div>';
    }).join('');
  }

  function crmHTML(u) {
    if (!u || u.role !== 'admin') return emptyBox('lock', 'مش متاح', 'ملفات العملاء والمتابعة للإدارة.');
    var extra = window.__AQCSEC || {};
    var due = dueList().length, open = openComplaints().length;
    var h = '<div class="page-head"><div><h1 class="page-title">العملاء والمتابعة</h1>' +
      '<div class="page-sub">سجل التواصل، التتبع، تغيير الفلتر، والتقييمات</div></div>' +
      (due ? '<span class="pill warn" style="margin-inline-start:auto">' + nfmt(due) + ' مستحق</span>' : '') + '</div>';
    h += '<div class="seg" style="margin-bottom:14px;flex-wrap:wrap">' +
      segBtn('list', 'العملاء') + segBtn('due', 'تغيير فلتر', due) +
      (extra.winback ? segBtn('winback', 'مسترجعين') : '') +
      (extra.complaints ? segBtn('complaints', 'شكاوى', open) : '') +
      (extra.import ? segBtn('import', 'استيراد') : '') + '</div>';
    if (sec !== 'list' && sec !== 'due' && extra[sec]) return h + extra[sec]();
    if (sec === 'due') return h + dueSection();
    return h + listSection();
  }

  function trackLink(orderId) {
    var base = location.href.split('?')[0].split('#')[0].replace(/[^/]*$/, '');
    return base + 'track.html?o=' + encodeURIComponent(orderId);
  }

  function addLog(el) {
    var id = el && el.dataset ? el.dataset.id : '';
    var c = userById(id);
    if (!c) return;
    var kindRaw = window.prompt('نوع التواصل: 1 مكالمة، 2 زيارة، 3 ملاحظة', '1');
    if (kindRaw === null) return;
    var k = String(kindRaw).trim();
    var kind = k === '2' ? 'visit' : (k === '3' ? 'note' : 'call');
    var text = window.prompt('اكتب ملخص قصير', '');
    if (text === null) return;
    text = String(text).trim();
    if (!text) { toast('اكتب حاجة في الملاحظة', 'err'); return; }
    var list = crm().contacts[id];
    if (!Array.isArray(list)) list = crm().contacts[id] = [];
    list.push({ id: uid('ct'), kind: kind, text: text, at: Date.now(), by: me() ? me().id : null });
    persistOrWarn();
    render();
    toast('اتسجل التواصل مع ' + c.name, 'ok');
  }

  function copyRef(el) {
    var c = userById(el && el.dataset ? el.dataset.id : '');
    if (!c) return;
    var code = refCode(c), pct = Number(crm().referralPercent || 10);
    copyText(code + ' — خصم ' + pct + '% لأي حد يجيبه');
    toast('كود الإحالة: ' + code, 'ok');
  }

  function copyTrack(el) {
    var id = el && el.dataset ? el.dataset.id : '';
    if (!orderById(id)) return;
    copyText(trackLink(id));
    toast('اتنسخ لينك التتبع', 'ok');
  }

  function waClient(el) {
    var c = userById(el && el.dataset ? el.dataset.id : '');
    if (!c) return;
    window.open('https://wa.me/2' + String(c.phone).replace(/\D/g, ''), '_blank', 'noopener');
  }

  function saveMonths() {
    var v = Number((document.getElementById('crm-months') || {}).value);
    if (!(v > 0 && v < 60)) { toast('اكتب عدد شهور صحيح', 'err'); return; }
    crm().filterMonths = v;
    persistOrWarn();
    render();
    toast('كل ' + nfmt(v) + ' شهر', 'ok');
  }

  window.__AQC = {
    crm: crm, clients: clients, ordersOf: ordersOf, lastOrder: lastOrder,
    contactsOf: contactsOf, complaintsOf: complaintsOf, openComplaints: openComplaints,
    dueList: dueList, winbackList: winbackList, refCode: refCode, syncReferrals: syncReferrals,
    trackLink: trackLink, stars: stars,
    render: function () { render(); }, toast: toast
  };

  function install() {
    actions['crm-tab'] = function (el) { sec = el.dataset.sec || 'list'; render(); };
    actions['crm-search'] = function (el) { q = (el.value || '').trim(); render(); };
    actions['crm-log'] = addLog;
    actions['crm-ref'] = copyRef;
    actions['crm-track'] = copyTrack;
    actions['crm-wa'] = waClient;
    actions['crm-save-months'] = saveMonths;

    var prevRender = window.render;
    window.render = function (opts) {
      if (ui.tab === 'customers') {
        var keep = ui.tab;
        ui.tab = 'home';
        prevRender.call(this, { animate: false });
        ui.tab = keep;
        var main = document.getElementById('main');
        if (main) main.innerHTML = crmHTML(me());
        return;
      }
      return prevRender.apply(this, arguments);
    };

    var prevMore = window.moreScreen;
    window.moreScreen = function (u) {
      var html = prevMore ? prevMore(u) : '';
      if (u && u.role === 'admin') {
        var due = dueList().length, open = openComplaints().length, badge = due + open;
        var row = '<div class="sec-title">العملاء والمتابعة</div><div class="list">' +
          '<button class="row" data-act="tab" data-tab="customers"><div class="thumb violet">' + icon('people', 20) + '</div>' +
          '<div class="row-main"><div class="row-title">العملاء والمتابعة</div><div class="row-sub">سجل تواصل، تتبع، تغيير فلتر، شكاوى</div></div>' +
          '<div class="row-end">' + (badge ? '<span class="pill ' + (due ? 'warn' : 'bad') + '">' + nfmt(badge) + '</span>' : '') + '<span class="chev">' + icon('chev', 16) + '</span></div></button></div>';
        html = html.replace('<div class="sec-title">أدوات</div>', row + '<div class="sec-title">أدوات</div>');
      }
      return html;
    };

    setTimeout(syncReferrals, 4000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
