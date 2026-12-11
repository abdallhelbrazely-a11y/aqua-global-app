/* ==========================================================================
   Aqua Global — screens: dashboard, store, cart
   ========================================================================== */

/* ---------- shared bits ---------- */
function bannerHTML(){
  if(state.settings.banner===false) return '';
  return '<div class="banner"><span class="bi">'+icon('info',18)+'</span><div>'+
    '<b>نسخة تجريبية محلية.</b> كل البيانات (المستخدمين، الطلبات، الرسائل) محفوظة على الجهاز ده بس، مفيش سيرفر ولا حسابات حقيقية. '+
    '<button class="link" style="color:var(--brand);font-weight:800;font-size:12.5px;padding:4px 0" data-act="hide-banner">إخفاء</button>'+
  '</div></div>';
}
function storageBanner(){
  if(storage.ok) return '';
  return '<div class="banner bad"><span class="bi">'+icon('alert',18)+'</span><div>'+
    '<b>الحفظ مش شغال.</b> '+esc(storage.error||'المتصفح مانع التخزين.')+' كل التعديلات هتضيع لما تقفل الصفحة.'+
  '</div></div>';
}
function installBanner(){
  if(state.settings.installHidden || !canInstall() || isStandalone()) return '';
  return '<div class="banner"><span class="bi">'+icon('install',18)+'</span><div>'+
    '<b>ثبّت التطبيق على الشاشة.</b> يفتح من غير إنترنت وبيشتغل كأنه تطبيق عادي. '+
    '<button class="link" style="color:var(--brand);font-weight:800;font-size:12.5px;padding:4px 0" data-act="install">تثبيت</button> · '+
    '<button class="link" style="color:var(--muted);font-weight:800;font-size:12.5px;padding:4px 0" data-act="install-later">بعدين</button>'+
  '</div></div>';
}
function statCard(k, v, sub, delta){
  var d = '';
  if(delta!==undefined && delta!==null && isFinite(delta)){
    var up = delta>=0;
    d = '<div class="delta '+(up?'up':'down')+'"><span>'+(up?'▲':'▼')+' '+(up?'+':'')+nfmt(Math.abs(Math.round(delta)))+'%</span><span style="color:var(--muted);font-weight:600">عن الفترة السابقة</span></div>';
  }
  return '<div class="stat"><div class="k">'+k+'</div><div class="v">'+v+(sub?' <small>'+sub+'</small>':'')+'</div>'+d+'</div>';
}
function emptyBox(ic, title, text, action){
  return '<div class="empty"><div class="empty-art">'+icon(ic,30)+'</div><h4>'+esc(title)+'</h4><p>'+esc(text)+'</p>'+(action||'')+'</div>';
}
function statusPill(status, map){
  var m = (map||ORDER_STATUS)[status] || {label:status, tone:''};
  return '<span class="pill '+m.tone+'">'+esc(m.label)+'</span>';
}
function orderRow(o){
  var u = me(), c = userById(o.clientId);
  var title = u.role==='client' ? ('طلب رقم '+codeHTML(o.code)) : ((c?c.name:'عميل')+' · '+codeHTML(o.code));
  var tone = o.status==='delivered'?'ok':(o.status==='cancelled'?'bad':(o.status==='ready'?'warn':''));
  return '<button class="row" data-act="open-order" data-id="'+o.id+'">'+
    '<div class="thumb '+tone+'">'+icon('box',20)+'</div>'+
    '<div class="row-main"><div class="row-title">'+esc(title)+'</div>'+
      '<div class="row-sub">'+fmtDay(o.createdAt)+' · '+nfmt(o.items.length)+' صنف · '+money(o.total)+'</div></div>'+
    '<div class="row-end">'+statusPill(o.status)+'<span class="chev">'+icon('chev',16)+'</span></div>'+
  '</button>';
}
function jobRow(j){
  var u = me(), c = userById(j.clientId);
  var title = u.role==='client' ? ('زيارة رقم '+codeHTML(j.code)) : ((c?c.name:'عميل')+' · '+codeHTML(j.code));
  var tone = j.status==='done'?'ok':(j.status==='cancelled'?'bad':(j.status==='new'?'':'warn'));
  return '<button class="row" data-act="open-job" data-id="'+j.id+'">'+
    '<div class="thumb '+tone+'">'+icon('wrench',20)+'</div>'+
    '<div class="row-main"><div class="row-title">'+esc(j.type)+'</div>'+
      '<div class="row-sub">'+esc(title)+' · '+fmtDateStr(j.date)+' '+esc(j.slot||'')+'</div></div>'+
    '<div class="row-end">'+statusPill(j.status, JOB_STATUS)+'<span class="chev">'+icon('chev',16)+'</span></div>'+
  '</button>';
}

