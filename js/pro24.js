/* js/pro24.js - real-order guard, customer reviews (stars + comment), order tracking */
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
  function dt(ts) { if (!ts) return ''; try { return new Date(ts).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; } }
  function dshort(ts) { if (!ts) return ''; try { return new Date(ts).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit' }); } catch (x) { return ''; } }
  function ymd(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ico(n, s) { try { return icon(n, s || 20); } catch (x) { return ''; } }
  function statusLbl(st) { try { return (ORDER_STATUS[st] || {}).label || st || ''; } catch (x) { return st || ''; } }

  /* ============ 1) real-order guard ============ */
  function guardCfg() {
    state.settings = state.settings || {};
    var g = state.settings.orderGuard;
    if (!g || typeof g !== 'object') g = state.settings.orderGuard = { hideOwner: true, strong: true, ownerPhones: '01212196436,201212196436' };
    if (g.hideOwner === undefined) g.hideOwner = true;
    if (g.strong === undefined) g.strong = true;
    if (!g.ownerPhones) g.ownerPhones = '01212196436,201212196436';
    return g;
  }
  function isTestOrder(o) { return /^\s*TEST-/i.test(String((o && o.code) || '')); }
  function ownerIdMap() {
    var g = guardCfg();
    var phones = String(g.ownerPhones || '').split(/[,\s]+/).map(digits).filter(function (x) { return x.length >= 8; });
    var ids = {};
    (state.users || []).forEach(function (u) {
      if (!u || !u.id) return;
      if (u.role === 'admin') ids[u.id] = true;
      var ph = digits(u.phone);
      if (ph && phones.some(function (p) { return ph === p || ph.slice(-10) === p.slice(-10); })) ids[u.id] = true;
    });
    return ids;
  }
  function isOwnerOrder(o) { if (!o) return false; var ids = ownerIdMap(); return !!ids[o.clientId]; }

  function reasons() {
    state.settings = state.settings || {};
    if (!state.settings.cancelReasons || !state.settings.cancelReasons.length) {
      state.settings.cancelReasons = ['العميل غيّر رأيه', 'السعر غالي', 'تأخير في التوصيل', 'طلب بالغلط', 'مشكلة في المخزون'];
    }
    return state.settings.cancelReasons;
  }
  function cancelStats() {
    try { if (window.aquaPro23 && window.aquaPro23.cancelStats) return window.aquaPro23.cancelStats(); } catch (x) {}
    var os = (state.orders || []).filter(function (o) { return o && o.status === 'cancelled'; });
    var counts = {};
    os.forEach(function (o) { var r = o.cancelReason || 'من غير سبب'; counts[r] = (counts[r] || 0) + 1; });
    return { total: os.length, rows: Object.keys(counts).map(function (k) { return { reason: k, n: counts[k] }; }).sort(function (a, b) { return b.n - a.n; }) };
  }
  function openOrders() {
    return (state.orders || []).filter(function (o) { return o && o.status !== 'cancelled' && o.status !== 'delivered'; });
  }
  function cancelScreen() {
    var g = guardCfg();
    var rs = reasons();
    var st = cancelStats();
    var all = openOrders();
    var hidden = 0;
    var list = all.filter(function (o) {
      if (g.hideOwner && isOwnerOrder(o)) { hidden++; return false; }
      return true;
    }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>حماية الأوردرات</h3>'
      + '<div class="hint">عشان مايتلغيش أوردر عميل بالغلط وأنت بتجرب.</div>'
      + '<div style="margin-top:8px"><label class="hint"><input type="checkbox" id="aq24-hide" ' + (g.hideOwner ? 'checked' : '') + '> إخفاء أوردرات صاحب المشروع من قائمة الإلغاء</label></div>'
      + '<div style="margin-top:6px"><label class="hint"><input type="checkbox" id="aq24-strong" ' + (g.strong ? 'checked' : '') + '> تأكيد قوي قبل إلغاء أوردر عميل (اكتب رقم الأوردر)</label></div>'
      + '<div style="margin-top:8px"><label class="hint">أرقام صاحب المشروع (بينهم فاصلة)</label><br><input id="aq24-owner" value="' + e(g.ownerPhones) + '" style="width:100%;padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15)"></div>'
      + '<div style="margin-top:10px"><button class="b2" data-act="aq24-g-save">حفظ الحماية</button></div></div>';
    h += '<div class="c2"><h3>أسباب الإلغاء</h3><div class="hint">القائمة دي بتظهر لما تلغي أوردر.</div>'
      + '<div style="margin-top:8px">' + rs.map(function (r) { return '<span class="pill" style="margin:2px">' + e(r) + ' <button class="b2 sm gh" style="padding:0 6px;margin:0" data-act="aq24-rs-del" data-r="' + e(r) + '">×</button></span>'; }).join('') + '</div>'
      + '<div style="margin-top:8px"><input id="aq24-rs-new" placeholder="سبب جديد" style="padding:8px;border-radius:10px;border:1px solid rgba(0,0,0,.15);width:60%"><button class="b2 sm" data-act="aq24-rs-add" style="margin-inline-start:6px">ضيف</button></div></div>';
    h += '<div class="c2"><h3>تحليل أسباب الإلغاء</h3>';
    if (!st.total) h += '<div class="hint">مفيش أوردرات ملغية لسه.</div>';
    else {
      h += '<div class="hint">إجمالي الملغي: ' + st.total + '</div>';
      st.rows.forEach(function (r) {
        var w = Math.round((r.n / st.total) * 100);
        h += '<div style="margin-top:8px"><div class="hint">' + e(r.reason) + ' — ' + r.n + ' (' + w + '%)</div>'
          + '<div style="height:8px;border-radius:6px;background:rgba(179,38,30,.15)"><div style="height:8px;border-radius:6px;background:#b3261e;width:' + w + '%"></div></div></div>';
      });
    }
    h += '</div>';
    h += '<div class="c2"><h3>إلغاء أوردر</h3>';
    if (hidden) h += '<div class="hint">متخفي ' + hidden + ' أوردر لصاحب المشروع. تقدر تظهرهم من إعدادات الحماية فوق.</div>';
    if (!list.length) h += '<div class="hint">مفيش أوردرات مفتوحة.</div>';
    else {
      h += '<div class="scroll"><table><tr><th>أوردر</th><th>السبب</th><th></th></tr>';
      list.forEach(function (o) {
        var c = userById(o.clientId);
        var test = isTestOrder(o);
        h += '<tr><td>' + e(o.code || '') + (test ? ' <span class="pill">تجربة</span>' : '') + '<div class="hint">' + e(c ? c.name : '') + ' · ' + money(o.total) + '</div></td>'
          + '<td><select data-act="aq24-pick" data-id="' + e(o.id) + '" style="font-size:12px;padding:6px;border-radius:8px">'
          + rs.map(function (r) { return '<option>' + e(r) + '</option>'; }).join('')
          + '</select></td>'
          + '<td><button class="b2 sm" data-act="aq24-cancel" data-id="' + e(o.id) + '">إلغاء</button></td></tr>';
      });
      h += '</table></div>';
    }
    h += '</div></div>';
    return h;
  }

  function modal(inner) {
    closeModal();
    var wrap = document.createElement('div');
    wrap.id = 'aq24-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:90;background:rgba(2,4,8,.66);display:flex;align-items:center;justify-content:center;padding:14px';
    wrap.innerHTML = '<div class="card" style="max-width:460px;width:100%;max-height:86vh;overflow:auto">' + inner + '</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (ev) { if (ev.target === wrap) closeModal(); });
    return wrap;
  }
  function closeModal() { var m = document.getElementById('aq24-modal'); if (m && m.parentNode) m.parentNode.removeChild(m); }

  function doCancel(o, reason) {
    o.status = 'cancelled';
    o.cancelReason = reason;
    o.updatedAt = Date.now();
    o.history = o.history || [];
    o.history.push({ status: 'cancelled', at: Date.now(), reason: reason });
    save(); log('إلغاء أوردر', (o.code || '') + ' — ' + reason);
    closeModal(); render();
    ok('اتلغي الأوردر ' + (o.code || '') + ' — ' + reason);
  }
  function askCancel(o, reason) {
    var c = userById(o.clientId);
    var html = '<h3 style="margin:0 0 6px">تأكيد إلغاء أوردر عميل</h3>'
      + '<div class="hint">أوردر رقم <b>' + e(o.code) + '</b> لـ ' + e(c ? c.name : '') + ' — ' + money(o.total) + '</div>'
      + '<div class="hint" style="margin-top:6px">ده أوردر عميل حقيقي. لو اتلغى هيتلغى فعلاً، فاكتب رقم الأوردر للتأكيد.</div>'
      + '<div class="hint" style="margin-top:6px">السبب: <b>' + e(reason) + '</b></div>'
      + '<input id="aq24-ask" inputmode="numeric" placeholder="اكتب ' + e(o.code) + '" style="margin-top:10px;width:100%;padding:10px;border-radius:10px;border:1px solid rgba(0,0,0,.15)">'
      + '<div id="aq24-ask-err" class="hint" style="color:#e0533f;margin-top:6px;display:none">الرقم مش مطابق.</div>'
      + '<div style="display:flex;gap:8px;margin-top:12px"><button class="b2" data-act="aq24-ask-go" data-id="' + e(o.id) + '">إلغاء الأوردر</button>'
      + '<button class="b2 gh" data-act="aq24-close">رجوع</button></div>';
    modal(html);
  }

  /* ============ 2) reviews ============ */
  function ratingRows() {
    var rows = [];
    (state.jobs || []).forEach(function (j) {
      if (!j || !j.rating) return;
      rows.push({ kind: 'job', id: j.id, code: j.code, type: j.type || 'صيانة', stars: Number(j.rating) || 0, text: j.ratingText || '', at: j.ratingAt || j.updatedAt || j.createdAt || 0, userId: j.clientId });
    });
    (state.orders || []).forEach(function (o) {
      if (!o || !o.rating) return;
      rows.push({ kind: 'order', id: o.id, code: o.code, type: 'طلب', stars: Number(o.rating) || 0, text: o.ratingText || '', at: o.ratingAt || o.updatedAt || o.createdAt || 0, userId: o.clientId });
    });
    return rows.sort(function (a, b) { return b.at - a.at; });
  }
  function ratingStats() {
    var rows = ratingRows();
    var dist = [0, 0, 0, 0, 0];
    var sum = 0;
    rows.forEach(function (r) { var s = Math.min(5, Math.max(1, Math.round(r.stars || 0))); dist[s - 1]++; sum += s; });
    return { n: rows.length, avg: rows.length ? sum / rows.length : 0, dist: dist };
  }
  function starsHTML(n) {
    var h = '';
    for (var i = 1; i <= 5; i++) h += '<span style="color:' + (i <= n ? '#f0b429' : 'rgba(140,150,165,.45)') + '">★</span>';
    return h;
  }
  function reviewsScreen() {
    var st = ratingStats();
    var rows = ratingRows();
    var h = '<div class="aq20">';
    h += '<div class="c2"><h3>آراء العملاء</h3>';
    if (!st.n) h += '<div class="hint">لسه مفيش تقييمات. أول ما عميل يقيّم زيارة أو أوردر هيظهر هنا.</div>';
    else {
      h += '<div style="display:flex;align-items:center;gap:12px;margin-top:4px"><div style="font-size:34px;font-weight:900;line-height:1">' + st.avg.toFixed(1) + '</div>'
        + '<div><div style="font-size:18px">' + starsHTML(Math.round(st.avg)) + '</div><div class="hint">' + st.n + ' تقييم</div></div></div>';
      h += '<div style="margin-top:10px">';
      for (var i = 5; i >= 1; i--) {
        var n = st.dist[i - 1];
        var w = st.n ? Math.round((n / st.n) * 100) : 0;
        h += '<div style="display:flex;align-items:center;gap:8px;margin-top:4px"><span class="hint" style="width:26px">' + i + '★</span>'
          + '<div style="flex:1;height:8px;border-radius:6px;background:rgba(10,125,140,.15)"><div style="height:8px;border-radius:6px;background:#0a7d8c;width:' + w + '%"></div></div>'
          + '<span class="hint" style="width:26px">' + n + '</span></div>';
      }
      h += '</div>';
    }
    h += '</div>';
    var low = rows.filter(function (r) { return r.stars <= 3; });
    if (low.length) {
      h += '<div class="c2"><h3>محتاجين متابعة</h3><div class="hint">تقييمات ٣ نجوم أو أقل — أحسن حاجة تكلمهم.</div>';
      low.slice(0, 5).forEach(function (r) {
        var c = userById(r.userId);
        h += '<div style="margin-top:8px"><div>' + starsHTML(r.stars) + ' <b>' + e(c ? c.name : 'عميل') + '</b></div>'
          + '<div class="hint">' + e(r.type) + ' ' + e(r.code || '') + ' · ' + dshort(r.at) + (r.text ? ' — ' + e(r.text) : '') + '</div></div>';
      });
      h += '</div>';
    }
    h += '<div class="c2"><h3>كل التقييمات</h3>';
    if (!rows.length) h += '<div class="hint">—</div>';
    rows.slice(0, 40).forEach(function (r) {
      var c = userById(r.userId);
      h += '<div style="padding:8px 0;border-bottom:1px solid rgba(140,150,165,.14)">'
        + '<div style="display:flex;justify-content:space-between;gap:8px"><div>' + starsHTML(r.stars) + ' <b>' + e(c ? c.name : 'عميل') + '</b></div><div class="hint">' + dshort(r.at) + '</div></div>'
        + '<div class="hint">' + e(r.type) + (r.code ? ' ' + e(r.code) : '') + '</div>'
        + (r.text ? '<div style="margin-top:4px;font-size:13px">' + e(r.text) + '</div>' : '<div class="hint" style="margin-top:4px">من غير تعليق</div>')
        + '</div>';
    });
    h += '</div></div>';
    return h;
  }

  var rateState = { kind: '', id: '', stars: 0, text: '' };
  function rateModal() {
    var t = rateState.kind === 'job' ? jobById(rateState.id) : orderById(rateState.id);
    var code = t ? t.code : '';
    var h = '<h3 style="margin:0 0 6px">قيّم الخدمة</h3><div class="hint">' + (rateState.kind === 'job' ? 'زيارة ' : 'أوردر ') + e(code) + '</div>'
      + '<div style="display:flex;gap:4px;margin-top:10px">'
      + [1, 2, 3, 4, 5].map(function (n) { return '<button data-act="aq24-star" data-n="' + n + '" style="background:none;border:0;padding:0;font-size:30px;line-height:1;color:' + (n <= rateState.stars ? '#f0b429' : 'rgba(140,150,165,.45)') + '">★</button>'; }).join('')
      + '</div>'
      + '<textarea id="aq24-rtxt" placeholder="اكتب رأيك في الخدمة (اختياري)" style="margin-top:10px;width:100%;min-height:70px;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15);font-family:inherit;font-size:13px">' + e(rateState.text) + '</textarea>'
      + '<div style="display:flex;gap:8px;margin-top:12px"><button class="b2" data-act="aq24-rate-save">حفظ التقييم</button><button class="b2 gh" data-act="aq24-close">إلغاء</button></div>';
    modal(h);
  }

  /* ============ 3) order tracking ============ */
  function findOrder(code) {
    var c = digits(code);
    if (!c) return null;
    var list = state.orders || [];
    for (var i = 0; i < list.length; i++) {
      if (digits(list[i].code) === c) return list[i];
    }
    return null;
  }
  function histAt(o, st) {
    var hs = (o.history || []).filter(function (x) { return x && x.status === st && x.at; });
    return hs.length ? hs[hs.length - 1].at : 0;
  }
  function trackScreen() {
    var code = (ui.aq24Track || '').toString();
    var o = code ? findOrder(code) : null;
    var u = meU();
    var h = '<div class="aq20"><div class="c2"><h3>تتبع الطلب</h3>'
      + '<div class="hint">اكتب رقم الطلب اللي وصلك في الفاتورة وشوف وصل لفين.</div>'
      + '<div style="margin-top:8px;display:flex;gap:6px"><input id="aq24-code" value="' + e(code) + '" inputmode="numeric" placeholder="رقم الطلب" style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15)">'
      + '<button class="b2" data-act="aq24-track-go">تتبع</button></div></div>';
    if (code && !o) {
      h += '<div class="c2"><div class="hint">مفيش طلب بالرقم ' + e(code) + '. راجع الرقم أو كلمنا.</div></div>';
    }
    if (o) {
      var flow = ['new', 'confirmed', 'ready', 'delivered'];
      var cur = flow.indexOf(o.status);
      var cancelled = o.status === 'cancelled';
      h += '<div class="c2"><h3>طلب رقم ' + e(o.code) + '</h3>'
        + '<div class="hint">' + statusLbl(o.status) + ' · ' + money(o.total) + ' · ' + dshort(o.createdAt) + '</div>'
        + '<div style="margin-top:12px">';
      flow.forEach(function (st, i) {
        var at = histAt(o, st);
        var done = !cancelled && cur >= i;
        var isCur = !cancelled && cur === i;
        var col = done ? '#0a7d8c' : 'rgba(140,150,165,.35)';
        h += '<div style="display:flex;gap:10px;align-items:flex-start;' + (i ? 'margin-top:10px' : '') + '">'
          + '<div style="width:14px;height:14px;border-radius:50%;margin-top:3px;background:' + col + ';' + (isCur ? 'box-shadow:0 0 0 4px rgba(10,125,140,.18)' : '') + '"></div>'
          + '<div><div style="font-weight:800;font-size:13.5px;color:' + (done ? 'inherit' : 'var(--muted)') + '">' + statusLbl(st) + '</div>'
          + '<div class="hint">' + (at ? dt(at) : (done ? '—' : 'لسه')) + '</div></div></div>';
      });
      if (cancelled) {
        h += '<div style="margin-top:12px;display:flex;gap:10px;align-items:flex-start"><div style="width:14px;height:14px;border-radius:50%;margin-top:3px;background:#b3261e"></div>'
          + '<div><div style="font-weight:800;font-size:13.5px">ملغي</div><div class="hint">' + e(o.cancelReason || '') + ' · ' + dt(histAt(o, 'cancelled')) + '</div></div></div>';
      }
      h += '</div></div>';
      h += '<div class="c2"><h3>تفاصيل الطلب</h3>';
      (o.items || []).forEach(function (it) { h += '<div class="hint">' + e(it.name) + ' × ' + num(it.qty) + ' — ' + money((Number(it.price) || 0) * (Number(it.qty) || 0)) + '</div>'; });
      h += '<div class="hint" style="margin-top:6px">الإجمالي: <b>' + money(o.total) + '</b></div>';
      if (o.address) h += '<div class="hint">العنوان: ' + e(o.address) + '</div>';
      var ph = digits((state.settings || {}).phone);
      if (ph) h += '<div style="margin-top:10px"><a class="b2" style="display:inline-block;text-decoration:none" href="https://wa.me/' + (ph.indexOf('0') === 0 ? '2' + ph : ph) + '?text=' + encodeURIComponent('استفسار عن طلب رقم ' + (o.code || '')) + '" target="_blank" rel="noopener">كلّمنا على واتساب</a></div>';
      h += '</div>';
    }
    var mine = (state.orders || []).filter(function (x) { return x && x.clientId === u.id; }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }).slice(0, 5);
    if (mine.length) {
      h += '<div class="c2"><h3>طلباتي</h3>';
      mine.forEach(function (x) {
        h += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(140,150,165,.14)">'
          + '<div><b>' + e(x.code) + '</b><div class="hint">' + statusLbl(x.status) + ' · ' + money(x.total) + '</div></div>'
          + '<button class="b2 sm" data-act="aq24-track" data-code="' + e(x.code) + '">تتبع</button></div>';
      });
      h += '</div>';
    }
    return h + '</div>';
  }

  /* ============ client cards + more rows ============ */
  function clientCards(u) {
    var h = '';
    h += '<div class="card" style="margin-top:12px">'
      + '<div style="display:flex;gap:10px;align-items:center"><div class="thumb ok">' + ico('box', 20) + '</div>'
      + '<div style="flex:1"><div style="font-weight:800;font-size:14px">تتبع أوردر</div><div class="hint">اكتب رقم الطلب وشوف وصل لفين</div></div></div>'
      + '<button class="btn soft block" style="margin-top:10px" data-act="aq24-open-track">تتبع أوردر</button></div>';
    var unrated = (state.orders || []).filter(function (o) { return o && o.clientId === u.id && o.status === 'delivered' && !o.rating; })[0];
    if (unrated) {
      h += '<div class="card" style="margin-top:12px;border-color:var(--warn-soft)">'
        + '<div style="display:flex;gap:10px;align-items:center"><div class="thumb warn">' + ico('star', 20) + '</div>'
        + '<div style="flex:1"><div style="font-weight:800;font-size:14px">قيّم طلبك رقم ' + e(unrated.code) + '</div><div class="hint">رأيك بيساعدنا نحسّن الخدمة</div></div></div>'
        + '<button class="btn soft block" style="margin-top:10px" data-act="aq24-rate" data-kind="order" data-id="' + e(unrated.id) + '">قيّم الخدمة</button></div>';
    }
    return h;
  }
  function moreRows() {
    return '<div class="list" style="margin-top:10px">'
      + '<button class="row" data-act="tab" data-tab="reviews"><div class="thumb ok">' + ico('star', 20) + '</div><div class="row-main"><div class="row-title">آراء العملاء</div><div class="row-sub">نجوم وتعليقات وتقييمات محتاجة متابعة</div></div><span class="chev">' + ico('chev', 16) + '</span></button>'
      + '<button class="row" data-act="tab" data-tab="track"><div class="thumb">' + ico('box', 20) + '</div><div class="row-main"><div class="row-title">تتبع أوردر</div><div class="row-sub">اكتب رقم الطلب وشوف مراحله</div></div><span class="chev">' + ico('chev', 16) + '</span></button>'
      + '</div>';
  }

  /* ============ hook screen ============ */
  function hook() {
    if (typeof window.screen !== 'function' || window.screen.__pro24) return;
    var prev = window.screen;
    var w = function (u) {
      try {
        if (ui.tab === 'cancelwhy') return cancelScreen();
        if (ui.tab === 'reviews') return reviewsScreen();
        if (ui.tab === 'track') return trackScreen();
      } catch (x) {}
      var h = prev.apply(this, arguments);
      try {
        if (u && u.role === 'client' && ui.tab === 'home') h = h + clientCards(u);
        if (u && u.role !== 'client' && ui.tab === 'more') h = h + moreRows();
      } catch (x) {}
      return h;
    };
    w.__pro24 = true;
    window.screen = w;
  }
  hook();

  /* ============ events ============ */
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act') || '';
    if (act.indexOf('aq24') !== 0) return;

    if (act === 'aq24-close') { ev.preventDefault(); closeModal(); return; }
    if (act === 'aq24-g-save') {
      ev.preventDefault();
      var g = guardCfg();
      g.hideOwner = !!(($('#aq24-hide') || {}).checked);
      g.strong = !!(($('#aq24-strong') || {}).checked);
      g.ownerPhones = String((($('#aq24-owner') || {}).value) || '').trim() || g.ownerPhones;
      save(); ok('اتحفظت إعدادات الحماية'); render(); return;
    }
    if (act === 'aq24-rs-add') {
      ev.preventDefault();
      var v = String((($('#aq24-rs-new') || {}).value) || '').trim();
      if (!v) { bad('اكتب السبب'); return; }
      var rs = reasons(); if (rs.indexOf(v) < 0) rs.push(v);
      save(); ok('اتضاف'); render(); return;
    }
    if (act === 'aq24-rs-del') {
      ev.preventDefault();
      var r = t.getAttribute('data-r');
      state.settings.cancelReasons = reasons().filter(function (x) { return x !== r; });
      save(); ok('اتشال'); render(); return;
    }
    if (act === 'aq24-cancel') {
      ev.preventDefault();
      var id = t.getAttribute('data-id');
      var o = orderById(id);
      if (!o) { bad('الأوردر مش موجود'); return; }
      var sel = document.querySelector('select[data-act="aq24-pick"][data-id="' + id + '"]');
      var reason = (sel && sel.value) || reasons()[0] || 'من غير سبب';
      var gc = guardCfg();
      if (isTestOrder(o) || !gc.strong) {
        if (t.getAttribute('data-c') !== '1') {
          t.setAttribute('data-c', '1'); t.textContent = 'متأكد؟';
          setTimeout(function () { t.textContent = 'إلغاء'; t.removeAttribute('data-c'); }, 4000);
          return;
        }
        doCancel(o, reason); return;
      }
      askCancel(o, reason); return;
    }
    if (act === 'aq24-ask-go') {
      ev.preventDefault();
      var oid = t.getAttribute('data-id');
      var ord = orderById(oid);
      if (!ord) { bad('الأوردر مش موجود'); return; }
      var typed = digits((($('#aq24-ask') || {}).value) || '');
      if (!typed || typed !== digits(ord.code)) {
        var er = $('#aq24-ask-err'); if (er) er.style.display = 'block';
        return;
      }
      var sel2 = document.querySelector('select[data-act="aq24-pick"][data-id="' + oid + '"]');
      var rs2 = (sel2 && sel2.value) || reasons()[0] || 'من غير سبب';
      doCancel(ord, rs2); return;
    }
    if (act === 'aq24-rate') {
      ev.preventDefault();
      rateState = { kind: t.getAttribute('data-kind') || 'order', id: t.getAttribute('data-id') || '', stars: 0, text: '' };
      rateModal(); return;
    }
    if (act === 'aq24-star') {
      ev.preventDefault();
      var box = $('#aq24-rtxt'); if (box) rateState.text = box.value;
      rateState.stars = Number(t.getAttribute('data-n')) || 0;
      rateModal(); return;
    }
    if (act === 'aq24-rate-save') {
      ev.preventDefault();
      var b = $('#aq24-rtxt'); if (b) rateState.text = b.value;
      if (!rateState.stars) { bad('اختار عدد النجوم الأول'); return; }
      var tgt = rateState.kind === 'job' ? jobById(rateState.id) : orderById(rateState.id);
      if (!tgt) { bad('العنصر مش موجود'); return; }
      tgt.rating = rateState.stars;
      tgt.ratingText = String(rateState.text || '').trim();
      tgt.ratingAt = Date.now();
      tgt.updatedAt = Date.now();
      save(); log('تقييم', (tgt.code || '') + ' — ' + rateState.stars + '/5');
      try { admins().forEach(function (a) { notify(a.id, 'rating', 'تقييم جديد (' + rateState.stars + '/5)', (tgt.code || '') + (tgt.ratingText ? ' — ' + tgt.ratingText : ''), { tab: 'reviews' }); }); } catch (x) {}
      closeModal(); render(); ok('شكراً على تقييمك'); return;
    }
    if (act === 'aq24-open-track') { ev.preventDefault(); ui.aq24Track = ''; ui.tab = 'track'; render({ animate: true }); return; }
    if (act === 'aq24-track-go') {
      ev.preventDefault();
      ui.aq24Track = String((($('#aq24-code') || {}).value) || '').trim();
      render(); return;
    }
    if (act === 'aq24-track') { ev.preventDefault(); ui.aq24Track = t.getAttribute('data-code') || ''; ui.tab = 'track'; render({ animate: true }); return; }
  }, false);

  /* comment box on the existing job/order rating sheet */
  function injectComment() {
    var layer = document.getElementById('layers');
    if (!layer) return;
    var f = layer.querySelector('form');
    if (!f || !f.elements || !f.elements.stars) return;
    if (document.getElementById('aq24-comment')) return;
    var ta = document.createElement('textarea');
    ta.id = 'aq24-comment';
    ta.placeholder = 'اكتب كلمة عن الخدمة (اختياري)';
    ta.style.cssText = 'width:100%;min-height:64px;margin-top:10px;padding:9px;border-radius:10px;border:1px solid rgba(0,0,0,.15);font-family:inherit;font-size:13px';
    var btn = f.querySelector('button[type=submit]') || f.querySelector('.btn');
    if (btn && btn.parentNode) btn.parentNode.insertBefore(ta, btn); else f.appendChild(ta);
  }
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.elements || !f.elements.stars || !f.elements.id) return;
    var box = document.getElementById('aq24-comment');
    var txt = box ? String(box.value || '').trim() : '';
    if (!txt) return;
    var kind = (f.elements.kind && f.elements.kind.value) || 'job';
    var tgt = kind === 'order' ? orderById(f.elements.id.value) : jobById(f.elements.id.value);
    if (tgt) { tgt.ratingText = txt; tgt.ratingAt = Date.now(); }
  }, true);

  var mo = 0;
  if (window.MutationObserver) {
    try { new MutationObserver(function () { clearTimeout(mo); mo = setTimeout(injectComment, 120); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {}
  }

  /* ?track=CODE deep link */
  setTimeout(function () {
    try {
      var q = String(location.search || '') + String(location.hash || '');
      var m = q.match(/[?&#]track=([^&]+)/);
      if (m) {
        ui.aq24Track = decodeURIComponent(m[1]);
        ui.tab = 'track';
        render({ animate: true });
      }
    } catch (x) {}
  }, 1500);

  window.aquaPro24 = { guardCfg: guardCfg, isOwnerOrder: isOwnerOrder, isTestOrder: isTestOrder, ratingRows: ratingRows, ratingStats: ratingStats, findOrder: findOrder };
})();
