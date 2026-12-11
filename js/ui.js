/* ==========================================================================
   Aqua Global — UI kit: icons, formatters, shell render, sheets, toasts
   ========================================================================== */

/* ---------- dom ---------- */
function qs(s,r){ return (r||document).querySelector(s); }
function qsa(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
var ESCMAP = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g, function(c){ return ESCMAP[c]; }); }
function uid(p){ return (p||'x')+'_'+Math.random().toString(36).slice(2,7)+Date.now().toString(36).slice(-3); }
function clamp(n,a,b){ return Math.min(b, Math.max(a, n)); }

/* ---------- formatting ---------- */
var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function nfmt(n){ return '<bdi>'+Number(n||0).toLocaleString('en-US')+'</bdi>'; }
function money(n){ return nfmt(n)+' '+esc(state.settings.currency||'ج.م'); }
function plainMoney(n){ return Number(n||0).toLocaleString('en-US')+' '+(state.settings.currency||'ج.م'); }
function codeHTML(n){ return esc(n); } /* plain text: callers may escape the whole string */
function phoneHTML(p){ return p ? '<bdi dir="ltr">'+esc(p)+'</bdi>' : '—'; }
function timeHTML(d){ return '<bdi dir="ltr">'+p2(d.getHours())+':'+p2(d.getMinutes())+'</bdi>'; }
function fmtDay(ts){
  if(!ts) return '—';
  var d = new Date(ts), n = new Date();
  if(d.toDateString()===n.toDateString()) return 'اليوم '+timeHTML(d);
  if(new Date(n.getTime()-86400e3).toDateString()===d.toDateString()) return 'أمس '+timeHTML(d);
  return '<bdi>'+d.getDate()+'</bdi> '+MONTHS[d.getMonth()]+' · '+timeHTML(d);
}
function relTime(ts){
  var s = Math.round((Date.now()-ts)/1000);
  if(s<45) return 'الآن';
  if(s<3600) return 'قبل '+nfmt(Math.max(1,Math.round(s/60)))+' دقيقة';
  if(s<86400) return 'قبل '+nfmt(Math.round(s/3600))+' ساعة';
  if(s<604800) return 'قبل '+nfmt(Math.round(s/86400))+' يوم';
  return fmtDay(ts);
}
function fmtDateStr(s){
  if(!s) return '—';
  var p = String(s).split('-');
  if(p.length!==3) return esc(s);
  var d = new Date(Number(p[0]), Number(p[1])-1, Number(p[2]));
  var t = new Date(), tm = new Date(Date.now()+86400e3);
  if(d.toDateString()===t.toDateString()) return 'اليوم';
  if(d.toDateString()===tm.toDateString()) return 'غداً';
  return '<bdi>'+d.getDate()+'</bdi> '+MONTHS[d.getMonth()];
}
function p2(n){ return n<10?'0'+n:''+n; }
function todayISO(d){ d = d||new Date(); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); }
function initials(name){
  var parts = String(name||'').trim().split(/\s+/).filter(Boolean);
  if(!parts.length) return '؟';
  return parts.length>1 ? parts[0].charAt(0)+parts[1].charAt(0) : parts[0].charAt(0);
}
function avatarTone(id){
  var s = 0; String(id||'').split('').forEach(function(c){ s += c.charCodeAt(0); });
  return 'g'+(s%4+1);
}
function plural(n, one, few, many){
  if(n===1) return one;
  if(n===2) return few;
  if(n>=3 && n<=10) return few;
  return many;
}

