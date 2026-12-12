/* ==========================================================================
   Aqua Global — router, actions, forms, print, PWA, boot
   ========================================================================== */

/* ---------- constants ---------- */
var ROLE = {admin:'إدارة', technician:'فني', client:'عميل'};
var ROLE_PILL = {admin:'violet', technician:'blue', client:'ok'};
var ORDER_STATUS = {
  new:{label:'جديد', tone:'blue'},
  confirmed:{label:'مؤكد', tone:'violet'},
  ready:{label:'جاهز', tone:'warn'},
  delivered:{label:'تم التسليم', tone:'ok'},
  cancelled:{label:'ملغي', tone:'bad'}
};
var ORDER_FLOW = ['new','confirmed','ready','delivered'];
var JOB_STATUS = {
  new:{label:'جديد', tone:'blue'},
  accepted:{label:'مقبول', tone:'violet'},
  inprogress:{label:'قيد التنفيذ', tone:'warn'},
  done:{label:'مغلق', tone:'ok'},
  cancelled:{label:'ملغي', tone:'bad'}
};

/* ---------- ui state ---------- */
var ui = {
  tab:'home', threadId:null, sheet:null, filter:{}, search:{},
  profileId:null, reportDays:30, scrollBottom:false, formError:null,
  installing:false
};
var deferredPrompt = null;
var searchTimer = null;

/* ---------- router ---------- */
function screen(u){
  switch(ui.tab){
    case 'home': return homeScreen(u);
    case 'store': return storeScreen(u);
    case 'orders': return ordersScreen(u);
    case 'jobs': return jobsScreen(u);
    case 'people': return peopleScreen(u);
    case 'messages': return messagesScreen(u);
    case 'notifs': return notifsScreen(u);
    case 'report': return reportScreen(u);
    case 'settings': return settingsScreen(u);
    case 'profile': return profileScreen(u);
    case 'more': return moreScreen(u);
    default: return homeScreen(u);
  }
}
function goTab(tab, opts){
  opts = opts || {};
  var names = {home:'الرئيسية', store:'المتجر', orders:'الطلبات', jobs:'الصيانة', people:'المستخدمين',
    messages:'الرسائل', notifs:'الإشعارات', report:'التقرير', settings:'الإعدادات', more:'المزيد', profile:'الملف الشخصي'};
  ui.tab = tab;
  if(tab!=='messages') ui.threadId = null;
  if(tab!=='profile') ui.profileId = null;
  render({animate:true, announce:names[tab]||''});
}

