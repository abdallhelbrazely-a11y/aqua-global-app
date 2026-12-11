/* ==========================================================================
   Aqua Global — monthly profit and expenses
   Adds a section to the owner's report screen: revenue, expenses and net
   profit per month, a month-over-month comparison, expense entry, and an
   Excel-ready export. Expenses live in settings.expenses so they sync with
   the same Realtime Database node as the rest of the shop settings.
   ========================================================================== */
(function () {
  'use strict';

  var MONTH_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var CATS = ['بضاعة وقطع غيار', 'مواصلات', 'مرتبات', 'إيجار', 'تسويق', 'صيانة وأدوات', 'مصاريف أخرى'];

  function p2(n) { return n < 10 ? '0' + n : '' + n; }
  function monthKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + p2(d.getMonth() + 1); }
  function keyLabel(key) {
    var p = String(key).split('-');
    return MONTH_AR[Number(p[1]) - 1] + ' ' + p[0];
  }
  function expenses() {
    if (!state.settings.expenses || !Array.isArray(state.settings.expenses)) state.settings.expenses = [];
    return state.settings.expenses;
  }
  function lastMonths(n) {
    var out = [], now = new Date();
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      out.push(d.getFullYear() + '-' + p2(d.getMonth() + 1));
    }
    return out;
  }
  function revenueFor(key) {
    return (state.orders || []).filter(function (o) {
      return o.status !== 'cancelled' && monthKey(o.createdAt) === key;
    }).reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
  }
  function ordersFor(key) {
    return (state.orders || []).filter(function (o) {
      return o.status !== 'cancelled' && monthKey(o.createdAt) === key;
    }).length;
  }
  function expensesFor(key) {
    return expenses().filter(function (e) { return e.month === key; })
      .reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
  }
  function money0(n) {
    return Number(n || 0).toLocaleString('en-US') + ' ' + (state.settings.currency || 'ج.م');
  }

  function rowsFor(n) {
    return lastMonths(n).map(function (key) {
      var rev = revenueFor(key), exp = expensesFor(key);
      return { key: key, label: keyLabel(key), revenue: rev, expenses: exp, profit: rev - exp, orders: ordersFor(key) };
    });
  }

  /* ---------- section ---------- */
  function profitSection(u) {
    var months = rowsFor(6);
    var max = months.reduce(function (m, r) { return Math.max(m, r.revenue, r.expenses); }, 1) || 1;
    var current = months[months.length - 1];
    var prev = months[months.length - 2] || { profit: 0 };
    var delta = current.profit - prev.profit;

    var h = '<div class="sec-title">الأرباح والمصروفات (شهري)</div>';
    h += '<div class="stats">' +
      statCard('إيراد ' + current.label, money0(current.revenue)) +
      statCard('مصروفات ' + current.label, money0(current.expenses)) +
      statCard('صافي الربح', money0(current.profit)) +
      statCard('مقارنة بالشهر اللي فات', (delta >= 0 ? '+' : '') + money0(delta), delta >= 0 ? 'أحسن' : 'أقل') +
    '</div>';

    h += '<div class="card" style="margin-top:12px">';
    h += '<div class="chart-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
      '<div><div class="chart-title">آخر ' + nfmt(months.length) + ' شهور</div>' +
      '<div class="chart-sub">الإيراد مقابل المصروفات وصافي الربح</div></div>' +
      '<button class="btn xs soft" data-act="export-profit">تصدير Excel</button></div>';
    months.forEach(function (r) {
      var revW = Math.max(2, Math.round(r.revenue / max * 100));
      var expW = Math.max(0, Math.round(r.expenses / max * 100));
      h += '<div style="padding:10px 0;border-top:1px solid var(--line)">' +
        '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700">' +
          '<span>' + esc(r.label) + '</span>' +
          '<span style="color:' + (r.profit >= 0 ? 'var(--ok,#22c55e)' : 'var(--bad,#ef4444)') + '">' + money0(r.profit) + '</span>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted);margin-top:2px">' +
          '<span>إيراد ' + money0(r.revenue) + '</span><span>مصروف ' + money0(r.expenses) + '</span>' +
        '</div>' +
        '<div style="height:8px;border-radius:6px;background:rgba(127,127,127,.18);margin-top:6px;overflow:hidden;display:flex">' +
          '<i style="display:block;height:100%;width:' + revW + '%;background:#1f7bff"></i>' +
        '</div>' +
        '<div style="height:8px;border-radius:6px;background:rgba(127,127,127,.18);margin-top:4px;overflow:hidden">' +
          '<i style="display:block;height:100%;width:' + expW + '%;background:#ef4444"></i>' +
        '</div>' +
      '</div>';
    });
    h += '<div style="font-size:11.5px;color:var(--muted);margin-top:8px">الشريط الأزرق إيراد، الأحمر مصروفات. الإيراد محسوب من الطلبات غير الملغية.</div>';
    h += '</div>';

    h += '<div class="sec-title">تسجيل مصروف</div><div class="card">' +
      '<div class="field"><label for="ex-date">التاريخ</label>' +
        '<input class="input" id="ex-date" type="date" value="' + todayISO() + '"></div>' +
      '<div class="field"><label for="ex-cat">النوع</label>' +
        '<select class="input" id="ex-cat">' + CATS.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="ex-amount">المبلغ</label>' +
        '<input class="input" id="ex-amount" type="number" inputmode="decimal" min="1" step="0.01" placeholder="0" dir="ltr"></div>' +
      '<div class="field"><label for="ex-note">ملاحظة (اختياري)</label>' +
        '<input class="input" id="ex-note" maxlength="80" placeholder="مثلاً: شمعات من المورد"></div>' +
      '<div class="btn-row" style="margin-top:8px"><button class="btn" data-act="expense-add">حفظ المصروف</button></div>' +
    '</div>';

    var list = expenses().slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).slice(0, 8);
    h += '<div class="sec-title">آخر المصروفات</div><div class="card">' +
      (list.length ? list.map(function (e) {
        return '<div class="kv"><span class="k">' + esc(e.cat || 'مصروف') + ' · ' + esc(fmtDayShort(e.at)) +
          (e.note ? ' · ' + esc(e.note) : '') + '</span>' +
          '<span class="v">' + money0(e.amount) +
          ' <button class="btn xs danger" data-act="expense-del" data-id="' + esc(e.id) + '" aria-label="حذف">حذف</button></span></div>';
      }).join('') : '<div class="kv"><span class="k">مفيش مصروفات مسجلة</span><span class="v">—</span></div>') +
    '</div>';

    h += '<div style="font-size:11.5px;color:var(--muted);margin-top:10px">' +
      'صافي الربح = إيراد الطلبات − المصروفات المسجلة. مفيش تكلفة مسجلة لكل صنف، فالمصروفات بتتسجل بإيدك.' +
    '</div>';
    return h;
  }

  function fmtDayShort(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    return d.getDate() + ' ' + MONTH_AR[d.getMonth()];
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }

  /* ---------- actions ---------- */
  function num(v) { return Number(String(v || '').replace(/[^\d.\-]/g, '')) || 0; }

  function addExpense() {
    var dateEl = document.getElementById('ex-date');
    var catEl = document.getElementById('ex-cat');
    var amountEl = document.getElementById('ex-amount');
    var noteEl = document.getElementById('ex-note');
    var amount = num(amountEl && amountEl.value);
    if (!(amount > 0)) { toast('اكتب مبلغ صحيح', 'err'); return; }
    var dateStr = (dateEl && dateEl.value) || todayISO();
    var parts = dateStr.split('-');
    var at = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0).getTime();
    if (isNaN(at)) at = Date.now();
    var meNow = me();
    expenses().push({
      id: uid('e'),
      at: at,
      month: monthKey(at),
      cat: (catEl && catEl.value) || 'مصاريف أخرى',
      amount: amount,
      note: (noteEl && noteEl.value || '').trim(),
      by: meNow ? meNow.id : null,
      createdAt: Date.now()
    });
    persistOrWarn();
    render();
    toast('تم تسجيل المصروف', 'ok');
  }

  function deleteExpense(el) {
    var id = el && el.dataset ? el.dataset.id : '';
    if (!id) return;
    state.settings.expenses = expenses().filter(function (e) { return e.id !== id; });
    persistOrWarn();
    render();
    toast('اتحذف المصروف');
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function exportProfit() {
    var months = rowsFor(12);
    var lines = [];
    lines.push(['الشهر', 'عدد الطلبات', 'الإيراد', 'المصروفات', 'صافي الربح'].map(csvCell).join(','));
    months.forEach(function (r) {
      lines.push([r.label, r.orders, r.revenue, r.expenses, r.profit].map(csvCell).join(','));
    });
    var totalRev = months.reduce(function (s, r) { return s + r.revenue; }, 0);
    var totalExp = months.reduce(function (s, r) { return s + r.expenses; }, 0);
    lines.push(['الإجمالي', '', totalRev, totalExp, totalRev - totalExp].map(csvCell).join(','));
    lines.push('');
    lines.push(['تفاصيل المصروفات'].map(csvCell).join(','));
    lines.push(['التاريخ', 'النوع', 'المبلغ', 'ملاحظة'].map(csvCell).join(','));
    expenses().slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).forEach(function (e) {
      lines.push([fmtDayShort(e.at), e.cat || '', Number(e.amount || 0), e.note || ''].map(csvCell).join(','));
    });
    var csv = '\uFEFF' + lines.join('\r\n');
    var name = 'ارباح-اكوا-' + monthKey(Date.now()) + '.csv';
    try {
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1200);
      toast('تم تنزيل ملف Excel', 'ok');
    } catch (e) {
      toast('مش قادر أنزّل الملف على المتصفح ده', 'err');
    }
  }

  function install() {
    window.profitSection = profitSection;
    actions['expense-add'] = addExpense;
    actions['expense-del'] = deleteExpense;
    actions['export-profit'] = exportProfit;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  window.__aquaProfit = { rows: function (n) { return rowsFor(n || 6); }, export: exportProfit };
})();