/* ---------- dashboard ---------- */
function homeScreen(u){
  if(u.role==='admin') return dashAdmin(u);
  if(u.role==='technician') return dashTech(u);
  return dashClient(u);
}

function periodCompare(days){
  var now = Date.now();
  var cur = state.orders.filter(function(o){ return o.createdAt >= now - days*86400e3; });
  var prev = state.orders.filter(function(o){ return o.createdAt >= now - 2*days*86400e3 && o.createdAt < now - days*86400e3; });
  var curRev = revenueOf(cur), prevRev = revenueOf(prev);
  return {
    orders: cur.length, prevOrders: prev.length, revenue: curRev, prevRevenue: prevRev,
    deltaOrders: prev.length ? ((cur.length-prev.length)/prev.length)*100 : (cur.length?100:0),
    deltaRevenue: prevRev ? ((curRev-prevRev)/prevRev)*100 : (curRev?100:0)
  };
}

function dashAdmin(u){
  var pc7 = periodCompare(7);
  var openJobs = state.jobs.filter(function(j){ return j.status!=='done' && j.status!=='cancelled'; });
  var today = startOfDay(Date.now());
  var todayOrders = state.orders.filter(function(o){ return o.createdAt>=today; });
  var avg = avgRating();
  var s14 = seriesOrdersPerDay(14);
  var rev7 = seriesRevenuePerDay(7);
  var jb = jobsByStatus();
  var top = topProducts(3);
  var maxTop = top.length ? top[0].revenue : 1;

  var h = bannerHTML() + storageBanner();
  h += '<div class="hero"><h2>أهلاً '+esc(u.name.split(' ')[0])+'</h2>'+
    '<p>ملخص شغل '+esc(state.settings.shopName)+' النهاردة: '+nfmt(todayOrders.length)+' طلب جديد و'+nfmt(openJobs.length)+' مهمة مفتوحة.</p>'+
    '<div class="hero-actions">'+
      '<button class="btn on-grad" data-act="tab" data-tab="report">التقرير</button>'+
      '<button class="btn on-grad" data-act="tab" data-tab="orders">الطلبات</button>'+
    '</div></div>';

  h += '<div class="stats" style="margin-top:12px">'+
    statCard('طلبات النهاردة', nfmt(todayOrders.length))+
    statCard('إيراد 7 أيام', money(pc7.revenue), '', pc7.deltaRevenue)+
    statCard('مهام مفتوحة', nfmt(openJobs.length))+
    statCard('تقييم العملاء', avg? nfmt(avg.toFixed(1)) : '—', avg?'من 5':'لسه مفيش', null)+
  '</div>';

  h += '<div class="sec-title">الطلبات آخر 14 يوم <button class="link" data-act="tab" data-tab="report">تفاصيل</button></div>';
  h += '<div class="chart-card">'+
    '<div class="chart-head"><div><div class="chart-title">حركة الطلبات</div><div class="chart-sub">عدد الطلبات اليومية</div></div>'+
      '<div style="text-align:end"><div class="chart-big">'+nfmt(s14.reduce(function(a,d){return a+d.orders;},0))+'</div>'+
      '<div class="chart-sub">إجمالي 14 يوم</div></div></div>'+
    chartArea(s14.map(function(d){ return {t:d.t, value:d.orders}; }), {aria:'عدد الطلبات آخر 14 يوم'})+
  '</div>';

  h += '<div class="chart-card" style="margin-top:12px">'+
    '<div class="chart-head"><div><div class="chart-title">الإيراد آخر 7 أيام</div><div class="chart-sub">'+esc(state.settings.currency)+' · بدون الطلبات الملغية</div></div>'+
      '<div style="text-align:end"><div class="chart-big">'+money(pc7.revenue)+'</div></div></div>'+
    chartBars(rev7, {aria:'الإيراد اليومي آخر 7 أيام'})+
  '</div>';

  var parts = [
    {label:JOB_STATUS.new.label, value:jb.new, color:'var(--brand)'},
    {label:JOB_STATUS.accepted.label, value:jb.accepted, color:'var(--violet)'},
    {label:JOB_STATUS.inprogress.label, value:jb.inprogress, color:'var(--warn)'},
    {label:JOB_STATUS.done.label, value:jb.done, color:'var(--ok)'}
  ];
  h += '<div class="chart-card" style="margin-top:12px">'+
    '<div class="chart-head"><div class="chart-title">توزيع مهام الصيانة</div><div class="chart-sub">'+nfmt(state.jobs.length)+' مهمة</div></div>'+
    chartStack(parts, {aria:'توزيع مهام الصيانة'})+
    '<div class="chart-legend">'+parts.map(function(p){
      return '<span><i class="dot" style="background:'+p.color+'"></i>'+esc(p.label)+' '+nfmt(p.value)+'</span>';
    }).join('')+'</div>'+
  '</div>';

  h += '<div class="sec-title">الأكثر مبيعاً</div>';
  if(!top.length){
    h += emptyBox('chart','مفيش مبيعات','أول ما تيجي طلبات هتشوف المنتجات الأعلى هنا.');
  } else {
    h += '<div class="card">'+top.map(function(p,i){
      return '<div class="rep-row"><div style="flex:1;min-width:0"><div style="font-weight:700;font-size:13.5px">'+esc(p.name)+'</div>'+
        '<div class="rep-bar"><i style="width:'+Math.round(p.revenue/maxTop*100)+'%"></i></div></div>'+
        '<div style="text-align:end;flex:0 0 auto"><div style="font-weight:800">'+money(p.revenue)+'</div>'+
        '<div style="font-size:11.5px;color:var(--muted)">'+nfmt(p.qty)+' قطعة</div></div></div>';
    }).join('')+'</div>';
  }

  h += '<div class="sec-title">آخر الطلبات <button class="link" data-act="tab" data-tab="orders">الكل</button></div>';
  var recent = state.orders.slice().sort(function(a,b){ return b.createdAt-a.createdAt; }).slice(0,3);
  h += recent.length ? '<div class="list">'+recent.map(orderRow).join('')+'</div>' : emptyBox('box','مفيش طلبات','أول طلب هيظهر هنا.');
  return h;
}