/* ---------- icons ---------- */
var ICONS = {
  home:'M3 10.6 12 3.2l9 7.4V20a1 1 0 0 1-1 1h-5.2v-6.2H9.2V21H4a1 1 0 0 1-1-1z',
  store:'M4.2 8.5h15.6l-1.1 11.4a1 1 0 0 1-1 .9H6.3a1 1 0 0 1-1-.9zM8.4 8.5a3.6 3.6 0 0 1 7.2 0',
  cart:'M3 4h2.2l2.4 10.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 8H6.4M9.4 20a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2m8 0a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2',
  box:'M3.6 7.6 12 3.2l8.4 4.4v8.8L12 20.8l-8.4-4.4zM3.6 7.6 12 12l8.4-4.4M12 12v8.8',
  wrench:'M14.9 6.1a3.9 3.9 0 0 1-5 5L5 16l3 3 4.9-4.9a3.9 3.9 0 0 0 5-5l-2 2-2-2z',
  users:'M15.5 20.5v-1.9a3.6 3.6 0 0 0-3.6-3.6H6.6A3.6 3.6 0 0 0 3 18.6v1.9M9.2 6.2a3.1 3.1 0 1 1 0 6.2 3.1 3.1 0 0 1 0-6.2M21 20.5v-1.9a3.6 3.6 0 0 0-2.7-3.5M16.2 6.4a3.1 3.1 0 0 1 0 5.9',
  user:'M19 20.6v-1.9a4.6 4.6 0 0 0-4.6-4.6H9.6A4.6 4.6 0 0 0 5 18.7v1.9M14.2 6.9a2.9 2.9 0 1 1-5.8 0 2.9 2.9 0 0 1 5.8 0',
  chat:'M20.6 11.9a8.1 8.1 0 0 1-11.8 7.2L4 20.6l1.6-4.6a8.1 8.1 0 1 1 15-4.1z',
  bell:'M17.8 8.2a5.8 5.8 0 1 0-11.6 0c0 6.6-2.8 6.6-2.8 8.6h17.2c0-2-2.8-2-2.8-8.6M10.4 20.4a2 2 0 0 0 3.4 0',
  gear:'M12 15.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8M12 2.6v2.2m0 14.4v2.2M3.4 12h2.2m12.8 0h2.2M5.9 5.9l1.6 1.6m9 9 1.6 1.6m0-12.2-1.6 1.6m-9 9-1.6 1.6',
  plus:'M12 5.2v13.6M5.2 12h13.6',
  minus:'M5.2 12h13.6',
  chev:'m14.8 5.6-6.2 6.4 6.2 6.4',
  back:'m9.2 5.6 6.2 6.4-6.2 6.4',
  check:'m4.8 12.6 4.4 4.4 10-10',
  x:'M6.2 6.2l11.6 11.6M17.8 6.2 6.2 17.8',
  trash:'M4 7.2h16M9.4 7.2V4.6h5.2v2.6M6.6 7.2l.9 12.4a1 1 0 0 0 1 .9h7a1 1 0 0 0 1-.9l.9-12.4',
  edit:'M4 20h4.2L19 9.2 14.8 5 4 15.8z',
  moon:'M20.2 14.2A8.3 8.3 0 0 1 9.8 3.8a8.3 8.3 0 1 0 10.4 10.4z',
  sun:'M12 4.2V2.4m0 19.2v-1.8M4.2 12H2.4m19.2 0h-1.8M6.1 6.1 4.8 4.8m14.4 14.4-1.3-1.3m0-12.8 1.3-1.3M4.8 19.2l1.3-1.3M15.9 12a3.9 3.9 0 1 1-7.8 0 3.9 3.9 0 0 1 7.8 0',
  drop:'M12 3.2s6.1 6.4 6.1 10.6A6.1 6.1 0 0 1 5.9 13.8C5.9 9.6 12 3.2 12 3.2z',
  filter:'M4 6.4h16M7.2 12h9.6M10.2 17.6h3.6',
  send:'M3.8 11.9 20.4 4l-6.2 16.2-3-7-7.4-1.3z',
  info:'M12 20.8a8.8 8.8 0 1 0 0-17.6 8.8 8.8 0 0 0 0 17.6M12 10.6v6M12 7.4v.2',
  alert:'M12 3.4 2.8 19.6h18.4zM12 9.6v4.2M12 17.2v.2',
  clock:'M12 20.8a8.8 8.8 0 1 0 0-17.6 8.8 8.8 0 0 0 0 17.6M12 7.6V12l3 1.8',
  pin:'M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11zM12 12.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z',
  chart:'M4 19.6h16M7.6 16.4V9.2m4.8 7.2V5.6m4.8 10.8v-5',
  star:'m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z',
  search:'M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6M15.8 15.8 20.4 20.4',
  download:'M12 3.6v11.2m0 0 4-4m-4 4-4-4M4.4 19.6h15.2',
  upload:'M12 16.8V5.6m0 0 4 4m-4-4-4 4M4.4 19.6h15.2',
  print:'M7 8.4V3.6h10v4.8M7 17.2H4.6V9.6h14.8v7.6H17M7 13.6h10v6.8H7z',
  share:'M12 15.4V3.6m0 0 3.6 3.6M12 3.6 8.4 7.2M5 12.4v7.2a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7.2',
  qr:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM19.5 14H20v2.5M14 19.5h2.5M19.5 19.5H20',
  shield:'M12 3.2 5 6v6c0 4.4 3 7.6 7 8.8 4-1.2 7-4.4 7-8.8V6zM9 12l2 2 4-4',
  sparkles:'M12 3.6 13.6 9l5.4 1.6-5.4 1.6L12 17.6l-1.6-5.4L5 10.6 10.4 9zM18.6 16.4l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
  receipt:'M6 3.6h12v17l-3-2-3 2-3-2-3 2zM9.2 8.4h5.6M9.2 12.4h5.6',
  phone:'M7.6 3.6h3l1.4 3.6-2 1.4a9 9 0 0 0 4.4 4.4l1.4-2 3.6 1.4v3a2 2 0 0 1-2.2 2A15.6 15.6 0 0 1 5.6 5.8a2 2 0 0 1 2-2.2z',
  copy:'M8.4 8.4V5.2a1 1 0 0 1 1-1h9.4a1 1 0 0 1 1 1v9.4a1 1 0 0 1-1 1h-3.2M4.2 9.4h9.4a1 1 0 0 1 1 1v9.4a1 1 0 0 1-1 1H4.2a1 1 0 0 1-1-1V10.4a1 1 0 0 1 1-1z',
  install:'M12 3.6v9.6m0 0 3.4-3.4M12 13.2 8.6 9.8M4.4 16.4v2.6a1 1 0 0 0 1 1h13.2a1 1 0 0 0 1-1v-2.6',
  grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  lock:'M6.4 10.4h11.2v10H6.4zM9 10.4V7.6a3 3 0 0 1 6 0v2.8'
};
function icon(name, size){
  var d = ICONS[name] || ICONS.info;
  return '<svg viewBox="0 0 24 24" width="'+(size||22)+'" height="'+(size||22)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+d+'"/></svg>';
}

