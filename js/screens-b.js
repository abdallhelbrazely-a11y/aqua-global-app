/* ==========================================================================
   Aqua Global — screens: orders, jobs, people, profile, messages,
   notifications centre, report, more
   ========================================================================== */

/* ---------- orders ---------- */
function ordersScreen(u){
  var all = visibleOrders();
  var f = ui.filter.orders || 'all';
  var q = (ui.search.orders||'').trim().toLowerCase();
  var list = all.filter(function(o){
    var okF = f==='all' || o.status===f;
    var c = userById(o.clientId);
    var hay = (String(o.code)+' '+(c?c.name:'')+' '+(o.address||'')+' '+o.items.map(function(i){return i.name;}).join(' ')).toLowerCase();
    return okF && (!q || hay.indexOf(q)>-1);
  });
  var keys = ['all','new','confirmed','ready','delivered','cancelled'];
  var h = '<div class="page-head"><div><h1 class="page-title">'+(u.role==='client'?'طلباتي':'الطلبات')+'</h1>'+
    '<div class="page-sub">'+(u.role==='client'?'تابع طلباتك وحالة التوصيل':'كل الطلبات وحالة كل واحدة')+'</div></div></div>';
  h += searchBar('orders','ابحث برقم الطلب أو اسم العميل');
  h += '<div class="chips">'+keys.map(function(k){
    var cnt = k==='all' ? all.length : all.filter(function(o){ return o.status===k; }).length;
    var lbl = k==='all' ? 'الكل' : ORDER_STATUS[k].label;
    return '<button class="chip" aria-pressed="'+(f===k)+'" data-act="orders-filter" data-key="'+k+'">'+lbl+(cnt?' ('+nfmt(cnt)+')':'')+'</button>';
  }).join('')+'</div>';
  if(!list.length){
    return h + (q||f!=='all'
      ? emptyBox('search','مفيش طلبات مطابقة','جرّب رقم تاني أو شيل الفلتر.','<button class="btn soft sm" data-act="clear-order-filter">مسح الفلاتر</button>')
      : emptyBox('box','مفيش طلبات هنا','أول ما حد يطلب من المتجر هيظهر هنا.'));
  }
  h += '<div class="list">'+list.map(orderRow).join('')+'</div>';
  h += '<p class="hint" style="margin-top:12px">'+nfmt(list.length)+' طلب معروض من '+nfmt(all.length)+'.</p>';
  return h;
}

