/* js/pro33.js - lapsed customers with one-tap WhatsApp */
(function () {
  'use strict';

  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(Math.round(n || 0)); }
  function money(n) { return (typeof fmtMoney === 'function') ? fmtMoney(n) : (num(n) + ' ج.م'); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function digits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function ico(n, s) { try { return icon(n, s || 18); } catch (x) { return ''; } }
  function waNum(p) { var ph = digits(p); if (!ph) return ''; return ph.indexOf('0') === 0 ? '2' + ph : ph; }
  function userById2(id) { try { return userById(id) || {}; } catch (x) { return {}; } }
  function shopName() { try { return (state.settings && state.settings.shopName) || 'أكوا جلوبال'; } catch (x) { return 'أكوا جلوبال'; } }
  function save() { try { persistOrWarn(); } catch (x) {} }

  var DAY = 86400000;

  function cfg() {
    state.settings = state.settings || {};
    var c = state.settings.lapsedCfg = state.settings.lapsedCfg || {};
    if (typeof c.days !== 'number' || !(c.days > 0)) c.days = 60;
    if (!c.msg) c.msg = 'أهلاً {name} 👋 وحشتنا في {shop}! عندنا عرض للعملاء القدام، تحب نحجزلك ميعاد صيانة أو تغيير شمعات؟';
    return c;
  }

  function rows() {
    var c = cfg();
    var last = {};
    (state.orders || []).forEach(function (o) {
      if (!o || !o.id || !o.clientId) return;
      if (String(o.status) === 'cancelled' || String(o.status) === 'canceled') return;
      var at = Number(o.createdAt || 0);
      if (!at) return;
      var r = last[o.clientId] || { id: o.clientId, at: 0, total: 0, n: 0 };
      if (at > r.at) r.at = at;
      r.total += Number(o.total || 0); r.n += 1;
      last[o.clientId] = r;
    });
    var now = Date.now();
    var out = [];
    Object.keys(last).forEach(function (k) {
      var r = last[k];
      var days = Math.floor((now - r.at) / DAY);
      if (days < c.days) return;
      var u = userById2(r.id);
      r.days = days; r.name = u.name || 'عميل'; r.phone = u.phone || '';
      out.push(r);
    });
    out.sort(function (a, b) { return b.days - a.days; });
    return out;
  }

  function msgFor(r) {
    var c = cfg();
    return String(c.msg).replace(/\{name\}/g, r.name).replace(/\{shop\}/g, shopName());
  }

  function lapsedScreen() {
    var c = cfg(), list = rows();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>عملاء غايبين</h3>'
      + '<div class="hint">عملاء اشتروا قبل كده وبقالهم فترة مجابوش. كلّمهم بعرض أو تذكير صيانة بضغطة.</div>'
      + '<div style="margin-top:10px"><label class="hint">يعتبر غايب بعد (أيام)</label><br>'
      + '<input id="aq33-days" inputmode="numeric" value="' + e(c.days) + '" style="width:100%;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<button class="b2" style="margin-top:10px;width:100%" data-act="aq33-save">حفظ المدة</button>'
      + '<div class="kpi" style="margin-top:10px"><div class="hint">عملاء غايبين</div><div style="font-weight:900;font-size:20px">' + num(list.length) + '</div></div></div>';
    h += '<div class="c2"><h3>القائمة (' + num(list.length) + ')</h3>';
    if (!list.length) h += '<div class="hint">مفيش عملاء غايبين. تمام كده.</div>';
    list.slice(0, 30).forEach(function (r) {
      var ph = waNum(r.phone || '');
      h += '<div class="row" style="width:100%;display:block">'
        + '<div style="display:flex;gap:8px;align-items:center"><div class="thumb warn">' + ico('users', 18) + '</div>'
        + '<div style="flex:1"><div style="font-weight:800">' + e(r.name) + '</div>'
        + '<div class="hint">' + (r.phone ? e(r.phone) + ' · ' : '') + 'آخر أوردر من ' + num(r.days) + ' يوم · ' + money(r.total) + ' في ' + num(r.n) + ' أوردر</div></div></div>'
        + '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">';
      if (ph) {
        h += '<a class="btn soft" style="flex:1;min-width:45%;text-align:center;text-decoration:none" href="https://wa.me/' + e(ph) + '?text=' + encodeURIComponent(msgFor(r)) + '" target="_blank" rel="noopener">واتساب عرض</a>';
        h += '<a class="btn soft" style="flex:1;min-width:45%;text-align:center;text-decoration:none" href="tel:' + e(ph) + '">اتصال</a>';
      } else h += '<span class="hint">مفيش رقم</span>';
      h += '</div></div>';
    });
    h += '</div></div>';
    return h;
  }

  function register() {
    try {
      var list = (window.aquaPro28 && window.aquaPro28.screens) || null;
      if (Array.isArray(list) && !list.some(function (s) { return s && s.t === 'lapsed'; })) {
        list.push({ t: 'lapsed', n: 'عملاء غايبين', d: 'عملاء بقالهم فترة مجابوش + عرض واتساب', i: 'users', r: 'admin' });
      }
    } catch (x) {}
  }

  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro33) return;
    var prev = window.screen;
    var w = function (u) {
      try { if (ui.tab === 'lapsed') return lapsedScreen(); } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role !== 'client' && ui.tab === 'more') {
          h = h + '<button class="row" style="width:100%" data-act="aq33-open"><div class="thumb warn">' + ico('users', 18) + '</div>'
            + '<div class="row-main"><div class="row-title">عملاء غايبين</div><div class="row-sub">بقالهم فترة مجابوش — كلّمهم بعرض</div></div><span class="chev">' + ico('chev', 16) + '</span></button>';
        }
      } catch (x) {}
      return h;
    };
    w.__pro33 = true;
    window.screen = w;
  }
  hook();
  register();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('aq33') !== 0) return;
    if (act === 'aq33-open') {
      ev.preventDefault();
      ui.tab = 'lapsed';
      try { render({ animate: true }); } catch (x) { render(); }
      return;
    }
    if (act === 'aq33-save') {
      ev.preventDefault();
      var v = Number(String(((document.getElementById('aq33-days') || {}).value) || '').trim());
      if (!(v > 0)) { try { toast('اكتب عدد أيام صحيح', 'err'); } catch (x) {} return; }
      cfg().days = v;
      save();
      ok('اتحفظ: ' + num(v) + ' يوم');
      render();
      return;
    }
  });

  window.aquaPro33 = { rows: rows, cfg: cfg, msgFor: msgFor };
})();
