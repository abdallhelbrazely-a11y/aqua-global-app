/* ==========================================================================
   Aqua Global — state, persistence, selectors, derived metrics
   Storage is defensive: localStorage → sessionStorage → memory, and a failed
   or corrupt write never destroys what the user already had.
   ========================================================================== */

var KEY = 'aqua-global-v2';
var BACKUP_KEY = 'aqua-global-v2-backup';
var state = null;
var storage = {mode:'memory', ok:false, error:''};

/* ---------- safe storage ---------- */
function probeStore(){
  var tests = [
    {name:'local', get:function(){return window.localStorage;}},
    {name:'session', get:function(){return window.sessionStorage;}}
  ];
  for (var i=0;i<tests.length;i++){
    try{
      var s = tests[i].get();
      var k = '__aq_probe__';
      s.setItem(k,'1');
      s.removeItem(k);
      storage.mode = tests[i].name;
      storage.ok = true;
      storage.error = '';
      return storage;
    }catch(e){ /* try next */ }
  }
  storage.mode = 'memory';
  storage.ok = false;
  storage.error = 'المتصفح مانع التخزين، فالتعديلات هتفضل في الذاكرة لحد ما تقفل الصفحة.';
  return storage;
}
function rawGet(k){
  try{
    if(storage.mode==='local') return window.localStorage.getItem(k);
    if(storage.mode==='session') return window.sessionStorage.getItem(k);
  }catch(e){}
  return memoryStore[k] === undefined ? null : memoryStore[k];
}
function rawSet(k,v){
  memoryStore[k] = v;
  try{
    if(storage.mode==='local'){ window.localStorage.setItem(k,v); return {ok:true}; }
    if(storage.mode==='session'){ window.sessionStorage.setItem(k,v); return {ok:true, downgraded:true}; }
  }catch(e){
    var quota = e && (e.name==='QuotaExceededError' || e.code===22 || e.code===1014);
    storage.ok = false;
    storage.error = quota
      ? 'مساحة التخزين اتملّت. امسح بيانات قديمة أو صدّر نسخة احتياطية.'
      : 'المتصفح رفض الحفظ ('+(e && e.name ? e.name : 'خطأ')+'). التعديلات في الذاكرة بس.';
    return {ok:false, quota:!!quota};
  }
  return {ok:false};
}
var memoryStore = {};

/* ---------- schema check ---------- */
function isValidState(s){
  if(!s || typeof s!=='object') return false;
  if(s.version !== DB_VERSION) return false;
  var arrs = ['users','products','orders','jobs','threads','notifications'];
  for (var i=0;i<arrs.length;i++) if(!Array.isArray(s[arrs[i]])) return false;
  if(!s.settings || !s.session || !s.users.length) return false;
  var hasAdmin = false;
  for (var j=0;j<s.users.length;j++){
    var u = s.users[j];
    if(!u || !u.id || !u.name || !u.role) return false;
    if(u.role==='admin') hasAdmin = true;
  }
  return hasAdmin;
}

/* ---------- load / save ---------- */
function loadState(){
  probeStore();
  var raw = rawGet(KEY);
  if(raw){
    var parsed = null;
    try{ parsed = JSON.parse(raw); }catch(e){ parsed = null; }
    if(isValidState(parsed)){
      state = normalize(parsed);
      return {fresh:false, recovered:false};
    }
    /* keep the unreadable payload so nothing is silently lost */
    rawSet(BACKUP_KEY, raw);
    state = normalize(seedData());
    saveState();
    return {fresh:true, recovered:true};
  }
  state = normalize(seedData());
  saveState();
  return {fresh:true, recovered:false};
}
function normalize(s){
  s.carts = s.carts || {};
  s.settings = Object.assign({
    theme:'dark', notify:false, banner:true, installHidden:false,
    shopName:'أكوا جلوبال', phone:'', address:'', hours:'', currency:'ج.م',
    taxRate:0, invoiceNote:''
  }, s.settings || {});
  s.counters = s.counters || {order:1000, job:300};
  s.notifications = (s.notifications||[]).filter(function(n){ return n && n.id && n.userId; });
  s.orders.forEach(function(o){
    o.history = Array.isArray(o.history) && o.history.length ? o.history : [{status:o.status, at:o.createdAt, by:null}];
    o.items = Array.isArray(o.items) ? o.items : [];
  });
  s.jobs.forEach(function(j){ if(j.rating===undefined) j.rating = null; });
  if(!s.users.some(function(u){ return u.id === (s.session||{}).userId; })){
    s.session = {userId: (s.users.filter(function(u){return u.role==='admin'&&u.active;})[0]||s.users[0]).id};
  }
  return s;
}
function saveState(){
  if(!state) return {ok:false};
  var payload;
  try{ payload = JSON.stringify(state); }
  catch(e){ return {ok:false}; }
  var res = rawSet(KEY, payload);
  if(!res.ok && storage.mode!=='memory'){
    /* one retry in session storage so a quota-full local store still keeps the session alive */
    try{ window.sessionStorage.setItem(KEY, payload); storage.mode='session'; res={ok:true,downgraded:true}; }catch(e){}
  }
  return res;
}
function persistOrWarn(){
  var res = saveState();
  if(!res.ok) toast('مش قادر أحفظ على الجهاز: '+(storage.error||'خطأ غير معروف'),'err');
  return res;
}

