/* js/pro2.js - order rating, nearest technician, slot availability, WhatsApp in order */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  function wa(phone, text) {
    var p = String(phone || '').replace(/\D/g, '');
    if (p.charAt(0) === '0') p = '2' + p;
    return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || '');
  }
  function sheetOrderId() {
    var sh = $('.sheet');
    if (!sh) return null;
    var b = sh.querySelector('[data-act="invoice-print"]') || sh.querySelector('[data-act="order-next"]');
    return b ? b.getAttribute('data-id') : null;
  }

  /* ---------- 5. rating after delivery ---------- */
  function starsHTML(cur) {
    var h = '<div class="aq-stars" role="group" aria-label="تقييم الخدمة">';
    for (var i = 1; i <= 5; i++) h += '<button type="button" class="aq-star' + (cur >= i ? ' on' : '') + '" data-act="aq-rate" data-n="' + i + '">★</button>';
    return h + '</div>';
  }
  function injectRating() {
    var sh = $('.sheet');
    if (!sh || sh.querySelector('.aq-ratebox')) return;
    var id = sheetOrderId();
    if (!id) return;
    var o = null; try { o = orderById(id); } catch (x) {}
    if (!o) return;
    var u = me();
    var box = document.createElement('div');
    box.className = 'aq-ratebox card';
    box.style.marginTop = '12px';
    if (o.status !== 'delivered') {
      if (o.rating && o.rating.stars) box.innerHTML = '<div class="kv"><span class="k">تقييم العميل</span><span class="v">' + num(o.rating.stars) + ' / 5</span></div>';
      else { box.innerHTML = ''; box.style.display = 'none'; }
    } else if (o.rating && o.rating.stars) {
      box.innerHTML = '<div class="kv"><span class="k">تقييم الخدمة</span><span class="v">' + num(o.rating.stars) + ' / 5</span></div>';
    } else if (u && u.id === o.clientId) {
      box.innerHTML = '<div class="sec-title" style="margin-top:0">قيّم الخدمة</div>' + starsHTML(0) +
        '<div class="hint">تقييمك يساعدنا نحسن الخدمة.</div>';
    } else {
      box.innerHTML = '<div class="kv"><span class="k">تقييم العميل</span><span class="v">لسه ما قيّمش</span></div>';
    }
    if (box.innerHTML) sh.appendChild(box);
  }
  function rate(n) {
    var id = sheetOrderId();
    var o = null; try { o = orderById(id); } catch (x) {}
    if (!o) { bad('الطلب مش موجود'); return; }
    o.rating = { stars: n, at: Date.now(), by: me().id };
    save(); ok('شكراً على تقييمك');
    try { render(); } catch (x) {}
    try { openSheet({ type: 'order', id: id }); } catch (x) {}
  }
  function avgRating() {
    var rs = (state.orders || []).filter(function (o) { return o && o.rating && o.rating.stars; });
    if (!rs.length) return { n: 0, avg: 0 };
    var s = rs.reduce(function (a, o) { return a + Number(o.rating.stars); }, 0);
    return { n: rs.length, avg: Math.round((s / rs.length) * 10) / 10 };
  }

  /* ---------- 6. nearest technician ---------- */
  function techs() { return (state.users || []).filter(function (u) { return u && u.role === 'technician' && u.active !== false; }); }
  function tokens(s) {
    return String(s || '').toLowerCase().replace(/[\u0640]/g, '').split(/[\s,،\-\/]+/).filter(function (w) { return w && w.length > 2; });
  }
  function suggestTech(job) {
    var list = techs();
    if (!list.length) return null;
    var jt = tokens((job && (job.address || job.area || '')) + ' ' + ((job && job.desc) || ''));
    var scored = list.map(function (t) {
      var ut = tokens((t.address || '') + ' ' + (t.area || ''));
      var score = 0;
      jt.forEach(function (w) { if (ut.indexOf(w) > -1) score += 3; });
      var open = (state.jobs || []).filter(function (j) { return j.techId === t.id && j.status !== 'done' && j.status !== 'canceled'; }).length;
      score -= open * 0.5;
      return { tech: t, score: score, open: open };
    }).sort(function (a, b) { return b.score - a.score; });
    return scored[0];
  }
  function injectTechSuggest() {
    var sh = $('.sheet');
    if (!sh || sh.querySelector('.aq-techbox')) return;
    var ttl = $('#sheet-title');
    if (!ttl || ttl.textContent.indexOf('مهمة') < 0) return;
    var u = me();
    if (!u || (u.role !== 'admin' && u.role !== 'manager')) return;
    var btn = sh.querySelector('[data-act="job-close"]') || sh.querySelector('[data-act="close-sheet"]');
    var jid = btn ? btn.getAttribute('data-id') : null;
    var job = null; try { job = jid ? (state.jobs || []).filter(function (j) { return j.id === jid; })[0] : null; } catch (x) {}
    if (!job) return;
    var s = suggestTech(job);
    var box = document.createElement('div');
    box.className = 'aq-techbox card';
    box.style.marginTop = '12px';
    if (!s) { box.innerHTML = '<div class="kv"><span class="k">توزيع الفنيين</span><span class="v">مفيش فنيين مسجلين</span></div>'; }
    else {
      box.innerHTML = '<div class="sec-title" style="margin-top:0">الفني الأقرب</div>' +
        '<div class="kv"><span class="k">' + e(s.tech.name) + '</span><span class="v">' + (s.open ? num(s.open) + ' مهمة مفتوحة' : 'فاضي') + '</span></div>' +
        '<div class="hint">' + (s.score > 0 ? 'منطقته قريبة من عنوان العميل' : 'مفيش تطابق في المنطقة، اخترته لأنه أقل زحمة') + '</div>' +
        '<div class="btn-row" style="margin-top:8px"><button class="btn xs" data-act="aq-assign" data-id="' + e(job.id) + '" data-tech="' + e(s.tech.id) + '">تعيين له</button>' +
        '<a class="btn xs soft" style="text-decoration:none" href="' + wa(s.tech.phone, 'عندك مهمة جديدة: ' + (job.desc || job.type || '') + ' — ' + (job.address || '')) + '" target="_blank" rel="noopener">بلغه واتساب</a></div>';
    }
    sh.appendChild(box);
  }
  function assign(btn) {
    var jid = btn.getAttribute('data-id'), tid = btn.getAttribute('data-tech');
    var job = (state.jobs || []).filter(function (j) { return j.id === jid; })[0];
    if (!job) { bad('المهمة مش موجودة'); return; }
    job.techId = tid; save(); ok('تم تعيين الفني');
    try { render(); } catch (x) {}
    try { openSheet({ type: 'job', id: jid }); } catch (x) {}
  }

  /* ---------- 9. slot availability on booking ---------- */
  function busySlots(dateISO) {
    var out = [];
    (state.jobs || []).forEach(function (j) {
      if (!j || j.date !== dateISO) return;
      if (j.status === 'canceled' || j.status === 'done') return;
      if (j.slot) out.push(j.slot);
    });
    return out;
  }
  function refreshSlots() {
    var form = $('form[data-form="job-request"]');
    if (!form) return;
    var d = form.querySelector('[name="date"]');
    var s = form.querySelector('[name="slot"]');
    if (!d || !s) return;
    var busy = busySlots(d.value);
    $$('option', s).forEach(function (o) { o.disabled = busy.indexOf(o.value) > -1; });
    var first = $$('option', s).filter(function (o) { return !o.disabled; })[0];
    if (s.selectedOptions[0] && s.selectedOptions[0].disabled && first) s.value = first.value;
    var hint = form.querySelector('.aq-slots');
    if (!hint) {
      hint = document.createElement('div');
      hint.className = 'hint aq-slots';
      s.parentNode.appendChild(hint);
    }
    hint.textContent = busy.length ? ('محجوز في اليوم ده: ' + busy.join(' · ')) : 'كل المواعيد فاضية في اليوم ده';
  }

  /* ---------- 15. WhatsApp inside the order ---------- */
  function injectWaOrder() {
    var sh = $('.sheet');
    if (!sh || sh.querySelector('.aq-wa-order')) return;
    var u0 = me();
    if (!u0 || u0.role === 'client') return; /* staff only */
    var ttl = $('#sheet-title');
    if (!ttl || ttl.textContent.indexOf('تفاصيل الطلب') < 0) return;
    var id = sheetOrderId();
    var o = null; try { o = orderById(id); } catch (x) {}
    if (!o) return;
    var c = null; try { c = userById(o.clientId); } catch (x) {}
    var phone = c ? c.phone : (o.phone || '');
    if (!phone) return;
    var LAB = { new: 'جديد', confirmed: 'تم تأكيده', ready: 'جاهز للتسليم', delivered: 'تم تسليمه' };
    var txt = 'أهلاً ' + (c ? c.name : '') + '، بخصوص طلبك رقم ' + (o.code || o.id) + ' — الحالة: ' + (LAB[o.status] || o.status) + '. شكراً لتعاملك مع ' + (state.settings.shopName || 'أكوا جلوبال') + '.';
    var a = document.createElement('a');
    a.className = 'btn block aq-wa-order';
    a.style.cssText = 'text-decoration:none;margin-top:12px;display:block;text-align:center';
    a.href = wa(phone, txt);
    a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'راسل العميل على واتساب';
    sh.appendChild(a);
  }

  /* ---------- weekly average rating ---------- */
  function injectWeeklyAvg() {
    if (ui.tab !== 'weekly') return;
    var main = $('#main');
    if (!main || main.querySelector('.aq-avg')) return;
    var a = avgRating();
    if (!a.n) return;
    var card = document.createElement('div');
    card.className = 'card aq-avg';
    card.style.marginTop = '12px';
    card.innerHTML = '<div class="kv"><span class="k">متوسط تقييم العملاء</span><span class="v">' + a.avg + ' / 5 (' + num(a.n) + ')</span></div>';
    main.appendChild(card);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-rate') { ev.preventDefault(); ev.stopPropagation(); rate(Number(t.getAttribute('data-n'))); return; }
    if (act === 'aq-assign') { ev.preventDefault(); ev.stopPropagation(); assign(t); return; }
  }, true);
  document.addEventListener('change', function (ev) {
    if (ev.target && ev.target.closest && ev.target.closest('form[data-form="job-request"]')) refreshSlots();
  }, true);

  var mt = 0;
  function tick() {
    try { injectRating(); } catch (x) {}
    try { injectWaOrder(); } catch (x) {}
    try { injectTechSuggest(); } catch (x) {}
    try { refreshSlots(); } catch (x) {}
    try { injectWeeklyAvg(); } catch (x) {}
  }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 60); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  try { setInterval(tick, 800); } catch (x) {}
  setTimeout(tick, 900);
  window.aquaPro2 = { suggestTech: suggestTech, busySlots: busySlots, avgRating: avgRating, rate: rate };
})();