/* ---------- jobs ---------- */
function jobsScreen(u){
  var all = visibleJobs();
  var f = ui.filter.jobs || 'all';
  var q = (ui.search.jobs||'').trim().toLowerCase();
  var match = function(j){
    var c = userById(j.clientId);
    var hay = (j.type+' '+String(j.code)+' '+(c?c.name:'')+' '+(j.desc||'')).toLowerCase();
    return !q || hay.indexOf(q)>-1;
  };
  if(u.role==='client'){
    var mine = all.filter(match);
    var h = '<div class="page-head"><div><h1 class="page-title">الصيانة</h1>'+
      '<div class="page-sub">احجز زيارة والفني يوصلك</div></div></div>';
    h += '<button class="btn block" style="margin-bottom:14px" data-act="new-job">'+icon('plus',18)+' طلب صيانة جديدة</button>';
    if(!mine.length) return h + emptyBox('wrench','مفيش زيارات','اطلب صيانة وهنوصل في الميعاد.','<button class="btn soft sm" data-act="new-job">طلب صيانة</button>');
    var open = mine.filter(function(j){ return j.status!=='done' && j.status!=='cancelled'; });
    var closed = mine.filter(function(j){ return j.status==='done' || j.status==='cancelled'; });
    if(open.length) h += '<div class="sec-title">زيارات قادمة</div><div class="list">'+open.map(jobRow).join('')+'</div>';
    if(closed.length) h += '<div class="sec-title">زيارات سابقة</div><div class="list">'+closed.map(jobRow).join('')+'</div>';
    return h;
  }
  var keys = ['all','new','accepted','inprogress','done'];
  var h2 = '<div class="page-head"><div><h1 class="page-title">'+(u.role==='technician'?'المهام':'مهام الصيانة')+'</h1>'+
    '<div class="page-sub">'+(u.role==='technician'?'اقبل المهام واقفلها بعد التنفيذ':'كل طلبات الصيانة وتعيين الفنيين')+'</div></div></div>';
  h2 += searchBar('jobs','ابحث بنوع الزيارة أو اسم العميل');
  h2 += '<div class="chips">'+keys.map(function(k){
    var lbl = k==='all'?'الكل':JOB_STATUS[k].label;
    var cnt = k==='all'? all.length : all.filter(function(j){ return j.status===k; }).length;
    return '<button class="chip" aria-pressed="'+(f===k)+'" data-act="jobs-filter" data-key="'+k+'">'+lbl+(cnt?' ('+nfmt(cnt)+')':'')+'</button>';
  }).join('')+'</div>';
  if(u.role==='technician'){
    var avail = all.filter(function(j){ return !j.techId && j.status==='new'; }).filter(match);
    var mineT = all.filter(function(j){ return j.techId===u.id && j.status!=='done' && j.status!=='cancelled'; }).filter(match);
    var doneT = all.filter(function(j){ return j.techId===u.id && j.status==='done'; }).filter(match);
    h2 += '<div class="sec-title">متاحة للقبول ('+nfmt(avail.length)+')</div>';
    h2 += avail.length ? '<div class="list">'+avail.map(jobRow).join('')+'</div>' : emptyBox('check','مفيش مهام جديدة','كل المهام اتوزعت.');
    h2 += '<div class="sec-title">مهامي ('+nfmt(mineT.length)+')</div>';
    h2 += mineT.length ? '<div class="list">'+mineT.map(jobRow).join('')+'</div>' : emptyBox('wrench','مفيش مهام شغالة','اقبل مهمة من اللي فوق.');
    if(doneT.length) h2 += '<div class="sec-title">مغلقة ('+nfmt(doneT.length)+')</div><div class="list">'+doneT.map(jobRow).join('')+'</div>';
    return h2;
  }
  var filtered = (f==='all'? all : all.filter(function(j){ return j.status===f; })).filter(match);
  if(!filtered.length) return h2 + emptyBox('wrench','مفيش مهام هنا','جرّب فلتر تاني.');
  return h2 + '<div class="list">'+filtered.map(jobRow).join('')+'</div>';
}

/* ---------- people ---------- */
function peopleScreen(u){
  if(u.role!=='admin') return emptyBox('lock','مش متاح','إدارة المستخدمين للإدارة بس.');
  var f = ui.filter.people || 'all';
  var q = (ui.search.people||'').trim().toLowerCase();
  var roles = [{k:'all',l:'الكل'},{k:'client',l:'عملاء'},{k:'technician',l:'فنيين'},{k:'admin',l:'إدارة'}];
  var list = state.users.filter(function(x){
    var okF = f==='all' || x.role===f;
    var okQ = !q || (x.name+' '+x.phone).toLowerCase().indexOf(q)>-1;
    return okF && okQ;
  });
  var techN = technicians().length;
  var h = '<div class="page-head"><div><h1 class="page-title">المستخدمين</h1>'+
    '<div class="page-sub">'+nfmt(state.users.length)+' '+plural(state.users.length,'حساب','حسابات','حساب')+' · '+nfmt(techN)+' '+plural(techN,'فني','فنيين','فني')+'</div></div></div>';
  h += searchBar('people','ابحث بالاسم أو رقم الموبايل');
  h += '<button class="btn block" style="margin-bottom:12px" data-act="new-user">'+icon('plus',18)+' إضافة مستخدم جديد</button>';
  h += '<div class="chips">'+roles.map(function(r){
    var cnt = r.k==='all' ? state.users.length : state.users.filter(function(x){ return x.role===r.k; }).length;
    return '<button class="chip" aria-pressed="'+(f===r.k)+'" data-act="people-filter" data-key="'+r.k+'">'+r.l+' ('+nfmt(cnt)+')</button>';
  }).join('')+'</div>';
  if(!list.length) return h + emptyBox('search','مفيش حسابات مطابقة','جرّب كلمة تانية أو ضيف حساب جديد.');
  h += '<div class="list">'+list.map(function(x){
    return '<button class="row" data-act="open-user" data-id="'+x.id+'">'+
      '<div class="avatar '+avatarTone(x.id)+'">'+esc(initials(x.name))+'</div>'+
      '<div class="row-main"><div class="row-title">'+esc(x.name)+(x.id===me().id?' <span style="font-size:11px;color:var(--muted)">(أنت)</span>':'')+'</div>'+
        '<div class="row-sub">'+phoneHTML(x.phone)+(x.active?'':' · موقوف')+'</div></div>'+
      '<div class="row-end"><span class="pill '+(ROLE_PILL[x.role]||'')+'">'+ROLE[x.role]+'</span><span class="chev">'+icon('chev',16)+'</span></div></button>';
  }).join('')+'</div>';
  return h;
}

