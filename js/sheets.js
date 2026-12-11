/* ==========================================================================
   Aqua Global — sheets (order, job, user, product, request, rating, QR,
   backup, shop settings, about, confirm)
   ========================================================================== */

function sheetHTML(){
  var s = ui.sheet;
  if(!s) return '';
  if(s.type==='confirm') return sheetShell(s.confirm.title||'تأكيد', confirmBody());
  if(s.type==='cart') return cartSheet();
  if(s.type==='order') return orderSheet(s.id);
  if(s.type==='job') return jobSheet(s.id);
  if(s.type==='user') return userSheet(s.id);
  if(s.type==='product') return productSheet(s.id);
  if(s.type==='job-request') return jobRequestSheet();
  if(s.type==='rate') return rateSheet(s.id);
  if(s.type==='qr') return qrSheet(s.id);
  if(s.type==='backup') return backupSheet();
  if(s.type==='shop') return shopSheet();
  if(s.type==='about') return aboutSheet();
  return '';
}

/* ---------- order ---------- */
function orderSheet(id){
  var o = orderById(id);
  if(!o) return sheetShell('الطلب', emptyBox('box','الطلب مش موجود','يمكن اتحذف.'));
  var u = me(), c = userById(o.clientId), tech = o.techId ? userById(o.techId) : null;
  var taxRate = Number(state.settings.taxRate||0);
  var tax = Math.round(o.total*taxRate)/100;
  var body = '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px">'+
    '<div><div style="font-size:19px;font-weight:800">طلب رقم '+codeHTML(o.code)+'</div>'+
    '<div style="font-size:12.5px;color:var(--muted)">'+fmtDay(o.createdAt)+'</div></div>'+statusPill(o.status)+'</div>';

  body += '<div class="list" style="background:var(--surface-2);border-color:transparent">'+o.items.map(function(it){
    return '<div class="row" style="padding:10px 12px;min-height:auto"><div class="row-main">'+
      '<div class="row-title" style="font-size:13.5px">'+esc(it.name)+'</div>'+
      '<div class="row-sub">'+nfmt(it.qty)+' × '+money(it.price)+'</div></div>'+
      '<div class="row-end" style="color:var(--text);font-weight:800;font-size:13.5px">'+money(it.qty*it.price)+'</div></div>';
  }).join('')+'</div>';
  if(tax) body += '<div class="kv" style="margin-top:8px"><span class="k">ضريبة '+nfmt(taxRate)+'%</span><span class="v">'+money(tax)+'</span></div>';
  body += '<div class="total-row"><span>الإجمالي</span><span>'+money(o.total + tax)+'</span></div>';

  body += '<div class="kv"><span class="k">العميل</span><span class="v">'+esc(c?c.name:(j.clientName||'—'))+'</span></div>';
  if(c && c.phone) body += '<div class="kv"><span class="k">التليفون</span><span class="v"><a href="tel:'+esc(c.phone)+'">'+phoneHTML(c.phone)+'</a></span></div>';
  body += '<div class="kv"><span class="k">العنوان</span><span class="v" style="max-width:62%">'+esc(o.address||'—')+'</span></div>';
  if(o.note) body += '<div class="kv"><span class="k">ملاحظات</span><span class="v" style="max-width:62%">'+esc(o.note)+'</span></div>';
  body += '<div class="kv"><span class="k">الفني المسؤول</span><span class="v">'+esc(tech?tech.name:'لم يُعيَّن')+'</span></div>';
  if(o.rating) body += '<div class="kv"><span class="k">تقييم العميل</span><span class="v">'+starsHTML(o.rating)+'</span></div>';

  body += '<div class="sec-title" style="margin:18px 2px 8px">مسار الطلب</div><div class="tl">'+
    orderTimeline(o).map(function(s){
      return '<div class="tl-item'+(s.pending?' dim':'')+'"><div class="tl-t">'+esc(s.label)+'</div>'+
        '<div class="tl-s">'+(s.at?fmtDay(s.at):'لسه')+'</div></div>';
    }).join('')+'</div>';

  var acts = '';
  if(u.role==='admin'){
    var idx = ORDER_FLOW.indexOf(o.status);
    if(o.status!=='cancelled' && o.status!=='delivered'){
      var next = ORDER_FLOW[Math.min(idx+1, ORDER_FLOW.length-1)];
      if(next!==o.status) acts += '<button class="btn block" style="margin-top:14px" data-act="order-next" data-id="'+o.id+'">تحويل إلى: '+ORDER_STATUS[next].label+'</button>';
    }
    acts += '<div class="field" style="margin-top:14px"><label for="assign-tech">تعيين فني للطلب</label>'+
      '<select class="select" id="assign-tech" data-change="assign-tech" data-id="'+o.id+'">'+
      '<option value="">بدون فني</option>'+technicians().map(function(t){
        return '<option value="'+t.id+'"'+(o.techId===t.id?' selected':'')+'>'+esc(t.name)+'</option>';
      }).join('')+'</select></div>';
    acts += '<div class="btn-row" style="margin-top:4px">'+
      '<button class="btn soft" data-act="message-user" data-id="'+o.clientId+'">'+icon('chat',17)+' رسالة</button>'+
      '<button class="btn danger" data-act="order-cancel" data-id="'+o.id+'">إلغاء</button></div>';
  } else if(u.role==='technician'){
    if(!o.techId) acts += '<button class="btn block" style="margin-top:14px" data-act="order-claim" data-id="'+o.id+'">أنا هعمل الطلب ده</button>';
    else if(o.techId===u.id && o.status!=='delivered' && o.status!=='cancelled')
      acts += '<button class="btn ok block" style="margin-top:14px" data-act="order-next" data-id="'+o.id+'">تم التسليم</button>';
    acts += '<button class="btn soft block" style="margin-top:8px" data-act="message-user" data-id="'+o.clientId+'">'+icon('chat',17)+' رسالة للعميل</button>';
  } else {
    if(o.status==='new'||o.status==='confirmed') acts += '<button class="btn danger block" style="margin-top:14px" data-act="order-cancel" data-id="'+o.id+'">إلغاء الطلب</button>';
    if(o.status==='delivered' && !o.rating) acts += '<button class="btn block" style="margin-top:14px" data-act="rate-order" data-id="'+o.id+'">'+icon('star',17)+' قيّم الطلب</button>';
    acts += '<button class="btn soft block" style="margin-top:8px" data-act="chat-with-shop">'+icon('chat',17)+' كلّم المتجر</button>';
  }
  acts += '<div class="btn-row" style="margin-top:8px">'+
    '<button class="btn soft" data-act="print-order" data-id="'+o.id+'">'+icon('print',17)+' فاتورة PDF</button>'+
    '<button class="btn soft" data-act="open-qr" data-id="'+o.id+'">'+icon('qr',17)+' كود QR</button></div>';
  return sheetShell('تفاصيل الطلب', body+acts);
}