/* ---------- actions ---------- */
var actions = {
  'tab': function(el){ goTab(el.dataset.tab); },
  'back': function(){ goTab('more'); },
  'profile': function(el){
    var id = el.dataset.id || me().id;
    ui.profileId = id; ui.tab='profile'; ui.threadId=null;
    render({animate:true, announce:'الملف الشخصي'});
  },
  'cust-settings': function(){ openSheet({type:'cust-settings'}); },
  'cust-login': function(){ if(window.__aquaGuestUI && window.__aquaGuestUI.open) window.__aquaGuestUI.open('login'); else goTab('profile'); },
  'notifs': function(){ goTab('notifs'); },
  'close-sheet': function(){ closeSheet(); },
  'confirm-yes': function(){
    var c = ui.sheet && ui.sheet.confirm;
    if(c && typeof c.run==='function'){ ui.sheet = null; c.run(); }
  },
  'hide-banner': function(){ state.settings.banner=false; persistOrWarn(); render(); },
  'install': function(){ doInstall(); },
  'install-later': function(){ state.settings.installHidden=true; persistOrWarn(); render(); },

  'store-filter': function(el){ ui.filter.store = el.dataset.cat; render(); },
  'orders-filter': function(el){ ui.filter.orders = el.dataset.key; render(); },
  'jobs-filter': function(el){ ui.filter.jobs = el.dataset.key; render(); },
  'people-filter': function(el){ ui.filter.people = el.dataset.key; render(); },
  'notifs-filter': function(el){ ui.filter.notifs = el.dataset.key; render(); },
  'report-period': function(el){ ui.reportDays = Number(el.dataset.days)||30; render(); },
  'clear-search': function(el){ ui.search[el.dataset.ns]=''; render(); },
  'clear-store-filter': function(){ ui.search.store=''; ui.filter.store='الكل'; render(); },
  'clear-order-filter': function(){ ui.search.orders=''; ui.filter.orders='all'; render(); },

  'cart-add': function(el){
    var p = prodById(el.dataset.id);
    if(!p) return;
    if(p.stock<=0){ toast('الصنف ده خلص من المخزن','err'); return; }
    var cart = myCart(), line = null;
    cart.forEach(function(l){ if(l.pid===p.id) line=l; });
    if(line){
      if(line.qty >= p.stock){ toast('المتاح من الصنف ده '+p.stock+' بس','err'); return; }
      line.qty++;
    } else cart.push({pid:p.id, qty:1});
    persistOrWarn();
    if(ui.sheet && (ui.sheet.type==='product'||ui.sheet.type==='cart')) closeSheet();
    render();
    toast('اتضاف للسلة: '+p.name,'ok');
  },
  'cart-inc': function(el){
    var p = prodById(el.dataset.id);
    myCart().forEach(function(l){ if(l.pid===el.dataset.id){ if(p && l.qty>=p.stock){ toast('المتاح '+p.stock+' بس','err'); return; } l.qty++; } });
    persistOrWarn(); render();
  },
  'cart-dec': function(el){
    var cart = myCart();
    cart.forEach(function(l){ if(l.pid===el.dataset.id) l.qty--; });
    state.carts[me().id] = cart.filter(function(l){ return l.qty>0; });
    persistOrWarn(); render();
  },
  'cart-del': function(el){
    state.carts[me().id] = myCart().filter(function(l){ return l.pid!==el.dataset.id; });
    persistOrWarn(); render(); toast('اتشال من السلة');
  },
  'open-cart': function(){ openSheet({type:'cart'}); },

  'open-order': function(el){ openSheet({type:'order', id:el.dataset.id}); },
  'open-job': function(el){ openSheet({type:'job', id:el.dataset.id}); },
  'open-user': function(el){ openSheet({type:'user', id:el.dataset.id}); },
  'new-user': function(){ openSheet({type:'user', id:''}); },
  'new-product': function(){ openSheet({type:'product', id:''}); },
  'edit-product': function(el){ openSheet({type:'product', id:el.dataset.id}); },
  'product-info': function(el){ openSheet({type:'product-info', id:el.dataset.id}); },
  'new-job': function(){ openSheet({type:'job-request'}); },

  'order-next': function(el){
    var o = orderById(el.dataset.id); if(!o) return;
    var i = ORDER_FLOW.indexOf(o.status);
    if(i<0) i = 0;
    var next = ORDER_FLOW[Math.min(i+1, ORDER_FLOW.length-1)];
    if(next===o.status) return;
    setOrderStatus(o, next, me().id);
    notify(o.clientId,'order','تحديث طلب رقم '+o.code,'حالة الطلب بقت: '+ORDER_STATUS[next].label,{tab:'orders', sheet:{type:'order', id:o.id}});
    persistOrWarn(); closeSheet(); render();
    toast('الطلب بقى: '+ORDER_STATUS[next].label,'ok');
  },
  'order-cancel': function(el){
    var o = orderById(el.dataset.id); if(!o) return;
    confirmSheet({title:'إلغاء الطلب', body:'متأكد إنك عايز تلغي طلب رقم '+o.code+'؟', yes:'إلغاء الطلب', danger:true, run:function(){
      setOrderStatus(o,'cancelled', me().id);
      notify(o.clientId,'order','تم إلغاء طلب رقم '+o.code,'لو ده مش متوقع كلّم المتجر.',{tab:'orders', sheet:{type:'order', id:o.id}});
      persistOrWarn(); render(); toast('تم إلغاء الطلب');
    }});
  },
  'order-claim': function(el){
    var o = orderById(el.dataset.id); if(!o) return;
    o.techId = me().id; o.updatedAt = Date.now();
    admins().forEach(function(a){ notify(a.id,'order','فني استلم طلب رقم '+o.code, me().name+' استلم تنفيذ الطلب',{tab:'orders', sheet:{type:'order', id:o.id}}); });
    persistOrWarn(); render(); toast('الطلب بقى عليك','ok');
  },
  'job-accept': function(el){
    var j = jobById(el.dataset.id); if(!j) return;
    j.techId = me().id; j.status='accepted'; j.updatedAt = Date.now();
    admins().forEach(function(a){ notify(a.id,'job','فني قبل مهمة رقم '+j.code, me().name+' قبل '+j.type,{tab:'jobs', sheet:{type:'job', id:j.id}}); });
    notify(j.clientId,'job','فني اتكلف بزيارتك','الفني '+me().name+' هيكون معاك '+fmtDateStr(j.date)+' '+j.slot,{tab:'jobs', sheet:{type:'job', id:j.id}});
    persistOrWarn(); render(); toast('تم قبول المهمة','ok');
  },
  'job-start': function(el){
    var j = jobById(el.dataset.id); if(!j) return;
    j.status='inprogress'; j.updatedAt=Date.now();
    persistOrWarn(); render(); toast('المهمة بقت جارية','ok');
  },
  'job-cancel': function(el){
    var j = jobById(el.dataset.id); if(!j) return;
    confirmSheet({title:'إلغاء المهمة', body:'متأكد من إلغاء مهمة رقم '+j.code+'؟', yes:'إلغاء المهمة', danger:true, run:function(){
      j.status='cancelled'; j.updatedAt=Date.now();
      persistOrWarn(); render(); toast('تم إلغاء المهمة');
    }});
  },
  'delete-user': function(el){
    var usr = userById(el.dataset.id); if(!usr) return;
    if(usr.id===me().id){ toast('مش ممكن تحذف حسابك الحالي','err'); return; }
    if(usr.role==='admin' && admins().length<2){ toast('لازم يفضل مدير واحد على الأقل','err'); return; }
    confirmSheet({title:'حذف المستخدم', body:'هتحذف حساب '+usr.name+'؟ الرسائل القديمة هتفضل موجودة.', yes:'حذف', danger:true, run:function(){
      state.users = state.users.filter(function(x){ return x.id!==usr.id; });
      state.threads = state.threads.filter(function(t){ return t.users.indexOf(usr.id)<0; });
      persistOrWarn(); closeSheet(); render(); toast('تم حذف الحساب');
    }});
  },
  'delete-product': function(el){
    var p = prodById(el.dataset.id); if(!p) return;
    confirmSheet({title:'حذف المنتج', body:'هتحذف "'+p.name+'" من المتجر؟', yes:'حذف', danger:true, run:function(){
      state.products = state.products.filter(function(x){ return x.id!==p.id; });
      Object.keys(state.carts).forEach(function(k){ state.carts[k] = state.carts[k].filter(function(l){ return l.pid!==p.id; }); });
      persistOrWarn(); render(); toast('تم حذف المنتج');
    }});
  },

  'message-user': function(el){
    var id = el.dataset.id;
    if(!id || !userById(id)){ toast('الحساب مش موجود','err'); return; }
    var t = ensureThread(me().id, id);
    ui.tab='messages'; ui.threadId=t.id; ui.scrollBottom=true;
    ui.sheet=null; ui.formError=null;
    persistOrWarn();
    render({animate:true, announce:'محادثة'});
  },
  'chat-with-shop': function(){
    var a = admins()[0];
    if(!a) return;
    if(a.id===me().id){ goTab('messages'); return; }
    var t = ensureThread(me().id, a.id);
    ui.tab='messages'; ui.threadId=t.id; ui.scrollBottom=true;
    ui.sheet=null; persistOrWarn(); render({animate:true, announce:'محادثة'});
  },
  'open-thread': function(el){
    var t = threadById(el.dataset.id); if(!t) return;
    ui.threadId = t.id;
    var uidNow = me().id;
    t.messages.forEach(function(m){ m.readBy = m.readBy||{}; if(m.from!==uidNow) m.readBy[uidNow]=true; });
    ui.scrollBottom = true;
    persistOrWarn(); render({announce:'محادثة'});
  },
  'back-threads': function(){ ui.threadId=null; render({animate:true}); },

  'notif-open': function(el){
    var n = notifById(el.dataset.id); if(!n) return;
    n.read = true;
    ui.sheet = null;
    if(n.go){
      if(n.go.tab) ui.tab = n.go.tab;
      if(n.go.thread){ ui.threadId = n.go.thread; ui.scrollBottom = true; }
      if(n.go.sheet) ui.sheet = n.go.sheet;
    }
    persistOrWarn();
    render({animate:true, announce:'تم فتح الإشعار'});
  },
  'notif-read-all': function(){
    var u = me();
    state.notifications.forEach(function(n){ if(n.userId===u.id) n.read=true; });
    persistOrWarn(); render(); toast('اتعلم الكل كمقروء','ok');
  },

  'switch-user': function(el){
    state.session.userId = el.dataset.id;
    ui.tab='home'; ui.threadId=null; ui.sheet=null; ui.filter={}; ui.search={}; ui.profileId=null;
    persistOrWarn();
    render({animate:true, announce:'دخلت بحساب '+me().name});
    toast('دخلت بحساب: '+me().name,'ok');
  },
  'theme-toggle': function(){
    state.settings.theme = state.settings.theme==='light' ? 'dark' : 'light';
    persistOrWarn(); render();
  },
  'ask-notify': function(){
    if(typeof Notification==='undefined'){ toast('المتصفح مش بيدعم الإشعارات','err'); return; }
    if(Notification.permission==='denied'){ toast('الإذن مرفوض من إعدادات المتصفح','err'); return; }
    if(Notification.permission==='granted'){
      state.settings.notify = !state.settings.notify;
      persistOrWarn(); render();
      toast(state.settings.notify?'إشعارات المتصفح مفعّلة':'إشعارات المتصفح مقفولة');
      return;
    }
    try{
      Notification.requestPermission().then(function(p){
        state.settings.notify = (p==='granted');
        persistOrWarn(); render();
        toast(p==='granted'?'تم تفعيل إشعارات المتصفح':'الإشعارات مرفوضة — هنستخدم إشعارات الصفحة','ok');
      });
    }catch(e){ toast('المتصفح رفض طلب الإذن','err'); }
  },
  'reset-demo': function(){
    confirmSheet({title:'استرجاع البيانات التجريبية', body:'هيتم مسح كل التعديلات والرجوع لبيانات العرض الأصلية.', note:'بنحفظ نسخة من بياناتك الحالية الأول، وتقدر ترجّعها من "نسخة احتياطية".', yes:'مسح واسترجاع', danger:true, run:function(){
      var prev = JSON.stringify(state);
      var fresh = normalize(seedData());
      var probe = rawSet(KEY, JSON.stringify(fresh));
      if(!probe.ok){
        toast('مش قادر أحفظ البيانات الجديدة، فمش هعمل حاجة','err');
        return;
      }
      rawSet(BACKUP_KEY, prev);
      state = fresh;
      ui.tab='home'; ui.threadId=null; ui.sheet=null; ui.filter={}; ui.search={};
      render({animate:true});
      toast('رجعت البيانات التجريبية','ok');
    }});
  },
  'backup-sheet': function(){ openSheet({type:'backup'}); },
  'export-backup': function(){
    var payload = JSON.stringify(state, null, 2);
    var ok = downloadFile('aqua-global-backup-'+todayISO()+'.json', payload, 'application/json');
    if(!ok) copyText(payload);
  },
  'copy-backup': function(){ copyText(JSON.stringify(state)); },
  'restore-previous': function(){
    var raw = rawGet(BACKUP_KEY);
    if(!raw){ toast('مفيش نسخة سابقة','err'); return; }
    var parsed = null;
    try{ parsed = JSON.parse(raw); }catch(e){}
    if(!isValidState(parsed)){ toast('النسخة السابقة تالفة','err'); return; }
    confirmSheet({title:'استرجاع النسخة السابقة', body:'هترجّع البيانات اللي كانت قبل آخر استيراد أو استرجاع.', yes:'استرجاع', run:function(){
      var before = JSON.stringify(state);
      state = normalize(parsed);
      rawSet(BACKUP_KEY, before);
      persistOrWarn();
      ui.tab='home'; ui.sheet=null; ui.threadId=null;
      render({animate:true}); toast('رجعت النسخة السابقة','ok');
    }});
  },
  'edit-shop': function(){ openSheet({type:'shop'}); },
  'about': function(){ openSheet({type:'about'}); },

  'open-qr': function(el){ openSheet({type:'qr', id:el.dataset.id}); },
  'copy-qr': function(el){
    var id = el.dataset.id;
    var kind = id==='shop' ? 'shop' : (jobById(id) ? 'job' : 'order');
    var obj = kind==='shop' ? null : (kind==='job' ? jobById(id) : orderById(id));
    copyText(qrPayload(kind, obj));
  },
  'print-qr': function(el){ printQR(el.dataset.id); },
  'print-order': function(el){ printInvoice(orderById(el.dataset.id)); },
  'rate-job': function(el){ openSheet({type:'rate', id:el.dataset.id}); },
  'rate-order': function(el){ openSheet({type:'rate', id:el.dataset.id}); },
  'set-stars': function(el){
    var n = Number(el.dataset.n);
    var form = el.closest('form');
    if(!form) return;
    form.elements.stars.value = n;
    qsa('.stars button', form).forEach(function(b){
      var on = Number(b.dataset.n)<=n;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(Number(b.dataset.n)===n));
    });
  },
  'share-report': function(){ shareReport(); },
  'print-report': function(){ printReport(); },
  'form-role': function(el){
    var seg = el.parentNode;
    qsa('button', seg).forEach(function(b){ b.setAttribute('aria-pressed', String(b===el)); });
    var form = el.closest('form');
    if(form && form.elements.role) form.elements.role.value = el.dataset.role;
  },
  'form-active': function(el){
    var on = el.getAttribute('aria-checked')!=='true';
    el.setAttribute('aria-checked', String(on));
    var form = el.closest('form');
    if(form && form.elements.active) form.elements.active.value = on?'1':'0';
  }
};