function dashTech(u){
  var st = techStats(u.id);
  var avail = state.jobs.filter(function(j){ return !j.techId && j.status==='new'; });
  var mine = state.jobs.filter(function(j){ return j.techId===u.id && j.status!=='done' && j.status!=='cancelled'; });
  var h = bannerHTML();
  h += '<div class="hero" style="background:linear-gradient(140deg,#0f9d6b,#1f7bff 75%)">'+
    '<h2>يا '+esc(u.name.split(' ')[0])+'، عندك '+nfmt(mine.length)+' مهمة</h2>'+
    '<p>اقبل المهام الجديدة، ابدأ التنفيذ، واقفل المهمة بتقرير — والتقييم بيتسجل على حسابك.</p>'+
    '<div class="hero-actions">'+
      '<button class="btn on-grad" data-act="tab" data-tab="jobs">مهامي</button>'+
      '<button class="btn on-grad" data-act="tab" data-tab="orders">طلبات مسندة</button>'+
    '</div></div>';
  h += '<div class="stats" style="margin-top:12px">'+
    statCard('مهامي المفتوحة', nfmt(mine.length))+
    statCard('مهام متاحة', nfmt(avail.length))+
    statCard('طلبات مسندة لي', nfmt(st.orders))+
    statCard('تقييمي', st.rating? nfmt(st.rating.toFixed(1)) : '—', st.rating?'من 5':'لسه', null)+
  '</div>';
  h += '<div class="sec-title">مهام متاحة للقبول</div>';
  h += avail.length ? '<div class="list">'+avail.slice(0,4).map(jobRow).join('')+'</div>'
    : emptyBox('check','مفيش مهام جديدة','كل المهام اتوزعت دلوقتي.');
  h += '<div class="sec-title">مهامي الحالية</div>';
  h += mine.length ? '<div class="list">'+mine.map(jobRow).join('')+'</div>'
    : emptyBox('wrench','مفيش مهام شغالة','اقبل مهمة من اللي فوق.');
  return h;
}

