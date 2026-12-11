/* Aqua Global — customers and follow-up (extra sections: win-back, complaints, import) */
(function () {
  'use strict';

  function A() { return window.__AQC; }

  function winbackSection() {
    var list = A().winbackList();
    var h = '<div class="sec-title">مفيش طلبات من سنة (' + nfmt(list.length) + ')</div>';
    if (!list.length) return emptyBox('ok', 'كله تمام', 'كل العملاء طلبوا خلال آخر سنة.');
    return h + list.map(function (x) {
      var wa = 'https://wa.me/2' + String(x.client.phone).replace(/\D/g, '') + '?text=' + encodeURIComponent('وحشتنا يا ' + x.client.name + '، عندنا عروض على الشمعات والفلتر. تحب نبعتلك التفاصيل؟');
      return '<div class="card" style="padding:12px;margin-bottom:8px">' +
        '<div style="font-weight:800">' + esc(x.client.name) + '</div>' +
        '<div style="font-size:12px;color:var(--muted)">' + phoneHTML(x.client.phone) + ' · آخر طلب ' +
          (x.last ? fmtDay(x.last.createdAt) : 'مفيش خالص') + '</div>' +
        '<div class="btn-row" style="margin-top:8px"><a class="btn xs" href="' + wa + '" target="_blank" rel="noopener">واتساب</a>' +
        '<button class="btn xs soft" data-act="crm-log" data-id="' + esc(x.client.id) + '">سجل تواصل</button></div></div>';
    }).join('');
  }

  function complaintSection() {
    var all = A().crm().complaints.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var h = '<div class="sec-title">الشكاوى (' + nfmt(all.length) + ')</div>';
    if (!all.length) return emptyBox('ok', 'مفيش شكاوى', 'أي شكوى تتسجل من كارت العميل.');
    return h + all.map(function (c) {
      var cl = userById(c.clientId) || { name: 'عميل محذوف', phone: '' };
      var o = c.orderId ? orderById(c.orderId) : null;
      return '<div class="card" style="padding:12px;margin-bottom:8px' + (c.status === 'closed' ? '' : ';border-color:#7a2b2b') + '">' +
        '<div style="font-weight:800">' + esc(cl.name) +
          (c.status === 'closed' ? ' <span class="pill ok">اتقفلت</span>' : ' <span class="pill bad">مفتوحة</span>') + '</div>' +
        '<div style="font-size:12px;color:var(--muted)">' + fmtDay(c.at) + (o ? ' · طلب ' + esc(o.code || '') : '') + '</div>' +
        '<div style="margin-top:6px">' + esc(c.text) + '</div>' +
        (c.status === 'closed' ? '' : '<div class="btn-row" style="margin-top:8px"><button class="btn xs soft" data-act="crm-close-complaint" data-id="' + esc(c.id) + '">اقفلها</button></div>') +
      '</div>';
    }).join('');
  }

  function importSection() {
    return '<div class="card"><div style="font-weight:800;margin-bottom:6px">استيراد عملاء من ملف</div>' +
      '<div class="hint">من إكسل: Save as CSV، أو انسخ الأعمدة والصقها هنا. كل سطر: الاسم، الموبايل، العنوان (اختياري). المكرر بيتخطى.</div>' +
      '<div class="field" style="margin-top:8px"><label for="crm-csv">الصق البيانات</label>' +
        '<textarea class="input" id="crm-csv" rows="6" placeholder="أحمد علي,01012345678,المعادي&#10;منى حسن,01198765432,مدينة نصر"></textarea></div>' +
      '<div class="btn-row"><button class="btn" data-act="crm-import">استورد</button></div></div>';
  }

  function addComplaint(el) {
    var id = el && el.dataset ? el.dataset.id : '';
    var c = userById(id);
    if (!c) return;
    var text = window.prompt('اكتب الشكوى', '');
    if (text === null) return;
    text = String(text).trim();
    if (!text) { toast('اكتب الشكوى', 'err'); return; }
    var last = A().lastOrder(id);
    A().crm().complaints.push({ id: uid('cp'), clientId: id, orderId: last ? last.id : null, text: text, status: 'open', at: Date.now(), by: me() ? me().id : null });
    persistOrWarn();
    render();
    toast('اتسجلت الشكوى على ' + c.name, 'err');
  }

  function closeComplaint(el) {
    var id = el && el.dataset ? el.dataset.id : '';
    var cp = A().crm().complaints.filter(function (x) { return x.id === id; })[0];
    if (!cp) return;
    cp.status = 'closed';
    cp.closedAt = Date.now();
    persistOrWarn();
    render();
    toast('اتقفلت الشكوى', 'ok');
  }

  function parseCSV(text) {
    var rows = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      var parts = line.split(/\t|,|;/).map(function (s) { return s.trim().replace(/^"|"$/g, ''); });
      var name = parts[0] || '';
      var phone = (parts[1] || '').replace(/[^\d]/g, '');
      if (/^(name|اسم|الاسم)$/i.test(name)) return;
      if (name.length < 3 || phone.length < 10) return;
      if (phone.length === 10) phone = '0' + phone;
      rows.push({ name: name, phone: phone, address: parts[2] || '' });
    });
    return rows;
  }

  function doImport() {
    var box = document.getElementById('crm-csv');
    var rows = parseCSV(box ? box.value : '');
    if (!rows.length) { toast('مفيش سطور صالحة — كل سطر: الاسم، الموبايل', 'err'); return; }
    var added = 0, skipped = 0;
    rows.forEach(function (r) {
      var exists = (state.users || []).filter(function (u) { return String(u.phone) === String(r.phone); })[0];
      if (exists) { skipped++; return; }
      state.users.push({ id: uid('u'), name: r.name, phone: r.phone, role: 'client', active: true, address: r.address || '', joinedAt: Date.now(), source: 'import', pass: null });
      added++;
    });
    persistOrWarn();
    if (A().syncReferrals) A().syncReferrals();
    render();
    toast('اتضاف ' + nfmt(added) + ' عميل' + (skipped ? ' · اتخطى ' + nfmt(skipped) + ' مكرر' : ''), 'ok');
  }

  function install() {
    window.__AQCSEC = window.__AQCSEC || {};
    window.__AQCSEC.winback = winbackSection;
    window.__AQCSEC.complaints = complaintSection;
    window.__AQCSEC.import = importSection;
    actions['crm-complaint'] = addComplaint;
    actions['crm-close-complaint'] = closeComplaint;
    actions['crm-import'] = doImport;
    if (ui.tab === 'customers' && typeof render === 'function') render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