/* ---------- order status helper ---------- */
function setOrderStatus(o, status, by){
  o.status = status;
  o.updatedAt = Date.now();
  o.history = o.history || [];
  o.history.push({status:status, at:o.updatedAt, by:by||null});
}

/* ---------- forms ---------- */
var forms = {
  'checkout': function(f){
    var v = formValues(f);
    var errors = {};
    var addrErr = vAddress(v.address);
    if(addrErr) errors.address = addrErr;
    if(Object.keys(errors).length){ showFieldErrors(f, errors); return; }
    var lines = myCart();
    if(!lines.length){ toast('السلة فاضية','err'); return; }
    var items = [];
    for (var i=0;i<lines.length;i++){
      var p = prodById(lines[i].pid);
      if(!p) continue;
      if(lines[i].qty > p.stock){ toast('المتاح من "'+p.name+'" هو '+p.stock+' بس','err'); return; }
      items.push({pid:p.id, name:p.name, price:p.price, qty:lines[i].qty});
    }
    if(!items.length){ toast('مفيش أصناف صالحة في السلة','err'); return; }
    var subtotal = items.reduce(function(s,it){ return s+it.price*it.qty; },0);
    var cpn = (window.__aquaCoupon && window.__aquaCoupon.forOrder) ? window.__aquaCoupon.forOrder(me().id, subtotal) : null;
    var discount = cpn ? cpn.amount : 0; var __ship = (window.__aqShip && window.__aqShip.calc) ? window.__aqShip.calc(subtotal) : { amount: 0, free: false };
    var netSub = Math.max(0, subtotal - discount);
    var tax = Math.round(netSub*Number(state.settings.taxRate||0))/100;
    var u = me();
    try { var __cr = (window.aqCreditCheck ? window.aqCreditCheck(u.id, netSub + tax) : null); if (__cr && !__cr.ok) { toast('العميل وصل لحد الائتمان (' + Math.round(__cr.c.used) + ' من ' + Math.round(__cr.c.limit) + ')، لازم تحصيل قبل أوردر جديد', 'err'); return; } } catch (e) {}
    var order = {
      id:uid('o'), code:nextCode('order'), clientId:u.id, items:items,
      total:netSub + tax + (__ship ? __ship.amount : 0), shipping:(__ship ? __ship.amount : 0), discount:discount, coupon:(cpn?cpn.code:null), status:'new', createdAt:Date.now(), branchId:(state.settings&&state.settings.branch)||'main',
      address:v.address.trim(), techId:null, note:(v.note||'').trim(),
      history:[{status:'new', at:Date.now(), by:u.id}], rating:null
    };
    items.forEach(function(it){ var p = prodById(it.pid); if(p && p.stock<90) p.stock = Math.max(0, p.stock-it.qty); });
    state.orders.unshift(order);
    /* the sync push was dropping brand-new orders: write this one straight to the database */
    try {
      if (window.firebase && window.firebase.database) {
        window.firebase.database().ref('/shops/aqua/orders/' + order.id).set(JSON.parse(JSON.stringify(order))).catch(function (e) {
          if (window.console) console.error('order write failed', e);
          if (typeof toast === 'function') toast('الطلب مش اتسجل على السيرفر — جرّب تاني', 'err');
        });
      }
    } catch (e) {}
    state.carts[u.id] = [];
    try { ui.coupon = null; } catch (e) {}
    var saved = persistOrWarn();
    admins().forEach(function(a){
      if(a.id!==u.id) notify(a.id,'order','طلب جديد رقم '+order.code, u.name+' طلب '+items.length+' صنف — '+plainMoney(order.total), {tab:'orders', sheet:{type:'order', id:order.id}});
    });
    closeSheet();
    setTimeout(function(){ openSheet({type:'order', id:order.id}); }, 210);
    render();
    toast('تم إنشاء الطلب رقم '+order.code,'ok');
  },
  'user-save': function(f){
    var v = formValues(f);
    var errors = {};
    var nErr = vName(v.name); if(nErr) errors.name = nErr;
    var pErr = vPhone(v.phone); if(pErr) errors.phone = pErr;
    var passErr = vPass(v.pass); if(passErr) errors.pass = passErr;
    if(v.address && v.address.trim().length && v.address.trim().length<5) errors.address = 'العنوان قصير أوي';
    if(!errors.phone){
      var clean = v.phone.replace(/[\s-]/g,'');
      var dup = state.users.filter(function(x){ return x.phone===clean && x.id!==v.id; })[0];
      if(dup) errors.phone = 'الرقم ده مستخدم لحساب '+dup.name;
    }
    if(Object.keys(errors).length){ showFieldErrors(f, errors); return; }
    var phone = v.phone.replace(/[\s-]/g,'');
    if(v.id){
      var usr = userById(v.id);
      if(!usr){ toast('الحساب مش موجود','err'); return; }
      if(usr.role==='admin' && v.role!=='admin' && admins().length<2){ showFieldErrors(f,{role:'لازم يفضل مدير واحد على الأقل'}); return; }
      if(usr.id===me().id && v.active==='0'){ showFieldErrors(f,{active:'مش ممكن توقف حسابك الحالي'}); return; }
      usr.name = v.name.trim(); usr.phone = phone; usr.role = v.role;
      usr.pass = v.pass; usr.address = v.address.trim(); usr.active = v.active==='1';
      toast('تم حفظ التعديلات','ok');
    } else {
      state.users.push({id:uid('u'), name:v.name.trim(), phone:phone, pass:v.pass, role:v.role,
        address:v.address.trim(), active:v.active==='1', joinedAt:Date.now()});
      toast('تم إضافة '+v.name.trim(),'ok');
    }
    persistOrWarn(); closeSheet(); render();
  },
  'product-save': function(f){
    var v = formValues(f);
    var errors = {};
    var nErr = vText(v.name,3,60,'اسم المنتج'); if(nErr) errors.name = nErr;
    var prErr = vPrice(v.price); if(prErr) errors.price = prErr;
    var stErr = vStock(v.stock); if(stErr) errors.stock = stErr;
    if(Object.keys(errors).length){ showFieldErrors(f, errors); return; }
    if(v.id){
      var p = prodById(v.id);
      if(!p){ toast('المنتج مش موجود','err'); return; }
      p.name = v.name.trim(); p.price = Number(v.price); p.stock = Number(v.stock);
      p.cat = v.cat; p.sku = (v.sku||'').trim(); p.desc = (v.desc||'').trim();
      toast('تم حفظ المنتج','ok');
    } else {
      state.products.push({id:uid('p'), name:v.name.trim(), price:Number(v.price), stock:Number(v.stock),
        cat:v.cat, sku:(v.sku||'').trim(), desc:(v.desc||'').trim(), icon:'filter'});
      toast('تم إضافة المنتج','ok');
    }
    persistOrWarn(); closeSheet(); render();
  },
  'job-request': function(f){
    var v = formValues(f);
    var errors = {};
    var nErr = vName(v.name); if(nErr) errors.name = nErr;
    var pErr = vPhone(v.phone); if(pErr) errors.phone = pErr;
    if(!v.date) errors.date = 'اختار يوم الزيارة';
    else if(new Date(v.date+'T00:00:00') < new Date(todayISO()+'T00:00:00')) errors.date = 'اختار يوم من النهاردة أو بعد كده';
    if(Object.keys(errors).length){ showFieldErrors(f, errors); return; }
    var u = me();
    var job = {id:uid('j'), code:nextCode('job'), clientId:u.id, techId:null, type:v.type, desc:(v.desc||'').trim(),
      clientName:(v.name||'').trim(), clientPhone:(v.phone||'').replace(/[\s-]/g,''),
      date:v.date, slot:v.slot, status:'new', createdAt:Date.now(), branchId:(state.settings&&state.settings.branch)||'main', closedNote:'', rating:null};
    state.jobs.unshift(job);
    persistOrWarn();
    admins().forEach(function(a){
      notify(a.id,'job','طلب صيانة جديد رقم '+job.code, (job.clientName||u.name)+' · '+job.type+' — '+fmtDateStr(job.date)+' '+job.slot, {tab:'jobs', sheet:{type:'job', id:job.id}});
    });
    closeSheet();
    setTimeout(function(){ openSheet({type:'job', id:job.id}); }, 210);
    render();
    toast('تم إرسال طلب الصيانة','ok');
  },
  'job-close': function(f){
    var v = formValues(f);
    var j = jobById(v.id);
    if(!j){ toast('المهمة مش موجودة','err'); return; }
    var note = (v.note||'').trim();
    if(note.length<5){ showFieldErrors(f, {note:'اكتب تقرير قصير (5 حروف على الأقل)'}); return; }
    j.status = 'done'; j.closedNote = note; j.updatedAt = Date.now();
    notify(j.clientId,'job','تم إغلاق مهمة رقم '+j.code,'الزيارة خلصت. '+note,{tab:'jobs', sheet:{type:'job', id:j.id}});
    admins().forEach(function(a){ if(a.id!==me().id) notify(a.id,'job','مهمة اتقفلت رقم '+j.code, me().name+' قفل '+j.type,{tab:'jobs', sheet:{type:'job', id:j.id}}); });
    persistOrWarn(); closeSheet(); render();
    toast('تم إغلاق المهمة','ok');
  },
  'rate-save': function(f){
    var v = formValues(f);
    var stars = Number(v.stars||0);
    if(!stars){ toast('اختار عدد النجوم الأول','err'); return; }
    var target = v.kind==='job' ? jobById(v.id) : orderById(v.id);
    if(!target){ toast('العنصر مش موجود','err'); return; }
    target.rating = stars;
    if(v.kind==='job'){
      var tech = target.techId ? userById(target.techId) : null;
      admins().forEach(function(a){ notify(a.id,'rating','تقييم جديد ('+stars+'/5)', (tech?tech.name:'الفني')+' — '+target.type,{tab:'jobs', sheet:{type:'job', id:target.id}}); });
    }
    persistOrWarn(); closeSheet(); render();
    toast('شكراً على تقييمك','ok');
  },
  'thread-send': function(f){
    var v = formValues(f);
    var text = (v.text||'').trim();
    if(!text){ toast('اكتب رسالة الأول','err'); return; }
    var t = threadById(ui.threadId);
    if(!t){ toast('المحادثة مش موجودة','err'); return; }
    var u = me();
    t.messages.push({id:uid('m'), from:u.id, text:text, at:Date.now(), readBy:{}});
    t.users.forEach(function(id){
      if(id!==u.id) notify(id,'chat','رسالة جديدة', u.name+': '+text, {tab:'messages', thread:t.id});
    });
    persistOrWarn();
    ui.scrollBottom = true;
    render();
  },
  'shop-save': function(f){
    var v = formValues(f);
    var errors = {};
    if(vText(v.shopName,2,40,'اسم المتجر')) errors.shopName = vText(v.shopName,2,40,'اسم المتجر');
    if(v.phone && vPhone(v.phone)) errors.phone = vPhone(v.phone);
    var tax = Number(v.taxRate||0);
    if(isNaN(tax) || tax<0 || tax>50) errors.taxRate = 'الضريبة لازم تكون بين 0 و50';
    if(Object.keys(errors).length){ showFieldErrors(f, errors); return; }
    state.settings.shopName = v.shopName.trim();
    state.settings.phone = (v.phone||'').replace(/[\s-]/g,'');
    state.settings.address = (v.address||'').trim();
    state.settings.hours = (v.hours||'').trim();
    state.settings.currency = (v.currency||'ج.م').trim();
    state.settings.taxRate = tax;
    state.settings.invoiceNote = (v.invoiceNote||'').trim();
    persistOrWarn(); closeSheet(); render();
    toast('تم حفظ إعدادات المتجر','ok');
  },
  'import-backup': function(f){
    var v = formValues(f);
    var file = f.elements.file && f.elements.file.files ? f.elements.file.files[0] : null;
    var finish = function(text){
      var parsed = null;
      try{ parsed = JSON.parse(text); }catch(e){}
      if(!parsed || !isValidState(parsed)){ showFieldErrors(f, {text:'الملف مش نسخة صالحة من التطبيق'}); return; }
      confirmSheet({title:'استيراد البيانات', body:'هيتم استبدال كل البيانات الحالية بالنسخة دي ('+nfmt(parsed.orders.length)+' طلب و'+nfmt(parsed.users.length)+' مستخدم).', yes:'استيراد', run:function(){
        var before = JSON.stringify(state);
        state = normalize(parsed);
        rawSet(BACKUP_KEY, before);
        persistOrWarn();
        ui.tab='home'; ui.threadId=null; ui.sheet=null;
        render({animate:true});
        toast('تم استيراد البيانات','ok');
      }});
    };
    if(file){
      var reader = new FileReader();
      reader.onload = function(){ finish(String(reader.result||'')); };
      reader.onerror = function(){ showFieldErrors(f, {file:'مش قادر أقرأ الملف'}); };
      reader.readAsText(file);
      return;
    }
    if(v.text && v.text.trim()){ finish(v.text.trim()); return; }
    showFieldErrors(f, {file:'اختار ملف أو الصق نص النسخة'});
  }
};

