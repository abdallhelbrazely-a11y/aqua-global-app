/* js/pro9.js - appointment reminder + preparation message, post-install follow-up and Google review ask */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function e(t) { return (typeof esc === 'function') ? esc(t == null ? '' : String(t)) : String(t == null ? '' : t); }
  function num(n) { return (typeof fmtNum === 'function') ? fmtNum(n) : String(n); }
  function ok(t) { try { toast(t, 'ok'); } catch (x) {} }
  function bad(t) { try { toast(t, 'err'); } catch (x) {} }
  function save() { try { persistOrWarn(); } catch (x) {} }
  var DEF = {
    reminder: 'أهلاً {name}، موعدك {date} الساعة {slot}. فني أكوا جلوبال هيجيلك في الميعاد.',
    prep: 'قبل الزيارة يا {name}: خلي مكان التركيب فاضي، والمياه متاحة، وقفل المحبس لو فيه تسريب. أي استفسار كلمنا.',
    followup: 'أهلاً {name}، إحنا حابين نتطمن على التركيب. كل حاجة شغالة تمام؟ لو فيه أي مشكلة قولنا.',
    review: 'يسعدنا لو قيّمت تجربتك مع أكوا جلوبال على جوجل، رأيك بيفرق معانا: {url}'
  };
  function cfg() {
    state.settings = state.settings || {};
    if (!state.settings.msg) state.settings.msg = {};
    Object.keys(DEF).forEach(function (k) { if (!state.settings.msg[k] || String(state.settings.msg[k]).indexOf('فاكرينك بكرة') > -1) state.settings.msg[k] = DEF[k]; });
    if (state.settings.reviewUrl == null) state.settings.reviewUrl = '';
    return state.settings.msg;
  }
  function userOf(id) { try { return userById(id); } catch (x) { return (state.users || []).filter(function (u) { return u.id === id; })[0]; } }
  function jobs() { return (state.jobs || []); }
  function fill(tpl, job) {
    var u = userOf(job.clientId) || {};
    var d = job.date || '';
    try { if (d) d = new Date(d).toLocaleDateString('ar-EG'); } catch (x) {}
    return String(tpl || '')
      .replace(/\{name\}/g, u.name || 'عميل')
      .replace(/\{date\}/g, d)
      .replace(/\{slot\}/g, job.slot || '')
      .replace(/\{url\}/g, state.settings.reviewUrl || '');
  }
  function waLink(phone, text) {
    var p = String(phone || '').replace(/\D/g, '');
    if (p.charAt(0) === '0') p = '2' + p;
    return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || '');
  }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function soonJobs() {
    var t = todayISO();
    return jobs().filter(function (j) { return j && j.status !== 'done' && j.status !== 'canceled' && j.date && j.date >= t; })
      .sort(function (a, b) { return String(a.date + (a.slot || '')).localeCompare(String(b.date + (b.slot || ''))); });
  }
  function doneJobs() {
    return jobs().filter(function (j) { return j && j.status === 'done' && !j.reviewAskedAt; });
  }

  function apptCard() {
    var c = cfg();
    var list = soonJobs().slice(0, 8);
    var h = '<div class="sec-title">مواعيد قريبة وتذكير</div><div class="card">';
    if (!list.length) h += '<div class="hint">مفيش مواعيد قادمة.</div>';
    else h += list.map(function (j) {
      var u = userOf(j.clientId) || {};
      var d = j.date || '';
      try { if (d) d = new Date(d).toLocaleDateString('ar-EG'); } catch (x) {}
      return '<div class="kv" style="align-items:flex-start"><span class="k" style="flex:1">' + e((j.type || j.desc || 'زيارة')) + '<div class="hint">' + e(u.name || '') + ' · ' + e(d) + ' ' + e(j.slot || '') + '</div></span><span class="v" style="display:flex;gap:6px">' +
        '<a class="btn xs" style="text-decoration:none" target="_blank" data-act="aq-remind" data-id="' + e(j.id) + '" href="' + e(waLink(u.phone, fill(c.reminder, j))) + '">تذكير</a>' +
        '<a class="btn xs soft" style="text-decoration:none" target="_blank" data-act="aq-prep" data-id="' + e(j.id) + '" href="' + e(waLink(u.phone, fill(c.prep, j))) + '">تجهيز</a>' +
        '</span></div>';
    }).join('');
    h += '<div class="hint" style="margin-top:8px">التذكير والتجهيز رسايل واتساب جاهزة بضغطة، والنصوص بتتعدل تحت.</div></div>';
    return h;
  }
  function followCard() {
    var c = cfg(), list = doneJobs().slice(0, 8);
    var h = '<div class="sec-title">متابعة بعد التركيب</div><div class="card">';
    if (!list.length) h += '<div class="hint">مفيش تركيبات مستنية متابعة.</div>';
    else h += list.map(function (j) {
      var u = userOf(j.clientId) || {};
      return '<div class="kv" style="align-items:flex-start"><span class="k" style="flex:1">' + e(u.name || 'عميل') + '<div class="hint">' + e(j.type || j.desc || '') + '</div></span><span class="v" style="display:flex;gap:6px">' +
        '<a class="btn xs" style="text-decoration:none" target="_blank" data-act="aq-follow" data-id="' + e(j.id) + '" href="' + e(waLink(u.phone, fill(c.followup, j))) + '">متابعة</a>' +
        '<a class="btn xs soft" style="text-decoration:none" target="_blank" data-act="aq-review" data-id="' + e(j.id) + '" href="' + e(waLink(u.phone, fill(c.review, j))) + '">تقييم جوجل</a>' +
        '</span></div>';
    }).join('');
    h += '</div>';
    return h;
  }
  function tplCard() {
    var c = cfg();
    var h = '<div class="sec-title">نصوص الرسايل</div><div class="card"><form data-form="aq-msg">';
    h += '<div class="field"><label for="aq-m1">رسالة التذكير</label><textarea class="input" id="aq-m1" name="reminder" rows="2">' + e(c.reminder) + '</textarea></div>';
    h += '<div class="field"><label for="aq-m2">رسالة التجهيز قبل الزيارة</label><textarea class="input" id="aq-m2" name="prep" rows="2">' + e(c.prep) + '</textarea></div>';
    h += '<div class="field"><label for="aq-m3">رسالة المتابعة</label><textarea class="input" id="aq-m3" name="followup" rows="2">' + e(c.followup) + '</textarea></div>';
    h += '<div class="field"><label for="aq-m4">رسالة التقييم</label><textarea class="input" id="aq-m4" name="review" rows="2">' + e(c.review) + '</textarea></div>';
    h += '<div class="field"><label for="aq-murl">رابط تقييم جوجل</label><input class="input" id="aq-murl" name="reviewUrl" dir="ltr" placeholder="https://g.page/r/.../review" value="' + e(state.settings.reviewUrl || '') + '"></div>';
    h += '<button class="btn btn-primary btn-block" type="submit">حفظ النصوص</button></form>' +
      '<div class="hint" style="margin-top:8px">استخدم {name} لاسم العميل، {date} للتاريخ، {slot} للميعاد، {url} لرابط التقييم.</div></div>';
    return h;
  }
  function injectCards() {
    if (ui.tab !== 'smart') return;
    if (document.getElementById('aq-appt-card')) return;
    var anchor = document.getElementById('aq-price-card') || document.getElementById('aq-promo-card');
    if (!anchor) return;
    var wrap = document.createElement('div');
    wrap.id = 'aq-appt-card';
    wrap.innerHTML = apptCard() + followCard() + tplCard();
    anchor.insertAdjacentElement('afterend', wrap);
  }

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.getAttribute || f.getAttribute('data-form') !== 'aq-msg') return;
    ev.preventDefault(); ev.stopPropagation();
    var c = cfg();
    ['reminder', 'prep', 'followup', 'review'].forEach(function (k) {
      var el = f.querySelector('[name="' + k + '"]');
      if (el && el.value.trim()) c[k] = el.value.trim();
    });
    var url = (f.querySelector('[name="reviewUrl"]') || {}).value || '';
    state.settings.reviewUrl = url.trim();
    save(); ok('اتحفظت النصوص');
    var w = document.getElementById('aq-appt-card'); if (w) w.remove();
    try { render(); } catch (x) {}
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act !== 'aq-remind' && act !== 'aq-prep' && act !== 'aq-follow' && act !== 'aq-review') return;
    var id = t.getAttribute('data-id');
    var j = jobs().filter(function (x) { return x.id === id; })[0];
    if (!j) return;
    if (act === 'aq-remind') { j.remindedAt = Date.now(); }
    if (act === 'aq-prep') { j.preparedAt = Date.now(); }
    if (act === 'aq-follow') { j.followupAt = Date.now(); }
    if (act === 'aq-review') { j.reviewAskedAt = Date.now(); }
    save();
    var w = document.getElementById('aq-appt-card'); if (w) w.remove();
    setTimeout(function () { try { render(); } catch (x) {} }, 400);
  }, true);

  var mt = 0;
  function tick() { try { injectCards(); } catch (x) {} }
  if (window.MutationObserver) { try { new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tick, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  setInterval(tick, 800);
  setTimeout(tick, 900);
  window.aquaPro9 = { soonJobs: soonJobs, doneJobs: doneJobs, fill: fill, cfg: cfg };
})();
