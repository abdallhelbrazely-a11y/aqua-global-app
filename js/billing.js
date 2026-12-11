/* ==========================================================================
   Aqua Global — billing: invoices on WhatsApp, quotes, customer statements
   Adds a "الفوترة" screen for the owner. Nothing here changes the existing
   screens; it reuses the app's own helpers, the shop settings (tax rate,
   invoice note) and the print stylesheet.
   ========================================================================== */
(function () {
  'use strict';

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var section = 'invoices';
  var pickedClient = null;

  /* ---------- small helpers ---------- */
  function cur() { return state.settings.currency || 'ج.م'; }
  function fmtNum(n) { return Number(n || 0).toLocaleString('en-US'); }
  function fmtMoney(n) { return fmtNum(n) + ' ' + cur(); }
  function dateStr(ts) {
    var d = new Date(ts);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function taxRate() { return Number(state.settings.taxRate || 0); }
  function taxOf(total) { return Math.round(Number(total || 0) * taxRate()) / 100; }

  /* Egypt numbers: 01xxxxxxxxx -> 201xxxxxxxxx */
  function waPhone(phone) {
    var p = String(phone || '').replace(/[^\d]/g, '');
    if (!p) return '';
    if (p.indexOf('00') === 0) p = p.slice(2);
    if (p.charAt(0) === '0') p = '20' + p.slice(1);
    return p;
  }
  function waOpen(phone, text) {
    var p = waPhone(phone);
    if (!p) { toast('العميل ملوش رقم موبايل', 'err'); return; }
    var url = 'https://wa.me/' + p + '?text=' + encodeURIComponent(text);
    var w = window.open(url, '_blank');
    if (!w) { window.location.href = url; }
  }

  /* ---------- invoices ---------- */
  function orderInvoiceText(o) {
    var c = userById(o.clientId) || { name: 'عميل', phone: '' };
    var s = state.settings;
    var tax = taxOf(o.total);
    var lines = [];
    lines.push('فاتورة ' + (s.shopName || 'أكوا جلوبال'));
    lines.push('رقم الطلب: ' + o.code);
    lines.push('التاريخ: ' + dateStr(o.createdAt));
    lines.push('العميل: ' + c.name);
    lines.push('');
    (o.items || []).forEach(function (it) {
      lines.push('• ' + it.name + ' × ' + it.qty + ' = ' + fmtMoney(it.qty * it.price));
    });
    lines.push('');
    if (tax) {
      lines.push('المجموع: ' + fmtMoney(Number(o.total) - tax));
      lines.push('ضريبة ' + taxRate() + '%: ' + fmtMoney(tax));
    }
    lines.push('الإجمالي: ' + fmtMoney(o.total));
    if (s.invoiceNote) { lines.push(''); lines.push(s.invoiceNote); }
    lines.push('');
    lines.push((s.shopName || 'أكوا جلوبال') + (s.phone ? ' · ' + s.phone : ''));
    return lines.join('\n');
  }

  /* ---------- quotes ---------- */
  function quotes() {
    if (!Array.isArray(state.settings.quotes)) state.settings.quotes = [];
    return state.settings.quotes;
  }
  function quoteTotal(q) {
    var sub = (q.items || []).reduce(function (s, it) { return s + Number(it.qty || 0) * Number(it.price || 0); }, 0);
    var tax = taxOf(sub);
    return { sub: sub, tax: tax, total: sub + tax };
  }
  function quoteText(q) {
    var s = state.settings;
    var t = quoteTotal(q);
    var lines = [];
    lines.push('عرض سعر ' + (s.shopName || 'أكوا جلوبال'));
    lines.push('رقم العرض: ' + q.code);
    lines.push('التاريخ: ' + dateStr(q.createdAt));
    lines.push('السيد/ة: ' + (q.name || 'عميل'));
    lines.push('');
    (q.items || []).forEach(function (it) {
      lines.push('• ' + it.name + ' × ' + it.qty + ' = ' + fmtMoney(Number(it.qty) * Number(it.price)));
    });
    lines.push('');
    lines.push('المجموع: ' + fmtMoney(t.sub));
    if (t.tax) lines.push('ضريبة ' + taxRate() + '%: ' + fmtMoney(t.tax));
    lines.push('الإجمالي: ' + fmtMoney(t.total));
    if (q.note) { lines.push(''); lines.push(q.note); }
    lines.push('');
    lines.push('العرض صالح لمدة 7 أيام.');
    lines.push((s.shopName || 'أكوا جلوبال') + (s.phone ? ' · ' + s.phone : ''));
    return lines.join('\n');
  }

  /* ---------- payments + statement ---------- */
  function payments() {
    if (!Array.isArray(state.settings.payments)) state.settings.payments = [];
    return state.settings.payments;
  }
  function statementFor(clientId) {
    var orders = (state.orders || []).filter(function (o) { return o.clientId === clientId && o.status !== 'cancelled'; });
    var paid = payments().filter(function (p) { return p.clientId === clientId; });
    var invoiced = orders.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    var paidSum = paid.reduce(function (s, p) { return s + Number(p.amount || 0); }, 0);
    return { orders: orders, payments: paid, invoiced: invoiced, paid: paidSum, due: invoiced - paidSum };
  }

  function statementText(clientId) {
    var c = userById(clientId) || { name: 'عميل', phone: '' };
    var st = statementFor(clientId);
    var s = state.settings;
    var lines = [];
    lines.push('كشف حساب — ' + (s.shopName || 'أكوا جلوبال'));
    lines.push('العميل: ' + c.name + (c.phone ? ' (' + c.phone + ')' : ''));
    lines.push('التاريخ: ' + dateStr(Date.now()));
    lines.push('');
    lines.push('إجمالي الفواتير: ' + fmtMoney(st.invoiced));
    lines.push('المدفوع: ' + fmtMoney(st.paid));
    lines.push('المتبقي: ' + fmtMoney(st.due));
    lines.push('');
    if (st.orders.length) {
      lines.push('الطلبات:');
      st.orders.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 10).forEach(function (o) {
        lines.push('• ' + o.code + ' — ' + fmtMoney(o.total) + ' — ' + dateStr(o.createdAt));
      });
    }
    if (st.payments.length) {
      lines.push('');
      lines.push('المدفوعات:');
      st.payments.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 10).forEach(function (p) {
        lines.push('• ' + dateStr(p.at) + ' — ' + fmtMoney(p.amount) + (p.note ? ' — ' + p.note : ''));
      });
    }
    lines.push('');
    lines.push((s.shopName || 'أكوا جلوبال') + (s.phone ? ' · ' + s.phone : ''));
    return lines.join('\n');
  }

  /* ---------- screen ---------- */
  function segBtn(id, label) {
    return '<button aria-pressed="' + (section === id) + '" data-act="bill-tab" data-sec="' + id + '">' + label + '</button>';
  }

  function invoicesSection(u) {
    var orders = (state.orders || []).slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 12);
    var h = '<div class="card"><div class="kv"><span class="k">ضريبة الفاتورة</span><span class="v">' +
      (taxRate() ? taxRate() + '%' : 'مقفولة') + '</span></div>' +
      '<div class="hint" style="margin-top:6px">بتتظبط من الإعدادات ← إعدادات المتجر ← نسبة الضريبة.</div></div>';
    h += '<div class="sec-title">آخر الطلبات</div><div class="list">' +
      (orders.length ? orders.map(function (o) {
        var c = userById(o.clientId);
        return '<div class="card" style="padding:12px;margin-bottom:8px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
            '<div><div style="font-weight:800">' + esc((c ? c.name : 'عميل')) + ' · ' + esc(o.code) + '</div>' +
            '<div style="font-size:12px;color:var(--muted)">' + esc(dateStr(o.createdAt)) + ' · ' + fmtMoney(o.total) + '</div></div>' +
            '<div style="font-size:11px">' + esc(o.status) + '</div>' +
          '</div>' +
          '<div class="btn-row" style="margin-top:8px">' +
            '<button class="btn xs soft" data-act="wa-invoice" data-id="' + esc(o.id) + '">واتساب</button>' +
            '<button class="btn xs soft" data-act="print-order" data-id="' + esc(o.id) + '">طباعة</button>' +
            '<button class="btn xs soft" data-act="bill-pick-client" data-id="' + esc(o.clientId) + '">كشف حساب</button>' +
          '</div></div>';
      }).join('') : emptyBox('box', 'مفيش طلبات', 'لسه مفيش طلبات تتفوتر.')) +
    '</div>';
    return h;
  }

  function quotesSection(u) {
    var list = quotes().slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var clients = (state.users || []).filter(function (x) { return x.role === 'client' && x.active; });
    var h = '<div class="card"><div class="sec-title" style="margin-top:0">عرض سعر جديد</div>' +
      '<div class="field"><label for="q-name">العميل</label>' +
        '<select class="input" id="q-client"><option value="">— عميل جديد —</option>' +
        clients.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join('') +
        '</select></div>' +
      '<div class="field"><label for="q-newname">اسم عميل جديد</label><input class="input" id="q-newname" maxlength="40" placeholder="لو مش موجود في القائمة"></div>' +
      '<div class="field"><label for="q-newphone">رقم الموبايل</label><input class="input" id="q-newphone" inputmode="numeric" maxlength="11" dir="ltr" placeholder="01xxxxxxxxx"></div>' +
      '<div class="field"><label>الأصناف</label>' +
        [1, 2, 3].map(function (i) {
          return '<div style="display:flex;gap:6px;margin-bottom:6px">' +
            '<input class="input" id="q-n' + i + '" placeholder="اسم الصنف" style="flex:2">' +
            '<input class="input" id="q-q' + i + '" inputmode="numeric" placeholder="كمية" style="flex:.7">' +
            '<input class="input" id="q-p' + i + '" inputmode="decimal" placeholder="سعر" style="flex:1"></div>';
        }).join('') +
      '</div>' +
      '<div class="field"><label for="q-note">ملاحظة</label><input class="input" id="q-note" maxlength="120" placeholder="اختياري"></div>' +
      '<div class="btn-row"><button class="btn" data-act="quote-add">حفظ العرض</button></div>' +
      '<div class="hint" style="margin-top:6px">الضريبة بتتحسب أوتوماتيك لو مفعّلة في إعدادات المتجر.</div>' +
    '</div>';

    h += '<div class="sec-title">العروض</div>' + (list.length ? list.map(function (q) {
      var t = quoteTotal(q);
      return '<div class="card" style="padding:12px;margin-bottom:8px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<div><div style="font-weight:800">' + esc(q.name || 'عميل') + ' · ' + esc(q.code) + '</div>' +
          '<div style="font-size:12px;color:var(--muted)">' + esc(dateStr(q.createdAt)) + ' · ' + fmtMoney(t.total) + ' · ' + esc(q.status === 'accepted' ? 'اتحول لطلب' : 'مفتوح') + '</div></div>' +
        '</div>' +
        '<div class="btn-row" style="margin-top:8px">' +
          '<button class="btn xs soft" data-act="wa-quote" data-id="' + esc(q.id) + '">واتساب</button>' +
          '<button class="btn xs soft" data-act="print-quote" data-id="' + esc(q.id) + '">طباعة</button>' +
          (q.status === 'accepted' ? '' : '<button class="btn xs" data-act="quote-to-order" data-id="' + esc(q.id) + '">حوّله لطلب</button>') +
          '<button class="btn xs danger" data-act="quote-del" data-id="' + esc(q.id) + '">حذف</button>' +
        '</div></div>';
    }).join('') : emptyBox('receipt', 'مفيش عروض أسعار', 'اعمل عرض سعر وابعته للعميل على واتساب.'));
    return h;
  }

  function statementSection(u) {
    var clients = (state.users || []).filter(function (x) { return x.role === 'client'; });
    if (!pickedClient && clients[0]) pickedClient = clients[0].id;
    var st = pickedClient ? statementFor(pickedClient) : null;
    var c = pickedClient ? userById(pickedClient) : null;
    var h = '<div class="card"><div class="field"><label for="st-client">العميل</label>' +
      '<select class="input" id="st-client" data-act="bill-pick-client">' +
      clients.map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (x.id === pickedClient ? ' selected' : '') + '>' + esc(x.name) + ' — ' + esc(x.phone) + '</option>';
      }).join('') + '</select></div></div>';
    if (!c) return h + emptyBox('users', 'مفيش عملاء', 'ضيف عميل الأول من شاشة المستخدمين.');
    h += '<div class="stats">' +
      statCard('إجمالي الفواتير', fmtMoney(st.invoiced)) +
      statCard('المدفوع', fmtMoney(st.paid)) +
      statCard('المتبقي', fmtMoney(st.due)) +
    '</div>';
    h += '<div class="card" style="margin-top:12px"><div class="sec-title" style="margin-top:0">تسجيل دفعة</div>' +
      '<div class="field"><label for="pay-amount">المبلغ</label><input class="input" id="pay-amount" inputmode="decimal" placeholder="0" dir="ltr"></div>' +
      '<div class="field"><label for="pay-note">ملاحظة</label><input class="input" id="pay-note" maxlength="80" placeholder="مثلاً: دفعة تحت الحساب"></div>' +
      '<div class="btn-row"><button class="btn" data-act="pay-add">حفظ الدفعة</button>' +
        '<button class="btn soft" data-act="wa-statement">إرسال الكشف واتساب</button></div>' +
    '</div>';
    h += '<div class="sec-title">آخر الحركات</div><div class="card">' +
      (st.orders.length || st.payments.length ? (
        st.orders.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 6).map(function (o) {
          return '<div class="kv"><span class="k">فاتورة ' + esc(o.code) + ' · ' + esc(dateStr(o.createdAt)) + '</span><span class="v">' + fmtMoney(o.total) + '</span></div>';
        }).join('') +
        st.payments.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 6).map(function (p) {
          return '<div class="kv"><span class="k">دفعة · ' + esc(dateStr(p.at)) + (p.note ? ' · ' + esc(p.note) : '') + '</span><span class="v">' + fmtMoney(p.amount) + '</span></div>';
        }).join('')
      ) : '<div class="kv"><span class="k">مفيش حركات</span><span class="v">—</span></div>') +
    '</div>';
    return h;
  }

  function billingHTML(u) {
    if (!u || u.role !== 'admin') return emptyBox('lock', 'مش متاح', 'الفوترة والحسابات للمالك بس.');
    var h = '<div class="page-head"><div><h1 class="page-title">الفوترة</h1>' +
      '<div class="page-sub">فواتير واتساب، عروض أسعار، وكشف حساب</div></div></div>';
    h += '<div class="seg" style="margin-bottom:14px">' +
      segBtn('invoices', 'فواتير') + segBtn('quotes', 'عروض أسعار') + segBtn('statement', 'كشف حساب') + '</div>';
    if (section === 'quotes') return h + quotesSection(u);
    if (section === 'statement') return h + statementSection(u);
    return h + invoicesSection(u);
  }

  /* ---------- actions ---------- */
  function num(v) { return Number(String(v || '').replace(/[^\d.\-]/g, '')) || 0; }

  function addQuote() {
    var clientId = (document.getElementById('q-client') || {}).value || '';
    var name = (document.getElementById('q-newname') || {}).value || '';
    var phone = ((document.getElementById('q-newphone') || {}).value || '').replace(/[\s-]/g, '');
    var items = [];
    for (var i = 1; i <= 3; i++) {
      var n = ((document.getElementById('q-n' + i) || {}).value || '').trim();
      var q = num((document.getElementById('q-q' + i) || {}).value) || 1;
      var p = num((document.getElementById('q-p' + i) || {}).value);
      if (n && p > 0) items.push({ name: n, qty: q, price: p });
    }
    if (!items.length) { toast('ضيف صنف واحد على الأقل بسعر', 'err'); return; }
    var client = clientId ? userById(clientId) : null;
    if (!client) {
      if (name.trim().length < 3) { toast('اكتب اسم العميل', 'err'); return; }
      if (!/^01\d{9}$/.test(phone)) { toast('رقم الموبايل لازم 11 رقم يبدأ بـ 01', 'err'); return; }
    }
    var q = {
      id: uid('q'),
      code: 'Q' + (quotes().length + 1) + '-' + String(Date.now()).slice(-4),
      clientId: client ? client.id : null,
      name: client ? client.name : name.trim(),
      phone: client ? client.phone : phone,
      items: items,
      note: ((document.getElementById('q-note') || {}).value || '').trim(),
      status: 'open',
      createdAt: Date.now(),
      by: me() ? me().id : null
    };
    quotes().push(q);
    persistOrWarn();
    render();
    toast('اتعمل عرض السعر ' + q.code, 'ok');
  }

  function findQuote(id) {
    var list = quotes();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function quoteToOrder(el) {
    var q = findQuote(el && el.dataset ? el.dataset.id : '');
    if (!q) return;
    var client = q.clientId ? userById(q.clientId) : null;
    if (!client) {
      client = { id: uid('u'), name: q.name, phone: q.phone, role: 'client', active: true, address: '', joinedAt: Date.now() };
      state.users.push(client);
      q.clientId = client.id;
    }
    var t = quoteTotal(q);
    var order = {
      id: uid('o'),
      code: nextCode('order'),
      clientId: client.id,
      items: q.items.map(function (it) { return { pid: '', name: it.name, price: Number(it.price), qty: Number(it.qty) }; }),
      total: t.total,
      status: 'new',
      createdAt: Date.now(),
      address: '',
      techId: null,
      note: 'من عرض سعر ' + q.code + (q.note ? ' — ' + q.note : ''),
      history: [{ status: 'new', at: Date.now(), by: me() ? me().id : null }],
      rating: null
    };
    state.orders.unshift(order);
    q.status = 'accepted';
    q.orderId = order.id;
    persistOrWarn();
    render();
    toast('اتحول لطلب رقم ' + order.code, 'ok');
  }

  function addPayment() {
    if (!pickedClient) { toast('اختار عميل', 'err'); return; }
    var amount = num((document.getElementById('pay-amount') || {}).value);
    if (!(amount > 0)) { toast('اكتب مبلغ صحيح', 'err'); return; }
    payments().push({
      id: uid('pay'),
      clientId: pickedClient,
      at: Date.now(),
      amount: amount,
      note: ((document.getElementById('pay-note') || {}).value || '').trim(),
      by: me() ? me().id : null,
      createdAt: Date.now()
    });
    persistOrWarn();
    render();
    toast('اتسجلت الدفعة', 'ok');
  }

  function printBlock(html) {
    var area = document.getElementById('print-area');
    if (!area) return;
    area.innerHTML = html;
    document.body.classList.add('printing');
    setTimeout(function () { try { window.print(); } catch (e) { toast('الطباعة مش متاحة هنا', 'err'); } }, 80);
  }

  function printQuoteById(id) {
    var q = findQuote(id);
    if (!q) return;
    var t = quoteTotal(q);
    var s = state.settings;
    var rows = q.items.map(function (it) {
      return '<tr><td>' + esc(it.name) + '</td><td>' + esc(it.qty) + '</td><td>' + esc(it.price) + '</td><td>' + esc(Number(it.qty) * Number(it.price)) + '</td></tr>';
    }).join('');
    printBlock('<div class="inv">' +
      '<div class="inv-head"><div><div class="inv-shop">' + esc(s.shopName) + '</div>' +
        '<div class="inv-meta">' + esc(s.address || '') + (s.phone ? ' · ' + esc(s.phone) : '') + '</div></div>' +
        '<div class="inv-num"><div>عرض سعر</div><div class="inv-code">' + esc(q.code) + '</div>' +
        '<div class="inv-meta">' + esc(dateStr(q.createdAt)) + '</div></div></div>' +
      '<div class="inv-row"><b>العميل:</b> ' + esc(q.name) + '</div>' +
      '<div class="inv-row"><b>التليفون:</b> ' + esc(q.phone || '—') + '</div>' +
      '<table class="inv-table"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="inv-total"><span>المجموع</span><span>' + esc(t.sub) + ' ' + esc(cur()) + '</span></div>' +
      (t.tax ? '<div class="inv-total"><span>ضريبة ' + esc(taxRate()) + '%</span><span>' + esc(t.tax) + ' ' + esc(cur()) + '</span></div>' : '') +
      '<div class="inv-total inv-grand"><span>الإجمالي</span><span>' + esc(t.total) + ' ' + esc(cur()) + '</span></div>' +
      '<p class="inv-note">العرض صالح لمدة 7 أيام.</p>' +
    '</div>');
  }

  function printStatement() {
    if (!pickedClient) return;
    var c = userById(pickedClient);
    var st = statementFor(pickedClient);
    var s = state.settings;
    printBlock('<div class="inv">' +
      '<div class="inv-head"><div><div class="inv-shop">' + esc(s.shopName) + '</div>' +
        '<div class="inv-meta">' + esc(s.phone || '') + '</div></div>' +
        '<div class="inv-num"><div>كشف حساب</div><div class="inv-meta">' + esc(dateStr(Date.now())) + '</div></div></div>' +
      '<div class="inv-row"><b>العميل:</b> ' + esc(c ? c.name : '') + ' — ' + esc(c ? c.phone : '') + '</div>' +
      '<div class="inv-total"><span>إجمالي الفواتير</span><span>' + esc(st.invoiced) + ' ' + esc(cur()) + '</span></div>' +
      '<div class="inv-total"><span>المدفوع</span><span>' + esc(st.paid) + ' ' + esc(cur()) + '</span></div>' +
      '<div class="inv-total inv-grand"><span>المتبقي</span><span>' + esc(st.due) + ' ' + esc(cur()) + '</span></div>' +
    '</div>');
  }

  /* ---------- wire in ---------- */
  function install() {
    actions['bill-tab'] = function (el) { section = el.dataset.sec || 'invoices'; render(); };
    actions['bill-pick-client'] = function (el) {
      var id = el && el.dataset && el.dataset.id ? el.dataset.id : (document.getElementById('st-client') || {}).value;
      pickedClient = id || pickedClient;
      section = 'statement';
      render();
    };
    actions['wa-invoice'] = function (el) {
      var o = orderById(el.dataset.id);
      if (!o) return;
      var c = userById(o.clientId) || {};
      waOpen(c.phone, orderInvoiceText(o));
    };
    actions['wa-quote'] = function (el) {
      var q = findQuote(el.dataset.id);
      if (q) waOpen(q.phone, quoteText(q));
    };
    actions['quote-add'] = addQuote;
    actions['quote-to-order'] = quoteToOrder;
    actions['quote-del'] = function (el) {
      state.settings.quotes = quotes().filter(function (q) { return q.id !== (el.dataset.id || ''); });
      persistOrWarn(); render(); toast('اتحذف العرض');
    };
    actions['print-quote'] = function (el) { printQuoteById(el.dataset.id); };
    actions['print-statement'] = printStatement;
    actions['pay-add'] = addPayment;
    actions['wa-statement'] = function () {
      if (!pickedClient) return;
      var c = userById(pickedClient) || {};
      waOpen(c.phone, statementText(pickedClient));
    };

    var prevRender = window.render;
    window.render = function (opts) {
      if (ui.tab === 'billing') {
        var keep = ui.tab;
        ui.tab = 'home';
        prevRender.call(this, { animate: false });
        ui.tab = keep;
        var main = document.getElementById('main');
        if (main) main.innerHTML = billingHTML(me());
        return;
      }
      return prevRender.apply(this, arguments);
    };

    var prevMore = window.moreScreen;
    window.moreScreen = function (u) {
      var html = prevMore ? prevMore(u) : '';
      if (u && u.role === 'admin') {
        html = html.replace('<div class="sec-title">أدوات</div>',
          '<div class="sec-title">الفوترة</div><div class="list">' +
          '<button class="row" data-act="tab" data-tab="billing"><div class="thumb ok">' + icon('receipt', 20) + '</div>' +
          '<div class="row-main"><div class="row-title">الفوترة</div><div class="row-sub">فواتير واتساب، عروض أسعار، كشف حساب</div></div>' +
          '<span class="chev">' + icon('chev', 16) + '</span></button></div>' +
          '<div class="sec-title">أدوات</div>');
      }
      return html;
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  window.__aquaBilling = {
    invoiceText: orderInvoiceText,
    quoteText: quoteText,
    statement: statementFor,
    waPhone: waPhone
  };
})();