/* ---------- profile ---------- */
function profileScreen(u){
  var target = userById(ui.profileId) || u;
  var isSelf = target.id===u.id;
  var st = target.role==='client' ? clientStats(target.id) : target.role==='technician' ? techStats(target.id) : null;
  var h = '<div class="page-head"><div><h1 class="page-title">الملف الشخصي</h1></div>'+
    (isSelf?'':'<button class="btn xs soft" data-act="back" style="margin-inline-start:auto">رجوع</button>')+'</div>';
  h += '<div class="card"><div class="profile-head">'+
    '<div class="avatar lg '+avatarTone(target.id)+'">'+esc(initials(target.name))+'</div>'+
    '<div><div class="name">'+esc(target.name)+'</div>'+
    '<div class="meta">'+ROLE[target.role]+(target.area?' · '+esc(target.area):'')+'</div></div>'+
    '<div class="pill '+(ROLE_PILL[target.role]||'')+'">'+ROLE[target.role]+'</div>'+
    '<div class="profile-actions">'+
      (target.phone?'<a class="btn soft" href="tel:'+esc(target.phone)+'">'+icon('phone',17)+' اتصال</a>':'')+
      (!isSelf?'<button class="btn soft" data-act="message-user" data-id="'+target.id+'">'+icon('chat',17)+' رسالة</button>':'')+
      (u.role==='admin'?'<button class="btn soft" data-act="open-user" data-id="'+target.id+'">'+icon('edit',17)+' تعديل</button>':'')+
      (isSelf?'<button class="btn soft" data-act="tab" data-tab="settings">'+icon('gear',17)+' إعداداتي</button>':'')+
    '</div></div>'+
    '<div class="kv" style="margin-top:6px"><span class="k">الموبايل</span><span class="v">'+phoneHTML(target.phone)+'</span></div>'+
    (target.address?'<div class="kv"><span class="k">العنوان</span><span class="v" style="max-width:65%">'+esc(target.address)+'</span></div>':'')+
    (target.joinedAt?'<div class="kv"><span class="k">معانا من</span><span class="v">'+fmtDay(target.joinedAt)+'</span></div>':'')+
    '<div class="kv"><span class="k">الحالة</span><span class="v">'+(target.active?'نشط':'موقوف')+'</span></div>'+
  '</div>';

  if(st){
    h += '<div class="stats" style="margin-top:12px">'+
      statCard(target.role==='client'?'طلبات':'مهام', nfmt(target.role==='client'? st.orders : st.jobs))+
      statCard(target.role==='client'?'إجمالي الشراء':'مهام مفتوحة', target.role==='client'? money(st.spent) : nfmt(st.openJobs))+
      (target.role==='client'
        ? statCard('صيانة', nfmt(st.jobs)) + statCard('طلبات مفتوحة', nfmt(st.openOrders))
        : statCard('طلبات مسندة', nfmt(st.orders)) + statCard('تقييمي', st.rating? nfmt(st.rating.toFixed(1)) : '—', st.rating?'من 5':'لسه', null))+
    '</div>';
  }

  var orders = state.orders.filter(function(o){ return o.clientId===target.id || o.techId===target.id; }).sort(function(a,b){return b.createdAt-a.createdAt;}).slice(0,4);
  if(orders.length && u.role==='admin'){
    h += '<div class="sec-title">آخر الطلبات</div><div class="list">'+orders.map(orderRow).join('')+'</div>';
  }
  var jobs = state.jobs.filter(function(j){ return j.clientId===target.id || j.techId===target.id; }).slice(0,4);
  if(jobs.length && u.role!=='client'){
    h += '<div class="sec-title">آخر الزيارات</div><div class="list">'+jobs.map(jobRow).join('')+'</div>';
  }
  if(isSelf){
    h += '<div class="sec-title">الحساب</div><div class="list">'+
      '<button class="row" data-act="tab" data-tab="settings"><div class="thumb">'+icon('gear',20)+'</div><div class="row-main"><div class="row-title">الإعدادات</div><div class="row-sub">المظهر، الإشعارات، البيانات</div></div><span class="chev">'+icon('chev',16)+'</span></button>'+
    '</div>';
  }
  return h;
}

