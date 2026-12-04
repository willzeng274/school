(function(){
window.h=String.raw;
var escH=function(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};
window.code=function(s){return '<pre class="code"><code>'+escH(s.replace(/^\n/,'').replace(/\s+$/,''))+'</code></pre>'};
window.tbl=function(rows){return '<div class="tw"><table class="pt">'+rows.map(function(r,i){return '<tr>'+r.map(function(c){return i?'<td>'+c+'</td>':'<th>'+c+'</th>'}).join('')+'</tr>'}).join('')+'</table></div>'};
window.fig=function(s){return '<div class="gwrap">'+s+'</div>'};
window.walk=function(t,ls){return '<div class="walk"><div class="wh">'+t+'</div>'+ls.map(function(l,i){return '<div class="ws"'+(i?' hidden':'')+'><span class="wn">'+(i+1)+'</span><div>'+l+'</div></div>'}).join('')+(ls.length>1?'<button class="btn sm wnext">Next step</button>':'')+'</div>'};
window.check=function(q,o,a,w){var ord=o.map(function(_,i){return i});for(var i=ord.length-1;i>0;i--){var j=Math.random()*(i+1)|0,t=ord[i];ord[i]=ord[j];ord[j]=t}
  return '<div class="chk" data-a="'+a+'"><div class="ch">Check</div><div class="cq">'+q+'</div>'+ord.map(function(i){return '<button class="copt" data-i="'+i+'">'+o[i]+'</button>'}).join('')+'<div class="cw" hidden>'+w+'</div></div>'};
window.key=function(s){return '<div class="keep"><b>Remember</b>'+s+'</div>'};
var NC={'':['#fff','#333','#1b1b1b'],bad:['#fde8e5','#c0392b','#8a1f14'],hl:['#fde68a','#b45309','#5a3a05'],ok:['#eef8f1','#1a7f37','#0f4d22'],dim:['#f3f3f0','#bbb','#999'],blue:['#e8eefc','#2563eb','#1e3a8a']};
var EC={'':'#444',hl:'#d97706',red:'#c0392b',blue:'#2563eb',ok:'#1a7f37',dim:'#bbb'};
window.graph=function(o){
  var r=o.r||22,W=o.w||520,H=o.h||220,s='<svg viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" style="max-width:'+(o.max||W)+'px"><defs>';
  for(var k in EC)s+='<marker id="ar'+(k||'d')+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="'+EC[k]+'"/></marker>';
  s+='</defs>';
  var N=o.nodes;
  (o.edges||[]).forEach(function(e){
    var a=N[e[0]],b=N[e[1]],cls=(e[3]||'').split(' '),col=EC[cls[0]]!==undefined?cls[0]:'',st=EC[col],lab=e[2]||'',bend=e[4]||0,
        dash=cls.indexOf('dash')>=0?' stroke-dasharray="6 4"':'',two=cls.indexOf('both')>=0?' marker-start="url(#ar'+(col||'d')+')"':'';
    var ra=(a[3]||'').indexOf('sq')>=0?r+4:r,rb=(b[3]||'').indexOf('sq')>=0?r+4:r;
    if(e[0]===e[1]){
      var x=a[0],y=a[1];
      s+='<path d="M'+(x-9)+','+(y-ra+2)+' C'+(x-34)+','+(y-ra-46)+' '+(x+34)+','+(y-ra-46)+' '+(x+9)+','+(y-ra+1)+'" fill="none" stroke="'+st+'" stroke-width="2" marker-end="url(#ar'+(col||'d')+')"'+dash+'/>';
      if(lab)s+='<text x="'+x+'" y="'+(y-ra-40)+'" text-anchor="middle" font-size="13" fill="'+st+'" font-weight="600">'+lab+'</text>';
      return;
    }
    var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.sqrt(dx*dx+dy*dy),ux=dx/L,uy=dy/L,px=-uy,py=ux;
    var mx=(a[0]+b[0])/2+px*bend,my=(a[1]+b[1])/2+py*bend;
    var sx,sy,tx,ty;
    if(bend){var d1x=mx-a[0],d1y=my-a[1],l1=Math.sqrt(d1x*d1x+d1y*d1y),d2x=b[0]-mx,d2y=b[1]-my,l2=Math.sqrt(d2x*d2x+d2y*d2y);
      sx=a[0]+d1x/l1*ra;sy=a[1]+d1y/l1*ra;tx=b[0]-d2x/l2*(rb+1);ty=b[1]-d2y/l2*(rb+1);
      s+='<path d="M'+sx+','+sy+' Q'+(mx*2-(sx+tx)/2)+','+(my*2-(sy+ty)/2)+' '+tx+','+ty+'" fill="none" stroke="'+st+'" stroke-width="2" marker-end="url(#ar'+(col||'d')+')"'+two+dash+'/>';
    }else{sx=a[0]+ux*ra;sy=a[1]+uy*ra;tx=b[0]-ux*(rb+1);ty=b[1]-uy*(rb+1);
      s+='<line x1="'+sx+'" y1="'+sy+'" x2="'+tx+'" y2="'+ty+'" stroke="'+st+'" stroke-width="2" marker-end="url(#ar'+(col||'d')+')"'+two+dash+'/>';}
    if(lab){var lx=mx+px*(bend?bend*0.15:0)+(bend?0:px*12),ly=my+py*(bend?bend*0.15:0)+(bend?0:py*12)+4;
      s+='<text x="'+lx+'" y="'+ly+'" text-anchor="middle" font-size="13" font-weight="600" fill="'+st+'" paint-order="stroke" stroke="#fff" stroke-width="4">'+lab+'</text>';}
  });
  for(var id in N){var n=N[id],c=(n[3]||'').split(' '),pal=NC[c.filter(function(z){return NC[z]})[0]||''],lab=n[2]!=null?n[2]:id;
    if(c.indexOf('init')>=0)s+='<line x1="'+(n[0]-r-30)+'" y1="'+n[1]+'" x2="'+(n[0]-r-2)+'" y2="'+n[1]+'" stroke="#1b1b1b" stroke-width="2" marker-end="url(#ard)"/>';
    if(c.indexOf('sq')>=0)s+='<rect x="'+(n[0]-r-4)+'" y="'+(n[1]-r+2)+'" width="'+(2*r+8)+'" height="'+(2*r-4)+'" rx="7" fill="'+pal[0]+'" stroke="'+pal[1]+'" stroke-width="2"/>';
    else s+='<circle cx="'+n[0]+'" cy="'+n[1]+'" r="'+r+'" fill="'+pal[0]+'" stroke="'+pal[1]+'" stroke-width="2"/>';
    s+='<text x="'+n[0]+'" y="'+(n[1]+5)+'" text-anchor="middle" font-size="'+(lab.length>3?12:14)+'" font-weight="700" fill="'+pal[2]+'">'+lab+'</text>';
    if(n[4])s+='<text x="'+n[0]+'" y="'+(n[1]+r+16)+'" text-anchor="middle" font-size="12" fill="#666">'+n[4]+'</text>';}
  return '<div class="gwrap">'+s+'</svg></div>';
};

document.addEventListener('DOMContentLoaded',function(){
  var D=window.POST,K=D.key,S;
  function load(){try{S=JSON.parse(localStorage.getItem(K))||{}}catch(e){S={}}S.done=S.done||{};S.st=S.st||{};S.oe=S.oe||{}}
  load();
  function save(){localStorage.setItem(K,JSON.stringify(S))}
  var app=document.getElementById('app'),nav=document.getElementById('nav');
  document.title=D.course+' · Post-midterm';
  function U(id){return D.units.filter(function(u){return u.id===id})[0]}
  function qsOf(u){return u.qs.map(function(q,i){var o={};for(var k in q)o[k]=q[k];o.id=u.id+'.'+i;o.unit=u;return o})}
  function tex(el){if(window.renderMathInElement)renderMathInElement(el,{delimiters:[{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false}],throwOnError:false})}
  function top(t,back){return '<div class="top"><a href="'+back+'" aria-label="Back">‹</a><h1>'+t+'</h1></div>'}
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.random()*(i+1)|0,t=a[i];a[i]=a[j];a[j]=t}return a}
  var onKey=null;
  document.addEventListener('keydown',function(e){if(onKey)onKey(e)});

  function home(){
    onKey=null;nav.hidden=true;nav.innerHTML='';
    var tot=0;D.units.forEach(function(u){tot+=u.qs.length});
    var nxt=D.units.filter(function(u){return !S.done[u.id]})[0]||D.units[0],cont=S.last&&U(S.last.split('/')[0])&&!S.done[S.last.split('/')[0]]?S.last:nxt.id+'/0';
    app.innerHTML=top(D.course+' · post-midterm','/')+
      '<p class="stat">'+D.scope+'</p>'+
      '<div class="bar" style="justify-content:flex-start;margin:4px 0 12px"><a class="btn dark" href="#/u/'+cont+'">'+(S.last?'Continue learning':'Start learning')+'</a>'+(oePool().length?'<a class="btn" href="#/r">Recall · '+oeDue().length+' due</a>':'')+'<a class="btn" href="#/g/all">Grind all · '+tot+'</a><button class="btn" id="rs">Reset</button></div>'+
      '<div class="lessons">'+D.units.map(function(u,i){
        var q=qsOf(u),ok=q.filter(function(x){return S.st[x.id]&&S.st[x.id].l===1}).length;
        return '<div class="urow"><a href="#/u/'+u.id+'/0" class="'+(S.done[u.id]?'done':'')+'"><b>'+(i+1)+'. '+u.title+'</b><span>'+u.steps.length+' steps · '+u.sub+'</span></a><a class="g" href="#/g/'+u.id+'">'+ok+'/'+q.length+'</a></div>'}).join('')+'</div>';
    document.getElementById('rs').onclick=function(){if(confirm('Reset all '+D.course+' post-midterm progress?')){localStorage.removeItem(K);load();G=null;home()}};
    tex(app);
  }

  function learn(id,k){
    var u=U(id);if(!u){location.hash='#/';return}
    k=Math.max(0,Math.min(+k||0,u.steps.length-1));
    onKey=function(e){
      if(e.key==='ArrowRight'){var n=nav.querySelector('.dark');if(n)location.hash=n.getAttribute('href')}
      if(e.key==='ArrowLeft'){location.hash=nav.querySelector('a').getAttribute('href')}};
    app.innerHTML=top(u.title,'#/')+'<p class="stat" style="text-align:center;margin:0">'+(k+1)+' / '+u.steps.length+'</p><div class="dots">'+u.steps.map(function(_,i){return '<i class="'+(i<=k?'on':'')+'"></i>'}).join('')+'</div><div class="card step">'+u.steps[k]+'</div>';
    [].forEach.call(app.querySelectorAll('.wnext'),function(b){b.onclick=function(){var n=b.parentNode.querySelector('.ws[hidden]');if(n){n.hidden=false}if(!b.parentNode.querySelector('.ws[hidden]'))b.remove()}});
    [].forEach.call(app.querySelectorAll('.chk'),function(c){var a=+c.dataset.a,dn=false;[].forEach.call(c.querySelectorAll('.copt'),function(b){b.onclick=function(){if(dn)return;dn=true;var i=+b.dataset.i;
      [].forEach.call(c.querySelectorAll('.copt'),function(x){if(+x.dataset.i===a)x.classList.add('right');else if(x===b)x.classList.add('wrong')});c.querySelector('.cw').hidden=false}})});
    S.last=id+'/'+k;save();
    if(k===u.steps.length-1){S.done[id]=1;save()}
    nav.hidden=false;
    nav.innerHTML='<a class="btn" href="'+(k?'#/u/'+id+'/'+(k-1):'#/')+'">Back</a>'+(k<u.steps.length-1?'<a class="btn dark" href="#/u/'+id+'/'+(k+1)+'">Next</a>':'<a class="btn dark" href="#/g/'+id+'">Grind '+u.qs.length+' →</a>');
    tex(app);window.scrollTo(0,0);
  }

  var G=null;
  function grind(id){
    var pool=id==='all'?[].concat.apply([],D.units.map(qsOf)):(U(id)?qsOf(U(id)):[]);
    if(!pool.length){location.hash='#/';return}
    if(!G||G.id!==id||G.i>=G.q.length){
      var sc=function(q){var s=S.st[q.id];return !s?1:(s.l===0?0:2)};
      G={id:id,q:shuffle(pool.slice()).sort(function(a,b){return sc(a)-sc(b)}),i:0,ok:0,n:0};
    }
    show();
  }
  function show(){
    nav.hidden=true;nav.innerHTML='';var q=G.q[G.i],title=G.id==='all'?'Grind all':U(G.id).title;
    if(!q){
      onKey=null;
      app.innerHTML=top('Done','#/')+'<div class="card"><div class="q">'+G.ok+' / '+G.n+' right</div><div class="bar"><a class="btn" href="#/">Units</a><button class="btn dark" id="ag">Again</button></div></div>';
      var gid=G.id;document.getElementById('ag').onclick=function(){G=null;grind(gid)};return;
    }
    var order=q.o.map(function(_,i){return i});if(!q.fix)shuffle(order);
    var miss=S.st[q.id]&&S.st[q.id].l===0;
    app.innerHTML=top(title,'#/')+'<p class="stat">'+(G.i+1)+' / '+G.q.length+' · '+G.ok+' right'+(miss?' · <span class="bad">missed before</span>':'')+'</p>'+
      '<div class="card"><span class="tag">'+q.unit.title+'</span><div class="q">'+q.q+'</div><div id="os">'+
      order.map(function(oi,k){return '<button class="opt" data-i="'+oi+'"><span class="k">'+(k+1)+'</span><span class="ot">'+q.o[oi]+'</span></button>'}).join('')+
      '</div><div id="why"></div><div class="bar"><button class="btn" id="sk">Skip</button><button class="btn dark" id="nx" disabled>Next</button></div></div>';
    var done=false,btns=[].slice.call(app.querySelectorAll('.opt'));
    function pick(oi){
      if(done)return;done=true;var ok=oi===q.a;
      btns.forEach(function(b){var i=+b.dataset.i;if(i===q.a)b.classList.add('right');else if(i===oi)b.classList.add('wrong')});
      var s=S.st[q.id]||{r:0,w:0};s.l=ok?1:0;ok?s.r++:s.w++;S.st[q.id]=s;save();
      G.n++;if(ok)G.ok++;else if(!q.re){var c={};for(var k in q)c[k]=q[k];c.re=1;G.q.push(c)}
      var w=document.getElementById('why');w.innerHTML='<div class="why"><b>'+(ok?'Right.':'Answer: ')+'</b>'+(ok?'':'<span class="ot">'+q.o[q.a]+'</span>')+'<div class="wt">'+q.w+'</div></div>';
      tex(w);var nx=document.getElementById('nx');nx.disabled=false;nx.focus({preventScroll:true});
    }
    btns.forEach(function(b){b.onclick=function(){pick(+b.dataset.i)}});
    function next(){G.i++;show();window.scrollTo(0,0)}
    document.getElementById('nx').onclick=next;document.getElementById('sk').onclick=next;
    onKey=function(e){var n=+e.key;if(n>=1&&n<=btns.length&&!done)pick(+btns[n-1].dataset.i);else if((e.key==='Enter'||e.key==='ArrowRight')&&done){e.preventDefault();next()}};
    tex(app);
  }


  function oePool(){var a=[];D.units.forEach(function(u){(u.oe||[]).forEach(function(x,i){a.push({id:u.id+'~'+i,u:u,q:x[0],a:x[1]})})});return a}
  function oeDue(){var now=Date.now(),seen=D.units.filter(function(u){return S.done[u.id]||(S.last||'').split('/')[0]===u.id}).map(function(u){return u.id});
    return oePool().filter(function(x){var r=S.oe[x.id];return r?r.t<=now:seen.indexOf(x.u.id)>=0})}
  var R=null,GAP=[0,1,3,7,16,35];
  function recall(){
    onKey=null;nav.hidden=true;nav.innerHTML='';
    if(!R){var d=shuffle(oeDue()).sort(function(a,b){return ((S.oe[a.id]||{}).b||0)-((S.oe[b.id]||{}).b||0)}).slice(0,10);R={q:d,i:0,ok:0}}
    if(!R.q.length){app.innerHTML=top('Recall','#/')+'<div class="card"><div class="q">Nothing due.</div><p class="note">Recall pulls prompts from units you have started. Start a unit, or come back tomorrow.</p></div>';R=null;return}
    if(R.i>=R.q.length){app.innerHTML=top('Recall','#/')+'<div class="card"><div class="q">'+R.ok+' / '+R.q.length+' solid</div><p class="note">Misses come back next session. Solid ones come back in a few days.</p><div class="bar"><a class="btn dark" href="#/">Done</a></div></div>';R=null;return}
    var x=R.q[R.i],rec=S.oe[x.id]||{b:0};
    app.innerHTML=top('Recall','#/')+'<p class="stat">'+(R.i+1)+' / '+R.q.length+'</p><div class="card"><span class="tag">'+x.u.title+'</span><div class="q">'+x.q+'</div><p class="note">Say or write your answer first. Then check.</p><div class="why" id="ra" hidden>'+x.a+'</div><div class="bar" id="rb"><button class="btn dark" id="rs2">Show answer</button></div></div>';
    document.getElementById('rs2').onclick=function(){document.getElementById('ra').hidden=false;
      document.getElementById('rb').innerHTML='<button class="btn" id="rn">Not yet</button><button class="btn dark" id="ry">Got it</button>';
      document.getElementById('rn').onclick=function(){S.oe[x.id]={b:0,t:Date.now()};save();R.i++;recall()};
      document.getElementById('ry').onclick=function(){var b=Math.min(rec.b+1,GAP.length-1);S.oe[x.id]={b:b,t:Date.now()+GAP[b]*864e5};save();R.ok++;R.i++;recall()};tex(app)};
    tex(app);
  }
  function route(){
    var p=(location.hash||'#/').slice(2).split('/');
    if(p[0]==='u')learn(p[1],p[2]);else if(p[0]==='g')grind(p[1]);else if(p[0]==='r')recall();else{R=null;home()}
  }
  window.addEventListener('hashchange',route);route();
});
})();