/* ---------- job ---------- */
function jobSheet(id){
  var j = jobById(id);
  if(!j) return sheetShell('المهمة', emptyBox('wrench','المهمة مش موجودة','يمكن اتحذفت.'));
  var u = me(), c = userById(j.clientId), tech = j.techId ? userById(j.techId) : null;
  var body = '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px">'+
    '<div><div style="font-size:19px;font-weight:800">'+esc(j.type)+'</div>'+
    '<div style="font-size:12.5px;color:var(--muted)">مهمة رقم '+codeHTML(j.code)+'</div></div>'+statusPill(j.status, JOB_STATUS)+'</div>';
  if(j.desc) body += '<div class="card flat" style="padding:12px;margin-bottom:10px;font-size:13.5px;line-height:1.6">'+esc(j.desc)+'</div>';
  body += '<div class="kv"><span class="k">الموعد</span><span class="v">'+fmtDateStr(j.date)+' · '+esc(j.slot||'—')+'</span></div>';
  body += '<div class="kv"><span class="k">العميل</span><span class="v">'+esc(c?c.name:(j.clientName||'—'))+'</span></div>';
  var jobPhone = (c && c.phone) ? c.phone : (j.clientPhone || '');
  if(jobPhone) body += '<div class="kv"><span class="k">التليفون</span><span class="v"><a href="tel:'+esc(jobPhone)+'">'+phoneHTML(jobPhone)+'</a></span></div>';
  if(c && c.address) body += '<div class="kv"><span class="k">العنوان</span><span class="v" style="max-width:62%">'+esc(c.address)+'</span></div>';
  body += '<div class="kv"><span class="k">الفني</span><span class="v">'+esc(tech?tech.name:'لم يُعيَّن')+'</span></div>';
  if(j.closedNote) body += '<div class="kv"><span class="k">تقرير الإغلاق</span><span class="v" style="max-width:62%">'+esc(j.closedNote)+'</span></div>';
  if(j.rating) body += '<div class="kv"><span class="k">تقييم العميل</span><span class="v">'+starsHTML(j.rating)+'</span></div>';

  var acts = '';
  if(u.role==='technician'){
    if(!j.techId && j.status==='new') acts += '<button class="btn block" style="margin-top:14px" data-act="job-accept" data-id="'+j.id+'">قبول المهمة</button>';
    else if(j.techId===u.id){
      if(j.status==='accepted') acts += '<button class="btn block" style="margin-top:14px" data-act="job-start" data-id="'+j.id+'">بدء التنفيذ</button>';
      if(j.status==='accepted'||j.status==='inprogress'){
        acts += '<form data-form="job-close" novalidate style="margin-top:14px">'+
          '<input type="hidden" name="id" value="'+j.id+'">'+
          '<div class="field"><label for="job-note">تقرير الإغلاق</label>'+
          '<textarea class="textarea" id="job-note" name="note" maxlength="300" placeholder="اتعمل إيه في الزيارة؟">'+esc(j.closedNote||'')+'</textarea></div>'+
          '<button class="btn ok block" type="submit">إغلاق المهمة</button></form>';
      }
    }
    acts += '<button class="btn soft block" style="margin-top:8px" data-act="message-user" data-id="'+j.clientId+'">'+icon('chat',17)+' رسالة للعميل</button>';
  } else if(u.role==='admin'){
    acts += '<div class="field" style="margin-top:14px"><label for="assign-job-tech">تعيين فني</label>'+
      '<select class="select" id="assign-job-tech" data-change="assign-job-tech" data-id="'+j.id+'">'+
      '<option value="">بدون فني</option>'+technicians().map(function(t){
        return '<option value="'+t.id+'"'+(j.techId===t.id?' selected':'')+'>'+esc(t.name)+'</option>';
      }).join('')+'</select></div>';
    if(j.status!=='done' && j.status!=='cancelled'){
      acts += '<form data-form="job-close" novalidate>'+
        '<input type="hidden" name="id" value="'+j.id+'">'+
        '<div class="field"><label for="job-note">تقرير الإغلاق</label>'+
        '<textarea class="textarea" id="job-note" name="note" maxlength="300" placeholder="ملاحظات الفني">'+esc(j.closedNote||'')+'</textarea></div>'+
        '<button class="btn ok block" type="submit">إغلاق المهمة</button></form>';
    }
    acts += '<div class="btn-row" style="margin-top:8px">'+
      '<button class="btn soft" data-act="message-user" data-id="'+j.clientId+'">رسالة للعميل</button>'+
      '<button class="btn danger" data-act="job-cancel" data-id="'+j.id+'">إلغاء</button></div>';
  } else {
    if(j.status==='new'||j.status==='accepted') acts += '<button class="btn danger block" style="margin-top:14px" data-act="job-cancel" data-id="'+j.id+'">إلغاء الطلب</button>';
    if(j.status==='done' && !j.rating) acts += '<button class="btn block" style="margin-top:14px" data-act="rate-job" data-id="'+j.id+'">'+icon('star',17)+' قيّم الزيارة</button>';
    acts += '<button class="btn soft block" style="margin-top:8px" data-act="chat-with-shop">'+icon('chat',17)+' كلّم المتجر</button>';
  }
  return sheetShell('تفاصيل المهمة', body+acts);
}