/* ---------- app chrome ---------- */
function applyTheme(){
  document.documentElement.setAttribute('data-theme', state.settings.theme==='light' ? 'light' : 'dark');
  var meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute('content', state.settings.theme==='light' ? '#f5f6fa' : '#05060a');
}

function tabsFor(u){
  if(u.role==='admin') return [
    {id:'home', label:'الرئيسية', icon:'home'},
    {id:'orders', label:'الطلبات', icon:'box'},
    {id:'jobs', label:'الصيانة', icon:'wrench'},
    {id:'people', label:'المستخدمين', icon:'users'},
    {id:'more', label:'المزيد', icon:'grid'}
  ];
  if(u.role==='technician') return [
    {id:'home', label:'الرئيسية', icon:'home'},
    {id:'jobs', label:'مهامي', icon:'wrench'},
    {id:'orders', label:'الطلبات', icon:'box'},
    {id:'messages', label:'الرسائل', icon:'chat'},
    {id:'more', label:'المزيد', icon:'grid'}
  ];
  return [
    {id:'store', label:'المتجر', icon:'store'},
    {id:'orders', label:'طلباتي', icon:'box'},
    {id:'jobs', label:'الصيانة', icon:'wrench'},
    {id:'messages', label:'الرسائل', icon:'chat'}
  ];
}

