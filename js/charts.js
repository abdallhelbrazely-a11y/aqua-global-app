/* ==========================================================================
   Aqua Global — tiny SVG chart kit (no dependencies, no canvas)
   All charts render from real state data and animate on mount.
   ========================================================================== */

var CHART_W = 320;

function chartScale(data, key){
  var vals = data.map(function(d){ return Number(d[key]||0); });
  var max = Math.max.apply(null, vals.concat([0]));
  return {max: max || 1, empty: max<=0};
}

function smoothPath(pts){
  if(!pts.length) return '';
  if(pts.length===1) return 'M'+pts[0].x+' '+pts[0].y;
  var d = 'M'+pts[0].x+' '+pts[0].y;
  for (var i=1;i<pts.length;i++){
    var p0 = pts[i-1], p1 = pts[i];
    var mx = (p0.x+p1.x)/2;
    d += ' C'+mx+' '+p0.y+' '+mx+' '+p1.y+' '+p1.x+' '+p1.y;
  }
  return d;
}

/* area chart: [{t, value}] */
function chartArea(data, opts){
  opts = opts || {};
  var h = opts.height || 132;
  var padT = 18, padB = 26, padX = 10;
  var innerW = CHART_W - padX*2, innerH = h - padT - padB;
  var scale = chartScale(data,'value');
  if(scale.empty){
    return '<div class="chart-empty">مفيش بيانات كفاية لسه — أول ما تيجي طلبات هتشوف الحركة هنا.</div>';
  }
  var n = data.length;
  var x = function(i){ return n===1 ? padX+innerW/2 : padX + innerW*i/(n-1); };
  var y = function(v){ return padT + innerH - (v/scale.max)*innerH; };
  var pts = data.map(function(d,i){ return {x:+x(i).toFixed(1), y:+y(Number(d.value||0)).toFixed(1), v:Number(d.value||0), t:d.t}; });
  var line = smoothPath(pts);
  var area = line + ' L'+pts[pts.length-1].x+' '+(padT+innerH)+' L'+pts[0].x+' '+(padT+innerH)+' Z';
  var gid = 'g'+Math.random().toString(36).slice(2,7);
  var maxIdx = 0;
  pts.forEach(function(p,i){ if(p.v>pts[maxIdx].v) maxIdx=i; });
  var last = pts[pts.length-1];
  var peak = pts[maxIdx];
  var label = function(ts){
    var d = new Date(ts);
    return '<bdi>'+d.getDate()+'/'+(d.getMonth()+1)+'</bdi>';
  };
  return '<svg class="chart-svg" viewBox="0 0 '+CHART_W+' '+h+'" role="img" aria-label="'+esc(opts.aria||'مخطط')+'">'+
    '<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="0" y2="1">'+
      '<stop offset="0%" stop-color="var(--brand)" stop-opacity=".35"/>'+
      '<stop offset="100%" stop-color="var(--brand)" stop-opacity="0"/>'+
    '</linearGradient></defs>'+
    '<line x1="'+padX+'" y1="'+(padT+innerH)+'" x2="'+(CHART_W-padX)+'" y2="'+(padT+innerH)+'" stroke="var(--line)" stroke-width="1"/>'+
    '<line x1="'+padX+'" y1="'+(padT+innerH/2)+'" x2="'+(CHART_W-padX)+'" y2="'+(padT+innerH/2)+'" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 5"/>'+
    '<path class="area-path" d="'+area+'" fill="url(#'+gid+')" stroke="none"/>'+
    '<path class="area-path" d="'+line+'" fill="none" stroke="var(--brand)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'+
    '<circle cx="'+peak.x+'" cy="'+peak.y+'" r="3.4" fill="var(--brand)"/>'+
    '<circle cx="'+last.x+'" cy="'+last.y+'" r="4.6" fill="var(--brand)" stroke="var(--surface-1)" stroke-width="2.4"/>'+
    '<text x="'+(CHART_W-padX)+'" y="'+(padT-4)+'" text-anchor="end" font-size="10.5" fill="var(--muted)" font-weight="700">'+nfmt(scale.max)+'</text>'+
    '<text x="'+padX+'" y="'+(h-8)+'" font-size="10.5" fill="var(--muted)">'+label(data[0].t)+'</text>'+
    '<text x="'+(CHART_W-padX)+'" y="'+(h-8)+'" text-anchor="end" font-size="10.5" fill="var(--muted)">'+label(data[n-1].t)+'</text>'+
  '</svg>';
}