/* ---------- user ---------- */function orderSheet(id){
  var o = orderById(id);
  if(!o) return sheetShell('الطلب', emptyBox('box','الطلب مش موجود','يمكن اتحذف.'));
  var u = me(), c = userById(o.clientId), tech = o.techId ? userById(o.techId) : null;
  var taxRate = Number(state.settings.taxRate||0);
  var tax = Math.round(o.total*taxRate)/100;
  var body = '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px">'+
    '<div><div style="font-size:19px;font-weight:800">طلب رقم '+codeHTML(o.code)+'</div>'+
    '<div style="font-size:12.5px;color:var(--muted)">'+fmtDay(o.createdAt)+'</div></div>'+statusPill(o.status)+'</div>';

  body += '<div class="list" style="background:var(--surface-2);border-color:transparent">'+o.items.map(function(it){
    return '<div class="row" style="padding:10px 12px;min-height:auto"><div class="row-main">'+
      '<div class="row-title" style="font-size:13.5px">'+esc(it.name)+'</div>'+
      '<div class="row-sub">'+nfmt(it.qty)+' × '+money(it.price)+'</div></div>'+
      '<div class="row-end" style="color:var(--text);font-weight:800;font-size:13.5px">'+money(it.qty*it.price)+'</div></div>';
  }).join('')+'</div>';
  if(tax) body += '<div class="kv" style="margin-top:8px"><span class="k">ضريبة '+nfmt(taxRate)+'%</span><span class="v">'+money(tax)+'</span></div>';
  body += '<div class="total-row"><span>الإجمالي</span><span>'+money(o.total + tax)+'</span></div>';

  body += '<div class="kv"><span class="k">العميل</span><span class="v">'+esc(c?c.name:'—')+'</span></div>';
  if(c && c.phone) body += '<div class="kv"><span class="k">التليفون</span><span class="v"><a href="tel:'+esc(c.phone)+'">'+phoneHTML(c.phone)+'</a></span></div>';
  body += '<div class="kv"><span class="k">العنوان</span><span class="v" style="max-width:62%">'+esc(o.address||'—')+'</span></div>';
  if(o.note) body += '<div class="kv"><span class="k">ملاحظات</span><span class="v" style="max-width:62%">'+esc(o.note)+'</span></div>';
  body += '<div class="kv"><span class="k">الفني المسؤول</span><span class="v">'+esc(tech?tech.name:'لم يُعيَّن')+'</span></div>';
  if(o.rating) body += '<div class="kv"><span class="k">تقييم العميل</span><span class="v">'+starsHTML(o.rating)+'</span></div>';

  body += '<div class="sec-title" style="margin:18px 2px 8px">مسار الطلب</div><div class="tl">'+
    orderTimeline(o).map(function(s){
      return '<div class="tl-item'+(s.pending?' dim':'')+'"><div class="tl-t">'+esc(s.label)+'</div>'+
        '<div class="tl-s">'+(s.at?fmtDay(s.at):'لسه')+'</div></div>';
    }).join('')+'</div>';

  var acts = '';
  if(u.role==='admin'){
    var idx = ORDER_FLOW.indexOf(o.status);
    if(o.status!=='cancelled' && o.status!=='delivered'){
      var next = ORDER_FLOW[Math.min(idx+1, ORDER_FLOW.length-1)];
      if(next!==o.status) acts += '<button class="btn block" style="margin-top:14px" data-act="order-next" data-id="'+o.id+'">تحويل إلى: '+ORDER_STATUS[next].label+'</button>';
    }
    acts += '<div class="field" style="margin-top:14px"><label for="assign-tech">تعيين فني للطلب</label>'+
      '<select class="select" id="assign-tech" data-change="assign-tech" data-id="'+o.id+'">'+
      '<option value="">بدون فني</option>'+technicians().map(function(t){
        return '<option value="'+t.id+'"'+(o.techId===t.id?' selected':'')+'>'+esc(t.name)+'</option>';
      }).join('')+'</select></div>';
    acts += '<div class="btn-row" style="margin-top:4px">'+
      '<button class="btn soft" data-act="message-user" data-id="'+o.clientId+'">'+icon('chat',17)+' رسالة</button>'+
      '<button class="btn danger" data-act="order-cancel" data-id="'+o.id+'">إلغاء</button></div>';
  } else if(u.role==='technician'){
    if(!o.techId) acts += '<button class="btn block" style="margin-top:14px" data-act="order-claim" data-id="'+o.id+'">أنا هعمل الطلب ده</button>';
    else if(o.techId===u.id && o.status!=='delivered' && o.status!=='cancelled')
      acts += '<button class="btn ok block" style="margin-top:14px" data-act="order-next" data-id="'+o.id+'">تم التسليم</button>';
    acts += '<button class="btn soft block" style="margin-top:8px" data-act="message-user" data-id="'+o.clientId+'">'+icon('chat',17)+' رسالة للعميل</button>';
  } else {
    if(o.status==='new'||o.status==='confirmed') acts += '<button class="btn danger block" style="margin-top:14px" data-act="order-cancel" data-id="'+o.id+'">إلغاء الطلب</button>';
    if(o.status==='delivered' && !o.rating) acts += '<button class="btn block" style="margin-top:14px" data-act="rate-order" data-id="'+o.id+'">'+icon('star',17)+' قيّم الطلب</button>';
    acts += '<button class="btn soft block" style="margin-top:8px" data-act="chat-with-shop">'+icon('chat',17)+' كلّم المتجر</button>';
  }
  acts += '<div class="btn-row" style="margin-top:8px">'+
    '<button class="btn soft" data-act="print-order" data-id="'+o.id+'">'+icon('print',17)+' فاتورة PDF</button>'+
    '<button class="btn soft" data-act="open-qr" data-id="'+o.id+'">'+icon('qr',17)+' كود QR</button></div>';
  return sheetShell('تفاصيل الطلب', body+acts);
}