function header(u){
  var un = unreadNotifs();
  return ''+
    '<div class="brand">'+
      '<div class="brand-badge">'+icon('drop',20)+'</div>'+
      '<div class="brand-txt">'+
        '<div class="brand-name">'+esc(state.settings.shopName||'أكوا جلوبال')+'</div>'+
        '<div class="brand-sub">'+esc(ROLE[u.role])+' · '+esc(u.name)+'</div>'+
      '</div>'+
    '</div>'+
    '<div class="hdr-actions">'+
      (u.role==='client' ? '<button class="icon-btn" data-act="open-cart" aria-label="السلة">'+icon('cart',21)+((typeof cartCount==='function'&&cartCount())?'<span class="dot-badge" aria-hidden="true">'+(cartCount()>9?'9+':cartCount())+'</span>':'')+'</button>' : '')+
      (u.role==='client' ? '<button class="icon-btn" data-act="cust-settings" aria-label="الإعدادات">'+icon('gear',21)+'</button>' : '')+
      '<button class="icon-btn" data-act="notifs" aria-label="الإشعارات'+(un?' ('+un+' غير مقروء)':'')+'">'+icon('bell',21)+
        (un?'<span class="dot-badge" aria-hidden="true">'+(un>9?'9+':un)+'</span>':'')+'</button>'+
      '<button class="avatar-btn" data-act="profile" data-id="'+u.id+'" aria-label="ملفي الشخصي">'+esc(initials(u.name))+'</button>'+
    '</div>';
}
function nav(u){
  var tabs = tabsFor(u);
  var unMsg = unreadMessages();
  return tabs.map(function(t){
    var on = ui.tab===t.id || (t.id==='more' && ['messages','settings','report','notifs'].indexOf(ui.tab)>-1);
    var badge = '';
    if(t.id==='messages' && unMsg) badge = '<span class="nav-badge" aria-hidden="true">'+(unMsg>9?'9+':unMsg)+'</span>';
    if(t.id==='more' && unMsg && u.role!=='client') badge = '<span class="nav-badge" aria-hidden="true">'+(unMsg>9?'9+':unMsg)+'</span>';
    return '<button class="nav-item" data-act="tab" data-tab="'+t.id+'"'+(on?' aria-current="page"':'')+'>'+
      icon(t.icon, 22)+'<span class="lbl">'+t.label+'</span>'+badge+'</button>';
  }).join('');
}

/* ---------- render ---------- */
function render(opts){
  opts = opts || {};
  var u = me();
  applyTheme();
  qs('#hdr').innerHTML = header(u);
  qs('#nav').innerHTML = nav(u);
  var main = qs('#main');
  var prevScroll = main.scrollTop;
  var chat = (ui.tab==='messages' && ui.threadId);
  main.className = chat ? 'chat' : '';
  main.innerHTML = screen(u);
  if(opts.animate){
    void main.offsetWidth;
    main.classList.add('anim');
    main.scrollTop = 0;
  } else if(chat && ui.scrollBottom){
    main.scrollTop = main.scrollHeight;
  } else {
    main.scrollTop = prevScroll;
  }
  ui.scrollBottom = false;
  var cartHost = qs('#cart-host');
  if(cartHost) cartHost.innerHTML = cartBarHTML(u);
  renderLayers();
  if(opts.announce) announce(opts.announce);
}
function announce(msg){
  var el = qs('#announcer');
  if(el){ el.textContent = ''; setTimeout(function(){ el.textContent = msg; }, 60); }
}