function dashClient(u){
  var st = clientStats(u.id);
  var last = myOrders()[0];
  var myJobs = state.jobs.filter(function(j){ return j.clientId===u.id && j.status!=='done' && j.status!=='cancelled'; });
  var rateable = state.jobs.filter(function(j){ return j.clientId===u.id && j.status==='done' && !j.rating; })[0];
  var h = bannerHTML() + storageBanner() + installBanner();
  h += '<div class="hero"><h2>أهلاً '+esc(u.name.split(' ')[0])+'</h2>'+
    '<p>اطلب فلتر أو شمعة من المتجر، أو احجز زيارة صيانة والفني يوصلك.</p>'+
    '<div class="hero-actions">'+
      '<button class="btn on-grad" data-act="tab" data-tab="store">تسوق</button>'+
      '<button class="btn on-grad" data-act="new-job">طلب صيانة</button>'+
    '</div></div>';
  h += '<div class="stats" style="margin-top:12px">'+
    statCard('طلبات نشطة', nfmt(st.openOrders))+
    statCard('صيانة مفتوحة', nfmt(st.openJobs))+
    statCard('إجمالي مشترياتك', money(st.spent))+
    statCard('رسائل غير مقروءة', nfmt(unreadMessages()))+
  '</div>';
  if(rateable){
    h += '<div class="card" style="margin-top:12px;border-color:var(--warn-soft)">'+
      '<div style="display:flex;gap:10px;align-items:center"><div class="thumb warn">'+icon('star',20)+'</div>'+
      '<div style="flex:1"><div style="font-weight:800;font-size:14px">قيّم زيارة '+esc(rateable.type)+'</div>'+
      '<div style="font-size:12.5px;color:var(--muted)">رأيك بيساعدنا نحسّن الخدمة</div></div></div>'+
      '<button class="btn soft block" style="margin-top:10px" data-act="rate-job" data-id="'+rateable.id+'">تقييم الزيارة</button></div>';
  }
  if(last){
    h += '<div class="sec-title">آخر طلب</div><div class="card">'+
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">'+
        '<div><div style="font-weight:800;font-size:15px">طلب رقم '+nfmt(last.code)+'</div>'+
        '<div style="font-size:12.5px;color:var(--muted)">'+fmtDay(last.createdAt)+'</div></div>'+
        statusPill(last.status)+'</div>'+
      '<div class="kv" style="margin-top:8px"><span class="k">'+nfmt(last.items.length)+' صنف</span><span class="v">'+money(last.total)+'</span></div>'+
      '<button class="btn soft block" style="margin-top:12px" data-act="open-order" data-id="'+last.id+'">تفاصيل الطلب</button></div>';
  }
  if(myJobs.length){
    h += '<div class="sec-title">زيارات الصيانة</div><div class="list">'+myJobs.map(jobRow).join('')+'</div>';
  }
  h += '<div class="sec-title">محتاج مساعدة؟</div>'+
    '<button class="row card" style="width:100%" data-act="chat-with-shop">'+
      '<div class="thumb ok">'+icon('chat',20)+'</div>'+
      '<div class="row-main"><div class="row-title">كلّم المتجر</div><div class="row-sub">ابعت رسالة لفريق '+esc(state.settings.shopName)+'</div></div>'+
      '<div class="row-end"><span class="chev">'+icon('chev',16)+'</span></div></button>';
  return h;
}