/* ---------- job ---------- */
function jobSheet(id){
  var j = jobById(id);
  if(!j) return sheetShell('المهمة', emptyBox('wrench','المهمة مش موجودة','يمكن اتحذفت.'));
  var u = me(), c = userById(j.clientId), tech = j.techId ? userById(j.techId) : null;
  var body = '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px">'+
    '<div><div style="font-size:19px;font-weight:800">'+esc(j.type)+'</div>'+
    '<div style="font-size:12.5px;color:var(--muted)">مهمة رقم '+codeHTML(j.code)+'</div></div>'+statusPill(j.status, JOB_STATUS)+'</div>';
  if(j.desc) body += '<div class="card flat" style="padding:12px;margin-bottom:10px;font-size:13.5px;line-height:1.6">'+esc(j.desc)+'</div>';
  body += '<div class="kv"><span class="k">الموعد</span><span class="v">'+fmtDateStr(j.date)+' · '+esc(j.slot||'—')+'</span></div>';
  body += '<div class="kv"><span class="k">العميل</span><span class="v">'+esc(c?c.name:'—')+'</span></div>';
  var jobPhone = (c && c.phone) ? c.phone : (j.clientPhone || '');
  if(jobPhone) body += '<div class="kv"><span class="k">التليفون</span><span class="v"><a href="tel:'+esc(jobPhone)+'">'+phoneHTML(jobPhone)+'</a></span></div>';
  if(c && c.address) body += '<div class="kv"><span class="k">العنوان</span><span class="v" style="max-width:62%">'+esc(c.address)+'</span></div>';
  body += '<div class="kv"><span class="k">الفني</span><span class="v">'+esc(tech?tech.name:'لم يُعيَّن')+'</span></div>';
  if(j.closedNote) body += '<div class="kv"><span class="k">تقرير الإغلاق</span><span class="v" style="max-width:62%">'+esc(j.closedNote)+'</span></div>';
  if(j.rating) body += '<div class="kv"><span class="k">تقييم العميل</span><span class="v">'+starsHTML(j.rating)+'</span></div>';

  var acts = '';
  if(u.role==='technician'){
    if(!j.techId && j.status==='new') acts += '<button class="btn block" style="margin-top:14px" data-act="job-accept" data-id="'+j.id+'">قبول المهمة</button>';
    else if(j.techId===u.id){
      if(j.status==='accepted') acts += '<button class="btn block" style="margin-top:14px" data-act="job-start" data-id="'+j.id+'">بدء التنفيذ</button>';
      if(j.status==='accepted'||j.status==='inprogress'){
        acts += '<form data-form="job-close" novalidate style="margin-top:14px">'+
          '<input type="hidden" name="id" value="'+j.id+'">'+
          '<div class="field"><label for="job-note">تقرير الإغلاق</label>'+
          '<textarea class="textarea" id="job-note" name="note" maxlength="300" placeholder="اتعمل إيه في الزيارة؟">'+esc(j.closedNote||'')+'</textarea></div>'+
          '<button class="btn ok block" type="submit">إغلاق المهمة</button></form>';
      }
    }
    acts += '<button class="btn soft block" style="margin-top:8px" data-act="message-user" data-id="'+j.clientId+'">'+icon('chat',17)+' رسالة للعميل</button>';
  } else if(u.role==='admin'){
    acts += '<div class="field" style="margin-top:14px"><label for="assign-job-tech">تعيين فني</label>'+
      '<select class="select" id="assign-job-tech" data-change="assign-job-tech" data-id="'+j.id+'">'+
      '<option value="">بدون فني</option>'+technicians().map(function(t){
        return '<option value="'+t.id+'"'+(j.techId===t.id?' selected':'')+'>'+esc(t.name)+'</option>';
      }).join('')+'</select></div>';
    if(j.status!=='done' && j.status!=='cancelled'){
      acts += '<form data-form="job-close" novalidate>'+
        '<input type="hidden" name="id" value="'+j.id+'">'+
        '<div class="field"><label for="job-note">تقرير الإغلاق</label>'+
        '<textarea class="textarea" id="job-note" name="note" maxlength="300" placeholder="ملاحظات الفني">'+esc(j.closedNote||'')+'</textarea></div>'+
        '<button class="btn ok block" type="submit">إغلاق المهمة</button></form>';
    }
    acts += '<div class="btn-row" style="margin-top:8px">'+
      '<button class="btn soft" data-act="message-user" data-id="'+j.clientId+'">رسالة للعميل</button>'+
      '<button class="btn danger" data-act="job-cancel" data-id="'+j.id+'">إلغاء</button></div>';
  } else {
    if(j.status==='new'||j.status==='accepted') acts += '<button class="btn danger block" style="margin-top:14px" data-act="job-cancel" data-id="'+j.id+'">إلغاء الطلب</button>';
    if(j.status==='done' && !j.rating) acts += '<button class="btn block" style="margin-top:14px" data-act="rate-job" data-id="'+j.id+'">'+icon('star',17)+' قيّم الزيارة</button>';
    acts += '<button class="btn soft block" style="margin-top:8px" data-act="chat-with-shop">'+icon('chat',17)+' كلّم المتجر</button>';
  }
  return sheetShell('تفاصيل المهمة', body+acts);
}