/* ---------- change / input ---------- */
function onChange(e){
  var el = e.target;
  if(!el || !el.dataset || !el.dataset.change) return;
  var kind = el.dataset.change, id = el.dataset.id, val = el.value;
  if(kind==='assign-tech'){
    var o = orderById(id); if(!o) return;
    o.techId = val || null; o.updatedAt = Date.now();
    if(val){
      var t = userById(val);
      if(t) notify(t.id,'order','طلب مسند لك رقم '+o.code,'الطلب '+plainMoney(o.total)+' — '+o.address,{tab:'orders', sheet:{type:'order', id:o.id}});
    }
    persistOrWarn(); render(); toast(val?'تم تعيين الفني':'اتشال الفني','ok');
  }
  if(kind==='assign-job-tech'){
    var j = jobById(id); if(!j) return;
    j.techId = val || null;
    if(val && j.status==='new') j.status='accepted';
    if(val){
      var t2 = userById(val);
      if(t2) notify(t2.id,'job','مهمة مسندة لك رقم '+j.code, j.type+' — '+fmtDateStr(j.date)+' '+j.slot,{tab:'jobs', sheet:{type:'job', id:j.id}});
    }
    persistOrWarn(); render(); toast(val?'تم تعيين الفني':'اتشال الفني','ok');
  }
}
function onInput(e){
  var el = e.target;
  if(!el || !el.dataset || !el.dataset.search) return;
  var ns = el.dataset.search, val = el.value;
  var pos = el.selectionStart;
  ui.search[ns] = val;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function(){
    var main = qs('#main');
    var scroll = main.scrollTop;
    main.innerHTML = screen(me());
    main.scrollTop = scroll;
    var again = qs('[data-search="'+ns+'"]');
    if(again){
      again.focus({preventScroll:true});
      try{ again.setSelectionRange(pos,pos); }catch(err){}
    }
  }, 150);
}