/* ---------- messages ---------- */
function messagesScreen(u){
  if(ui.threadId) return threadScreen(u);
  var list = myThreads();
  var h = '<div class="page-head"><div><h1 class="page-title">الرسائل</h1>'+
    '<div class="page-sub">محادثاتك مع '+(u.role==='client'?'المتجر':'العملاء والفريق')+'</div></div></div>';
  if(!list.length) return h + emptyBox('chat','مفيش محادثات','أول ما تبدأ محادثة هتظهر هنا.');
  h += '<div class="list">'+list.map(function(t){
    var o = otherOf(t) || { id:'guest', name:'زائر' }, msgs = (t.messages||[]), last = msgs[msgs.length-1], un = unreadThread(t);
    return '<button class="row" data-act="open-thread" data-id="'+t.id+'">'+
      '<div class="avatar '+avatarTone(o.id)+'">'+esc(initials(o.name))+'</div>'+
      '<div class="row-main"><div class="row-title">'+esc(o.name)+'</div>'+
        '<div class="row-sub">'+esc(last ? (last.from===u.id?'أنت: ':'')+last.text : 'ابدأ المحادثة')+'</div></div>'+
      '<div class="row-end"><div style="text-align:end"><div style="font-size:11px;color:var(--muted)">'+(last?relTime(last.at):'')+'</div>'+
        (un?'<span class="pill blue" style="margin-top:4px">'+nfmt(un)+' جديد</span>':'')+'</div></div></button>';
  }).join('')+'</div>';
  return h;
}
function threadScreen(u){
  var t = threadById(ui.threadId);
  if(!t){ ui.threadId=null; return messagesScreen(u); }
  var o = otherOf(t);
  var head = '<div style="display:flex;align-items:center;gap:10px;margin:0 0 10px">'+
    '<button class="icon-btn" data-act="back-threads" aria-label="رجوع للمحادثات">'+icon('back',20)+'</button>'+
    '<button class="avatar sm '+avatarTone(o.id)+'" data-act="profile" data-id="'+o.id+'" aria-label="ملف '+esc(o.name)+'">'+esc(initials(o.name))+'</button>'+
    '<div style="flex:1;min-width:0"><div style="font-weight:800;font-size:15px">'+esc(o.name)+'</div>'+
      '<div style="font-size:11.5px;color:var(--muted)">'+ROLE[o.role]+(o.phone?' · '+phoneHTML(o.phone):'')+'</div></div>'+
  '</div>';
  var bubbles = (t.messages || []).map(function(m){
    var mine = m.from===u.id;
    return '<div class="bubble '+(mine?'mine':'them')+'">'+esc(m.text)+'<span class="bt">'+relTime(m.at)+'</span></div>';
  }).join('');
  var composer = '<form class="composer" data-form="thread-send" novalidate>'+
    '<input class="input" name="text" placeholder="اكتب رسالة…" autocomplete="off" maxlength="500" aria-label="نص الرسالة">'+
    '<button class="send" type="submit" aria-label="إرسال">'+icon('send',20)+'</button></form>';
  return head + '<div class="thread">'+(bubbles || '<div class="empty" style="padding:26px 10px"><p>ابدأ المحادثة بأول رسالة.</p></div>')+'</div>' + composer;
}