/* ---------- user ---------- */
function userSheet(id){
  var isNew = !id;
  var usr = isNew ? {id:'', name:'', phone:'', pass:'1234', role:'client', active:true, address:''} : userById(id);
  if(!usr) return sheetShell('المستخدم', emptyBox('users','الحساب مش موجود','يمكن اتحذف.'));
  var role = usr.role || 'client';
  var body = '<form data-form="user-save" novalidate>'+
    '<input type="hidden" name="id" value="'+esc(usr.id)+'">'+
    '<input type="hidden" name="role" value="'+esc(role)+'">'+
    '<input type="hidden" name="active" value="'+(usr.active===false?'0':'1')+'">'+
    '<div class="field"><label for="u-name">الاسم</label>'+
      '<input class="input" id="u-name" name="name" value="'+esc(usr.name)+'" placeholder="اسم المستخدم" autocomplete="name" maxlength="40"></div>'+
    '<div class="field"><label for="u-phone">رقم الموبايل</label>'+
      '<input class="input" id="u-phone" name="phone" value="'+esc(usr.phone)+'" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel" maxlength="11"></div>'+
    '<div class="field"><label>الدور</label><div class="seg">'+
      ['client','technician','admin'].map(function(r){
        return '<button type="button" data-act="form-role" data-role="'+r+'" aria-pressed="'+(role===r)+'">'+ROLE[r]+'</button>';
      }).join('')+'</div></div>'+
    '<div class="field"><label for="u-pass">كلمة المرور (تجريبية)</label>'+
      '<input class="input" id="u-pass" name="pass" value="'+esc(usr.pass||'')+'" maxlength="40"></div>'+
    '<div class="field"><label for="u-addr">العنوان (للعملاء)</label>'+
      '<input class="input" id="u-addr" name="address" value="'+esc(usr.address||'')+'" placeholder="الشارع، المنطقة" autocomplete="street-address" maxlength="120"></div>'+
    '<div class="switch-row"><div><div style="font-weight:700;font-size:14px">الحساب نشط</div>'+
      '<div style="font-size:12px;color:var(--muted)">لو موقوف مش هيظهر في اختيارات التبديل</div></div>'+
      '<button type="button" class="switch" role="switch" aria-checked="'+(usr.active!==false)+'" aria-label="الحساب نشط" data-act="form-active"><i></i></button></div>'+
    '<button class="btn block" type="submit" style="margin-top:10px">'+(isNew?'حفظ الحساب':'حفظ التعديلات')+'</button>'+
    (isNew?'':'<div class="btn-row" style="margin-top:8px">'+
      '<button type="button" class="btn soft" data-act="profile" data-id="'+usr.id+'">الملف</button>'+
      '<button type="button" class="btn danger" data-act="delete-user" data-id="'+usr.id+'">حذف</button></div>')+
    '<p class="hint">كلمة المرور تجريبية ومحفوظة على الجهاز بس — مفيش تسجيل دخول حقيقي لسه.</p>'+
  '</form>';
  return sheetShell(isNew?'مستخدم جديد':'تعديل المستخدم', body);
}

