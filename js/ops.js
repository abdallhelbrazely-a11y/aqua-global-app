/* Aqua Global — daily operations: shift close, technician commission, new-order alert, shop screen */
(function () {
  'use strict';
  var sec = 'shift';

  function ops() {
    var s = state.settings;
    if (!s.ops || typeof s.ops !== 'object') s.ops = {};
    var o = s.ops;
    if (!Array.isArray(o.shifts)) o.shifts = [];
    if (!o.commission || typeof o.commission !== 'object') o.commission = { type: 'percent', value: 10 };
    if (typeof o.alert !== 'boolean') o.alert = true;
    return o;
  }
  function todayStart() { return startOfDay(Date.now()); }
  function monthStart() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }
  function todayOrders() {
    var t = todayStart();
    return (state.orders || []).filter(function (o) { return (o.createdAt || 0) >= t && o.status !== 'cancelled'; });
  }
  function cardToday() {
    var t = todayStart();
    return ((state.settings.payments) || []).filter(function (p) {
      return (p.at || 0) >= t && /card|كارت|فيزا|visa/i.test(String(p.method || p.kind || ''));
    }).reduce(function (s, p) { return s + Number(p.amount || p.total || 0); }, 0);
  }
  function num(v) { return Number(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')) || 0; }

  function shiftSection() {
    var list = todayOrders();
    var total = list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    var last = ops().shifts.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); })[0];
    var h = '<div class="stats">' +
      statCard('طلبات النهاردة', nfmt(list.length)) +
      statCard('إجمالي النهاردة', money(total)) +
      statCard('آخر وردية', last ? fmtDay(last.at) : 'لسه') +
    '</div>';
    h += '<div class="card" style="margin-top:12px">' +
      '<div style="font-weight:800;margin-bottom:6px">إغلاق الوردية</div>' +
      '<div class="field"><label for="sh-card">مبيعات الكارت / التحويل</label>' +
        '<input class="input" id="sh-card" inputmode="decimal" dir="ltr" value="' + esc(cardToday() || '') + '"></div>' +
      '<div class="field"><label for="sh-count">الكاش اللي عدّيته في الدرج</label>' +
        '<input class="input" id="sh-count" inputmode="decimal" dir="ltr" placeholder="0"></div>' +
      '<div class="kv"><span class="k">المتوقع كاش</span><span class="v" id="sh-expected">' + money(total - cardToday()) + '</span></div>' +
      '<div class="kv"><span class="k">الفرق</span><span class="v" id="sh-diff">—</span></div>' +
      '<div class="btn-row" style="margin-top:8px"><button class="btn" data-act="sh-save">اقفل الوردية</button></div>' +
      '<div class="hint" style="margin-top:6px">المتوقع كاش = إجمالي طلبات النهاردة ناقص الكارت.</div>' +
    '</div>';
    if (ops().shifts.length) {
      h += '<div class="sec-title">آخر الورديات</div><div class="card">' +
        ops().shifts.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).slice(0, 8).map(function (s) {
          var d = Number(s.counted || 0) - Number(s.expected || 0);
          var tone = d === 0 ? 'var(--ok)' : 'var(--bad)';
          return '<div class="kv"><span class="k">' + fmtDay(s.at) + ' · ' + nfmt(s.orders) + ' طلب</span>' +
            '<span class="v">عدّيت ' + money(s.counted) + ' <span style="color:' + tone + '">(' + (d > 0 ? '+' : '') + money(d) + ')</span></span></div>';
        }).join('') + '</div>';
    }
    return h;
  }

  function calcDiff() {
    var list = todayOrders();
    var total = list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    var card = num((document.getElementById('sh-card') || {}).value);
    var counted = num((document.getElementById('sh-count') || {}).value);
    var expected = total - card;
    var expEl = document.getElementById('sh-expected');
    var diffEl = document.getElementById('sh-diff');
    if (expEl) expEl.textContent = money(expected);
    if (diffEl) {
      var d = counted - expected;
      diffEl.innerHTML = '<span style="color:' + (d === 0 ? 'var(--ok)' : 'var(--bad)') + '">' +
        (d === 0 ? 'مطابق' : (d > 0 ? 'زيادة ' : 'عجز ') + money(Math.abs(d))) + '</span>';
    }
  }

  function saveShift() {
    var list = todayOrders();
    var total = list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    var card = num((document.getElementById('sh-card') || {}).value);
    var counted = num((document.getElementById('sh-count') || {}).value);
    var expected = total - card;
    ops().shifts.push({
      id: uid('sh'), at: Date.now(), orders: list.length, total: total,
      card: card, expected: expected, counted: counted, diff: counted - expected,
      by: me() ? me().id : null
    });
    persistOrWarn();
    render();
    toast('اتقفلت الوردية — فرق ' + money(counted - expected), 'ok');
  }

  function commissionOf(tech) {
    var c = ops().commission;
    var ms = monthStart();
    var myOrders = (state.orders || []).filter(function (o) {
      return o.techId === tech.id && o.status === 'delivered' && (o.createdAt || 0) >= ms;
    });
    var base = myOrders.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    var type = c.type === 'fixed' ? 'fixed' : 'percent';
    var value = Number(c.value || 0);
    var amount = type === 'fixed' ? value * myOrders.length : base * value / 100;
    var myJobs = (state.jobs || []).filter(function (j) {
      return j.techId === tech.id && j.status === 'done' && (j.createdAt || 0) >= ms;
    });
    return { orders: myOrders.length, base: base, jobs: myJobs.length, amount: amount, type: type, value: value };
  }

  function commissionSection() {
    var c = ops().commission;
    var techs = (typeof technicians === 'function' ? technicians() : (state.users || []).filter(function (u) { return u.role === 'technician'; }));
    var total = techs.reduce(function (s, t) { return s + commissionOf(t).amount; }, 0);
    var h = '<div class="card">' +
      '<div style="font-weight:800;margin-bottom:6px">نسبة العمولة</div>' +
      '<div class="seg" style="margin-bottom:10px">' +
        '<button aria-pressed="' + (c.type !== 'fixed') + '" data-act="ops-ctype" data-type="percent">نسبة من الطلبات</button>' +
        '<button aria-pressed="' + (c.type === 'fixed') + '" data-act="ops-ctype" data-type="fixed">مبلغ ثابت لكل طلب</button>' +
      '</div>' +
      '<div class="field"><label for="cm-val">' + (c.type === 'fixed' ? 'المبلغ لكل طلب مسلّم' : 'النسبة %') + '</label>' +
        '<input class="input" id="cm-val" inputmode="decimal" dir="ltr" value="' + esc(c.value) + '"></div>' +
      '<div class="btn-row"><button class="btn xs" data-act="ops-csave">حفظ</button></div>' +
      '<div class="hint" style="margin-top:6px">بتتحسب على طلبات الشهر اللي اتسلمت واللي متسندة للفني.</div>' +
    '</div>';
    h += '<div class="stats" style="margin-top:12px">' +
      statCard('عمولات الشهر', money(total)) +
      statCard('الفنيين', nfmt(techs.length)) +
    '</div>';
    h += '<div class="sec-title">التفصيل</div>';
    if (!techs.length) return h + emptyBox('people', 'مفيش فنيين', 'ضيف فني من المستخدمين.');
    return h + techs.map(function (t) {
      var s = commissionOf(t);
      return '<div class="card" style="padding:12px;margin-bottom:8px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<div><div style="font-weight:800">' + esc(t.name) + '</div>' +
          '<div style="font-size:12px;color:var(--muted)">' + nfmt(s.orders) + ' طلب مسلّم · ' + money(s.base) + ' · ' + nfmt(s.jobs) + ' مهمة مغلقة</div></div>' +
          '<div style="font-weight:800;color:#9cc3ff">' + money(s.amount) + '</div>' +
        '</div></div>';
    }).join('');
  }

  function saveCommission() {
    var v = num((document.getElementById('cm-val') || {}).value);
    if (!(v >= 0)) { toast('اكتب رقم صحيح', 'err'); return; }
    ops().commission.value = v;
    persistOrWarn();
    render();
    toast('اتحفظت العمولة', 'ok');
  }

  var known = null;
  function beep() {
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      var ctx = new C();
      var osc = ctx.createOscillator(), g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = 'sine'; osc.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
      osc.start(); osc.stop(ctx.currentTime + 0.55);
      setTimeout(function () { try { ctx.close(); } catch (e) {} }, 900);
    } catch (e) {}
  }
  function poll() {
    var list = (state.orders || []);
    var ids = {}, fresh = [];
    list.forEach(function (o) { ids[o.id] = 1; if (known && !known[o.id] && o.status === 'new') fresh.push(o); });
    known = ids;
    if (!fresh.length) return;
    if (ops().alert) {
      beep();
      fresh.slice(0, 3).forEach(function (o) {
        var c = userById(o.clientId);
        toast('طلب جديد رقم ' + (o.code || '') + ' — ' + money(o.total) + (c ? ' · ' + c.name : ''), 'ok');
      });
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('طلب جديد — أكوا جلوبال', {
            body: (fresh[0].code ? 'رقم ' + fresh[0].code + ' · ' : '') + money(fresh[0].total),
            tag: 'aqua-order-' + fresh[0].id
          });
        } catch (e) {}
      }
    }
    if (ui.tab === 'screen' || ui.tab === 'ops') render();
  }

  function screenHTML(u) {
    var list = todayOrders().filter(function (o) { return o.status === 'new' || o.status === 'confirmed'; })
      .sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var h = '<div style="padding:6px 2px 14px;display:flex;justify-content:space-between;align-items:center">' +
      '<div><div style="font-size:26px;font-weight:900">شاشة المتجر</div>' +
      '<div style="color:var(--muted);font-size:14px">' + nfmt(list.length) + ' طلب محتاج تنفيذ</div></div>' +
      '<button class="btn xs soft" data-act="ops-exit">خروج</button></div>';
    if (!list.length) {
      return h + '<div class="card" style="text-align:center;padding:48px 16px">' +
        '<div style="font-size:44px">✅</div>' +
        '<div style="font-size:20px;font-weight:800;margin-top:8px">مفيش طلبات مستنية</div>' +
        '<div style="color:var(--muted);margin-top:4px">الشاشة هتحدّث لوحدها أول ما يجي طلب.</div></div>';
    }
    return h + list.map(function (o) {
      var c = userById(o.clientId) || {};
      var items = Array.isArray(o.items) ? o.items.length : 0;
      return '<div class="card" style="margin-bottom:12px;padding:18px;border-color:#1f7bff">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">' +
          '<div><div style="font-size:30px;font-weight:900;letter-spacing:1px">#' + esc(o.code || '—') + '</div>' +
          '<div style="font-size:18px;font-weight:800;margin-top:4px">' + esc(c.name || 'عميل') + '</div>' +
          '<div style="color:var(--muted);font-size:14px">' + nfmt(items) + ' صنف · ' + relTime(o.createdAt) + '</div></div>' +
          '<div style="font-size:24px;font-weight:900;color:#9cc3ff">' + money(o.total) + '</div>' +
        '</div>' +
        (o.note ? '<div style="margin-top:10px;font-size:15px;color:var(--muted)">📝 ' + esc(o.note) + '</div>' : '') +
        '<div class="btn-row" style="margin-top:12px">' +
          '<button class="btn" data-act="ops-accept" data-id="' + esc(o.id) + '">استلمت الطلب</button>' +
        '</div></div>';
    }).join('');
  }

  function acceptOrder(el) {
    var id = el && el.dataset ? el.dataset.id : '';
    var o = orderById(id);
    if (!o) return;
    o.status = 'confirmed';
    o.updatedAt = Date.now();
    if (!Array.isArray(o.history)) o.history = [];
    o.history.push({ status: 'confirmed', at: Date.now(), by: me() ? me().id : null });
    persistOrWarn();
    render();
    toast('اتأكد طلب ' + (o.code || ''), 'ok');
  }

  function opsHTML(u) {
    if (!u || u.role !== 'admin') return emptyBox('lock', 'مش متاح', 'التشغيل اليومي للإدارة.');
    var h = '<div class="page-head"><div><h1 class="page-title">التشغيل اليومي</h1>' +
      '<div class="page-sub">الوردية، العمولات، تنبيه الطلبات، وشاشة المتجر</div></div></div>';
    h += '<div class="seg" style="margin-bottom:14px">' +
      '<button aria-pressed="' + (sec === 'shift') + '" data-act="ops-tab" data-sec="shift">الوردية</button>' +
      '<button aria-pressed="' + (sec === 'commission') + '" data-act="ops-tab" data-sec="commission">العمولات</button>' +
      '<button aria-pressed="' + (sec === 'screen') + '" data-act="ops-tab" data-sec="screen">الشاشة والتنبيه</button>' +
    '</div>';
    if (sec === 'commission') return h + commissionSection();
    if (sec === 'screen') {
      var on = !!ops().alert;
      var perm = (typeof Notification === 'undefined') ? 'unsupported' : Notification.permission;
      h += '<div class="card">' +
        '<div style="font-weight:800;margin-bottom:6px">تنبيه الطلب الجديد</div>' +
        '<div class="kv"><span class="k">الصوت والتنبيه</span><span class="v">' + (on ? 'شغال' : 'مقفول') + '</span></div>' +
        '<div class="kv"><span class="k">إشعار المتصفح</span><span class="v">' +
          (perm === 'granted' ? 'مسموح' : (perm === 'denied' ? 'مرفوض من إعدادات المتصفح' : (perm === 'unsupported' ? 'المتصفح مش بيدعمها' : 'محتاج إذن'))) + '</span></div>' +
        '<div class="btn-row" style="margin-top:8px">' +
          '<button class="btn xs" data-act="ops-alert">' + (on ? 'اقفل التنبيه' : 'شغّل التنبيه') + '</button>' +
          (perm === 'default' ? '<button class="btn xs soft" data-act="ops-perm">اسمح بالإشعارات</button>' : '') +
          '<button class="btn xs soft" data-act="ops-test">جرّب الصوت</button>' +
        '</div>' +
        '<div class="hint" style="margin-top:6px">التنبيه بيشتغل والتطبيق مفتوح — صوت + إشعار.</div>' +
      '</div>';
      h += '<div class="card" style="margin-top:12px">' +
        '<div style="font-weight:800;margin-bottom:6px">شاشة المتجر</div>' +
        '<div class="hint">افتح الشاشة على تابلت أو موبايل في المحل وسيبها مفتوحة. بتعرض الطلبات الجديدة بأرقام كبيرة وبتتحدّث لوحدها.</div>' +
        '<div class="btn-row" style="margin-top:8px"><button class="btn" data-act="ops-screen">افتح الشاشة</button></div>' +
      '</div>';
      return h;
    }
    return h + shiftSection();
  }

  function install() {
    actions['ops-tab'] = function (el) { sec = el.dataset.sec || 'shift'; render(); };
    actions['sh-save'] = saveShift;
    actions['ops-ctype'] = function (el) { ops().commission.type = el.dataset.type === 'fixed' ? 'fixed' : 'percent'; persistOrWarn(); render(); };
    actions['ops-csave'] = saveCommission;
    actions['ops-alert'] = function () { ops().alert = !ops().alert; persistOrWarn(); render(); toast(ops().alert ? 'التنبيه شغال' : 'التنبيه مقفول', 'ok'); };
    actions['ops-perm'] = function () {
      if (typeof Notification === 'undefined') { toast('المتصفح مش بيدعم الإشعارات', 'err'); return; }
      Notification.requestPermission().then(function () { render(); });
    };
    actions['ops-test'] = function () { beep(); toast('ده صوت التنبيه', 'ok'); };
    actions['ops-screen'] = function () { ui.tab = 'screen'; render(); };
    actions['ops-exit'] = function () { ui.tab = 'ops'; sec = 'screen'; render(); };
    actions['ops-accept'] = acceptOrder;

    var prevRender = window.render;
    window.render = function (opts) {
      if (ui.tab === 'ops' || ui.tab === 'screen') {
        var keep = ui.tab;
        ui.tab = 'home';
        prevRender.call(this, { animate: false });
        ui.tab = keep;
        var main = document.getElementById('main');
        if (main) main.innerHTML = (keep === 'screen') ? screenHTML(me()) : opsHTML(me());
        var nav = document.getElementById('nav');
        if (nav) nav.style.display = (keep === 'screen') ? 'none' : '';
        return;
      }
      var nav2 = document.getElementById('nav');
      if (nav2) nav2.style.display = '';
      return prevRender.apply(this, arguments);
    };

    var prevMore = window.moreScreen;
    window.moreScreen = function (u) {
      var html = prevMore ? prevMore(u) : '';
      if (u && u.role === 'admin') {
        var row = '<div class="sec-title">التشغيل اليومي</div><div class="list">' +
          '<button class="row" data-act="tab" data-tab="ops"><div class="thumb ok">' + icon('chart', 20) + '</div>' +
          '<div class="row-main"><div class="row-title">التشغيل اليومي</div><div class="row-sub">إغلاق الوردية، عمولات الفنيين، شاشة المتجر</div></div>' +
          '<div class="row-end"><span class="chev">' + icon('chev', 16) + '</span></div></button></div>';
        html = html.replace('<div class="sec-title">أدوات</div>', row + '<div class="sec-title">أدوات</div>');
      }
      return html;
    };

    document.addEventListener('input', function (e) {
      if (e.target && (e.target.id === 'sh-count' || e.target.id === 'sh-card')) calcDiff();
    });

    setTimeout(function () { poll(); setInterval(poll, 4000); }, 3000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  window.__aquaOps = { ops: ops, poll: poll, beep: beep, commission: commissionOf };
})();