/* ---------- clipboard / files ---------- */
function copyText(text){
  var done = function(){ toast('تم النسخ','ok'); };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(function(){ legacyCopy(text) ? done() : toast('مش قادر أنسخ على المتصفح ده','err'); });
    return;
  }
  legacyCopy(text) ? done() : toast('مش قادر أنسخ على المتصفح ده','err');
}
function legacyCopy(text){
  try{
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly','');
    ta.style.position='fixed';
    ta.style.top='-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }catch(e){ return false; }
}
function downloadFile(name, content, mime){
  try{
    var blob = new Blob([content], {type:mime||'application/json'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function(){ document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
    toast('تم تنزيل النسخة الاحتياطية','ok');
    return true;
  }catch(e){
    toast('التنزيل مش مسموح هنا — هنسخ البيانات كنص','err');
    return false;
  }
}

/* ---------- print ---------- */
function invoiceHTML(o){
  var c = userById(o.clientId), s = state.settings;
  var taxRate = Number(s.taxRate||0);
  var tax = Math.round(o.total*taxRate)/100;
  return '<div class="inv">'+
    '<div class="inv-head"><div><div class="inv-shop">'+esc(s.shopName)+'</div>'+
      '<div class="inv-meta">'+esc(s.address||'')+(s.phone?' · '+esc(s.phone):'')+'</div>'+
      '<div class="inv-meta">'+esc(s.hours||'')+'</div></div>'+
      '<div class="inv-num"><div>فاتورة</div><div class="inv-code">#'+esc(o.code)+'</div>'+
      '<div class="inv-meta">'+esc(new Date(o.createdAt).toLocaleDateString('ar-EG'))+'</div></div></div>'+
    '<div class="inv-row"><b>العميل:</b> '+esc(c?c.name:'—')+'</div>'+
    '<div class="inv-row"><b>التليفون:</b> '+esc(c?c.phone:'—')+'</div>'+
    '<div class="inv-row"><b>العنوان:</b> '+esc(o.address||'—')+'</div>'+
    '<table class="inv-table"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>'+
      o.items.map(function(it){
        return '<tr><td>'+esc(it.name)+'</td><td>'+esc(it.qty)+'</td><td>'+esc(it.price)+'</td><td>'+esc(it.qty*it.price)+'</td></tr>';
      }).join('')+'</tbody></table>'+
    '<div class="inv-total"><span>المجموع</span><span>'+esc(o.total-tax)+' '+esc(s.currency)+'</span></div>'+
    (tax?'<div class="inv-total"><span>ضريبة '+esc(taxRate)+'%</span><span>'+esc(tax)+' '+esc(s.currency)+'</span></div>':'')+
    '<div class="inv-total inv-grand"><span>الإجمالي</span><span>'+esc(o.total)+' '+esc(s.currency)+'</span></div>'+
    (s.invoiceNote?'<p class="inv-note">'+esc(s.invoiceNote)+'</p>':'')+
  '</div>';
}
function printInvoice(o){
  if(!o){ toast('الطلب مش موجود','err'); return; }
  var area = qs('#print-area');
  area.innerHTML = invoiceHTML(o);
  document.body.classList.add('printing');
  setTimeout(function(){ try{ window.print(); }catch(e){ toast('الطباعة مش متاحة هنا','err'); } }, 80);
}
function printQR(id){
  var kind = id==='shop' ? 'shop' : (jobById(id) ? 'job' : 'order');
  var obj = kind==='shop' ? null : (kind==='job' ? jobById(id) : orderById(id));
  var title = kind==='shop' ? state.settings.shopName : (kind==='job' ? 'زيارة رقم '+obj.code : 'طلب رقم '+obj.code);
  var area = qs('#print-area');
  area.innerHTML = '<div class="qr-print"><div class="qr-title">'+esc(title)+'</div>'+
    qrSVG(qrPayload(kind, obj), 320)+
    '<div class="qr-foot">'+esc(state.settings.shopName)+' · '+esc(state.settings.phone||'')+'</div></div>';
  document.body.classList.add('printing');
  setTimeout(function(){ try{ window.print(); }catch(e){} }, 80);
}
function printReport(){
  var days = ui.reportDays||30;
  var from = daysBack(days);
  var orders = ordersInRange(from, Date.now()+86400e3);
  var rev = revenueOf(orders);
  var top = topProducts(6);
  var s = state.settings;
  var rows = top.map(function(p){
    return '<tr><td>'+esc(p.name)+'</td><td>'+esc(p.qty)+'</td><td>'+esc(p.revenue)+'</td></tr>';
  }).join('');
  var area = qs('#print-area');
  area.innerHTML = '<div class="inv">'+
    '<div class="inv-head"><div><div class="inv-shop">'+esc(s.shopName)+'</div>'+
      '<div class="inv-meta">تقرير أداء — آخر '+esc(days)+' يوم</div></div>'+
      '<div class="inv-num"><div class="inv-meta">'+esc(new Date().toLocaleDateString('ar-EG'))+'</div></div></div>'+
    '<div class="inv-total"><span>إجمالي الإيراد</span><span>'+esc(rev)+' '+esc(s.currency)+'</span></div>'+
    '<div class="inv-total"><span>عدد الطلبات</span><span>'+esc(orders.length)+'</span></div>'+
    '<div class="inv-total"><span>متوسط الطلب</span><span>'+esc(orders.length?Math.round(rev/orders.length):0)+' '+esc(s.currency)+'</span></div>'+
    '<table class="inv-table"><thead><tr><th>المنتج</th><th>الكمية</th><th>الإيراد</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<p class="inv-note">تقرير من تطبيق '+esc(s.shopName)+' — بيانات محلية تجريبية.</p>'+
  '</div>';
  document.body.classList.add('printing');
  setTimeout(function(){ try{ window.print(); }catch(e){} }, 80);
}
function shareReport(){
  var days = ui.reportDays||30;
  var from = daysBack(days);
  var orders = ordersInRange(from, Date.now()+86400e3);
  var rev = revenueOf(orders);
  var text = state.settings.shopName+' — آخر '+days+' يوم\n'+
    'عدد الطلبات: '+orders.length+'\n'+
    'إجمالي الإيراد: '+plainMoney(rev)+'\n'+
    'متوسط الطلب: '+plainMoney(orders.length?Math.round(rev/orders.length):0);
  if(navigator.share){
    navigator.share({title:'تقرير '+state.settings.shopName, text:text}).catch(function(){ copyText(text); });
  } else copyText(text);
}

/* ---------- PWA ---------- */
function isStandalone(){
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone===true;
}
function canInstall(){
  return !!deferredPrompt || (navigator.userAgent.indexOf('Safari')>-1 && !isStandalone());
}
function doInstall(){
  if(!deferredPrompt){ toast('التثبيت من قائمة المتصفح: "إضافة إلى الشاشة الرئيسية"'); return; }
  deferredPrompt.prompt();
  deferredPrompt.userChoice.then(function(choice){
    if(choice && choice.outcome==='accepted') toast('تم تثبيت التطبيق','ok');
    deferredPrompt = null;
    render();
  });
}
function registerSW(){
  if(!('serviceWorker' in navigator)) return;
  if(!(location.protocol==='https:' || location.protocol==='http:')) return;
  navigator.serviceWorker.register('sw.js').catch(function(){ /* offline caching simply stays off */ });
}

/* ---------- skeleton ---------- */
function renderSkeleton(){
  var main = qs('#main');
  main.innerHTML = '<div class="sk sk-card" style="height:120px"></div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">'+
      '<div class="sk" style="height:78px"></div><div class="sk" style="height:78px"></div>'+
      '<div class="sk" style="height:78px"></div><div class="sk" style="height:78px"></div>'+
    '</div>'+
    '<div class="sk sk-card" style="height:150px"></div>'+
    '<div class="sk sk-card" style="height:90px"></div>';
}

/* ---------- events ---------- */
function onClick(e){
  var bg = e.target.closest ? e.target.closest('.sheet-wrap') : null;
  if(bg && e.target===bg){ closeSheet(); return; }
  var el = e.target.closest ? e.target.closest('[data-act]') : null;
  if(!el) return;
  var act = el.dataset.act;
  if(act==='assign-tech' || act==='assign-job-tech') return;
  var fn = actions[act];
  if(!fn) return;
  e.preventDefault();
  try{ fn(el,e); }
  catch(err){
    toast('حصل خطأ غير متوقع','err');
    if(window.console && console.error) console.error(err);
  }
}
function onSubmit(e){
  var f = e.target.closest ? e.target.closest('form[data-form]') : null;
  if(!f) return;
  e.preventDefault();
  var fn = forms[f.dataset.form];
  if(!fn) return;
  try{ fn(f); }
  catch(err){
    toast('حصل خطأ غير متوقع','err');
    if(window.console && console.error) console.error(err);
  }
}
function onKeydown(e){
  if(e.key==='Escape'){
    if(ui.sheet){ closeSheet(); return; }
    if(ui.threadId){ ui.threadId=null; render({animate:true}); }
    return;
  }
  if(e.key==='Tab' && ui.sheet){
    var sheet = qs('.sheet');
    if(!sheet) return;
    var f = qsa('button,[href],input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])', sheet)
      .filter(function(el){ return el.offsetParent!==null && !el.disabled; });
    if(!f.length) return;
    var first = f[0], last = f[f.length-1];
    if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
  }
}
function onHash(){
  var h = location.hash || '';
  var m;
  if((m = h.match(/^#\/order\/(\d+)/))){
    var code = Number(m[1]);
    var o = state.orders.filter(function(x){ return x.code===code; })[0];
    if(o){ ui.tab='orders'; openSheet({type:'order', id:o.id}); }
    return;
  }
  if((m = h.match(/^#\/job\/(\d+)/))){
    var jc = Number(m[1]);
    var j = state.jobs.filter(function(x){ return x.code===jc; })[0];
    if(j){ ui.tab='jobs'; openSheet({type:'job', id:j.id}); }
    return;
  }
  if(h==='#/shop'){ ui.tab='store'; render({animate:true}); }
}

/* ---------- boot ---------- */
function boot(){
  var res = loadState();
  document.addEventListener('click', onClick);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferredPrompt = e; });
  window.addEventListener('online', function(){ toast('رجع الإنترنت','ok'); });
  window.addEventListener('offline', function(){ toast('مفيش إنترنت — التطبيق شغال عادي'); });
  window.addEventListener('afterprint', function(){
    document.body.classList.remove('printing');
    var area = qs('#print-area');
    if(area) area.innerHTML = '';
  });

  renderSkeleton();
  setTimeout(function(){
    if (me().role === 'client' && ui.tab === 'home') ui.tab = 'store';
    render({animate:true});
    onHash();
    if(res.recovered) toast('البيانات المحفوظة كانت تالفة، فبدأنا ببيانات تجريبية','err');
    if(!storage.ok) toast('التخزين مقفول — التعديلات مؤقتة','err');
  }, 260);
  registerSW();

  /* expose a tiny debug hook for the automated checks */
  window.__aqua = {
    state: function(){ return state; },
    ui: function(){ return ui; },
    storage: function(){ return storage; },
    reset: function(){ state = normalize(seedData()); saveState(); render(); }
  };
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