/* ---------- product ---------- */
function productSheet(id){
  var isNew = !id;
  var p = isNew ? {id:'', name:'', price:'', stock:10, cat:'فلاتر', desc:'', sku:''} : prodById(id);
  if(!p) return sheetShell('المنتج', emptyBox('store','المنتج مش موجود','يمكن اتحذف.'));
  var cats = ['فلاتر','شمعات','كولرات','إكسسوارات','خدمات'];
  var body = '<form data-form="product-save" novalidate>'+
    '<input type="hidden" name="id" value="'+esc(p.id)+'">'+
    '<div class="field"><label for="p-name">اسم المنتج</label>'+
      '<input class="input" id="p-name" name="name" value="'+esc(p.name)+'" placeholder="مثال: فلتر 5 مراحل" maxlength="60"></div>'+
    '<div class="field"><label for="p-price">السعر ('+esc(state.settings.currency)+')</label>'+
      '<input class="input" id="p-price" name="price" value="'+esc(p.price)+'" inputmode="decimal" placeholder="0"></div>'+
    '<div class="field"><label for="p-stock">المتاح في المخزن</label>'+
      '<input class="input" id="p-stock" name="stock" value="'+esc(p.stock)+'" inputmode="numeric"></div>'+
    '<div class="field"><label for="p-cat">القسم</label><select class="select" id="p-cat" name="cat">'+
      cats.map(function(c){ return '<option value="'+esc(c)+'"'+(p.cat===c?' selected':'')+'>'+esc(c)+'</option>'; }).join('')+'</select></div>'+
    '<div class="field"><label for="p-sku">كود المنتج (اختياري)</label>'+
      '<input class="input" id="p-sku" name="sku" value="'+esc(p.sku||'')+'" placeholder="AQ-F5" maxlength="20"></div>'+
    '<div class="field"><label for="p-desc">وصف قصير</label>'+
      '<input class="input" id="p-desc" name="desc" value="'+esc(p.desc||'')+'" maxlength="120"></div>'+
    '<button class="btn block" type="submit">'+(isNew?'إضافة المنتج':'حفظ التعديلات')+'</button>'+
    (isNew?'':'<button type="button" class="btn danger block" style="margin-top:8px" data-act="delete-product" data-id="'+p.id+'">حذف المنتج</button>')+
  '</form>';
  return sheetShell(isNew?'منتج جديد':'تعديل المنتج', body);
}

/* ---------- job request ---------- */
function jobRequestSheet(){
  var types = ['صيانة دورية','تركيب فلتر','تسريب مياه','فحص جودة المياه','تغيير شمعات'];
  var slots = ['10:00 ص','12:00 م','2:00 م','4:00 م','6:00 م','8:00 م'];
  var meU = me();
  var preName = (meU && !meU.guest) ? (meU.name || '') : '';
  var prePhone = (meU && !meU.guest) ? (meU.phone || '') : '';
  var body = '<form data-form="job-request" novalidate>'+
    '<div class="field"><label for="j-name">اسمك</label><input class="input" id="j-name" name="name" value="'+esc(preName)+'" placeholder="الاسم بالكامل" autocomplete="name"></div>'+
    '<div class="field"><label for="j-phone">رقم الموبايل</label><input class="input" id="j-phone" name="phone" dir="ltr" inputmode="numeric" value="'+esc(prePhone)+'" placeholder="01xxxxxxxxx" autocomplete="tel"><p class="hint">عشان الفني يقدر يتصل بيك ويأكد الميعاد.</p></div>'+
    '<div class="field"><label for="j-type">نوع الخدمة</label><select class="select" id="j-type" name="type">'+
      types.map(function(t){ return '<option value="'+esc(t)+'">'+esc(t)+'</option>'; }).join('')+'</select></div>'+
    '<div class="field"><label for="j-date">اليوم</label><input class="input" id="j-date" name="date" type="date" value="'+todayISO()+'"></div>'+
    '<div class="field"><label for="j-slot">الميعاد المناسب</label><select class="select" id="j-slot" name="slot">'+
      slots.map(function(s){ return '<option value="'+esc(s)+'">'+esc(s)+'</option>'; }).join('')+'</select></div>'+
    '<div class="field"><label for="j-desc">وصف المشكلة (اختياري)</label>'+
      '<textarea class="textarea" id="j-desc" name="desc" maxlength="300" placeholder="مثال: المياه بطيئة والفلتر بقاله سنة"></textarea></div>'+
    '<button class="btn block" type="submit">إرسال الطلب</button>'+
    '<p class="hint">هيتم إخطار فريق '+esc(state.settings.shopName)+' بالطلب، والفني هيتواصل معاك لتأكيد الميعاد.</p>'+
  '</form>';
  return sheetShell('طلب صيانة', body);
}