/* ---------- lookups ---------- */
function userById(id){ for(var i=0;i<state.users.length;i++) if(state.users[i].id===id) return state.users[i]; return null; }
function prodById(id){ for(var i=0;i<state.products.length;i++) if(state.products[i].id===id) return state.products[i]; return null; }
function orderById(id){ for(var i=0;i<state.orders.length;i++) if(state.orders[i].id===id) return state.orders[i]; return null; }
function jobById(id){ for(var i=0;i<state.jobs.length;i++) if(state.jobs[i].id===id) return state.jobs[i]; return null; }
function threadById(id){ for(var i=0;i<state.threads.length;i++) if(state.threads[i].id===id) return state.threads[i]; return null; }
function notifById(id){ for(var i=0;i<state.notifications.length;i++) if(state.notifications[i].id===id) return state.notifications[i]; return null; }

function me(){
  var u = state.session ? userById(state.session.userId) : null;
  if(u) return u;
  var admin = state.users.filter(function(x){ return x.role==='admin' && x.active; })[0];
  u = admin || state.users[0];
  if(u) state.session = {userId: u.id};
  return u;
}
function admins(){ return state.users.filter(function(u){ return u.role==='admin' && u.active; }); }
function technicians(){ return state.users.filter(function(u){ return u.role==='technician' && u.active; }); }
function activeUsers(){ return state.users.filter(function(u){ return u.active; }); }

/* ---------- scoped lists ---------- */
function visibleOrders(){
  var u = me(), list = state.orders.slice();
  if(u.role==='client') list = list.filter(function(o){ return o.clientId===u.id; });
  if(u.role==='technician') list = list.filter(function(o){ return o.techId===u.id || !o.techId; });
  return list.sort(function(a,b){ return b.createdAt-a.createdAt; });
}
function visibleJobs(){
  var u = me(), list = state.jobs.slice();
  if(u.role==='client') list = list.filter(function(j){ return j.clientId===u.id; });
  if(u.role==='technician') list = list.filter(function(j){ return j.techId===u.id || !j.techId; });
  return list.sort(function(a,b){ return (b.createdAt||0)-(a.createdAt||0); });
}
function myOrders(){ var u=me(); return state.orders.filter(function(o){ return o.clientId===u.id; }).sort(function(a,b){return b.createdAt-a.createdAt;}); }
function myThreads(){
  var u = me();
  return state.threads.filter(function(t){ return t.users.indexOf(u.id)>-1; })
    .sort(function(a,b){ return lastMsgAt(b)-lastMsgAt(a); });
}
function lastMsgAt(t){ var m=t.messages[t.messages.length-1]; return m?m.at:0; }
function unreadThread(t, uid){
  uid = uid || me().id;
  var n = 0;
  for (var i=0;i<t.messages.length;i++){
    var m = t.messages[i];
    if(m.from!==uid && !(m.readBy && m.readBy[uid])) n++;
  }
  return n;
}
function unreadMessages(){ return myThreads().reduce(function(n,t){ return n+unreadThread(t); },0); }
function unreadNotifs(){
  var u = me();
  return state.notifications.filter(function(n){ return n.userId===u.id && !n.read; }).length;
}
function otherOf(t){
  var u = me();
  for (var i=0;i<t.users.length;i++) if(t.users[i]!==u.id) return userById(t.users[i]) || {id:t.users[i], name:'مستخدم محذوف', role:'client', phone:''};
  return u;
}
function myCart(){ var u=me(); if(!state.carts[u.id]) state.carts[u.id]=[]; return state.carts[u.id]; }
function cartCount(){ return myCart().reduce(function(n,l){ return n+l.qty; },0); }
function cartTotal(){
  return myCart().reduce(function(sum,l){
    var p = prodById(l.pid);
    return sum + (p ? p.price*l.qty : 0);
  },0);
}
function nextCode(kind){
  state.counters[kind] = (state.counters[kind]||0) + 1;
  return state.counters[kind];
}
function ensureThread(a,b){
  var t = null;
  state.threads.forEach(function(x){ if(x.users.length===2 && x.users.indexOf(a)>-1 && x.users.indexOf(b)>-1) t=x; });
  if(!t){ t = {id:uid('t'), users:[a,b], messages:[]}; state.threads.push(t); }
  return t;
}