/* ---------- notifications centre ---------- */
function notifsScreen(u){
  var f = ui.filter.notifs || 'all';
  var list = state.notifications.filter(function(n){ return n.userId===u.id; });
  var shown = f==='unread' ? list.filter(function(n){ return !n.read; }) : list;
  var h = '<div class="page-head"><div><h1 class="page-title">الإشعارات</h1>'+
    '<div class="page-sub">'+nfmt(list.filter(function(n){return !n.read;}).length)+' غير مقروء من '+nfmt(list.length)+'</div></div></div>';
  h += '<div class="chips">'+
    '<button class="chip" aria-pressed="'+(f==='all')+'" data-act="notifs-filter" data-key="all">الكل ('+nfmt(list.length)+')</button>'+
    '<button class="chip" aria-pressed="'+(f==='unread')+'" data-act="notifs-filter" data-key="unread">غير مقروء ('+nfmt(list.filter(function(n){return !n.read;}).length)+')</button>'+
  '</div>';
  if(!shown.length) return h + emptyBox('bell','مفيش إشعارات هنا','كل التنبيهات هتظهر هنا أول ما تحصل.');
  h += '<div class="card">'+shown.map(function(n){
    return '<button class="notif" data-read="'+n.read+'" data-act="notif-open" data-id="'+n.id+'">'+
      '<span class="nd" aria-hidden="true"></span>'+
      '<div style="flex:1;min-width:0"><div class="nt">'+esc(n.title)+'</div>'+
        '<div class="nb">'+esc(n.body)+'</div>'+
        '<div class="nm">'+relTime(n.at)+'</div></div>'+
      '<span class="chev">'+icon('chev',15)+'</span></button>';
  }).join('')+'</div>';
  if(list.some(function(n){ return !n.read; })){
    h += '<button class="btn soft block" style="margin-top:12px" data-act="notif-read-all">تعليم الكل كمقروء</button>';
  }
  return h;
}

/* ---------- report ---------- */
function reportScreen(u){
  if(u.role==='client') return emptyBox('lock','مش متاح','التقارير للإدارة والفنيين.');
  var days = ui.reportDays || 30;
  var from = daysBack(days);
  var orders = ordersInRange(from, Date.now()+86400e3);
  var rev = revenueOf(orders);
  var cancelled = orders.filter(function(o){ return o.status==='cancelled'; }).length;
  var jobsDone = state.jobs.filter(function(j){ return j.status==='done' && j.updatedAt ? j.updatedAt>=from : (j.status==='done' && (j.createdAt||0)>=from); });
  var avg = avgRating();
  var s = seriesRevenuePerDay(Math.min(days,30));
  var top = topProducts(5);
  var clients = topClients(5);
  var maxTop = top.length? top[0].revenue : 1;

  var h = '<div class="page-head"><div><h1 class="page-title">التقرير</h1>'+
    '<div class="page-sub">ملخص يصلح تعرضه على صاحب محل</div></div></div>';
  h += '<div class="seg" style="margin-bottom:14px">'+
    [7,30].map(function(d){
      var lbl = d===7 ? 'آخر 7 أيام' : d===30 ? 'آخر 30 يوم' : 'آخر '+d+' يوم';
      return '<button aria-pressed="'+(days===d)+'" data-act="report-period" data-days="'+d+'">'+lbl+'</button>';
    }).join('')+'</div>';
  h += '<div class="stats">'+
    statCard('إجمالي الإيراد', money(rev))+
    statCard('عدد الطلبات', nfmt(orders.length))+
    statCard('متوسط الطلب', money(orders.length? Math.round(rev/Math.max(1,orders.length-cancelled)) : 0))+
    statCard('تقييم العملاء', avg? nfmt(avg.toFixed(1))+' من 5' : '—')+
  '</div>';
  h += '<div class="chart-card" style="margin-top:12px">'+
    '<div class="chart-head"><div><div class="chart-title">الإيراد اليومي</div><div class="chart-sub">آخر '+nfmt(Math.min(days,30))+' يوم</div></div>'+
    '<div class="chart-big">'+money(rev)+'</div></div>'+
    chartBars(s, {aria:'الإيراد اليومي'})+'</div>';
  h += '<div class="sec-title">الأكثر مبيعاً</div><div class="card">'+
    (top.length? top.map(function(p){
      return '<div class="rep-row"><div style="flex:1;min-width:0"><div style="font-weight:700;font-size:13.5px">'+esc(p.name)+'</div>'+
        '<div class="rep-bar"><i style="width:'+Math.round(p.revenue/maxTop*100)+'%"></i></div></div>'+
        '<div style="text-align:end"><div style="font-weight:800">'+money(p.revenue)+'</div>'+
        '<div style="font-size:11.5px;color:var(--muted)">'+nfmt(p.qty)+' قطعة</div></div></div>';
    }).join('') : '<p class="hint">مفيش مبيعات في الفترة دي.</p>')+'</div>';
  h += '<div class="sec-title">أفضل العملاء</div><div class="card">'+
    (clients.length? clients.map(function(c){
      var usr = userById(c.id);
      return '<div class="rep-row"><div style="flex:1"><div style="font-weight:700">'+esc(usr?usr.name:'عميل')+'</div>'+
        '<div style="font-size:11.5px;color:var(--muted)">'+nfmt(c.orders)+' طلب</div></div>'+
        '<div style="font-weight:800">'+money(c.total)+'</div></div>';
    }).join('') : '<p class="hint">مفيش بيانات.</p>')+'</div>';
  h += '<div class="sec-title">مؤشرات التشغيل</div><div class="card">'+
    '<div class="kv"><span class="k">مهام مغلقة في الفترة</span><span class="v">'+nfmt(jobsDone.length)+'</span></div>'+
    '<div class="kv"><span class="k">طلبات ملغية</span><span class="v">'+nfmt(cancelled)+'</span></div>'+
    '<div class="kv"><span class="k">نسبة الإلغاء</span><span class="v">'+nfmt(orders.length? Math.round(cancelled/orders.length*100):0)+'%</span></div>'+
    '<div class="kv"><span class="k">منتجات في المخزن</span><span class="v">'+nfmt(state.products.reduce(function(s2,p){return s2+p.stock;},0))+'</span></div>'+
  '</div>';
  h += '<div class="btn-row" style="margin-top:14px">'+
    '<button class="btn soft" data-act="print-report">'+icon('print',17)+' طباعة / PDF</button>'+
    '<button class="btn soft" data-act="share-report">'+icon('share',17)+' مشاركة الملخص</button>'+
  '</div>';
  return h;
}