/* ---------- rating ---------- */
function rateSheet(id){
  var job = jobById(id), ord = orderById(id);
  var what = job ? ('زيارة '+job.type) : ord ? ('طلب رقم '+ord.code) : 'الخدمة';
  var body = '<form data-form="rate-save" novalidate>'+
    '<input type="hidden" name="id" value="'+id+'">'+
    '<input type="hidden" name="kind" value="'+(job?'job':'order')+'">'+
    '<input type="hidden" name="stars" value="0">'+
    '<p style="font-size:14px;color:var(--text-2);margin-bottom:12px">إيه رأيك في '+esc(what)+'؟</p>'+
    '<div class="stars" style="justify-content:center;margin:6px 0 16px" role="radiogroup" aria-label="التقييم">'+
      [1,2,3,4,5].map(function(n){
        return '<button type="button" data-act="set-stars" data-n="'+n+'" aria-label="'+n+' من 5" aria-pressed="false">'+icon('star',30)+'</button>';
      }).join('')+'</div>'+
    '<div class="field"><label for="r-note">تعليق (اختياري)</label>'+
      '<textarea class="textarea" id="r-note" name="note" maxlength="200" placeholder="اكتب تجربتك"></textarea></div>'+
    '<button class="btn block" type="submit">إرسال التقييم</button>'+
  '</form>';
  return sheetShell('تقييم الخدمة', body);
}

/* ---------- QR ---------- */
function qrPayload(kind, obj){
  var base = (location.protocol==='http:'||location.protocol==='https:') ? location.origin+location.pathname : '';
  if(kind==='shop') return base ? base+'#/shop' : 'AQUA GLOBAL';
  if(kind==='order' && obj) return base ? base+'#/order/'+obj.code : 'AQUA ORDER '+obj.code;
  if(kind==='job' && obj) return base ? base+'#/job/'+obj.code : 'AQUA JOB '+obj.code;
  return base || 'AQUA GLOBAL';
}
function qrSVG(text, size){
  var svg = '';
  try{
    var qr = null;
    try{ qr = qrcode(0,'M'); }catch(e){ qr = qrcode(6,'M'); }
    qr.addData(text);
    qr.make();
    var n = qr.getModuleCount();
    var cell = size/n;
    var path = '';
    for (var r=0;r<n;r++){
      for (var c=0;c<n;c++){
        if(qr.isDark(r,c)) path += 'M'+(c*cell).toFixed(2)+' '+(r*cell).toFixed(2)+'h'+cell.toFixed(2)+'v'+cell.toFixed(2)+'h-'+cell.toFixed(2)+'z';
      }
    }
    svg = '<svg width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'" role="img" aria-label="كود QR" shape-rendering="crispEdges">'+
      '<rect width="'+size+'" height="'+size+'" fill="#fff"/>'+
      '<path d="'+path+'" fill="#0b0f16"/></svg>';
  }catch(e){
    svg = '<div class="empty" style="padding:20px"><p>مش قادر أولّد الكود على المتصفح ده.</p></div>';
  }
  return svg;
}
function qrSheet(id){
  var kind = id==='shop' ? 'shop' : (jobById(id) ? 'job' : 'order');
  var obj = kind==='shop' ? null : (kind==='job' ? jobById(id) : orderById(id));
  var title = kind==='shop' ? 'كود المتجر' : (kind==='job' ? 'كود الزيارة '+obj.code : 'كود الطلب '+obj.code);
  var payload = qrPayload(kind, obj);
  var body = '<div style="display:grid;place-items:center;padding:6px 0 14px">'+
      '<div style="background:#fff;padding:12px;border-radius:18px">'+qrSVG(payload, 220)+'</div>'+
      '<p class="hint" style="text-align:center;margin-top:12px">امسح الكود بكاميرا الموبايل عشان تفتح '+
      (kind==='shop'?'صفحة المتجر':(kind==='job'?'الزيارة':'الطلب'))+' على طول.</p>'+
    '</div>'+
    '<div class="card flat" style="padding:12px"><div style="font-size:11.5px;color:var(--muted);margin-bottom:4px">محتوى الكود</div>'+
      '<div style="font-size:12.5px;word-break:break-all;direction:ltr;text-align:left">'+esc(payload)+'</div></div>'+
    '<div class="btn-row" style="margin-top:12px">'+
      '<button class="btn soft" data-act="print-qr" data-id="'+esc(id)+'">'+icon('print',17)+' طباعة</button>'+
      '<button class="btn soft" data-act="copy-qr" data-id="'+esc(id)+'">'+icon('copy',17)+' نسخ المحتوى</button>'+
    '</div>';
  return sheetShell(title, body);
}

