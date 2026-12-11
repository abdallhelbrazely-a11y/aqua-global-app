/* ==========================================================================
   Aqua Global — demo data (v2)
   Same demo content as v1 plus history, ratings and a few older orders so the
   dashboard charts have something real to plot. Deterministic: no Math.random.
   ========================================================================== */

var DB_VERSION = 4;

function seedData(){
  var now = Date.now();
  var H = 3600e3, D = 86400e3;
  var day = function(n){ return now - n*D; };
  var iso = function(ts){ var d=new Date(ts); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); };

  var users = [
    {id:'u_owner',  name:'عبدالله مصطفى', phone:'01000000001', pass:'1234', role:'admin',      active:true, address:'المعادي، القاهرة',            joinedAt: day(210)},
    {id:'u_tech1',  name:'محمود سيد',     phone:'01000000002', pass:'1234', role:'technician', active:true, address:'المعادي، القاهرة',            joinedAt: day(150), area:'المعادي وحلوان'},
    {id:'u_tech2',  name:'كريم فتحي',     phone:'01000000003', pass:'1234', role:'technician', active:true, address:'مدينة نصر، القاهرة',          joinedAt: day(120), area:'مدينة نصر ومصر الجديدة'},
    {id:'u_client1',name:'سارة أحمد',     phone:'01000000004', pass:'1234', role:'client',     active:true, address:'شارع 9، المعادي',             joinedAt: day(95)},
    {id:'u_client2',name:'محمد حسن',      phone:'01000000005', pass:'1234', role:'client',     active:true, address:'عباس العقاد، مدينة نصر',      joinedAt: day(70)}
  ];

  var products = [
    {id:'p1',name:'فلتر مياه 5 مراحل',  cat:'فلاتر',      price:2450, stock:12, icon:'filter', sku:'AQ-F5',  desc:'فلتر منزلي 5 مراحل بخلاط ستانلس'},
    {id:'p2',name:'فلتر 7 مراحل RO',    cat:'فلاتر',      price:3900, stock:6,  icon:'filter', sku:'AQ-F7',  desc:'تناضح عكسي بخزان 12 لتر'},
    {id:'p3',name:'شمعة فلتر (طقم 3)',  cat:'شمعات',      price:320,  stock:40, icon:'drop',   sku:'AQ-C3',  desc:'شمعات بديلة للفلاتر 5 مراحل'},
    {id:'p4',name:'غشاء RO',            cat:'شمعات',      price:650,  stock:18, icon:'drop',   sku:'AQ-M75', desc:'غشاء 75 جالون'},
    {id:'p5',name:'كولر بارد وساخن',    cat:'كولرات',     price:5200, stock:4,  icon:'box',    sku:'AQ-D2',  desc:'كولر أرضي بحنفية أمان للأطفال'},
    {id:'p6',name:'خلاط 3 اتجاهات',     cat:'إكسسوارات',  price:480,  stock:9,  icon:'wrench', sku:'AQ-T3',  desc:'خلاط نحاس مطلي كروم'},
    {id:'p7',name:'خدمة تركيب فلتر',    cat:'خدمات',      price:250,  stock:99, icon:'wrench', sku:'AQ-S1',  desc:'زيارة فني وتركيب داخل القاهرة'},
    {id:'p8',name:'صيانة دورية شاملة',  cat:'خدمات',      price:400,  stock:99, icon:'wrench', sku:'AQ-S2',  desc:'فحص وتغيير شمعات وتنظيف الخزان'}
  ];

  function item(pid, qty){
    var p = null;
    for (var i=0;i<products.length;i++) if (products[i].id===pid) p = products[i];
    return {pid:pid, name:p.name, price:p.price, qty:qty};
  }
  function hist(statuses, start, stepH){
    var out = [], t = start;
    for (var i=0;i<statuses.length;i++){
      out.push({status:statuses[i], at: t, by: statuses[i]==='new' ? null : 'u_owner'});
      t += stepH*H;
    }
    return out;
  }

  var orders = [
    {id:'o1', code:1042, clientId:'u_client1', items:[item('p1',1),item('p7',1)], total:2700,
      status:'new', createdAt: now-2*H, address:'شارع 9، المعادي', techId:null, note:'التركيب بعد العصر',
      history: hist(['new'], now-2*H, 0), rating:null},
    {id:'o2', code:1041, clientId:'u_client2', items:[item('p3',2),item('p4',1)], total:1290,
      status:'ready', createdAt: now-1*D, address:'عباس العقاد، مدينة نصر', techId:'u_tech2', note:'',
      history: hist(['new','confirmed','ready'], now-1*D, 3), rating:null},
    {id:'o3', code:1040, clientId:'u_client1', items:[item('p5',1)], total:5200,
      status:'confirmed', createdAt: now-2*D, address:'شارع 9، المعادي', techId:'u_tech1', note:'التسليم يوم الجمعة',
      history: hist(['new','confirmed'], now-2*D, 5), rating:null},
    {id:'o4', code:1039, clientId:'u_client2', items:[item('p8',1)], total:400,
      status:'delivered', createdAt: now-6*D, address:'عباس العقاد، مدينة نصر', techId:'u_tech2', note:'',
      history: hist(['new','confirmed','ready','delivered'], now-6*D, 8), rating:5}
  ];

  /* older delivered orders so the charts plot real movement (deterministic) */
  var plan = [
    [5,  'u_client1', 'p3', 2], [5,  'u_client2', 'p1', 1],
    [4,  'u_client1', 'p4', 1], [3,  'u_client2', 'p7', 1], [3,  'u_client1', 'p6', 1],
    [2,  'u_client2', 'p2', 1], [2,  'u_client1', 'p3', 1],
    [1,  'u_client2', 'p8', 1],
    [9,  'u_client1', 'p2', 1], [9,  'u_client2', 'p3', 3],
    [8,  'u_client1', 'p5', 1],
    [7,  'u_client2', 'p6', 2], [7,  'u_client1', 'p4', 1],
    [12, 'u_client2', 'p1', 1],
    [11, 'u_client1', 'p8', 1], [11, 'u_client2', 'p3', 1],
    [10, 'u_client1', 'p7', 2],
    [13, 'u_client2', 'p4', 2]
  ];
  var code = 1039;
  for (var i=0;i<plan.length;i++){
    var row = plan[i];
    var it = item(row[2], row[3]);
    var created = day(row[0]) + (i%7)*H;
    var cancelled = (i===10);
    code--;
    orders.push({
      id:'o'+(100+code), code:code, clientId:row[1], items:[it], total:it.price*it.qty,
      status: cancelled ? 'cancelled' : 'delivered',
      createdAt: created,
      address: row[1]==='u_client1' ? 'شارع 9، المعادي' : 'عباس العقاد، مدينة نصر',
      techId: cancelled ? null : (i%2 ? 'u_tech1' : 'u_tech2'),
      note:'',
      history: cancelled ? hist(['new','cancelled'], created, 4) : hist(['new','confirmed','ready','delivered'], created, 6),
      rating: cancelled ? null : (4 + (i%2))
    });
  }
  orders.sort(function(a,b){ return b.createdAt - a.createdAt; });

  var jobs = [
    {id:'j1', code:318, clientId:'u_client2', techId:null, type:'صيانة دورية',
     desc:'الفلتر بيطلع مياه بطيئة ومحتاج فحص', date: iso(now + D), slot:'10:00 ص', status:'new',
     createdAt: now-5*H, closedNote:'', rating:null},
    {id:'j2', code:317, clientId:'u_client1', techId:'u_tech1', type:'تركيب فلتر',
     desc:'تركيب فلتر 5 مراحل في المطبخ', date: iso(now), slot:'6:00 م', status:'accepted',
     createdAt: now-D, closedNote:'', rating:null},
    {id:'j3', code:316, clientId:'u_client1', techId:'u_tech2', type:'تسريب مياه',
     desc:'تسريب من وصلة الخلاط', date: iso(day(3)), slot:'12:00 م', status:'done',
     createdAt: now-4*D, closedNote:'تم تغيير الوصلة واختبار الضغط.', rating:5}
  ];
  var jobPlan = [
    [4,'u_client2','تغيير شمعات','u_tech1',4],
    [7,'u_client1','فحص جودة المياه','u_tech2',5],
    [9,'u_client2','تركيب فلتر','u_tech1',4],
    [12,'u_client1','صيانة دورية','u_tech2',5]
  ];
  for (var k=0;k<jobPlan.length;k++){
    var jp = jobPlan[k];
    jobs.push({
      id:'j'+(300+jp[0]), code:315-k, clientId:jp[1], techId:jp[3], type:jp[2],
      desc:'زيارة مكتملة', date: iso(day(jp[0])), slot:'12:00 م', status:'done',
      createdAt: day(jp[0]+1), closedNote:'تم التنفيذ بالكامل.', rating:jp[4]
    });
  }

  var threads = [
    {id:'t1', users:['u_owner','u_client1'], messages:[
      {id:'m1', from:'u_client1', text:'مساء الخير، الفلتر اللي عندي محتاج شمعة جديدة. متاح امتى؟', at: now-5*H, readBy:{}},
      {id:'m2', from:'u_owner',   text:'أهلاً بيك يا فندم، متاحين بكرة من 10 الصبح، تحب أحجزلك؟', at: now-4.6*H, readBy:{u_client1:true}},
      {id:'m3', from:'u_client1', text:'تمام احجزلي بكرة 10', at: now-4.2*H, readBy:{}}
    ]},
    {id:'t2', users:['u_owner','u_tech1'], messages:[
      {id:'m4', from:'u_owner', text:'محمود، فيه مهمة تركيب النهاردة الساعة 6 في المعادي', at: now-3*H, readBy:{u_tech1:true}},
      {id:'m5', from:'u_tech1', text:'واصل يا هندسة، هكون هناك في الميعاد', at: now-2.7*H, readBy:{}}
    ]}
  ];

  var notifications = [
    {id:'n1', userId:'u_owner',   kind:'order', title:'طلب جديد رقم 1042', body:'سارة أحمد طلبت فلتر 5 مراحل + تركيب — 2,700 ج.م', at: now-2*H, read:false, go:{tab:'orders', sheet:{type:'order', id:'o1'}}},
    {id:'n2', userId:'u_owner',   kind:'chat',  title:'رسالة جديدة', body:'سارة أحمد: تمام احجزلي بكرة 10', at: now-4.2*H, read:false, go:{tab:'messages', thread:'t1'}},
    {id:'n3', userId:'u_tech1',   kind:'job',   title:'مهمة جديدة متاحة', body:'صيانة دورية — مدينة نصر، بكرة 10 الصبح', at: now-5*H, read:false, go:{tab:'jobs', sheet:{type:'job', id:'j1'}}},
    {id:'n4', userId:'u_client1', kind:'order', title:'تم تأكيد طلبك رقم 1040', body:'الكولر في الطريق، الفني هيتواصل معاك', at: now-D, read:true, go:{tab:'orders', sheet:{type:'order', id:'o3'}}},
    {id:'n5', userId:'u_owner',   kind:'order', title:'طلب مكتمل رقم 1039', body:'محمد حسن قيّم الزيارة بـ 5 نجوم', at: now-6*D, read:true, go:{tab:'orders', sheet:{type:'order', id:'o4'}}}
  ];

  return {
    version: DB_VERSION,
    settings: {
      theme:'dark', notify:false, banner:true, installHidden:false,
      shopName:'أكوا جلوبال', phone:'01000000001', address:'المعادي، القاهرة',
      hours:'من 10 ص إلى 10 م', currency:'ج.م', taxRate:0,
      invoiceNote:'شكراً لتعاملكم مع أكوا جلوبال. الضمان سنة على الفلاتر و6 شهور على الشمعات.'
    },
    session: {userId:'u_owner'},
    users: users,
    products: products,
    orders: orders,
    jobs: jobs,
    threads: threads,
    notifications: notifications,
    carts: {},
    counters: {order:1042, job:318}
  };
}

function p2(n){ return n<10 ? '0'+n : ''+n; }