/* ---------- sheets ---------- */
function openSheet(spec){
  ui.sheet = spec;
  ui.formError = null;
  renderLayers();
  var sheet = qs('.sheet');
  if(sheet){
    var focusable = qsa('input:not([type=hidden]),select,textarea,button,a[href]', sheet);
    var target = focusable.filter(function(el){ return el.offsetParent!==null && !el.disabled; })[0];
    if(target && spec.autofocus!==false) setTimeout(function(){ try{ target.focus({preventScroll:true}); }catch(e){} }, 320);
  }
}
function closeSheet(){
  var wrap = qs('.sheet-wrap');
  if(!wrap){ ui.sheet=null; renderLayers(); return; }
  wrap.classList.add('closing');
  setTimeout(function(){
    ui.sheet = null;
    ui.formError = null;
    renderLayers();
    var main = qs('#main');
    if(main && ui.restoreFocus){ try{ main.focus({preventScroll:true}); }catch(e){} }
  }, 190);
}
function sheetShell(title, body, opts){
  opts = opts || {};
  return '<div class="sheet-wrap" data-sheet-bg="1">'+
    '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">'+
      '<div class="grabber" aria-hidden="true"></div>'+
      '<div class="sheet-head"><h3 id="sheet-title">'+esc(title)+'</h3>'+
        '<button class="sheet-close" data-act="close-sheet" aria-label="إغلاق">'+icon('x',18)+'</button></div>'+
      (opts.lead||'')+body+
    '</div></div>';
}
function renderLayers(){
  var layers = qs('#layers');
  layers.innerHTML = ui.sheet ? sheetHTML() : '';
}

/* ---------- toast ---------- */
function toast(msg, kind){
  var root = qs('#toasts');
  if(!root) return;
  var live = qsa('.toast', root).filter(function(t){ return !t.classList.contains('out'); });
  if(live.length>=2) root.removeChild(live[0]);
  var d = document.createElement('div');
  d.className = 'toast '+(kind||'');
  d.innerHTML = (kind==='err'?icon('alert',17):kind==='ok'?icon('check',17):icon('info',17))+'<span>'+esc(msg)+'</span>';
  root.appendChild(d);
  setTimeout(function(){
    d.classList.add('out');
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 260);
  }, 2300);
}

/* ---------- confirm ---------- */
function confirmSheet(opts){
  openSheet({type:'confirm', confirm:opts});
}
function confirmBody(){
  var c = ui.sheet.confirm;
  return '<p style="font-size:14px;line-height:1.65;color:var(--text-2);margin-bottom:16px">'+esc(c.body)+'</p>'+
    (c.note?'<p class="hint" style="margin:-8px 0 14px">'+esc(c.note)+'</p>':'')+
    '<div class="btn-row">'+
      '<button class="btn soft" data-act="close-sheet">إلغاء</button>'+
      '<button class="btn '+(c.danger?'danger':'')+'" data-act="confirm-yes">'+esc(c.yes||'تأكيد')+'</button>'+
    '</div>';
}

/* ---------- form errors (surgical, keeps typed values) ---------- */
function clearFieldErrors(form){
  qsa('.err', form).forEach(function(e){ e.parentNode.removeChild(e); });
  qsa('[aria-invalid="true"]', form).forEach(function(el){ el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); });
}
function showFieldErrors(form, errors){
  clearFieldErrors(form);
  var first = null;
  Object.keys(errors).forEach(function(name){
    var field = form.elements[name];
    var el = field && field.length ? field[0] : field;
    if(!el) return;
    el.setAttribute('aria-invalid','true');
    var box = el.closest('.field') || el.parentNode;
    var err = document.createElement('div');
    err.className = 'err';
    err.id = 'err-'+name;
    err.innerHTML = icon('alert',14)+'<span>'+esc(errors[name])+'</span>';
    el.setAttribute('aria-describedby', err.id);
    box.appendChild(err);
    if(!first) first = el;
  });
  if(first){
    try{ first.focus({preventScroll:false}); }catch(e){}
    toast('راجع الحقول المعلّمة بالأحمر','err');
  }
}
function formValues(form){
  var out = {};
  Array.prototype.forEach.call(form.elements, function(el){
    if(!el.name) return;
    if(el.type==='checkbox') out[el.name] = el.checked;
    else if(el.type==='radio'){ if(el.checked) out[el.name] = el.value; }
    else out[el.name] = el.value;
  });
  return out;
}