/* ---------- backup ---------- */
function backupSheet(){
  var size = Math.round(JSON.stringify(state).length/1024);
  var body = '<div class="banner"><span class="bi">'+icon('shield',18)+'</span><div>'+
    'النسخة الاحتياطية ملف JSON فيه كل حاجة: المستخدمين، الطلبات، المهام، الرسائل والإعدادات. '+
    'بتنفع تنقل بياناتك لجهاز تاني أو ترجّعها بعد أي تجربة.</div></div>'+
    '<div class="kv"><span class="k">حجم البيانات</span><span class="v">'+nfmt(size)+' كيلوبايت</span></div>'+
    '<div class="kv"><span class="k">آخر حفظ</span><span class="v">'+fmtDay(Date.now())+'</span></div>'+
    '<button class="btn block" style="margin-top:12px" data-act="export-backup">'+icon('download',17)+' تنزيل نسخة احتياطية</button>'+
    '<button class="btn soft block" style="margin-top:8px" data-act="copy-backup">'+icon('copy',17)+' نسخ البيانات كنص</button>'+
    '<div class="sec-title" style="margin:18px 2px 8px">استيراد نسخة</div>'+
    '<form data-form="import-backup" novalidate>'+
      '<div class="field"><label for="imp-file">ملف النسخة الاحتياطية</label>'+
        '<input class="input" id="imp-file" name="file" type="file" accept="application/json,.json"></div>'+
      '<div class="field"><label for="imp-text">أو الصق نص النسخة هنا</label>'+
        '<textarea class="textarea" id="imp-text" name="text" placeholder=\'{"version":4,...}\' style="direction:ltr;text-align:left;font-size:12px"></textarea></div>'+
      '<button class="btn soft block" type="submit">'+icon('upload',17)+' استيراد واستبدال البيانات</button>'+
      '<p class="hint">الاستيراد بيستبدل البيانات الحالية. بنحفظ نسخة من اللي قبلها ونقدر نرجّعها.</p>'+
    '</form>'+
    (rawGet(BACKUP_KEY)?'<button class="btn danger block" style="margin-top:12px" data-act="restore-previous">'+icon('clock',17)+' استرجاع النسخة السابقة</button>':'');
  return sheetShell('نسخة احتياطية', body);
}

/* ---------- shop settings ---------- */
function shopSheet(){
  var s = state.settings;
  var body = '<form data-form="shop-save" novalidate>'+
    '<div class="field"><label for="s-name">اسم المتجر</label><input class="input" id="s-name" name="shopName" value="'+esc(s.shopName)+'" maxlength="40"></div>'+
    '<div class="field"><label for="s-phone">تليفون المتجر</label><input class="input" id="s-phone" name="phone" value="'+esc(s.phone||'')+'" inputmode="tel" maxlength="11"></div>'+
    '<div class="field"><label for="s-addr">عنوان المتجر</label><input class="input" id="s-addr" name="address" value="'+esc(s.address||'')+'" maxlength="120"></div>'+
    '<div class="field"><label for="s-hours">مواعيد العمل</label><input class="input" id="s-hours" name="hours" value="'+esc(s.hours||'')+'" maxlength="60"></div>'+
    '<div class="field"><label for="s-currency">العملة</label><input class="input" id="s-currency" name="currency" value="'+esc(s.currency)+'" maxlength="6"></div>'+
    '<div class="field"><label for="s-tax">نسبة الضريبة % (اختياري)</label><input class="input" id="s-tax" name="taxRate" value="'+esc(s.taxRate||0)+'" inputmode="decimal"></div>'+
    '<div class="field"><label for="s-note">ملاحظة أسفل الفاتورة</label><textarea class="textarea" id="s-note" name="invoiceNote" maxlength="200">'+esc(s.invoiceNote||'')+'</textarea></div>'+
    '<button class="btn block" type="submit">حفظ إعدادات المتجر</button>'+
    '<p class="hint">الإعدادات دي بتظهر في الترويسة، الفواتير، وأكواد QR.</p>'+
  '</form>';
  return sheetShell('إعدادات المتجر', body);
}

/* ---------- about ---------- */
function aboutSheet(){
  var body = '<div class="card flat" style="padding:14px">'+
    '<div class="kv"><span class="k">الإصدار</span><span class="v">2.0</span></div>'+
    '<div class="kv"><span class="k">التخزين</span><span class="v">'+(storage.ok?'شغال':'مقفول')+'</span></div>'+
    '<div class="kv"><span class="k">حالة الاتصال</span><span class="v">'+(navigator.onLine?'متصل':'بدون إنترنت (التطبيق شغال)')+'</span></div>'+
    '<div class="kv"><span class="k">تطبيق مثبّت</span><span class="v">'+(isStandalone()?'أيوه':'لأ')+'</span></div>'+
  '</div>'+
  '<p style="font-size:13.5px;line-height:1.7;color:var(--text-2);margin-top:14px">'+
    'أكوا جلوبال — تطبيق طلبات وصيانة فلاتر المياه. النسخة دي شغالة من غير إنترنت وكل البيانات محفوظة على الجهاز. '+
    'لما يتم توصيله بسيرفر حقيقي هتبقى الطلبات بتوصل للمتجر من أي موبايل، والمستخدمين بيدخلوا بحساباتهم.</p>'+
  '<p class="hint" style="margin-top:12px">فيه كود QR مبني على مكتبة qrcode-generator (MIT) — شغالة محلياً بدون إنترنت.</p>';
  return sheetShell('عن التطبيق', body);
}