/* ---------- more / settings ---------- */
function moreScreen(u){
  var items = [];
  if(u.role!=='client'){
    items.push({act:'tab',tab:'messages',icon:'chat',title:'الرسائل',sub:'محادثات العملاء والفريق',badge:unreadMessages()});
  }
  items.push({act:'tab',tab:'notifs',icon:'bell',title:'الإشعارات',sub:'مركز التنبيهات',badge:unreadNotifs()});
  if(u.role!=='client') items.push({act:'tab',tab:'report',icon:'chart',title:'التقرير',sub:'أرقام تصلح تعرضها لصاحب محل'});
  items.push({act:'tab',tab:'settings',icon:'gear',title:'الإعدادات',sub:'المظهر، الإشعارات، البيانات'});
  var h = '<div class="page-head"><div><h1 class="page-title">المزيد</h1>'+
    '<div class="page-sub">'+esc(u.name)+' · '+ROLE[u.role]+'</div></div></div>';
  h += '<div class="list">'+items.map(function(it){
    return '<button class="row" data-act="'+it.act+'"'+(it.tab?' data-tab="'+it.tab+'"':'')+'>'+
      '<div class="thumb">'+icon(it.icon,20)+'</div>'+
      '<div class="row-main"><div class="row-title">'+it.title+'</div><div class="row-sub">'+it.sub+'</div></div>'+
      '<div class="row-end">'+(it.badge?'<span class="pill blue">'+nfmt(it.badge)+'</span>':'')+'<span class="chev">'+icon('chev',16)+'</span></div></button>';
  }).join('')+'</div>';
  h += '<div class="sec-title">أدوات</div><div class="list">'+
    '<button class="row" data-act="open-qr" data-id="shop"><div class="thumb violet">'+icon('qr',20)+'</div>'+
      '<div class="row-main"><div class="row-title">كود QR للمتجر</div><div class="row-sub">تطبع منه استيكر للفاتورة أو المحل</div></div><span class="chev">'+icon('chev',16)+'</span></button>'+
    '<button class="row" data-act="backup-sheet"><div class="thumb ok">'+icon('download',20)+'</div>'+
      '<div class="row-main"><div class="row-title">نسخة احتياطية</div><div class="row-sub">تصدير واستيراد كل البيانات</div></div><span class="chev">'+icon('chev',16)+'</span></button>'+
    (u.role==='admin'?'<button class="row" data-act="edit-shop"><div class="thumb">'+icon('store',20)+'</div>'+
      '<div class="row-main"><div class="row-title">إعدادات المتجر</div><div class="row-sub">الاسم، التليفون، الضريبة، الفاتورة</div></div><span class="chev">'+icon('chev',16)+'</span></button>':'')+
    '<button class="row" data-act="about"><div class="thumb">'+icon('info',20)+'</div>'+
      '<div class="row-main"><div class="row-title">عن التطبيق</div><div class="row-sub">الإصدار وحالة البيانات</div></div><span class="chev">'+icon('chev',16)+'</span></button>'+
  '</div>';
  return h;
}