/* ---------- store ---------- */
function storeScreen(u){
  var cats = ['الكل'];
  state.products.forEach(function(p){ if(cats.indexOf(p.cat)<0) cats.push(p.cat); });
  var f = ui.filter.store || 'الكل';
  var q = (ui.search.store||'').trim();
  var list = state.products.filter(function(p){
    var okCat = f==='الكل' || p.cat===f;
    var okQ = !q || (p.name+' '+p.cat+' '+(p.sku||'')).toLowerCase().indexOf(q.toLowerCase())>-1;
    return okCat && okQ;
  });
  var h = '<div class="page-head"><div><h1 class="page-title">المتجر</h1>'+
    '<div class="page-sub">فلاتر، شمعات، كولرات وخدمات التركيب</div></div></div>';
  h += searchBar('store','ابحث باسم المنتج أو الكود');
  if(u.role==='admin'){
    h += '<button class="btn soft block" style="margin-bottom:12px" data-act="new-product">'+icon('plus',18)+' إضافة منتج جديد</button>';
  }
  h += '<div class="chips">'+cats.map(function(c){
    return '<button class="chip" aria-pressed="'+(c===f)+'" data-act="store-filter" data-cat="'+esc(c)+'">'+esc(c)+'</button>';
  }).join('')+'</div>';
  if(!list.length){
    return h + (q || f!=='الكل'
      ? emptyBox('search','مفيش نتايج','جرّب كلمة تانية أو شيل الفلتر.','<button class="btn soft sm" data-act="clear-store-filter">مسح الفلاتر</button>')
      : emptyBox('store','مفيش منتجات','ضيف منتج من الزرار اللي فوق.'));
  }
  h += '<div class="grid">'+list.map(function(p){
    var qty = 0;
    myCart().forEach(function(l){ if(l.pid===p.id) qty=l.qty; });
    var out = p.stock<=0;
    return '<div class="prod">'+
      '<button class="prod-tile" data-act="'+(u.role==='admin'?'edit-product':'product-info')+'" data-id="'+p.id+'" aria-label="'+esc(p.name)+'">'+icon(p.icon||'filter',30)+'</button>'+
      '<div class="prod-name">'+esc(p.name)+'</div>'+
      '<div class="prod-foot"><div><div class="prod-price">'+money(p.price)+'</div>'+
      '<div class="prod-stock'+(out?' out':'')+'">'+(out?'خلص من المخزن':'متاح '+nfmt(p.stock))+'</div></div>'+
      (out ? '<button class="add-btn" disabled aria-label="خلص">'+icon('x',17)+'</button>'
        : qty ? '<div class="qty"><button data-act="cart-dec" data-id="'+p.id+'" aria-label="تقليل">'+icon('minus',15)+'</button><span>'+nfmt(qty)+'</span><button data-act="cart-inc" data-id="'+p.id+'" aria-label="زيادة">'+icon('plus',15)+'</button></div>'
        : '<button class="add-btn" data-act="cart-add" data-id="'+p.id+'" aria-label="أضف '+esc(p.name)+' للسلة">'+icon('plus',18)+'</button>')+
      '</div></div>';
  }).join('')+'</div>';
  h += '<p class="hint" style="margin-top:14px">الأسعار بـ'+esc(state.settings.currency)+'، والبيانات تجريبية على الجهاز.</p>';
  return h;
}
function searchBar(ns, placeholder){
  return '<div class="search">'+icon('search',18)+
    '<input type="search" inputmode="search" value="'+esc(ui.search[ns]||'')+'" placeholder="'+esc(placeholder)+'" data-search="'+ns+'" aria-label="'+esc(placeholder)+'">'+
    (ui.search[ns]?'<button class="clear" data-act="clear-search" data-ns="'+ns+'" aria-label="مسح البحث">'+icon('x',16)+'</button>':'')+
  '</div>';
}

