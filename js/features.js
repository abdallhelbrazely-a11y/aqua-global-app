/* Aqua Global - extra features: compare, assets, exports, ratings, inventory, password, referral */
(function () {
  'use strict';

  function ensure() {
    if (!state) return;
    if (!Array.isArray(state.assets)) state.assets = [];
    if (!Array.isArray(state.compares)) state.compares = [];
  }
  function strip(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, ''); }
  /* ---------- seeded artwork (own storage: inline SVG data URIs) ---------- */
  function svgArt(kind) {
    var bg = '#eef3ee', ink = '#143f38', mid = '#287362';
    var body = '';
    if (kind === 'drop') {
      body = '<path d="M100 30c18 24 32 40 32 56a32 32 0 1 1-64 0c0-16 14-32 32-56z" fill="' + mid + '"/><circle cx="88" cy="92" r="7" fill="#ffffff" opacity=".7"/>';
    } else if (kind === 'wrench') {
      body = '<rect x="46" y="44" width="108" height="72" rx="14" fill="#ffffff" stroke="' + ink + '" stroke-width="4"/><rect x="60" y="58" width="80" height="10" rx="5" fill="' + mid + '"/><rect x="60" y="76" width="56" height="10" rx="5" fill="' + mid + '" opacity=".6"/><circle cx="150" cy="112" r="16" fill="' + mid + '"/>';
    } else if (kind === 'box') {
      body = '<rect x="52" y="52" width="96" height="64" rx="10" fill="#ffffff" stroke="' + ink + '" stroke-width="4"/><path d="M52 74h96" stroke="' + mid + '" stroke-width="4"/><rect x="86" y="66" width="28" height="16" rx="4" fill="' + mid + '"/>';
    } else {
      body = '<rect x="72" y="30" width="56" height="112" rx="16" fill="#ffffff" stroke="' + ink + '" stroke-width="4"/><rect x="86" y="52" width="28" height="10" rx="5" fill="' + mid + '"/><rect x="86" y="72" width="28" height="10" rx="5" fill="' + mid + '" opacity=".7"/><rect x="86" y="92" width="28" height="10" rx="5" fill="' + mid + '" opacity=".5"/><path d="M100 126v10" stroke="' + mid + '" stroke-width="6" stroke-linecap="round"/>';
    }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160"><rect width="200" height="160" fill="' + bg + '"/>' + body + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function heroArt() {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 420">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef3ee"/><stop offset="1" stop-color="#d8e6dd"/></linearGradient></defs>' +
      '<rect width="900" height="420" fill="url(#g)"/>' +
      '<rect x="330" y="120" width="240" height="230" rx="34" fill="#ffffff" stroke="#143f38" stroke-width="6"/>' +
      '<rect x="370" y="170" width="160" height="16" rx="8" fill="#287362"/>' +
      '<rect x="370" y="204" width="120" height="16" rx="8" fill="#287362" opacity=".65"/>' +
      '<path d="M450 92c22 30 40 50 40 70a40 40 0 1 1-80 0c0-20 18-40 40-70z" fill="#287362"/>' +
      '<circle cx="560" cy="300" r="18" fill="#287362" opacity=".35"/>' +
      '<circle cx="596" cy="330" r="10" fill="#287362" opacity=".25"/>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function seedImages() {
    var changed = false;
    (state.products || []).forEach(function (p) {
      if (!p.image) { p.image = svgArt(p.icon || 'filter'); changed = true; }
    });
    if (state.settings && state.settings.hero && !state.settings.hero.image) {
      state.settings.hero.image = heroArt(); changed = true;
    }
    if (changed) { try { persistOrWarn(); } catch (e) {} }
  }

  function paintProductImages() {
    var tiles = document.querySelectorAll('.prod-tile');
    Array.prototype.forEach.call(tiles, function (tile) {
      if (tile.querySelector('img.aq-pimg')) return;
      var id = tile.getAttribute('data-id');
      var p = id ? prodById(id) : null;
      if (!p || !p.image) return;
      tile.innerHTML = '<img class="aq-pimg" src="' + p.image + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px;display:block">';
    });
  }



  /* ---------- compare ---------- */
  function compareIds() {
    var uid = me().id;
    var row = (state.compares || []).filter(function (c) { return c.uid === uid; })[0];
    if (!row) { row = { uid: uid, ids: [] }; state.compares.push(row); }
    return row.ids;
  }
  function toggleCompare(id) {
    var ids = compareIds();
    var i = ids.indexOf(id);
    if (i >= 0) ids.splice(i, 1);
    else { if (ids.length >= 3) { toast('تقدر تقارن 3 منتجات بس', 'err'); return; } ids.push(id); }
    persistOrWarn(); render();
  }
  function compareBar() {
    var ids = compareIds();
    if (!ids.length) return '';
    return '<div class="aq-compare"><span>' + nfmt(ids.length) + ' للمقارنة</span>' +
      '<button class="btn sm" data-act="compare-open">قارن</button>' +
      '<button class="btn soft sm" data-act="compare-clear">مسح</button></div>';
  }
  function compareSheet() {
    var ids = compareIds();
    var ps = ids.map(function (id) { return prodById(id); }).filter(Boolean);
    if (!ps.length) return sheetShell('المقارنة', '<div class="hint">ضيف منتجات للمقارنة الأول.</div>');
    var rows = [['السعر', function (p) { return strip(money(p.price)); }],
      ['المتاح', function (p) { return nfmt(p.stock); }],
      ['القسم', function (p) { return p.cat || '—'; }],
      ['الكود', function (p) { return p.sku || '—'; }]];
    var body = '<div style="overflow:auto"><table class="aq-cmp"><thead><tr><th></th>' + ps.map(function (p) { return '<th>' + esc(p.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td>' + r[0] + '</td>' + ps.map(function (p) { return '<td>' + esc(r[1](p)) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>';
    return sheetShell('المقارنة', body);
  }

  /* ---------- assets / warranty ---------- */
  function assetRows(u) {
    var all = (state.assets || []);
    return (u.role === 'admin') ? all : all.filter(function (a) { return a.clientId === u.id; });
  }
  function assetsScreen(u) {
    var rows = assetRows(u);
    var h = '<div class="page-head"><div><h1 class="page-title">الأصول والضمان</h1><div class="page-sub">أجهزة العملاء ومواعيد الصيانة</div></div></div>';
    if (u.role === 'admin') {
      h += '<form data-form="asset-save" novalidate>' +
        '<div class="field"><label for="as-client">العميل</label><select class="select" id="as-client" name="clientId">' +
        (state.users || []).filter(function (x) { return x.role === 'client'; }).map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="as-name">الجهاز</label><input class="input" id="as-name" name="name" placeholder="فلتر 7 مراحل"></div>' +
        '<div class="field"><label for="as-serial">السيريال</label><input class="input" id="as-serial" name="serial" dir="ltr" placeholder="AQ-F7-0001"></div>' +
        '<div class="field"><label for="as-inst">تاريخ التركيب</label><input class="input" id="as-inst" name="installedAt" type="date"></div>' +
        '<div class="field"><label for="as-due">الصيانة القادمة</label><input class="input" id="as-due" name="dueAt" type="date"></div>' +
        '<button class="btn block" type="submit">إضافة جهاز</button></form>';
    }
    if (!rows.length) return h + '<div class="card flat" style="padding:16px;margin-top:12px">مفيش أجهزة مسجلة.</div>';
    h += '<div class="list" style="margin-top:12px">' + rows.map(function (a) {
      var c = userById(a.clientId);
      var due = a.dueAt ? new Date(a.dueAt).getTime() : 0;
      var late = due && due < Date.now();
      return '<div class="row"><div class="thumb ' + (late ? 'warn' : 'ok') + '">' + icon('drop', 18) + '</div>' +
        '<div class="row-main"><div class="row-title">' + esc(a.name) + (a.serial ? ' · ' + esc(a.serial) : '') + '</div>' +
        '<div class="row-sub">' + esc(c ? c.name : '—') + (a.dueAt ? ' · الصيانة ' + esc(a.dueAt) : '') + (late ? ' · متأخرة' : '') + '</div></div>' +
        (me().role === 'admin' ? '<div class="row-end"><button class="icon-btn" style="width:34px;height:34px;color:var(--bad)" data-act="asset-del" data-id="' + esc(a.id) + '">' + icon('trash', 16) + '</button></div>' : '') +
        '</div>';
    }).join('') + '</div>';
    return h;
  }

  /* ---------- csv ---------- */
  function downloadCsv(name, rows) {
    var csv = rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function exportCsv(kind) {
    if (kind === 'orders') {
      downloadCsv('orders.csv', [['code', 'client', 'total', 'status', 'date']].concat((state.orders || []).map(function (o) {
        var c = userById(o.clientId);
        return [o.code, c ? c.name : (o.clientName || ''), o.total, o.status, new Date(o.createdAt).toISOString().slice(0, 10)];
      })));
    } else if (kind === 'users') {
      downloadCsv('customers.csv', [['name', 'phone', 'role', 'address']].concat((state.users || []).map(function (u) { return [u.name, u.phone, u.role, u.address || '']; })));
    } else {
      downloadCsv('products.csv', [['name', 'price', 'stock', 'cat', 'sku']].concat((state.products || []).map(function (p) { return [p.name, p.price, p.stock, p.cat, p.sku || '']; })));
    }
    toast('تم تنزيل الملف', 'ok');
  }

  /* ---------- admin hub ---------- */
  function extrasScreen(u) {
    var h = '<div class="page-head"><div><h1 class="page-title">الإضافات</h1><div class="page-sub">تقارير، سجلات، أصول، وضمان</div></div></div><div class="list">';
    var rows = [
      { act: 'go-tab', tab: 'assets', icon: 'drop', title: 'الأصول والضمان', sub: 'أجهزة العملاء ومواعيد الصيانة' },
      { act: 'go-tab', tab: 'ratings', icon: 'star', title: 'تقييم الفنيين', sub: 'متوسط تقييم كل فني' },
      { act: 'go-tab', tab: 'notiflog', icon: 'bell', title: 'سجل الإشعارات', sub: 'كل الإشعارات المرسلة' },
      { act: 'csv', kind: 'orders', icon: 'download', title: 'تصدير الطلبات CSV', sub: 'ملف يفتح على Excel' },
      { act: 'csv', kind: 'users', icon: 'download', title: 'تصدير العملاء CSV', sub: 'الأسماء والأرقام' },
      { act: 'csv', kind: 'products', icon: 'download', title: 'تصدير المنتجات CSV', sub: 'الأسعار والمخزون' },
      { act: 'go-tab', tab: 'stickers', icon: 'qr', title: 'استيكرات QR', sub: 'طباعة أكواد المنتجات' }
    ];
    h += rows.map(function (r) {
      return '<button class="row" data-act="' + r.act + '"' + (r.tab ? ' data-tab="' + r.tab + '"' : '') + (r.kind ? ' data-kind="' + r.kind + '"' : '') + '>' +
        '<div class="thumb ok">' + icon(r.icon, 18) + '</div><div class="row-main"><div class="row-title">' + r.title + '</div><div class="row-sub">' + r.sub + '</div></div>' +
        '<div class="row-end"><span class="chev">' + icon('chev', 15) + '</span></div></button>';
    }).join('') + '</div>';
    return h;
  }

  function ratingsScreen() {
    var jobs = (state.jobs || []).filter(function (j) { return j.rating; });
    var byTech = {};
    jobs.forEach(function (j) { var k = j.techId || 'none'; byTech[k] = byTech[k] || { n: 0, sum: 0 }; byTech[k].n++; byTech[k].sum += Number(j.rating) || 0; });
    var h = '<div class="page-head"><div><h1 class="page-title">تقييم الفنيين</h1><div class="page-sub">من تقييمات العملاء بعد الزيارة</div></div></div>';
    var keys = Object.keys(byTech);
    if (!keys.length) return h + '<div class="card flat" style="padding:16px">مفيش تقييمات لسه.</div>';
    return h + '<div class="list">' + keys.map(function (k) {
      var t = userById(k), avg = byTech[k].sum / byTech[k].n;
      return '<div class="row"><div class="thumb ok">' + icon('star', 18) + '</div><div class="row-main"><div class="row-title">' + esc(t ? t.name : 'غير محدد') + '</div>' +
        '<div class="row-sub">' + nfmt(byTech[k].n) + ' زيارة · متوسط ' + (Math.round(avg * 10) / 10) + ' من 5</div></div></div>';
    }).join('') + '</div>';
  }

  function notifLogScreen() {
    var list = (state.notifications || []).slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).slice(0, 60);
    var h = '<div class="page-head"><div><h1 class="page-title">سجل الإشعارات</h1><div class="page-sub">آخر ' + nfmt(list.length) + ' إشعار</div></div></div>';
    if (!list.length) return h + '<div class="card flat" style="padding:16px">مفيش إشعارات.</div>';
    return h + '<div class="list">' + list.map(function (n) {
      var u = userById(n.userId);
      return '<div class="row"><div class="thumb ok">' + icon('bell', 18) + '</div><div class="row-main"><div class="row-title">' + esc(n.title || '') + '</div>' +
        '<div class="row-sub">' + esc(u ? u.name : '') + ' · ' + (n.at ? new Date(n.at).toLocaleString('ar-EG') : '') + '</div></div></div>';
    }).join('') + '</div>';
  }

  function stickersScreen() {
    var ps = (state.products || []);
    var h = '<div class="page-head"><div><h1 class="page-title">استيكرات QR</h1><div class="page-sub">اطبع كود كل منتج وحطه على الجهاز</div></div></div>';
    h += '<div class="list">' + ps.map(function (p) {
      return '<div class="row"><div class="thumb ok">' + icon('qr', 18) + '</div><div class="row-main"><div class="row-title">' + esc(p.name) + '</div>' +
        '<div class="row-sub" dir="ltr">' + esc(p.sku || p.id) + '</div></div>' +
        '<div class="row-end"><button class="btn soft sm" data-act="sticker-print" data-id="' + esc(p.id) + '">طباعة</button></div></div>';
    }).join('') + '</div>';
    return h;
  }

  function printSticker(id) {
    var p = prodById(id); if (!p) return;
    var area = document.getElementById('print-area'); if (!area) return;
    area.innerHTML = '<div style="direction:rtl;padding:20px;text-align:center;font-family:Cairo,sans-serif">' +
      '<div style="font-size:22px;font-weight:900">' + esc(state.settings.shopName || 'أكوا جلوبال') + '</div>' +
      '<div style="font-size:16px;margin-top:6px">' + esc(p.name) + '</div>' +
      '<div style="font-size:26px;letter-spacing:.12em;margin:12px 0;font-weight:900" dir="ltr">' + esc(p.sku || p.id) + '</div>' +
      '<div style="font-size:12px;color:#53665e">امسح الكود أو اكتبه في التطبيق لمتابعة الجهاز</div></div>';
    document.body.classList.add('printing');
    setTimeout(function () { try { window.print(); } catch (e) {} }, 60);
  }

  /* ---------- account ---------- */
  function changePassSheet() {
    var u = me();
    if (!u || u.guest) return sheetShell('كلمة السر', '<div class="hint">سجّل دخول الأول.</div>');
    return sheetShell('تغيير كلمة السر',
      '<form data-form="pass-change" novalidate>' +
      '<div class="field"><label for="pc-old">كلمة السر الحالية</label><input class="input" id="pc-old" name="old" type="password" dir="ltr"></div>' +
      '<div class="field"><label for="pc-new">كلمة السر الجديدة</label><input class="input" id="pc-new" name="next" type="password" dir="ltr"><p class="hint">4 حروف أو أرقام على الأقل.</p></div>' +
      '<button class="btn block" type="submit">حفظ</button></form>');
  }
  function referralSheet() {
    var u = me();
    if (!u || u.guest) return sheetShell('كود الإحالة', '<div class="hint">سجّل دخول الأول.</div>');
    var code = 'AQ' + String(u.id).replace(/[^0-9a-z]/gi, '').slice(-5).toUpperCase();
    var msg = 'أهلاً! أنا عميل أكوا جلوبال، استخدم كود الإحالة ' + code + ' عند طلب فلتر أو صيانة. ' + (state.settings.shopName || 'أكوا جلوبال');
    return sheetShell('كود الإحالة', '<div class="card flat" style="padding:16px;text-align:center">' +
      '<div style="font-size:26px;font-weight:900;letter-spacing:.1em" dir="ltr">' + code + '</div>' +
      '<div class="hint" style="margin-top:6px">شاركه مع أصحابك، وكل واحد يطلب بكودك يتسجل باسمك.</div></div>' +
      '<a class="btn block" style="margin-top:12px" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(msg) + '">شير على واتساب</a>');
  }

  /* ---------- invoice print button on the order sheet ---------- */
  function injectInvoiceBtn() {
    var sheet = document.querySelector('.sheet'); if (!sheet) return;
    if (sheet.querySelector('[data-act="invoice-print"]')) return;
    var host = sheet.querySelector('.sheet-head'); if (!host) return;
    var id = (ui.sheet && ui.sheet.id) || '';
    if (!id) return;
    var b = document.createElement('button');
    b.className = 'btn soft sm';
    b.setAttribute('data-act', 'invoice-print');
    b.setAttribute('data-id', id);
    b.style.cssText = 'margin-inline-start:auto;margin-inline-end:8px';
    b.textContent = 'طباعة الفاتورة';
    host.insertBefore(b, host.querySelector('.sheet-close'));
  }

  function install() {
    ensure();

    var prevRender = window.render;
    window.render = function () { var r = prevRender.apply(this, arguments); try { ensure(); seedImages(); paintProductImages(); } catch (e) {} return r; };

    var prevScreen = window.screen;
    window.screen = function (u) {
      try {
        if (ui.tab === 'extras') return extrasScreen(u);
        if (ui.tab === 'assets') return assetsScreen(u);
        if (ui.tab === 'ratings') return ratingsScreen(u);
        if (ui.tab === 'notiflog') return notifLogScreen(u);
        if (ui.tab === 'stickers') return stickersScreen(u);
      } catch (e) {}
      return prevScreen.apply(this, arguments);
    };

    var prevStore = window.storeScreen;
    window.storeScreen = function (u) {
      var body = prevStore.apply(this, arguments);
      try { if (u && u.role === 'client') return compareBar() + body; } catch (e) {}
      return body;
    };

    var prevOpen = window.openSheet;
    window.openSheet = function (spec) {
      var r = prevOpen.apply(this, arguments);
      try { if (spec && spec.type === 'order') setTimeout(injectInvoiceBtn, 40); } catch (e) {}
      return r;
    };

    actions['go-tab'] = function (el) { ui.tab = el.dataset.tab || 'extras'; render({ animate: true }); };
    actions['csv'] = function (el) { exportCsv(el.dataset.kind || 'orders'); };
    actions['sticker-print'] = function (el) { printSticker(el.dataset.id); };
    actions['asset-del'] = function (el) {
      state.assets = (state.assets || []).filter(function (a) { return a.id !== el.dataset.id; });
      persistOrWarn(); render(); toast('اتحذف', 'ok');
    };
    actions['compare-toggle'] = function (el) { toggleCompare(el.dataset.id); };
    actions['compare-open'] = function () { openSheet({ type: 'compare' }); };
    actions['compare-clear'] = function () { var r = (state.compares || []).filter(function (c) { return c.uid === me().id; })[0]; if (r) r.ids = []; persistOrWarn(); render(); };
    actions['pass-change'] = function () { openSheet({ type: 'pass-change' }); };
    actions['referral'] = function () { openSheet({ type: 'referral' }); };

    forms['asset-save'] = function (f) {
      var v = formValues(f);
      if (!v.name || String(v.name).trim().length < 3) { showFieldErrors(f, { name: 'اكتب اسم الجهاز' }); return; }
      state.assets.push({ id: uid('as'), clientId: v.clientId, name: String(v.name).trim(), serial: String(v.serial || '').trim(), installedAt: v.installedAt || '', dueAt: v.dueAt || '', createdAt: Date.now() });
      persistOrWarn(); render(); toast('اتضاف الجهاز', 'ok');
    };

    forms['pass-change'] = function (f) {
      var v = formValues(f);
      var u = me();
      if (!u || u.guest) return;
      var oldOk = String(u.pass || '') === String(v.old || '');
      if (!oldOk) { showFieldErrors(f, { old: 'كلمة السر الحالية غلط' }); return; }
      if (String(v.next || '').length < 4) { showFieldErrors(f, { next: '4 حروف على الأقل' }); return; }
      u.pass = String(v.next);
      persistOrWarn(); closeSheet(); toast('كلمة السر اتغيرت', 'ok');
    };

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.id === 'tech-active') {
        var id = t.getAttribute('data-id');
        (state.users || []).forEach(function (u) { if (u.id === id) u.active = t.checked; });
        persistOrWarn(); toast('اتحفظ', 'ok');
      }
    });

    /* add compare + invoice + referral + password entries where they belong */
    var prevProductSheet = window.openSheet;
    window.openSheet = function (spec) {
      var r = prevProductSheet.apply(this, arguments);
      try {
        if (spec && (spec.type === 'product-info' || spec.type === 'product')) {
          setTimeout(function () {
            var sheet = document.querySelector('.sheet'); if (!sheet) return;
            var host = sheet.querySelector('.sheet-head'); if (!host || sheet.querySelector('[data-act="compare-toggle"]')) return;
            var b = document.createElement('button');
            b.className = 'btn soft sm';
            b.setAttribute('data-act', 'compare-toggle');
            b.setAttribute('data-id', spec.id);
            b.style.cssText = 'margin-inline-start:auto;margin-inline-end:8px';
            b.textContent = 'أضف للمقارنة';
            host.insertBefore(b, host.querySelector('.sheet-close'));
          }, 50);
        }
      } catch (e) {}
      return r;
    };

    var prevProfile = window.profileScreen;
    window.profileScreen = function (u) {
      var html = prevProfile ? prevProfile.apply(this, arguments) : '';
      try {
        if (html && html.indexOf('data-act="referral"') < 0) {
          var extra = '<div class="btn-row" style="margin-top:12px">' +
            '<button class="btn soft" data-act="pass-change">تغيير كلمة السر</button>' +
            '<button class="btn soft" data-act="referral">كود الإحالة</button></div>';
          html = html + extra;
        }
      } catch (e) {}
      return html;
    };

    var prevMore = window.moreScreen;
    window.moreScreen = function (u) {
      var html = prevMore ? prevMore(u) : '';
      try {
        if (u && u.role === 'admin' && html.indexOf('data-tab="extras"') < 0) {
          var row = '<div class="sec-title">إضافات</div><div class="list"><button class="row" data-act="tab" data-tab="extras"><div class="thumb ok">' + icon('sparkles', 20) + '</div><div class="row-main"><div class="row-title">الإضافات</div><div class="row-sub">أصول وضمان، تقييمات، سجلات، تصدير CSV، استيكرات</div></div><div class="row-end"><span class="chev">' + icon('chev', 16) + '</span></div></button></div>';
          html = row + html;
        }
      } catch (e) {}
      return html;
    };

    window.__aquaFeatures = { exportCsv: exportCsv, printSticker: printSticker, compareSheet: compareSheet };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