/* bars: [{t, value}] */
function chartBars(data, opts){
  opts = opts || {};
  var h = opts.height || 128;
  var padT = 16, padB = 24, padX = 10, gap = 6;
  var innerW = CHART_W - padX*2, innerH = h - padT - padB;
  var scale = chartScale(data,'value');
  if(scale.empty) return '<div class="chart-empty">مفيش إيراد مسجّل في الفترة دي.</div>';
  var n = data.length;
  var bw = Math.max(6, (innerW - gap*(n-1))/n);
  var bars = data.map(function(d,i){
    var v = Number(d.value||0);
    var bh = Math.max(v>0?3:0, (v/scale.max)*innerH);
    var bx = padX + i*(bw+gap);
    var by = padT + innerH - bh;
    var day = new Date(d.t);
    var today = new Date().toDateString()===day.toDateString();
    return '<rect class="bar-rect" x="'+bx.toFixed(1)+'" y="'+by.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+bh.toFixed(1)+'" rx="'+(bw/2.6).toFixed(1)+'" fill="'+(today?'var(--brand)':'var(--surface-4)')+'" style="animation-delay:'+(i*45)+'ms"></rect>'+
      '<text x="'+(bx+bw/2).toFixed(1)+'" y="'+(h-8)+'" text-anchor="middle" font-size="9.5" fill="var(--muted)">'+day.getDate()+'</text>';
  }).join('');
  return '<svg class="chart-svg" viewBox="0 0 '+CHART_W+' '+h+'" role="img" aria-label="'+esc(opts.aria||'مخطط أعمدة')+'">'+
    '<line x1="'+padX+'" y1="'+(padT+innerH)+'" x2="'+(CHART_W-padX)+'" y2="'+(padT+innerH)+'" stroke="var(--line)"/>'+
    bars+
    '<text x="'+(CHART_W-padX)+'" y="'+(padT-2)+'" text-anchor="end" font-size="10.5" fill="var(--muted)" font-weight="700">'+nfmt(scale.max)+'</text>'+
  '</svg>';
}

/* stacked single bar for statuses: [{label, value, color}] */
function chartStack(parts, opts){
  opts = opts || {};
  var total = parts.reduce(function(s,p){ return s+p.value; },0);
  if(!total) return '<div class="chart-empty">مفيش مهام في الفترة دي.</div>';
  var w = CHART_W, h = 14, x = 0;
  var segs = parts.filter(function(p){ return p.value>0; }).map(function(p){
    var sw = (p.value/total)*w;
    var seg = '<rect x="'+x.toFixed(1)+'" y="0" width="'+Math.max(2,sw-2).toFixed(1)+'" height="'+h+'" rx="'+(h/2)+'" fill="'+p.color+'"/>';
    x += sw;
    return seg;
  }).join('');
  return '<svg class="chart-svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(opts.aria||'توزيع الحالات')+'">'+segs+'</svg>';
}

/* sparkline for compact cards */
function sparkline(values, opts){
  opts = opts || {};
  var w = 92, h = 34, max = Math.max.apply(null, values.concat([1]));
  var pts = values.map(function(v,i){
    return {x:+(i*(w/(Math.max(1,values.length-1)))).toFixed(1), y:+(h-4-(v/max)*(h-8)).toFixed(1)};
  });
  return '<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" aria-hidden="true" style="overflow:visible">'+
    '<path d="'+smoothPath(pts)+'" fill="none" stroke="'+(opts.color||'var(--brand)')+'" stroke-width="2" stroke-linecap="round"/>'+
  '</svg>';
}

/* rating stars (display) */
function starsHTML(rating, size){
  var s = size||14, out = '';
  for (var i=1;i<=5;i++){
    out += '<span style="color:'+(i<=Math.round(rating)?'var(--warn)':'var(--surface-4)')+';display:inline-flex">'+icon('star',s)+'</span>';
  }
  return '<span class="stars-inline" style="display:inline-flex;gap:2px">'+out+'</span>';
}
