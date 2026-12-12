/* js/polish.js - product images, user status, reply templates, stock actions */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function ok(t) { try { toast(t, 'ok'); } catch (e) {} }
  function bad(t) { try { toast(t, 'err'); } catch (e) {} }
  function save() { try { persistOrWarn(); } catch (e) {} }

  var DEFAULT_TPL = [
    'أهلاً بك في أكوا جلوبال، تحت أمرك في أي وقت.',
    'المنتج متوفر وسعره {price} جنيه. تحب أجهزه لك؟',
    'تم تأكيد الميعاد: {day} الساعة {time}. الفني هيتواصل معاك قبلها.',
    'الطلب في الطريق إليك، هيوصلك خلال ساعة.',
    'شكراً لتعاملك معانا. لو احتجت أي حاجة كلمنا على الرقم ده.',
    'الصنف ده خلص من المخزن مؤقتاً، هنبلغك أول ما يوصل.'
  ];
  function templates() {
    if (!state.settings) state.settings = {};
    if (!Array.isArray(state.settings.replyTemplates) || !state.settings.replyTemplates.length) {
      state.settings.replyTemplates = DEFAULT_TPL.slice();
    }
    return state.settings.replyTemplates;
  }

  /* ---------- modal ---------- */
  function closePanel() { var p = document.getElementById('aq-modal'); if (p && p.parentNode) p.parentNode.removeChild(p); }
  function openPanel(title, bodyHTML) {
    closePanel();
    var d = document.createElement('div');
    d.id = 'aq-modal';
    d.className = 'aq-modal';
    d.innerHTML = '<div class="sheet"><div class="grabber"></div><div class="sheet-head"><h3>' + title + '</h3>' +
      '<button class="sheet-close" data-act="aq-close" aria-label="إغلاق">×</button></div>' + bodyHTML + '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) { if (e.target === d) closePanel(); });
  }

  /* ---------- 1. product image ---------- */
  function injectProductImage() {
    var f = $('form[data-form="product-save"]');
    if (!f || f.querySelector('.aq-imgpick')) return;
    var idEl = f.querySelector('input[name="id"]');
    var id = idEl ? idEl.value : '';
    var p = null;
    try { p = id ? prodById(id) : null; } catch (e) { p = null; }
    var img = (p && p.image) ? p.image : '';
    var html = '<div class="field aq-imgpick"><label>صورة المنتج</label>' +
      '<div class="aq-imgrow"><span class="aq-imgprev">' + (img ? '<img src="' + img + '" alt="">' : 'مفيش صورة') + '</span>' +
      '<span class="aq-imgbtns"><button type="button" class="btn xs" data-act="aq-pimg-pick">' + (img ? 'تغيير الصورة' : 'رفع صورة') + '</button>' +
      (img ? '<button type="button" class="btn xs soft" data-act="aq-pimg-clear">مسح</button>' : '') + '</span></div>' +
      '<div class="hint">بتتظبط على المتجر على طول. مقاس مناسب: مربع.</div></div>';
    var first = f.querySelector('.field');
    if (first) first.insertAdjacentHTML('beforebegin', html); else f.insertAdjacentHTML('afterbegin', html);
  }
  function pickImage(btn) {
    var f = btn.closest('form');
    if (!f) return;
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var file = inp.files && inp.files[0];
      if (!file) return;
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var max = 700, w = im.width, h = im.height;
          if (w > max || h > max) { var s = Math.min(max / w, max / h); w = Math.round(w * s); h = Math.round(h * s); }
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          var ctx = c.getContext('2d'); ctx.drawImage(im, 0, 0, w, h);
          var url = c.toDataURL('image/jpeg', 0.72);
          var idEl = f.querySelector('input[name="id"]');
          var id = idEl ? idEl.value : '';
          var p = null; try { p = id ? prodById(id) : null; } catch (e) { p = null; }
          if (!p) { bad('احفظ المنتج الأول وبعدين ارفع صورته'); return; }
          p.image = url; save();
          var prev = f.querySelector('.aq-imgprev');
          if (prev) prev.innerHTML = '<img src="' + url + '" alt="">';
          ok('تم تحديث صورة المنتج');
          try { render(); } catch (e) {}
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    };
    inp.click();
  }

  /* ---------- 2. user active toggle ---------- */
  function injectUserActive() {
    var f = $('form[data-form="user-save"]');
    if (!f || f.querySelector('.aq-userstate')) return;
    var hid = f.querySelector('input[name="active"]');
    if (!hid) return;
    var on = hid.value === '1';
    var html = '<div class="field aq-userstate"><label>حالة الحساب</label>' +
      '<div class="switch-row" style="background:transparent;padding:0"><div><div class="aq-ustate-txt" style="font-weight:700;font-size:13.5px">' + (on ? 'الحساب شغال' : 'الحساب موقوف') + '</div>' +
      '<div style="font-size:12px;color:var(--muted)">' + (on ? 'مقدر يدخل ويشتغل عادي' : 'مش هيقدر يسجل دخول') + '</div></div>' +
      '<button type="button" class="switch" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-act="aq-user-active"><i></i></button></div></div>';
    var last = $$('.field', f).pop();
    if (last) last.insertAdjacentHTML('afterend', html); else f.insertAdjacentHTML('afterbegin', html);
  }
  function toggleUser(btn) {
    var f = btn.closest('form');
    var hid = f ? f.querySelector('input[name="active"]') : null;
    if (!hid) return;
    var on = hid.value === '1';
    hid.value = on ? '0' : '1';
    btn.setAttribute('aria-checked', on ? 'false' : 'true');
    var t = f.querySelector('.aq-ustate-txt');
    if (t) t.textContent = on ? 'الحساب موقوف' : 'الحساب شغال';
    var sub = t && t.nextElementSibling;
    if (sub) sub.textContent = on ? 'مش هيقدر يسجل دخول' : 'مقدر يدخل ويشتغل عادي';
  }

  /* ---------- 3. reply templates ---------- */
  function injectTemplates() {
    var f = $('form[data-form="thread-send"]');
    if (!f || f.querySelector('.aq-tpl-btn')) return;
    f.insertAdjacentHTML('afterbegin', '<button type="button" class="aq-tpl-btn" data-act="aq-tpl" aria-label="قوالب الرد">قوالب</button>');
  }
  function openTemplates() {
    var list = templates();
    var body = '<div class="list" style="margin-bottom:10px">' + list.map(function (t, i) {
      return '<button class="row aq-tpl-row" data-act="aq-tpl-use" data-i="' + i + '"><div class="row-main"><div class="row-title" style="font-weight:600;font-size:13.5px;white-space:normal">' + t + '</div></div>' +
        '<div class="row-end"><span class="pill bad" data-act="aq-tpl-del" data-i="' + i + '">مسح</span></div></button>';
    }).join('') + '</div>' +
      '<div class="field"><label for="aq-tpl-new">قالب جديد</label><input class="input" id="aq-tpl-new" placeholder="اكتب نص القالب"></div>' +
      '<button class="btn block" type="button" data-act="aq-tpl-add">إضافة القالب</button>';
    openPanel('قوالب الرد السريع', body);
  }
  function useTemplate(i) {
    var list = templates();
    var txt = list[i];
    if (typeof txt !== 'string') return;
    var f = $('form[data-form="thread-send"]');
    var inp = f ? f.querySelector('input[name="text"]') : null;
    if (inp) { inp.value = txt; inp.focus(); }
    closePanel();
  }

  /* ---------- 4. stock actions ---------- */
  function cardOf(el) { return el.closest('.card') || el.closest('div'); }
  function saveStockItem(btn) {
    var id = btn.getAttribute('data-id');
    var p = null; try { p = prodById(id); } catch (e) { p = null; }
    if (!p) { bad('الصنف مش موجود'); return; }
    var card = cardOf(btn);
    $$('input', card).forEach(function (inp) {
      var label = '';
      var lab = inp.parentElement ? inp.parentElement.querySelector('label') : null;
      if (lab) label = lab.textContent;
      var ph = inp.getAttribute('placeholder') || '';
      var key = (label + ' ' + ph + ' ' + (inp.name || '') + ' ' + (inp.id || '')).toLowerCase();
      var v = inp.value;
      if (key.indexOf('باركود') > -1 || key.indexOf('barcode') > -1) p.barcode = String(v || '').trim();
      else if (key.indexOf('حد') > -1 || key.indexOf('min') > -1) p.minStock = Number(v) || 0;
      else if (v !== '') p.stock = Number(v) || 0;
    });
    save(); ok('تم حفظ بيانات ' + p.name);
    try { render(); } catch (e) {}
  }
  function openStockAdd(btn) {
    var id = btn.getAttribute('data-id');
    var p = null; try { p = prodById(id); } catch (e) { p = null; }
    if (!p) { bad('الصنف مش موجود'); return; }
    openPanel('إضافة للمخزون', '<div class="hint" style="margin-bottom:8px">' + p.name + ' · المتاح دلوقتي ' + (p.stock || 0) + '</div>' +
      '<div class="field"><label for="aq-qty">الكمية الداخلة</label><input class="input" id="aq-qty" inputmode="numeric" value="1"></div>' +
      '<button class="btn block" type="button" data-act="aq-stock-do" data-id="' + id + '">إضافة</button>');
    setTimeout(function () { var q = document.getElementById('aq-qty'); if (q) { q.focus(); q.select(); } }, 150);
  }
  function doStockAdd(btn) {
    var p = null; try { p = prodById(btn.getAttribute('data-id')); } catch (e) { p = null; }
    var q = document.getElementById('aq-qty');
    var n = q ? Number(q.value) : 0;
    if (!p || !n || n < 1) { bad('اكتب كمية صحيحة'); return; }
    p.stock = Number(p.stock || 0) + n;
    save(); closePanel(); ok('تمت إضافة ' + n + ' لـ ' + p.name);
    try { render(); } catch (e) {}
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'aq-close') { e.preventDefault(); closePanel(); return; }
    if (act === 'aq-pimg-pick') { e.preventDefault(); e.stopPropagation(); pickImage(t); return; }
    if (act === 'aq-pimg-clear') {
      e.preventDefault(); e.stopPropagation();
      var f = t.closest('form'); var idEl = f ? f.querySelector('input[name="id"]') : null;
      var p = null; try { p = idEl ? prodById(idEl.value) : null; } catch (err) { p = null; }
      if (p) { p.image = ''; save(); ok('تم مسح الصورة'); try { render(); } catch (err2) {} }
      return;
    }
    if (act === 'aq-user-active') { e.preventDefault(); e.stopPropagation(); toggleUser(t); return; }
    if (act === 'aq-tpl') { e.preventDefault(); e.stopPropagation(); openTemplates(); return; }
    if (act === 'aq-tpl-use') { e.preventDefault(); e.stopPropagation(); useTemplate(Number(t.getAttribute('data-i'))); return; }
    if (act === 'aq-tpl-del') {
      e.preventDefault(); e.stopPropagation();
      var i = Number(t.getAttribute('data-i'));
      var list = templates(); list.splice(i, 1); save(); openTemplates(); return;
    }
    if (act === 'aq-tpl-add') {
      e.preventDefault(); e.stopPropagation();
      var el = document.getElementById('aq-tpl-new');
      var v = el ? el.value.trim() : '';
      if (!v) { bad('اكتب نص القالب'); return; }
      var l2 = templates(); l2.push(v); save(); openTemplates(); return;
    }
    if (act === 'stock-save-item') { e.preventDefault(); e.stopPropagation(); saveStockItem(t); return; }
    if (act === 'stock-add') { e.preventDefault(); e.stopPropagation(); openStockAdd(t); return; }
    if (act === 'aq-stock-do') { e.preventDefault(); e.stopPropagation(); doStockAdd(t); return; }
  }, true);

  function markInactive() {
    $('#main [data-act="open-user"]').forEach(function (row) {
      var id = row.getAttribute('data-id');
      var u = null;
      try { u = (state.users || []).filter(function (x) { return x.id === id; })[0]; } catch (e) { u = null; }
      if (!u || u.active !== false) return;
      var end = row.querySelector('.row-end');
      if (end && !end.querySelector('.aq-off')) end.insertAdjacentHTML('afterbegin', '<span class="pill bad aq-off">موقوف</span>');
    });
  }

  function mount() {
    try { injectProductImage(); } catch (e) {}
    try { markInactive(); } catch (e) {}
    try { injectTemplates(); } catch (e) {}
  }
  var mt = 0;
  function scheduleMount() { try { clearTimeout(mt); mt = setTimeout(mount, 60); } catch (e) {} }
  if (window.MutationObserver) {
    try { new MutationObserver(scheduleMount).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }

  try { setInterval(mount, 700); } catch (e) {}

  function hook() {
    if (typeof window.render !== 'function' || window.render.__polish) return;
    var prev = window.render;
    var w = function () { var r = prev.apply(this, arguments); try { setTimeout(mount, 0); } catch (e) {} return r; };
    w.__polish = true;
    window.render = w;
  }
  hook();
  document.addEventListener('DOMContentLoaded', function () { setTimeout(mount, 400); });
  setTimeout(mount, 700);
  window.aquaPolish = { mount: mount, templates: templates };
})();