/* ---------- notifications ---------- */
function notify(userId, kind, title, body, go){
  state.notifications.unshift({id:uid('n'), userId:userId, kind:kind||'info', title:title, body:body, at:Date.now(), read:false, go:go||null});
  if(state.notifications.length>150) state.notifications.length = 150;
  var u = userById(userId), cur = me();
  if(u && cur && u.id===cur.id){
    toast(title,'ok');
    pushBrowserNotification(title, body);
  }
}
function pushBrowserNotification(title, body){
  if(!state.settings.notify) return;
  if(typeof Notification==='undefined' || Notification.permission!=='granted') return;
  try{
    var n = new Notification(title, {body:body, icon:'icons/icon-192.png', badge:'icons/icon-192.png', lang:'ar', dir:'rtl', tag:'aqua-'+Date.now()});
    n.onclick = function(){ try{ window.focus(); }catch(e){} n.close(); };
  }catch(e){ /* file:// and some browsers refuse; in-page toasts still work */ }
}

/* ---------- derived metrics (used by dashboard + report) ---------- */
function startOfDay(ts){ var d=new Date(ts); d.setHours(0,0,0,0); return d.getTime(); }
function daysBack(n){ return startOfDay(Date.now()) - (n-1)*86400e3; }

function ordersInRange(from, to){
  return state.orders.filter(function(o){ return o.createdAt>=from && o.createdAt<=to; });
}
function revenueOf(list){
  return list.filter(function(o){ return o.status!=='cancelled'; }).reduce(function(s,o){ return s+o.total; },0);
}
function seriesOrdersPerDay(days){
  var from = daysBack(days), out = [];
  for (var i=0;i<days;i++){
    var d0 = from + i*86400e3, d1 = d0 + 86400e3;
    var list = state.orders.filter(function(o){ return o.createdAt>=d0 && o.createdAt<d1; });
    out.push({t:d0, orders:list.length, revenue:revenueOf(list)});
  }
  return out;
}
function seriesRevenuePerDay(days){
  var from = daysBack(days), out = [];
  for (var i=0;i<days;i++){
    var d0 = from + i*86400e3, d1 = d0 + 86400e3;
    out.push({t:d0, value: revenueOf(state.orders.filter(function(o){ return o.createdAt>=d0 && o.createdAt<d1; }))});
  }
  return out;
}
function jobsByStatus(){
  var out = {new:0, accepted:0, inprogress:0, done:0, cancelled:0};
  state.jobs.forEach(function(j){ if(out[j.status]!==undefined) out[j.status]++; });
  return out;
}
function topProducts(limit){
  var map = {};
  state.orders.forEach(function(o){
    if(o.status==='cancelled') return;
    o.items.forEach(function(it){
      if(!map[it.pid]) map[it.pid] = {pid:it.pid, name:it.name, qty:0, revenue:0};
      map[it.pid].qty += it.qty;
      map[it.pid].revenue += it.qty*it.price;
    });
  });
  return Object.keys(map).map(function(k){ return map[k]; })
    .sort(function(a,b){ return b.revenue-a.revenue; }).slice(0, limit||5);
}
function topClients(limit){
  var map = {};
  state.orders.forEach(function(o){
    if(o.status==='cancelled') return;
    if(!map[o.clientId]) map[o.clientId] = {id:o.clientId, orders:0, total:0};
    map[o.clientId].orders++;
    map[o.clientId].total += o.total;
  });
  return Object.keys(map).map(function(k){ return map[k]; })
    .sort(function(a,b){ return b.total-a.total; }).slice(0, limit||5);
}
function avgRating(){
  var vals = state.jobs.filter(function(j){ return j.rating; }).map(function(j){ return j.rating; });
  if(!vals.length) return 0;
  return vals.reduce(function(a,b){ return a+b; },0)/vals.length;
}
function clientStats(userId){
  var orders = state.orders.filter(function(o){ return o.clientId===userId; });
  var jobs = state.jobs.filter(function(j){ return j.clientId===userId; });
  return {
    orders: orders.length,
    spent: revenueOf(orders),
    openOrders: orders.filter(function(o){ return o.status!=='delivered' && o.status!=='cancelled'; }).length,
    jobs: jobs.length,
    openJobs: jobs.filter(function(j){ return j.status!=='done' && j.status!=='cancelled'; }).length
  };
}
function techStats(userId){
  var jobs = state.jobs.filter(function(j){ return j.techId===userId; });
  var orders = state.orders.filter(function(o){ return o.techId===userId; });
  var rated = jobs.filter(function(j){ return j.rating; });
  return {
    jobs: jobs.length,
    openJobs: jobs.filter(function(j){ return j.status!=='done' && j.status!=='cancelled'; }).length,
    orders: orders.length,
    rating: rated.length ? rated.reduce(function(a,j){ return a+j.rating; },0)/rated.length : 0
  };
}
function orderTimeline(o){
  var labels = {new:'تم إنشاء الطلب', confirmed:'تم تأكيد الطلب', ready:'جاهز للتسليم أو التركيب', delivered:'تم التسليم', cancelled:'تم إلغاء الطلب'};
  var list = (o.history && o.history.length ? o.history : [{status:o.status, at:o.createdAt}]).slice();
  if(o.status!=='cancelled'){
    ORDER_FLOW.forEach(function(st){
      if(!list.some(function(h){ return h.status===st; }) && ORDER_FLOW.indexOf(st) > ORDER_FLOW.indexOf(o.status)){
        list.push({status:st, at:null, pending:true});
      }
    });
  }
  return list.map(function(h){
    return {status:h.status, label:labels[h.status]||h.status, at:h.at, pending:!!h.pending, by:h.by};
  });
}