/* ---------- cart bar ---------- */
function cartBarHTML(u){
  var n = cartCount();
  if(!n) return '';
  return '<div class="cartbar" role="region" aria-label="السلة">'+
    '<div class="cb-main"><div class="cb-t">'+nfmt(n)+' '+plural(n,'صنف','صنفين','أصناف')+' في السلة</div>'+
    '<div class="cb-s">الإجمالي '+money(cartTotal())+'</div></div>'+
    '<button class="go" data-act="open-cart">عرض السلة</button></div>';
}

/* ---------- cart ---------- */
function cartSheet(){
  var lines = myCart(), u = me();
  if(!lines.length) return sheetShell('السلة', emptyBox('store','السلة فاضية','ضيف أصناف من المتجر الأول.','<button class="btn soft sm" data-act="close-sheet">رجوع للمتجر</button>'));
  var subtotal = cartTotal();
  var taxRate = Number(state.settings.taxRate||0);
  var tax = Math.round(subtotal*taxRate)/100;
  var total = subtotal + tax;
  var body = lines.map(function(l){
    var p = prodById(l.pid);
    if(!p) return '';
    return '<div class="row" style="padding:11px 0;min-height:auto">'+
      '<div class="thumb">'+icon(p.icon||'filter',20)+'</div>'+
      '<div class="row-main"><div class="row-title">'+esc(p.name)+'</div>'+
        '<div class="row-sub">'+money(p.price)+' للوحدة</div></div>'+
      '<div class="row-end"><div class="qty">'+
        '<button data-act="cart-dec" data-id="'+p.id+'" aria-label="تقليل">'+icon('minus',15)+'</button>'+
        '<span>'+nfmt(l.qty)+'</span>'+
        '<button data-act="cart-inc" data-id="'+p.id+'" aria-label="زيادة">'+icon('plus',15)+'</button></div>'+
        '<button class="icon-btn" style="width:34px;height:34px;color:var(--bad)" data-act="cart-del" data-id="'+p.id+'" aria-label="حذف '+esc(p.name)+'">'+icon('trash',17)+'</button>'+
      '</div></div>';
  }).join('');
  body += '<div class="kv" style="margin-top:6px"><span class="k">المجموع</span><span class="v">'+money(subtotal)+'</span></div>'+
    (tax? '<div class="kv"><span class="k">ضريبة '+nfmt(taxRate)+'%</span><span class="v">'+money(tax)+'</span></div>':'')+
    '<div class="total-row"><span>الإجمالي</span><span>'+money(total)+'</span></div>'+
    '<form data-form="checkout" novalidate style="margin-top:12px">'+
      '<div class="field"><label for="co-address">عنوان التوصيل</label>'+
        '<input class="input" id="co-address" name="address" value="'+esc(u.address||'')+'" placeholder="الشارع، المنطقة" autocomplete="street-address">'+
        '<p class="hint">العنوان اللي هيتوصل عليه الطلب.</p></div>'+
      '<div class="field"><label for="co-note">ملاحظات (اختياري)</label>'+
        '<textarea class="textarea" id="co-note" name="note" placeholder="مثال: التركيب بعد العصر" maxlength="200"></textarea></div>'+
      '<button class="btn block" type="submit">تأكيد الطلب · '+money(total)+'</button>'+
      '<p class="hint">الطلب بيتسجل على الجهاز بس، مفيش دفع أونلاين ولا سيرفر.</p>'+
    '</form>';
  return sheetShell('إتمام الطلب', body);
}