function settingsScreen(u){
  var h = '<div class="page-head"><div><h1 class="page-title">الإعدادات</h1>'+
    '<div class="page-sub">المظهر، الإشعارات، والبيانات</div></div></div>';
  h += storageBanner();
  h += '<div class="card" style="display:flex;align-items:center;gap:12px">'+
    '<div class="avatar '+avatarTone(u.id)+'">'+esc(initials(u.name))+'</div>'+
    '<div style="flex:1;min-width:0"><div style="font-weight:800;font-size:15px">'+esc(u.name)+'</div>'+
      '<div style="font-size:12.5px;color:var(--muted)">'+phoneHTML(u.phone)+' · '+ROLE[u.role]+'</div></div>'+
    '<button class="btn xs soft" data-act="profile" data-id="'+u.id+'">ملفي</button></div>';

  h += '<div class="sec-title">تبديل الحساب (لتجربة الأدوار)</div><div class="list">'+
    activeUsers().map(function(x){
      return '<button class="row" data-act="switch-user" data-id="'+x.id+'">'+
        '<div class="avatar sm '+avatarTone(x.id)+'">'+esc(initials(x.name))+'</div>'+
        '<div class="row-main"><div class="row-title">'+esc(x.name)+'</div><div class="row-sub">'+ROLE[x.role]+' · '+phoneHTML(x.phone)+'</div></div>'+
        '<div class="row-end">'+(x.id===u.id?'<span class="pill ok">الحالي</span>':icon('chev',16))+'</div></button>';
    }).join('')+'</div>';

  h += '<div class="sec-title">المظهر والإشعارات</div><div class="card">'+
    '<div class="switch-row"><div><div style="font-weight:700;font-size:14px">الوضع الليلي</div>'+
      '<div style="font-size:12px;color:var(--muted)">تبديل بين الداكن والفاتح</div></div>'+
      '<button class="switch" role="switch" aria-checked="'+(state.settings.theme!=='light')+'" aria-label="الوضع الليلي" data-act="theme-toggle"><i></i></button></div>'+
    '<div class="switch-row" style="border-top:1px solid var(--line)"><div><div style="font-weight:700;font-size:14px">إشعارات المتصفح</div>'+
      '<div style="font-size:12px;color:var(--muted)">'+notifyStateText()+'</div></div>'+
      '<button class="switch" role="switch" aria-checked="'+(!!state.settings.notify)+'" aria-label="إشعارات المتصفح" data-act="ask-notify"><i></i></button></div>'+
    (canInstall()?'<div class="switch-row" style="border-top:1px solid var(--line)"><div><div style="font-weight:700;font-size:14px">تثبيت التطبيق</div>'+
      '<div style="font-size:12px;color:var(--muted)">'+(isStandalone()?'التطبيق مثبّت بالفعل':'ضيفه لشاشة الموبايل')+'</div></div>'+
      '<button class="btn xs soft" data-act="install">تثبيت</button></div>':'')+
  '</div>';

  h += '<div class="sec-title">البيانات</div><div class="card">'+
    '<div class="kv"><span class="k">مكان التخزين</span><span class="v">'+(storage.mode==='local'?'ذاكرة المتصفح على الجهاز':storage.mode==='session'?'جلسة مؤقتة (هتضيع بعد القفل)':'ذاكرة مؤقتة')+'</span></div>'+
    '<div class="kv"><span class="k">حجم البيانات</span><span class="v">'+nfmt(Math.round((JSON.stringify(state).length)/1024))+' كيلوبايت</span></div>'+
    '<div class="kv"><span class="k">الطلبات</span><span class="v">'+nfmt(state.orders.length)+'</span></div>'+
    '<div class="kv"><span class="k">المستخدمين</span><span class="v">'+nfmt(state.users.length)+'</span></div>'+
    '<div class="btn-row" style="margin-top:12px">'+
      '<button class="btn soft" data-act="backup-sheet">'+icon('download',17)+' نسخة احتياطية</button>'+
      '<button class="btn danger" data-act="reset-demo">'+icon('trash',17)+' استرجاع البيانات</button>'+
    '</div></div>';
  return h;
}
function notifyStateText(){
  if(state.settings.notify) return 'مفعّلة';
  if(typeof Notification==='undefined') return 'المتصفح مش بيدعمها';
  if(Notification.permission==='denied') return 'المتصفح رافض الإذن';
  return 'مقفولة — اضغط للتفعيل';
}