/* ---------- validation (single source of truth for every form) ---------- */
function vName(v){ v=(v||'').trim(); if(v.length<3) return 'الاسم لازم 3 حروف على الأقل'; if(v.length>40) return 'الاسم طويل أوي (40 حرف كحد أقصى)'; return ''; }
function vPhone(v){
  v = (v||'').replace(/[\s-]/g,'');
  if(!v) return 'اكتب رقم الموبايل';
  if(!/^01\d{9}$/.test(v)) return 'رقم الموبايل لازم 11 رقم ويبدأ بـ 01';
  return '';
}
function vPass(v){ if(!v) return 'اكتب كلمة مرور (4 حروف على الأقل)'; if(v.length<4) return 'كلمة المرور قصيرة أوي'; if(v.length>40) return 'كلمة المرور طويلة أوي'; return ''; }
function vPrice(v){ var n=Number(v); if(v===''||v===null||isNaN(n)) return 'اكتب سعر صحيح'; if(n<=0) return 'السعر لازم أكبر من صفر'; if(n>1000000) return 'السعر كبير أوي'; return ''; }
function vStock(v){ var n=Number(v); if(v===''||isNaN(n)) return 'اكتب رقم صحيح'; if(n<0) return 'المخزون مينفعش يكون بالسالب'; if(n>9999) return 'المخزون كبير أوي'; return ''; }
function vText(v,min,max,label){
  v=(v||'').trim();
  if(min && v.length<min) return label+' لازم '+min+' حروف على الأقل';
  if(max && v.length>max) return label+' طويل أوي ('+max+' حرف كحد أقصى)';
  return '';
}
function vAddress(v){ return vText(v,5,120,'العنوان'); }
