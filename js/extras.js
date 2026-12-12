/* Aqua Global - pricing: coupons, price calculator, invoice print */
(function () {
  'use strict';

  var tab = 'coupons';

  function settings() {
    if (!state.settings) state.settings = {};
    var s = state.settings;
    if (!Array.isArray(s.coupons)) s.coupons = [
      { code: 'WELCOME10', type: 'percent', value: 10, min: 0, expires: '', active: true }
    ];
    if (!s.calc || typeof s.calc !== 'object') s.calc = {};
    if (!s.calc.bottle || typeof s.calc.bottle !== 'object') s.calc.bottle = { unit: 50, tiers: [{ min: 10, off: 5 }, { min: 25, off: 10 }, { min: 50, off: 15 }] };
    if (!s.calc.member || typeof s.calc.member !== 'object') s.calc.member = { unit: 150, tiers: [{ min: 5, off: 5 }, { min: 20, off: 10 }] };
    if (!s.hero || typeof s.hero !== 'object') s.hero = { headline: 'فلترة المياه، من التركيب للصيانة.', sub: 'اختار الفلتر المناسب لبيتك، واحجز التركيب وتابع مواعيد تغيير الشمعات من مكان واحد.', b1: 'تصفح المنتجات', b2: 'باقات الصيانة', image: '' };
    if (!s.invoice || typeof s.invoice !== 'object') s.invoice = { shopName: 'أكوا جلوبال', taxNumber: '', showTax: false, showSerial: true, footer: 'شكراً لتعاملكم معنا' };
    return s;
  }

  function couponFor(subtotal) {
    var applied = ui.coupon;
    if (!applied || !applied.code) return null;
    var c = (settings().coupons || []).filter(function (x) { return String(x.code).toUpperCase() === String(applied.code).toUpperCase(); })[0];
    if (!c || !c.active) return null;
    if (c.expires) {
      var end = new Date(c.expires + 'T23:59:59').getTime();
      if (isFinite(end) && Date.now() > end) return null;
    }
    if (Number(c.min || 0) > subtotal) return null;
    var amount = c.type === 'fixed' ? Number(c.value || 0) : Math.round(subtotal * Number(c.value || 0)) / 100;
    amount = Math.max(0, Math.min(amount, subtotal));
    return { code: String(c.code).toUpperCase(), amount: amount };
  }

  window.__aquaCoupon = { forOrder: function (uid, subtotal) { return couponFor(subtotal); } };

  /* ---------- screen ---------- */
  function money2(n) { return (Math.round(n * 100) / 100).toLocaleString('en-US'); }

  function couponsTab() {
    var list = settings().coupons;
    var h = '<div class="seg" style="margin-bottom:12px">' +
      '<button data-act="price-tab" data-tab="coupons" aria-pressed="' + (tab === 'coupons') + '">الكوبونات</button>' +
      '<button data-act="price-tab" data-tab="calc" aria-pressed="' + (tab === 'calc') + '">حاسبة الأسعار</button>' +
      '<button data-act="price-tab" data-tab="invoice" aria-pressed="' + (tab === 'invoice') + '">الفاتورة</button>' +
      '</div>';
    h += '<form data-form="coupon-save" novalidate>' +
      '<div class="field"><label for="cp-code">كود الخصم</label><input class="input" id="cp-code" name="code" dir="ltr" placeholder="WELCOME10" maxlength="20"></div>' +
      '<div class="field"><label for="cp-type">نوع الخصم</label><select class="select" id="cp-type" name="type"><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت</option></select></div>' +
      '<div class="field"><label for="cp-value">القيمة</label><input class="input" id="cp-value" name="value" inputmode="decimal" placeholder="10"></div>' +
      '<div class="field"><label for="cp-min">أقل مبلغ للطلب (اختياري)</label><input class="input" id="cp-min" name="min" inputmode="decimal" placeholder="0"></div>' +
      '<div class="field"><label for="cp-exp">ينتهي في (اختياري)</label><input class="input" id="cp-exp" name="expires" type="date"></div>' +
      '<button class="btn block" type="submit">إضافة الكود</button>' +
      '</form>';
    h += '<div class="sec-title" style="margin-top:14px">الأكواد الحالية</div>';
    if (!list.length) {
      h += '<div class="card flat" style="padding:14px">مفيش أكواد خصم. ضيف كود من فوق.</div>';
    } else {
      h += '<div class="list">' + list.map(function (c) {
        return '<div class="row" style="padding:11px 0">' +
          '<div class="row-main"><div class="row-title" dir="ltr" style="text-align:start">' + esc(c.code) + '</div>' +
          '<div class="row-sub">' + (c.type === 'percent' ? nfmt(c.value) + '%' : money2(c.value) + ' ج.م') +
          (Number(c.min || 0) > 0 ? ' · أقل ' + money2(c.min) + ' ج.م' : '') +
          (c.expires ? ' · ينتهي ' + esc(c.expires) : '') + ' · ' + (c.active ? 'شغال' : 'موقوف') + '</div></div>' +
          '<div class="row-end"><button class="icon-btn" style="width:34px;height:34px" data-act="coupon-toggle" data-code="' + esc(c.code) + '" aria-label="تشغيل أو إيقاف">' + icon(c.active ? 'check' : 'x', 16) + '</button>' +
          '<button class="icon-btn" style="width:34px;height:34px;color:var(--bad)" data-act="coupon-del" data-code="' + esc(c.code) + '" aria-label="حذف">' + icon('trash', 16) + '</button></div>' +
          '</div>';
      }).join('') + '</div>';
    }
    return h;
  }

  function calcTab() {
    var c = settings().calc;
    var h = '<div class="seg" style="margin-bottom:12px">' +
      '<button data-act="price-tab" data-tab="coupons" aria-pressed="' + (tab === 'coupons') + '">الكوبونات</button>' +
      '<button data-act="price-tab" data-tab="calc" aria-pressed="' + (tab === 'calc') + '">حاسبة الأسعار</button>' +
      '<button data-act="price-tab" data-tab="invoice" aria-pressed="' + (tab === 'invoice') + '">الفاتورة</button>' +
      '</div>';
    h += '<form data-form="calc-save" novalidate>' +
      '<div class="field"><label for="cl-bunit">سعر الزجاجة للعميل (ج.م)</label><input class="input" id="cl-bunit" name="bunit" inputmode="decimal" value="' + esc(c.bottle.unit) + '"></div>' +
      '<div class="field"><label for="cl-btiers">خصم الكمية للزجاجات (الحد:النسبة%)</label><input class="input" id="cl-btiers" name="btiers" dir="ltr" value="' + esc(c.bottle.tiers.map(function (t) { return t.min + ':' + t.off; }).join(',')) + '"><p class="hint">مثال: 10:5,25:10 يعني من 10 زجاجات خصم 5% ومن 25 خصم 10%.</p></div>' +
      '<div class="field"><label for="cl-munit">سعر المشترك (ج.م)</label><input class="input" id="cl-munit" name="munit" inputmode="decimal" value="' + esc(c.member.unit) + '"></div>' +
      '<div class="field"><label for="cl-mtiers">خصم عدد المشتركين (الحد:النسبة%)</label><input class="input" id="cl-mtiers" name="mtiers" dir="ltr" value="' + esc(c.member.tiers.map(function (t) { return t.min + ':' + t.off; }).join(',')) + '"></div>' +
      '<button class="btn block" type="submit">حفظ الأسعار</button>' +
      '</form>';
    h += '<div class="sec-title" style="margin-top:14px">احسب</div>';
    h += '<form data-form="calc-run" novalidate>' +
      '<div class="field"><label for="cr-kind">النوع</label><select class="select" id="cr-kind" name="kind"><option value="bottle">زجاجات</option><option value="member">مشتركين</option></select></div>' +
      '<div class="field"><label for="cr-qty">العدد</label><input class="input" id="cr-qty" name="qty" inputmode="numeric" placeholder="10"></div>' +
      '<button class="btn soft block" type="submit">احسب السعر</button>' +
      '</form>';
    h += '<div id="calc-out" class="card flat" style="padding:14px;margin-top:10px">النتيجة هتظهر هنا.</div>';
    return h;
  }

  function invoiceTab() {
    var v = settings().invoice;
    var h = '<div class="seg" style="margin-bottom:12px">' +
      '<button data-act="price-tab" data-tab="coupons" aria-pressed="' + (tab === 'coupons') + '">الكوبونات</button>' +
      '<button data-act="price-tab" data-tab="calc" aria-pressed="' + (tab === 'calc') + '">حاسبة الأسعار</button>' +
      '<button data-act="price-tab" data-tab="invoice" aria-pressed="' + (tab === 'invoice') + '">الفاتورة</button>' +
      '</div>';
    h += '<form data-form="invoice-save" novalidate>' +
      '<div class="field"><label for="iv-name">اسم المحل على الفاتورة</label><input class="input" id="iv-name" name="shopName" value="' + esc(v.shopName) + '"></div>' +
      '<div class="field"><label for="iv-tax">الرقم الضريبي (اختياري)</label><input class="input" id="iv-tax" name="taxNumber" dir="ltr" value="' + esc(v.taxNumber) + '"></div>' +
      '<div class="field"><label for="iv-footer">سطر أسفل الفاتورة</label><input class="input" id="iv-footer" name="footer" value="' + esc(v.footer) + '" maxlength="80"></div>' +
      '<div class="switch-row"><span>إظهار بيانات الضريبة</span><button type="button" class="switch" role="switch" aria-checked="' + (v.showTax ? 'true' : 'false') + '" data-act="invoice-tax"><i></i></button></div>' +
      '<div class="switch-row"><span>إظهار رقم مسلسل للفاتورة</span><button type="button" class="switch" role="switch" aria-checked="' + (v.showSerial ? 'true' : 'false') + '" data-act="invoice-serial"><i></i></button></div>' +
      '<button class="btn block" type="submit">حفظ</button>' +
      '</form>';
    return h;
  }

  function heroTab() {
    var v = settings().hero;
    var h = '<div class="seg" style="margin-bottom:12px">' +
      '<button data-act="price-tab" data-tab="coupons" aria-pressed="false">الكوبونات</button>' +
      '<button data-act="price-tab" data-tab="calc" aria-pressed="false">الحاسبة</button>' +
      '<button data-act="price-tab" data-tab="invoice" aria-pressed="false">الفاتورة</button>' +
      '<button data-act="price-tab" data-tab="hero" aria-pressed="true">البانر</button>' +
      '</div>';
    h += '<form data-form="hero-save" novalidate>' +
      '<div class="field"><label for="hr-head">عنوان البانر</label><input class="input" id="hr-head" name="headline" value="' + esc(v.headline) + '" maxlength="80"></div>' +
      '<div class="field"><label for="hr-sub">السطر التوضيحي</label><textarea class="textarea" id="hr-sub" name="sub" maxlength="200">' + esc(v.sub) + '</textarea></div>' +
      '<div class="field"><label for="hr-b1">نص الزر الأول</label><input class="input" id="hr-b1" name="b1" value="' + esc(v.b1) + '" maxlength="30"></div>' +
      '<div class="field"><label for="hr-b2">نص الزر الثاني</label><input class="input" id="hr-b2" name="b2" value="' + esc(v.b2) + '" maxlength="30"></div>' +
      '<div class="field"><label for="hr-img">صورة البانر</label><input class="input" id="hr-img" name="img" type="file" accept="image/*"><p class="hint">بتترفع وتتحفظ مع بيانات المحل، وتظهر على المتجر على طول.</p></div>' +
      (v.image ? '<div style="margin:10px 0"><img src="' + v.image + '" alt="" style="width:100%;border-radius:12px;display:block"></div>' : '<div class="hint">مفيش صورة مرفوعة — بنعرض شكل افتراضي.</div>') +
      '<button class="btn block" type="submit">حفظ البانر</button>' +
      '</form>';
    return h;
  }

  function pricingHTML(u) {
    var h = '<div class="page-head"><div><h1 class="page-title">الأسعار والفواتير</h1><div class="page-sub">الكوبونات، حاسبة الأسعار، وبيانات الفاتورة</div></div></div>';
    if (tab === 'calc') return h + calcTab();
    if (tab === 'invoice') return h + invoiceTab();
    if (tab === 'hero') return h + heroTab();
    return h + couponsTab();
  }

  /* ---------- wiring ---------- */
  function install() {
    settings();

    var prevScreen = window.screen;
    window.screen = function (u) {
      try { if (ui.tab === 'pricing') return pricingHTML(u); } catch (e) {}
      return prevScreen.apply(this, arguments);
    };

    var prevMore = window.moreScreen;
    window.moreScreen = function (u) {
      var html = prevMore ? prevMore(u) : '';
      try {
        if (u && u.role === 'admin') {
          var row = '<div class="sec-title">الأسعار</div><div class="list"><button class="row" data-act="tab" data-tab="pricing"><div class="thumb ok">' + icon('receipt', 20) + '</div><div class="row-main"><div class="row-title">الأسعار والفواتير</div><div class="row-sub">أكواد الخصم، حاسبة الأسعار، بيانات الفاتورة</div></div><div class="row-end"><span class="chev">' + icon('chev', 16) + '</span></div></button></div>';
          if (html.indexOf('الأسعار والفواتير') < 0) html = row + html;
        }
      } catch (e) {}
      return html;
    };

    actions['price-tab'] = function (el) { tab = el.dataset.tab || 'coupons'; render(); };
    actions['coupon-del'] = function (el) {
      settings().coupons = settings().coupons.filter(function (c) { return String(c.code) !== String(el.dataset.code); });
      persistOrWarn(); render(); toast('اتحذف', 'ok');
    };
    actions['coupon-toggle'] = function (el) {
      settings().coupons.forEach(function (c) { if (String(c.code) === String(el.dataset.code)) c.active = !c.active; });
      persistOrWarn(); render();
    };
    actions['invoice-tax'] = function () { settings().invoice.showTax = !settings().invoice.showTax; persistOrWarn(); render(); };
    actions['invoice-serial'] = function () { settings().invoice.showSerial = !settings().invoice.showSerial; persistOrWarn(); render(); };
    actions['invoice-print'] = function (el) { printInvoice(el.dataset.id); };
    actions['coupon-apply'] = function () { applyCouponFromSheet(); };

    forms['coupon-save'] = function (f) {
      var v = formValues(f);
      var code = String(v.code || '').trim().toUpperCase();
      if (code.length < 3) { showFieldErrors(f, { code: 'الكود 3 حروف على الأقل' }); return; }
      var val = Number(v.value);
      if (!isFinite(val) || val <= 0) { showFieldErrors(f, { value: 'اكتب قيمة صحيحة' }); return; }
      if (v.type === 'percent' && val > 100) { showFieldErrors(f, { value: 'النسبة لازم أقل من 100' }); return; }
      var list = settings().coupons.filter(function (c) { return String(c.code).toUpperCase() !== code; });
      list.push({ code: code, type: v.type === 'fixed' ? 'fixed' : 'percent', value: val, min: Number(v.min || 0) || 0, expires: (v.expires || '').trim(), active: true });
      settings().coupons = list;
      persistOrWarn(); render(); toast('اتضاف الكود ' + code, 'ok');
    };

    forms['calc-save'] = function (f) {
      var v = formValues(f);
      function tiers(s) {
        return String(s || '').split(',').map(function (p) {
          var a = p.split(':'); var min = Number(a[0]), off = Number(a[1]);
          return (isFinite(min) && isFinite(off) && min > 0) ? { min: min, off: Math.max(0, Math.min(100, off)) } : null;
        }).filter(Boolean).sort(function (x, y) { return x.min - y.min; });
      }
      var c = settings().calc;
      c.bottle.unit = Number(v.bunit) || c.bottle.unit;
      c.bottle.tiers = tiers(v.btiers);
      c.member.unit = Number(v.munit) || c.member.unit;
      c.member.tiers = tiers(v.mtiers);
      persistOrWarn(); render(); toast('الأسعار اتحفظت', 'ok');
    };

    forms['calc-run'] = function (f) {
      var v = formValues(f);
      var qty = Number(v.qty);
      var out = document.getElementById('calc-out');
      if (!out) return;
      if (!isFinite(qty) || qty <= 0) { out.textContent = 'اكتب عدد صحيح.'; return; }
      var c = settings().calc;
      var conf = v.kind === 'member' ? c.member : c.bottle;
      var unit = Number(conf.unit || 0);
      var off = 0;
      (conf.tiers || []).forEach(function (t) { if (qty >= t.min && t.off > off) off = t.off; });
      var gross = unit * qty;
      var net = gross * (1 - off / 100);
      out.innerHTML = '<div class="kv"><span class="k">العدد</span><span class="v">' + nfmt(qty) + '</span></div>' +
        '<div class="kv"><span class="k">سعر الوحدة</span><span class="v">' + money(unit) + '</span></div>' +
        '<div class="kv"><span class="k">الخصم</span><span class="v">' + nfmt(off) + '%</span></div>' +
        '<div class="total-row"><span>الإجمالي</span><span>' + money(Math.round(net)) + '</span></div>';
    };

    forms['hero-save'] = function (f) {
      var v = formValues(f);
      var hero = settings().hero;
      hero.headline = (v.headline || hero.headline).trim();
      hero.sub = (v.sub || hero.sub).trim();
      hero.b1 = (v.b1 || hero.b1).trim();
      hero.b2 = (v.b2 || hero.b2).trim();
      persistOrWarn(); render(); toast('البانر اتحفظ', 'ok');
    };

    document.addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp || inp.id !== 'hr-img' || !inp.files || !inp.files[0]) return;
      var file = inp.files[0];
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var max = 900;
          var w = img.width, hh = img.height;
          if (w > max) { hh = Math.round(hh * max / w); w = max; }
          var cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
          cv.getContext('2d').drawImage(img, 0, 0, w, hh);
          var data = cv.toDataURL('image/jpeg', 0.78);
          settings().hero.image = data;
          persistOrWarn(); render(); toast('الصورة اتحفظت', 'ok');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    forms['invoice-save'] = function (f) {
      var v = formValues(f);
      var inv = settings().invoice;
      inv.shopName = (v.shopName || inv.shopName).trim();
      inv.taxNumber = (v.taxNumber || '').trim();
      inv.footer = (v.footer || '').trim();
      persistOrWarn(); toast('بيانات الفاتورة اتحفظت', 'ok'); render();
    };

    /* coupon box inside the cart sheet */
    var prevOpen = window.openSheet;
    window.openSheet = function (spec) {
      var r = prevOpen.apply(this, arguments);
      try { if (spec && spec.type === 'cart') setTimeout(injectCoupon, 40); } catch (e) {}
      return r;
    };

    var prevRender = window.render;
    window.render = function () {
      try { settings(); } catch (e) {}
      return prevRender.apply(this, arguments);
    };
  }

  function stripTags(s) { return String(s).replace(/<[^>]*>/g, ''); }

  function refreshTotals() {
    var sub = cartTotal();
    var c = ui.coupon ? couponFor(sub) : null;
    var net = Math.max(0, sub - (c ? c.amount : 0));
    var tax = Math.round(net * Number((state.settings && state.settings.taxRate) || 0)) / 100;
    var total = net + tax;
    var row = document.querySelector('.sheet .total-row span:last-child');
    if (row) row.innerHTML = money(total);
    var btn = document.querySelector('.sheet form[data-form="checkout"] button[type="submit"]');
    if (btn) btn.textContent = 'تأكيد الطلب · ' + stripTags(money(total));
  }

  function injectCoupon() {
    var sheet = document.querySelector('.sheet');
    if (!sheet) return;
    var form = sheet.querySelector('form[data-form="checkout"]');
    if (!form || sheet.querySelector('#co-coupon')) return;
    var box = document.createElement('div');
    box.id = 'co-coupon-box';
    box.style.cssText = 'margin-top:10px';
    box.innerHTML = '<label class="label" for="co-coupon" style="display:block;font-weight:800;margin-bottom:6px">كود الخصم (اختياري)</label>' +
      '<div style="display:flex;gap:8px"><input class="input" id="co-coupon" dir="ltr" placeholder="CODE" style="flex:1">' +
      '<button class="btn soft" type="button" data-act="coupon-apply">تطبيق</button></div>' +
      '<div class="hint" id="co-coupon-msg"></div>';
    form.parentNode.insertBefore(box, form);
    if (ui.coupon && ui.coupon.code) {
      var inp = document.getElementById('co-coupon'); if (inp) inp.value = ui.coupon.code;
      var msg = document.getElementById('co-coupon-msg'); if (msg) msg.textContent = 'الخصم المطبق: ' + money(ui.coupon.amount || 0);
    }
  }

  function applyCouponFromSheet() {
    var inp = document.getElementById('co-coupon');
    var msg = document.getElementById('co-coupon-msg');
    var code = String((inp && inp.value) || '').trim().toUpperCase();
    if (!code) { ui.coupon = null; if (msg) msg.textContent = 'الكود اتشال.'; return; }
    var c = (settings().coupons || []).filter(function (x) { return String(x.code).toUpperCase() === code; })[0];
    if (!c || !c.active) { ui.coupon = null; if (msg) msg.textContent = 'الكود مش صحيح أو موقوف.'; return; }
    if (c.expires) {
      var end = new Date(c.expires + 'T23:59:59').getTime();
      if (isFinite(end) && Date.now() > end) { ui.coupon = null; if (msg) msg.textContent = 'الكود منتهي.'; return; }
    }
    var sub = cartTotal();
    if (Number(c.min || 0) > sub) { ui.coupon = null; if (msg) msg.textContent = 'الكود يحتاج طلب بقيمة ' + money(Number(c.min)) + ' على الأقل.'; return; }
    var amount = c.type === 'fixed' ? Number(c.value || 0) : Math.round(sub * Number(c.value || 0)) / 100;
    amount = Math.max(0, Math.min(amount, sub));
    ui.coupon = { code: code, amount: amount };
    if (msg) msg.innerHTML = 'الخصم: ' + money(amount) + ' — هيتخصم من الإجمالي عند تأكيد الطلب.';
    refreshTotals();
    toast('اتطبق كود ' + code, 'ok');
  }

  function printInvoice(orderId) {
    var o = (state.orders || []).filter(function (x) { return x.id === orderId; })[0];
    if (!o) return;
    var inv = settings().invoice;
    var c = userById(o.clientId);
    var rows = (o.items || []).map(function (it) {
      return '<tr><td>' + esc(it.name) + '</td><td>' + nfmt(it.qty) + '</td><td>' + money(it.price) + '</td><td>' + money(it.price * it.qty) + '</td></tr>';
    }).join('');
    var area = document.getElementById('print-area');
    if (!area) return;
    area.innerHTML = '<div style="direction:rtl;padding:24px;font-family:Cairo,sans-serif;color:#143f38">' +
      '<h2 style="margin:0 0 4px">' + esc(inv.shopName || 'أكوا جلوبال') + '</h2>' +
      (inv.showTax && inv.taxNumber ? '<div>الرقم الضريبي: ' + esc(inv.taxNumber) + '</div>' : '') +
      (inv.showSerial ? '<div>فاتورة رقم: ' + esc(o.code) + '</div>' : '') +
      '<div>التاريخ: ' + esc(new Date(o.createdAt).toLocaleDateString('ar-EG')) + '</div>' +
      '<div>العميل: ' + esc(c ? c.name : (o.clientName || '—')) + (c && c.phone ? ' — ' + esc(c.phone) : '') + '</div>' +
      '<table style="width:100%;margin-top:14px;border-collapse:collapse" border="1" cellpadding="6"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<h3 style="margin-top:12px">الإجمالي: ' + money(o.total) + '</h3>' +
      (o.discount ? '<div>خصم كود ' + esc(o.coupon || '') + ': ' + money(o.discount) + '</div>' : '') +
      '<div style="margin-top:18px;color:#53665e">' + esc(inv.footer || '') + '</div>' +
      '</div>';
    document.body.classList.add('printing');
    setTimeout(function () { try { window.print(); } catch (e) {} }, 60);
  }

  window.__aquaExtras = { settings: settings, couponFor: couponFor, printInvoice: printInvoice, openPricing: function (t) { tab = t || 'coupons'; ui.tab = 'pricing'; render(); } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
