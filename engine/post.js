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

var ic=function(d){return '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
var ICON={
  dash:ic('<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>'),
  list:ic('<path d="M3 4h10M3 8h10M3 12h6"/>'),
  redo:ic('<path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5V5h-2.5"/>'),
  x:ic('<circle cx="8" cy="8" r="5.5"/><path d="M6 6l4 4M10 6l-4 4"/>'),
  doc:ic('<path d="M4.5 2.5h5l2 2v9h-7z"/><path d="M6.5 7h3M6.5 9.5h3"/>'),
  trash:ic('<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5"/>'),
  play:ic('<path d="M5 3.5v9l7.5-4.5z"/>'),
  check:ic('<path d="M3.5 8.5l3 3 6-7"/>'),
  menu:ic('<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/>'),
  book:ic('<path d="M3 3.5h4a1.5 1.5 0 0 1 1.5 1.5v8.5A1.2 1.2 0 0 0 7.3 12.3H3z"/><path d="M13 3.5H9.5A1 1 0 0 0 8.5 4.5v9a1.2 1.2 0 0 1 1.2-1.2H13z"/>'),
  ext:ic('<path d="M9.5 2.5h4v4M13.5 2.5L8 8M11.5 9.5v4h-9v-9h4"/>'),
  clip:ic('<path d="M10.5 5.5l-4.3 4.3a1.3 1.3 0 0 0 1.8 1.8l4.6-4.6a2.6 2.6 0 0 0-3.7-3.7L4.3 7.9a3.9 3.9 0 0 0 5.5 5.5l3.2-3.2"/>'),
  archive:ic('<rect x="2.5" y="3" width="11" height="3" rx=".8"/><path d="M3.5 6v6.5h9V6M6.5 8.5h3"/>'),
  panel:ic('<rect x="2.5" y="3" width="11" height="10" rx="1.5"/><path d="M6.5 3v10"/>')
};
var EXAM={'ECE 203':'2026-12-17','ECE 207':'2026-12-19','ECE 208':'2026-12-15','ECE 224':'2026-12-22','ECE 252':'2026-12-13'};
var HERO={'ECE 203':'bars','ECE 207':'gears','ECE 208':'tree','ECE 224':'chip','ECE 252':'cores'};
var UART={joint:'bars',indep:'toggle',sum:'layers',cond:'lens',bvn:'range',jac:'gears',cov:'hash',condE:'tree',mgf:'key',limit:'rocket',
  lap:'flask',pf:'pages',ode:'gears',circ:'chip',stab:'balloon',blk:'layers',freq:'bars',
  reach:'tree',rel:'pipe',sets:'box',quant:'lens',symb:'gate',front:'rocket',
  enc:'binary',async:'terminal',sync:'gears',usb:'chip',dac:'bars',adc:'range',aper:'lens',bus:'pipe',arb:'key',dma:'disk',
  pat:'toggle',pc:'pipe',rw:'books',dl:'gate',avoid:'key',detect:'lens',classic:'cards',cv:'bulb',tools:'flask',dist:'fork',fs:'disk',sel:'terminal',curl:'rocket',aio:'bolt'};
var CYC=['notebook','cache','pages','heap','layers','hash','box','range','fork','cores','disk','sticky','key','terminal'];
function art(n,size){return window.ART?ART.tile(n,size):''}
function ill(n){return window.ART?ART.svg(n):''}

document.addEventListener('DOMContentLoaded',function(){
  var D=window.POST,K=D.key,S;
  function load(){try{S=JSON.parse(localStorage.getItem(K))||{}}catch(e){S={}}S.done=S.done||{};S.st=S.st||{};S.oe=S.oe||{}}
  load();
  function save(){localStorage.setItem(K,JSON.stringify(S))}
  var app=document.getElementById('app'),nav=document.getElementById('nav');
  var side=document.createElement('aside');side.className='side';side.id='side';document.body.insertBefore(side,app);
  var scrim=document.createElement('div');scrim.className='scrim';document.body.insertBefore(scrim,app);
  scrim.onclick=function(){document.body.classList.remove('side-open')};
  document.title=D.course;
  var PRE=D.pre||[];
  function U(id){return D.units.concat(PRE).filter(function(u){return u.id===id})[0]}
  function uix(u){var i=D.units.indexOf(u);return i>=0?i:PRE.indexOf(u)}
  function isPre(u){return PRE.indexOf(u)>=0}
  function preOpen(){return localStorage.getItem('pre-open')==='1'}
  function subj(u){return UART[u.id]||CYC[uix(u)%CYC.length]}
  function qsOf(u){return u.qs.map(function(q,i){var o={};for(var k in q)o[k]=q[k];o.id=q.id||u.id+'.'+i;o.unit=u;return o})}
  function allQs(){return [].concat.apply([],D.units.map(qsOf))}
  /* pre-midterm questions (the old drill bank), tracked in the same S.st under ids pre.<n> */
  var PREQ=null;
  function preQs(){if(PREQ)return PREQ;var B=window.MCQ_PRE||{mcq:[],topics:{}};PREQ=[];
    B.mcq.forEach(function(m,i){if(m[0]==='opt')return;PREQ.push({id:'pre.'+i,q:m[1],o:m[2],a:m[3],w:m[4]||'',off:(D.offTopics||[]).indexOf(m[0])>=0,unit:{title:B.topics[m[0]]||m[0]}})});return PREQ}
  var SCOPES=['pre','post','both'];
  function scopeQs(sc){return sc==='pre'?preQs():sc==='both'?allQs().concat(preQs()):allQs()}
  function curScope(){var v=localStorage.getItem('prac-scope');return SCOPES.indexOf(v)>=0?v:'post'}
  function unseen(a){return a.filter(function(q){return !S.st[q.id]}).length}
  function missed(){return allQs().concat(preQs()).filter(function(q){return S.st[q.id]&&S.st[q.id].l===0})}
  function okOf(u){return qsOf(u).filter(function(x){return S.st[x.id]&&S.st[x.id].l===1}).length}
  function clean(t){return t.replace(/<[^>]+>/g,'').trim()}
  function stepTitle(s,i,u){
    var h=/<h3[^>]*>([\s\S]*?)<\/h3>/.exec(s),t=/<span class="tag">([\s\S]*?)<\/span>/.exec(s),w=/class="(?:wh|ch)">([\s\S]*?)<\/div>/.exec(s),b=/<b>([\s\S]*?)<\/b>/.exec(s);
    var r=h?clean(h[1]):t?clean(t[1]):w?clean(w[1]):b?clean(b[1]):'Step '+(i+1);
    if(u&&h&&t&&i>0&&u.steps.slice(0,i).some(function(x,j){return stepTitle(x,j)===r}))r=clean(t[1]);
    return r}
  function tex(el){if(window.renderMathInElement)renderMathInElement(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false},{left:'$',right:'$',display:false}],throwOnError:false})}
  function top(t,back,right){return '<div class="top"><button class="menu" id="mn" aria-label="Show sidebar">'+ICON.panel+'</button>'+(back?'<a class="bk" href="'+back+'" aria-label="Back">‹</a>':'')+'<div class="tt">'+t+'</div>'+(right||'')+'</div>'}
  /* sidebar: a drawer on narrow screens, collapsible on wide ones (remembered; Cmd/Ctrl+\\ toggles) */
  function wide(){return innerWidth>900}
  function setCollapsed(on){document.body.classList.toggle('side-collapsed',on);try{localStorage.setItem('side-collapsed',on?'1':'')}catch(e){}}
  try{if(localStorage.getItem('side-collapsed'))document.body.classList.add('side-collapsed')}catch(e){}
  function toggleSide(){if(wide())setCollapsed(!document.body.classList.contains('side-collapsed'));else document.body.classList.toggle('side-open')}
  document.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key==='\\'){e.preventDefault();toggleSide()}});
  function paint(html,cls){app.innerHTML=html.replace('<!--page-->','');var m=document.getElementById('mn');if(m){m.onclick=toggleSide;m.title='Show sidebar'}}
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.random()*(i+1)|0,t=a[i];a[i]=a[j];a[j]=t}return a}
  function days(){var d=EXAM[D.course];if(!d)return null;var t=new Date(d+'T09:00:00'),n=new Date();n.setHours(0,0,0,0);return Math.round((new Date(d+'T00:00:00')-n)/864e5)}
  function nb(n){return n?'<span class="n">'+n+'</span>':''}
  var onKey=null;
  document.addEventListener('keydown',function(e){if(onKey&&!/INPUT|TEXTAREA/.test((e.target||{}).tagName||''))onKey(e)});

  function sidebar(cur,curStep){
    var due=oePool().length?oeDue().length:0,mi=missed().length;
    function si(href,i,t,m,on){return '<a class="si'+(on?' on':'')+'" href="'+href+'"><span class="si-i">'+i+'</span><span class="si-t">'+t+'</span>'+(m?'<span class="si-m">'+m+'</span>':'')+'</a>'}
    var h='<div class="side-top">'+switcher()+'<button class="side-col" id="sc" aria-label="Hide sidebar" title="Hide sidebar">'+ICON.panel+'</button></div><nav class="side-nav">'+
      si('#/',ICON.dash,'Overview','',cur==='home')+
      si('#/study',ICON.play,'Study',(function(){try{return dueItems().length||''}catch(e){return ''}})(),cur==='study')+
      '<div class="sh">Practice by type</div>'+
      si('#/g/all/'+curScope(),ICON.list,'Practice','',cur==='g:all')+
      (oePool().length?si('#/r',ICON.redo,'Recall',due||'',cur==='r'):'')+
      (mi?si('#/g/missed',ICON.x,'Missed',mi,cur==='g:missed'):'')+
      '<div class="sh">Units</div>';
    function urow(u,i){
      var on=cur==='u:'+u.id;
      h+='<a class="si'+(on?' on':'')+'" href="#/m/'+u.id+'"><span class="si-i si-n">'+(i+1)+'</span><span class="si-t">'+u.title+(u.off?'<span class="uopt">Optional</span>':'')+'</span>'+(S.done[u.id]?'<span class="si-m">✓</span>':'')+'</a>';
      if(on)h+='<div class="si-sub">'+u.steps.map(function(s,k){return '<a class="si'+(curStep===k?' on':'')+'" href="#/u/'+u.id+'/'+k+'"><span class="si-t">'+stepTitle(s,k)+'</span></a>'}).join('')+(qsOf(u).length?'<a class="si'+(curStep==='g'?' on':'')+'" href="#/g/'+u.id+'"><span class="si-t">Practice</span></a>':'')+'</div>';
    }
    D.units.filter(function(u){return !u.aid}).forEach(urow);
    if(PRE.length){var po=preOpen()||PRE.some(function(u){return cur==='u:'+u.id});
      h+='<button class="sh sh-t'+(po?' open':'')+'" id="pre-t" aria-expanded="'+po+'">Pre-midterm'+CARET+'</button>';
      if(po)PRE.forEach(urow)}
    h+='</nav><div class="side-foot">'+(D.notesPdf?si('#/notes',ICON.book,'Course notes','',cur==='notes'):'')+(D.aids?si('#/u/x-aids/0',ICON.clip,'Aids','',cur==='u:x-aids'):'')+si('/review',ICON.archive,'Legacy pre-midterm','',false)+'<a class="si" href="#" id="rs">'+'<span class="si-i">'+ICON.trash+'</span><span class="si-t">Reset progress</span></a></div>';
    side.innerHTML=h;tex(side);var on=side.querySelector('.si-sub .si.on')||side.querySelector('.si.on');if(on&&on.scrollIntoViewIfNeeded)on.scrollIntoViewIfNeeded(false);
    var pt=document.getElementById('pre-t');if(pt)pt.onclick=function(){localStorage.setItem('pre-open',preOpen()?'':'1');pt.classList.toggle('open');sidebar(cur,curStep)};
    wireSwitcher();var sc=document.getElementById('sc');if(sc)sc.onclick=function(){if(wide())setCollapsed(true);else document.body.classList.remove('side-open')};
    document.getElementById('rs').onclick=function(e){e.preventDefault();if(confirm('Reset all '+D.course+' progress?')){localStorage.removeItem(K);load();G=null;R=null;location.hash='#/';route()}};
  }


  /* course switcher: the course name at the top left opens every course; each keeps its own progress and Ask thread */
  var ALL=[['ECE 252','Systems Programming','2026-12-13'],['ECE 208','Logic and Computation','2026-12-15'],['ECE 203','Probability','2026-12-17'],['ECE 207','Signals and Systems','2026-12-19'],['ECE 224','Embedded Systems','2026-12-22']];
  var CARET='<svg class="caret" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>';
  var CHEV='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6.5L8 3.5l3 3M5 9.5l3 3 3-3"/></svg>';
  function courseHref(c){var slug=c.replace(' ','').toLowerCase();return /wzeng\.dev$/.test(location.hostname)?'/'+slug+'/':'../../'+c.replace(' ','')+'/site/'}
  function switcher(){
    var t0=new Date();t0.setHours(0,0,0,0);
    return '<div class="csw"><button class="brand csw-b" id="csw" aria-haspopup="true" aria-expanded="false"><span>'+D.course+'</span>'+CHEV+'</button><div class="csw-pop" id="csw-pop" hidden>'+
      ALL.map(function(c){var n=Math.round((new Date(c[2]+'T00:00:00')-t0)/864e5),on=c[0]===D.course;
        return '<a class="csw-i'+(on?' on':'')+'" href="'+courseHref(c[0])+'"><span class="csw-t"><b>'+c[0]+'</b><small>'+c[1]+'</small></span><span class="csw-m">'+(n>=0?n+'d':'done')+'</span></a>'}).join('')+'</div></div>';
  }
  function wireSwitcher(){
    var b=document.getElementById('csw'),pop=document.getElementById('csw-pop');if(!b)return;
    b.onclick=function(e){e.stopPropagation();pop.hidden=!pop.hidden;b.setAttribute('aria-expanded',!pop.hidden)};
    if(!wireSwitcher.done){wireSwitcher.done=1;document.addEventListener('click',function(e){var p=document.getElementById('csw-pop');if(p&&!p.hidden&&!e.target.closest('.csw')){p.hidden=true;document.getElementById('csw').setAttribute('aria-expanded',false)}});
      document.addEventListener('keydown',function(e){var p=document.getElementById('csw-pop');if(e.key==='Escape'&&p&&!p.hidden){p.hidden=true}})}
    try{localStorage.setItem('study-last',D.course.replace(' ','').toLowerCase())}catch(x){}
  }

  function contHref(){var nxt=D.units.filter(function(u){return !S.done[u.id]})[0]||D.units[0];
    return S.last&&U(S.last.split('/')[0])&&!S.done[S.last.split('/')[0]]?S.last:nxt.id+'/0'}

  function home(){
    onKey=null;nav.hidden=true;nav.innerHTML='';sidebar('home');MROWST=null;
    var tot=allQs().length,dn=D.units.filter(function(u){return S.done[u.id]}).length,dl=days(),cont=contHref(),cu=U(cont.split('/')[0]);
    var due=oePool().length?oeDue().length:0,mi=missed().length;
    var ex=EXAM[D.course]?new Date(EXAM[D.course]+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'';
    var exl=EXAM[D.course]?'Final exam · '+new Date(EXAM[D.course]+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})+(EXAMAT[D.course]?', '+EXAMAT[D.course]:''):'';
    paint(top('Overview')+'<div class="page fade"><div class="page-h hero"><div><h1 class="h1">'+D.course+'</h1>'+(exl?'<div class="exl">'+exl+'</div>':'')+'</div>'+
      (window.ART?ART.hero(HERO[D.course]||'books'):'')+'</div>'+statStrip()+studyCard()+
      (D.examNotes&&D.examNotes.length?'<details class="exn"'+(localStorage.getItem('exn-'+D.course)?'':' open')+'><summary>About the final</summary><ul>'+D.examNotes.map(function(n){return '<li>'+n+'</li>'}).join('')+'</ul></details>':'')+
      (D.aids?'<div class="aids"><div class="aids-h">Exam aids</div><ul>'+D.aids.rules.map(function(n){return '<li>'+n+'</li>'}).join('')+'</ul>'+(D.aids.files.length?'<div class="aids-f">'+D.aids.files.map(function(f,i){return '<a class="aid" href="#/u/x-aids/'+i+'">'+f[0]+'<span>Open</span></a>'}).join('')+'</div>':'')+'</div>':'')+
      '<h2 class="h2">Units</h2><div class="panel">'+D.units.filter(function(u){return !u.aid}).map(mrow).join('')+'</div>'+
      (PRE.length?'<button class="h2 h2-t'+(preOpen()?' open':'')+'" id="pre-h">Pre-midterm'+CARET+'<span class="h2-m">'+PRE.length+' units</span></button>'+(preOpen()?'<div class="panel">'+PRE.map(mrow).join('')+'</div>':''):'')+'</div>');
    var ex=app.querySelector('.exn');if(ex)ex.ontoggle=function(){localStorage.setItem('exn-'+D.course,ex.open?'':'1')};
    var ph=document.getElementById('pre-h');if(ph)ph.onclick=function(){localStorage.setItem('pre-open',preOpen()?'':'1');home()};
    tex(app);
  }

  function mrow(u){var n=qsOf(u).length,ok=okOf(u),tr=S.done[u.id]&&n&&ok===n?ICON.check:(ok?'<b>'+ok+'</b> of '+n:''),st=(MROWST||(MROWST=stats()))[u.id];
    return '<a class="mrow'+(S.done[u.id]?' done':'')+'" href="#/m/'+u.id+'">'+art(subj(u),'sm')+'<span class="mrow-b"><span class="mrow-t">'+u.title+(u.off?'<span class="uopt">Optional</span>':'')+'</span>'+(u.sub&&isPre(u)?'<span class="mrow-s">'+u.sub+'</span>':'')+'</span><span class="mrow-c">'+tr+'</span>'+(/^x-|^p-mid/.test(u.id)?'':meter(pOf(st),st&&st.w>=1))+'</a>'}
  var MROWST=null;
  function unit(id){
    var u=U(id);if(!u){location.hash='#/';return}
    onKey=null;nav.hidden=true;nav.innerHTML='';sidebar('u:'+id);
    var at=S.last&&S.last.split('/')[0]===id?+S.last.split('/')[1]:0,lbl=S.done[id]?'Review':(S.last&&S.last.split('/')[0]===id?'Continue':'Start'),ok=okOf(u);
    paint(top((isPre(u)?'Pre-midterm · ':'Unit ')+(uix(u)+1),'#/')+'<div class="page fade"><div class="page-h hero"><div><h1 class="h1">'+u.title+'</h1><div class="bar">'+
      (qsOf(u).length?'<a class="btn" href="#/g/'+id+'">Practice'+nb(qsOf(u).length)+'</a>':'')+'<a class="btn dark" href="#/u/'+id+'/'+(S.done[id]?0:at)+'">'+lbl+'</a></div>'+
      (ok?'<div class="facts"><span class="fact"><span><b>'+ok+'</b>/'+qsOf(u).length+' right</span></span></div>':'')+
      '<div class="also">'+(recallSet(id).length?'<a href="#/r/'+id+'">Recall'+nb(recallSet(id).length)+'</a>':'')+'<a href="#" id="ureset">Reset</a></div></div>'+art(subj(u),'xl')+'</div>'+
      '<h2 class="h2">Steps</h2><div class="panel">'+u.steps.map(function(s,k){var past=S.done[id]||(S.last&&S.last.split('/')[0]===id&&k<at);
        return '<a class="mrow" href="#/u/'+id+'/'+k+'"><span class="mrow-n">'+(past?ICON.check:(k+1))+'</span><span class="mrow-b"><span class="mrow-t">'+stepTitle(s,k)+'</span></span></a>'}).join('')+'</div></div>');
    document.getElementById('ureset').onclick=function(e){e.preventDefault();resetUnit(id)};
    tex(app);
  }

  /* interactive bits inside a lesson step: walkthrough "Next" buttons and inline checks */
  function wireStep(){
    [].forEach.call(app.querySelectorAll('.wnext'),function(b){b.textContent='Next';b.onclick=function(){var n=b.parentNode.querySelector('.ws[hidden]');if(n){n.hidden=false;tex(n)}if(!b.parentNode.querySelector('.ws[hidden]'))b.remove()}});
    [].forEach.call(app.querySelectorAll('.chk'),function(c){var a=+c.dataset.a,dn=false;[].forEach.call(c.querySelectorAll('.copt'),function(b){b.onclick=function(){if(dn)return;dn=true;var i=+b.dataset.i;
      [].forEach.call(c.querySelectorAll('.copt'),function(x){if(+x.dataset.i===a)x.classList.add('right');else if(x===b)x.classList.add('wrong')});c.querySelector('.cw').hidden=false}})});
  }
  function learn(id,k){
    var u=U(id);if(!u){location.hash='#/';return}
    k=Math.max(0,Math.min(+k||0,u.steps.length-1));
    sidebar('u:'+id,k);
    onKey=function(e){
      if(e.key==='ArrowRight'){var n=nav.querySelector('.dark');if(n)location.hash=n.getAttribute('href')}
      if(e.key==='ArrowLeft'){location.hash=nav.querySelector('a').getAttribute('href')}};
    paint(top(u.title,'#/m/'+id,'<span class="meta">'+(k+1)+'/'+u.steps.length+'</span>')+'<div class="page read fade"><div class="steps">'+u.steps.map(function(_,i){return '<a href="#/u/'+id+'/'+i+'" class="'+(i<k?'past':i===k?'on':'')+'" aria-label="Step '+(i+1)+'"></a>'}).join('')+'</div><div class="step">'+u.steps[k]+'</div></div>');
    wireStep();
    S.last=id+'/'+k;save();
    if(k===u.steps.length-1){S.done[id]=1;save()}
    nav.hidden=false;
    nav.innerHTML='<a class="btn" href="'+(k?'#/u/'+id+'/'+(k-1):'#/m/'+id)+'">Back</a>'+(k<u.steps.length-1?'<a class="btn dark" href="#/u/'+id+'/'+(k+1)+'">Next</a>':(u.qs.length?'<a class="btn dark" href="#/g/'+id+'">Practice</a>':'<a class="btn dark" href="#/">Done</a>'));
    tex(app);window.scrollTo(0,0);
  }

  /* scratch canvas beside questions: one persistent canvas per course, toggled from the top bar */
  var SCR=null,SCRHOST=null;
  function scrOpen(){var v=localStorage.getItem('scratch-open');return v==null?innerWidth>=1100:v==='1'}
  function scrBtn(){return window.Scratch?'<button class="tl scr-tg'+(scrOpen()?' on':'')+'" id="scr-tg" title="Scratch canvas">'+SCRICON+'<span>Scratch</span></button>':''}
  var SCRICON='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z"/></svg>';
  function qwrap(inner){return '<div class="qwrap'+(window.Scratch&&scrOpen()?' sc-on':'')+'"><div class="qcol">'+inner+'</div><div class="qscr" id="qscr"></div></div>'}
  function mountScr(){var t=document.getElementById('scr-tg'),slot=document.getElementById('qscr');if(!window.Scratch||!slot)return;
    if(t)t.onclick=function(){localStorage.setItem('scratch-open',scrOpen()?'0':'1');t.classList.toggle('on',scrOpen());var w=app.querySelector('.qwrap');if(w)w.classList.toggle('sc-on',scrOpen());app.querySelector('.page').classList.toggle('wide',scrOpen());place()};
    function place(){if(!scrOpen())return;if(!SCRHOST){SCRHOST=document.createElement('div');SCRHOST.className='scr';slot.appendChild(SCRHOST);SCR=new Scratch(SCRHOST,D.course.replace(' ','').toLowerCase()+'-scratch')}else{slot.appendChild(SCRHOST);SCR.refresh()}}
    place()}
  var G=null;
  function grind(id,scope){
    if(id==='all'){scope=SCOPES.indexOf(scope)>=0?scope:curScope();localStorage.setItem('prac-scope',scope)}else scope='';
    var pool=id==='all'?scopeQs(scope):id==='missed'?missed():(U(id)?qsOf(U(id)):[]);
    if(!pool.length&&!(G&&G.id===id&&G.sc===scope)){location.hash=id==='all'&&scope!=='both'?'#/g/all/both':'#/';return}
    if(!G||G.id!==id||G.sc!==scope||G.i>=G.q.length&&G.fin){
      /* unseen first, then ones you missed, then ones you got right */
      var sc=function(q){var s=S.st[q.id];return (q.off?3:0)+(!s?0:(s.l===0?1:2))};
      G={id:id,sc:scope,q:shuffle(pool.slice()).sort(function(a,b){return sc(a)-sc(b)}),i:0,ok:0,n:0};
    }
    show();
  }
  function scopeSeg(){if(G.id!=='all')return '';
    return '<div class="seg rseg pseg">'+[['pre','Pre'],['post','Post'],['both','All']].map(function(x){var a=scopeQs(x[0]);
      return '<a class="'+(G.sc===x[0]?'on':'')+'" href="#/g/all/'+x[0]+'" title="'+(a.length-unseen(a))+' of '+a.length+' done">'+x[1]+'</a>'}).join('')+'</div>'}
  function doneLine(){if(G.id!=='all')return '';var a=scopeQs(G.sc),u=unseen(a);return '<span class="pdone">'+(u?u+' new · ':'')+(a.length-u)+'/'+a.length+' done</span>'}
  function gTitle(){return G.id==='all'?'Practice':G.id==='missed'?'Missed':U(G.id).title}
  function show(){
    nav.hidden=true;nav.innerHTML='';var q=G.q[G.i];
    sidebar(G.id==='all'||G.id==='missed'?'g:'+G.id:'u:'+G.id,G.id==='all'||G.id==='missed'?null:'g');
    var back=G.id==='all'||G.id==='missed'?'#/':'#/m/'+G.id;
    if(!q){
      onKey=function(e){if(e.key==='Enter'){e.preventDefault();again()}};G.fin=1;
      paint(top(gTitle(),back,scopeSeg())+'<div class="page fade"><div class="end-state">'+ill('trophy')+'<div class="q">'+G.ok+' / '+G.n+' right</div>'+doneLine()+'<div class="bar end"><a class="btn" href="'+back+'">Back</a><button class="btn dark" id="ag">Another round</button></div></div></div>');
      var gid=G.id;function again(){G=null;grind(gid)}document.getElementById('ag').onclick=again;return;
    }
    var order=q.o.map(function(_,i){return i});if(!q.fix)shuffle(order);
    var miss=S.st[q.id]&&S.st[q.id].l===0,mixed=G.id==='all'||G.id==='missed';
    paint(top(gTitle(),back,scopeSeg()+scrBtn())+'<div class="page fade'+(window.Scratch&&scrOpen()?' wide':'')+'">'+qwrap('<div class="qhead"><div class="prog"><i style="width:'+(100*G.i/G.q.length)+'%"></i></div>'+(miss?'<span class="qbad">Missed</span>':'')+'<span class="ctr">'+(G.i+1)+'/'+G.q.length+'</span></div>'+
      (q.off&&!mixed?'<div class="qmeta"><span class="qopt">Optional · not on the final</span></div>':'')+(mixed?'<div class="qmeta"><span class="tag">'+q.unit.title+'</span>'+(q.off?'<span class="qopt">Optional · not on the final</span>':'')+(S.st[q.id]?'':'<span class="qnew">New</span>')+doneLine()+'</div>':'')+'<div class="q">'+q.q+'</div><div id="os">'+
      order.map(function(oi,k){return '<button class="opt" data-i="'+oi+'"><span class="k">'+(k+1)+'</span><span class="ot">'+q.o[oi]+'</span></button>'}).join('')+
      '</div><div id="why"></div><div class="bar end"><button class="btn" id="sk">Skip</button><button class="btn dark" id="nx" disabled>Next</button></div>')+'</div>');
    mountScr();
    var done=false,btns=[].slice.call(app.querySelectorAll('.opt'));
    function pick(oi){
      if(done)return;done=true;var ok=oi===q.a;
      btns.forEach(function(b){var i=+b.dataset.i;if(i===q.a)b.classList.add('right');else if(i===oi)b.classList.add('wrong')});
      var s=S.st[q.id]||{r:0,w:0};s.l=ok?1:0;ok?s.r++:s.w++;S.st[q.id]=s;if(!q.re&&window.__srHook)__srHook(q.id,ok?1:0);save();
      var pd=app.querySelector('.qmeta .pdone');if(pd)pd.outerHTML=doneLine();var nw=app.querySelector('.qnew');if(nw)nw.remove();
      G.n++;if(ok)G.ok++;else if(!q.re){var c={};for(var k in q)c[k]=q[k];c.re=1;G.q.push(c)}
      document.getElementById('os').classList.add('answered');
      var w=document.getElementById('why');w.innerHTML='<div class="sol '+(ok?'ok':'bad')+'"><div class="sol-h"><span class="sol-i">'+(ok?'✓':'✕')+'</span>'+(ok?'Correct':'Not quite')+'</div>'+
        (ok?'':'<div class="sol-a"><span class="sol-l">Answer</span><span class="sol-v">'+q.o[q.a]+'</span></div>')+
        (q.w?'<div class="sol-w">'+q.w+'</div>':'')+'<div class="sol-f">'+(window.aiAsk?'<a href="#" id="sol-ask">Ask why</a>':'')+'<span class="sol-k">Enter for next</span></div></div>';
      var sa=document.getElementById('sol-ask');if(sa)sa.onclick=function(e){e.preventDefault();aiAsk('Question: '+clean(q.q)+'\nOptions: '+q.o.map(function(x,i){return (i+1)+') '+clean(x)}).join(' | ')+'\nI picked: '+clean(q.o[oi])+'\nCorrect: '+clean(q.o[q.a])+'\nExplanation given: '+clean(q.w||''),'Explain why')};
      tex(w);var nx=document.getElementById('nx');nx.disabled=false;nx.focus({preventScroll:true});
    }
    btns.forEach(function(b){b.onclick=function(){pick(+b.dataset.i)}});
    function next(){G.i++;show();window.scrollTo(0,0)}
    document.getElementById('nx').onclick=next;document.getElementById('sk').onclick=next;
    onKey=function(e){var n=+e.key;if(n>=1&&n<=btns.length&&!done)pick(+btns[n-1].dataset.i);else if((e.key==='Enter'||e.key==='ArrowRight')&&done){e.preventDefault();next()}};
    tex(app);
  }

  function oeUnits(){return D.units.concat(PRE.filter(function(u){return S.done[u.id]||(S.last||'').split('/')[0]===u.id||S.oeSeen&&S.oeSeen[u.id]}))}
  function oePool(){var a=[];oeUnits().forEach(function(u){(u.oe||[]).forEach(function(x,i){a.push({id:u.id+'~'+i,u:u,q:x[0],a:x[1],off:x[2]==='off'})})});return a}
  function oeDue(){var now=Date.now(),seen=oeUnits().filter(function(u){return S.done[u.id]||(S.last||'').split('/')[0]===u.id}).map(function(u){return u.id});
    return oePool().filter(function(x){var r=S.oe[x.id];return r?r.t<=now:seen.indexOf(x.u.id)>=0})}
  var R=null,GAP=[0,1,3,7,16,35];
  /* Recall. mode: '' = due (spaced repetition), 'all' = every prompt in the course, or a unit id = that unit's prompts */
  function recallSet(mode){if(!mode)return oeDue();if(mode==='all')return oePool();var u=U(mode);return u?(u.oe||[]).map(function(x,i){return {id:u.id+'~'+i,u:u,q:x[0],a:x[1],off:x[2]==='off'}}):[]}
  function recallTitle(mode){return !mode?'Recall':mode==='all'?'Recall · all':'Recall · '+(U(mode)||{title:mode}).title}
  function recall(mode){
    mode=mode||'';onKey=null;nav.hidden=true;nav.innerHTML='';
    if(!R||R.mode!==mode){var d=shuffle(recallSet(mode).slice()).sort(function(a,b){return ((S.oe[a.id]||{}).b||0)-((S.oe[b.id]||{}).b||0)});if(!mode)d=d.slice(0,15);R={mode:mode,q:d,i:0,ok:0}}
    sidebar(mode&&mode!=='all'?'u:'+mode:'r');
    var tabs='<div class="seg rseg"><a class="'+(!mode?'on':'')+'" href="#/r">Due</a><a class="'+(mode==='all'?'on':'')+'" href="#/r/all">All</a></div>',back=mode&&mode!=='all'?'#/m/'+mode:'#/';
    if(!R.q.length){paint(top(recallTitle(mode),back,tabs)+'<div class="page fade"><div class="empty">'+ill('bulb')+'<p>Nothing due.</p><div class="bar" style="justify-content:center;margin-top:14px"><a class="btn dark" href="#/r/all">Recall all'+nb(oePool().length)+'</a></div></div></div>');R=null;return}
    if(R.i>=R.q.length){var md=mode;paint(top(recallTitle(mode),back,tabs)+'<div class="page fade"><div class="end-state">'+ill('trophy')+'<div class="q">'+R.ok+' / '+R.q.length+' solid</div><div class="bar end"><a class="btn" href="'+back+'">Done</a><button class="btn dark" id="rag">Again</button></div></div></div>');
      document.getElementById('rag').onclick=function(){var again=R.q.map(function(x){return x});R={mode:md,q:shuffle(again),i:0,ok:0};recall(md)};return}
    var x=R.q[R.i],rec=S.oe[x.id]||{b:0},can=!!(window.studyGrade&&localStorage.getItem('ai-key'));
    paint(top(recallTitle(mode),back,tabs+scrBtn())+'<div class="page fade'+(window.Scratch&&scrOpen()?' wide':'')+'">'+qwrap('<div class="qhead"><div class="prog"><i style="width:'+(100*R.i/R.q.length)+'%"></i></div><span class="ctr">'+(R.i+1)+'/'+R.q.length+'</span></div><div class="qmeta"><span class="tag">'+x.u.title+'</span>'+(x.off?'<span class="qopt">Optional · not on the final</span>':'')+'</div><div class="q">'+x.q+'</div>'+
      (can?'<textarea class="ans" id="rta" rows="3" placeholder="Answer from memory"></textarea>':'')+'<div id="rres"></div><div class="why" id="ra" hidden>'+x.a+'</div>'+
      '<div class="bar end" id="rb">'+(can?'<button class="btn" id="rs2">Show answer</button><button class="btn dark" id="rck">Check</button>':'<button class="btn dark" id="rs2">Show answer</button>')+'</div>'+
      '<div class="also rask"><a href="#" id="rask">Ask about this</a></div>')+'</div>');
    mountScr();
    function grade(ok){if(window.__srHook)__srHook(x.id,ok?1:0);if(ok){var b=Math.min(rec.b+1,GAP.length-1);S.oe[x.id]={b:b,t:Date.now()+GAP[b]*864e5};R.ok++}else S.oe[x.id]={b:0,t:Date.now()};save();R.i++;recall(mode)}
    function reveal(suggest){document.getElementById('ra').hidden=false;
      document.getElementById('rb').innerHTML='<button class="btn'+(suggest===0?' dark':'')+'" id="rn">Not yet</button><button class="btn'+(suggest===0?'':' dark')+'" id="ry">Got it</button>';
      document.getElementById('rn').onclick=function(){grade(false)};document.getElementById('ry').onclick=function(){grade(true)};
      onKey=function(e){if(/TEXTAREA/.test((e.target||{}).tagName||''))return;if(e.key==='1')grade(false);if(e.key==='2'||e.key==='Enter'){e.preventDefault();grade(suggest!==0)}};tex(app)}
    function check(){var ta=document.getElementById('rta'),v=ta.value.trim();if(!v){ta.focus();return}var b=document.getElementById('rck');b.disabled=true;b.textContent='Checking';
      studyGrade({question:x.q,rubric:x.a,answer:v}).then(function(r){var ok=r.verdict==='correct';
        document.getElementById('rres').innerHTML='<div class="why rv '+r.verdict+'"><b>'+(ok?'Right.':r.verdict==='partial'?'Partly.':'Not quite.')+'</b> '+String(r.feedback||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/`([^`]+)`/g,'<code>$1</code>')+'</div>';tex(document.getElementById('rres'));reveal(ok?1:0)})
      .catch(function(e){document.getElementById('rres').innerHTML='<div class="why">'+e.message+'</div>';reveal()})}
    document.getElementById('rs2').onclick=function(){reveal()};
    document.getElementById('rask').onclick=function(e){e.preventDefault();if(!window.aiAsk)return;var shown=!document.getElementById('ra').hidden,ta=document.getElementById('rta');
      aiAsk('Recall question: '+x.q+(ta&&ta.value.trim()?'\nMy answer: '+ta.value.trim():'')+(shown?'\nModel answer: '+x.a:''))};
    if(can){document.getElementById('rck').onclick=check;var ta=document.getElementById('rta');ta.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();check()}};setTimeout(function(){ta.focus({preventScroll:true})},30)}
    onKey=function(e){if(/TEXTAREA/.test((e.target||{}).tagName||''))return;if(e.key===' '||e.key==='Enter'){e.preventDefault();reveal()}};
    tex(app);
  }
  /* reset one unit: its practice results, recall schedule and done mark */
  function resetUnit(id){var u=U(id);if(!u||!confirm('Reset '+u.title+'? This clears its practice results and recall schedule.'))return;
    qsOf(u).forEach(function(q){delete S.st[q.id]});(u.oe||[]).forEach(function(_,i){delete S.oe[id+'~'+i]});delete S.done[id];
    if((S.last||'').split('/')[0]===id)delete S.last;if(G&&G.id===id)G=null;if(R&&R.mode===id)R=null;save();unit(id)}
  /* ================= Study: one adaptive mode =================
     Catalog of everything studyable (units to read, MCQs, recall cards), spaced repetition per item (S.sr),
     a decaying mastery log (S.ev), a daily plan that paces unread units before the exam (S.plan),
     and ~25-minute sessions (S.ss) that mix reviews, new units, weak spots and practice. */
  var DAY=864e5,SGAPS=[0.6,1,3,7,15,30],KF={mcq:1,card:0.45},EST={mcq:1.3,card:0.7};
  var EXAMAT={'ECE 252':'7:30 p.m.','ECE 208':'4:00 p.m.','ECE 203':'9:00 a.m.','ECE 207':'9:00 a.m.','ECE 224':'9:00 a.m.'};
  var WHY={new:['New','#62b2ff'],due:['Review','#e5b567'],weak:['Weak spot','var(--destructive)'],mix:['Practice','var(--muted-fg)'],retry:['Try again','#e5b567'],module:['Unit check','var(--success)'],refresh:['Refresher','var(--destructive)']};
  function examT(){var d=EXAM[D.course];return d?new Date(d+'T09:00:00').getTime():Date.now()+30*DAY}
  function dayKey(){var d=new Date(Date.now()-4*36e5);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
  function studyDays(){var n=new Date(Date.now()-4*36e5);n.setHours(0,0,0,0);var d=EXAM[D.course];if(!d)return 14;return Math.max(1,Math.round((new Date(d+'T00:00:00')-n)/DAY))}
  function LES(){return D.units.filter(function(u){return !/^x-/.test(u.id)&&u.steps&&u.steps.length})}
  var CAT=null;
  function catalog(){if(CAT)return CAT;CAT={list:[],by:{}};
    function put(it){if(CAT.by[it.id])return;CAT.list.push(it);CAT.by[it.id]=it}
    LES().forEach(function(u){
      put({id:'L:'+u.id,kind:'lesson',mod:u.id,les:u.id,est:Math.max(2,u.steps.length*0.9),u:u});
      qsOf(u).forEach(function(q){if(!q.off)put({id:q.id,kind:'mcq',mod:u.id,les:u.id,est:EST.mcq,q:q,u:u,dep:/^(Same|In the same|For the same|With the same|Using the same)\b/.test(clean(q.q))})});
      (u.oe||[]).forEach(function(x,i){if(x[2]!=='off')put({id:u.id+'~'+i,kind:'card',mod:u.id,les:u.id,est:EST.card,c:x,u:u})})});
    PRE.forEach(function(u){
      qsOf(u).forEach(function(q){if(!q.off)put({id:q.id,kind:'mcq',mod:u.id,les:null,pre:1,est:EST.mcq,q:q,u:u})});
      (u.oe||[]).forEach(function(x,i){if(x[2]!=='off')put({id:u.id+'~'+i,kind:'card',mod:u.id,les:null,pre:1,est:EST.card,c:x,u:u})})});
    return CAT}
  function isOpen(it){return it.kind!=='lesson'&&(it.pre||!!S.done[it.les])}
  /* one-time migration: seed the schedule from Practice results and Recall schedules */
  function srInit(){if(S.srv)return;S.sr=S.sr||{};var now=Date.now();
    catalog().list.forEach(function(it){if(S.sr[it.id])return;
      if(it.kind==='mcq'&&S.st[it.id]){var s=S.st[it.id];S.sr[it.id]=s.l===0?{b:0,d:now,a:now,n:(s.r||0)+(s.w||0),w:s.w||1}:{b:1,d:now+DAY*(0.5+Math.random()),a:now,n:(s.r||0)+(s.w||0),w:s.w||0}}
      if(it.kind==='card'&&S.oe[it.id]){var o=S.oe[it.id];S.sr[it.id]={b:Math.min(o.b||0,5),d:o.t||now,a:now,n:1,w:0}}});
    S.srv=1;S.ev=S.ev||[];save()}
  function srRecord(id,ok,mod){S.sr=S.sr||{};S.ev=S.ev||[];var now=Date.now(),r=S.sr[id]||{b:0,n:0,w:0};r.n++;r.a=now;
    if(ok>=1)r.b=Math.min(r.b+1,SGAPS.length-1);else if(ok<=0){r.b=0;r.w++}
    var gap=ok<=0?SGAPS[0]:ok<1?1:SGAPS[r.b],left=(examT()-now)/DAY;if(left>1.5)gap=Math.min(gap,Math.max(1,left*0.5));
    r.d=now+gap*DAY*(0.9+Math.random()*0.2);S.sr[id]=r;S.ev.push([now,mod||'?',ok]);if(S.ev.length>4000)S.ev=S.ev.slice(-3000)}
  /* hooks used by Practice and Recall so every mode stays in sync */
  window.__srHook=function(id,ok){srInit();var it=catalog().by[id];if(it)srRecord(id,ok,it.mod)};
  function stats(){var now=Date.now(),M={};(S.ev||[]).forEach(function(e){var w=Math.pow(0.5,(now-e[0])/DAY/6),o=M[e[1]]||(M[e[1]]={s:0,w:0});o.s+=w*e[2];o.w+=w});return M}
  function pOf(o){return o?(1+o.s)/(2+o.w):0.5}
  function dueItems(now){now=now||Date.now();return catalog().list.filter(function(it){var r=(S.sr||{})[it.id];return r&&r.d<=now&&isOpen(it)&&!it.dep})}
  function plan(){var k=dayKey();if(!S.plan||S.plan.day!==k){srInit();var left=LES().filter(function(u){return !S.done[u.id]}).length,sd=studyDays(),res=sd>6?2:sd>3?1:0;
      S.plan={day:k,left0:left,rev0:dueItems().length,quota:Math.ceil(left/Math.max(1,sd-res)),tt:0};save()}return S.plan}
  function readToday(){var p=plan();return Math.max(0,p.left0-LES().filter(function(u){return !S.done[u.id]}).length)}
  function timeLeft(){var c=catalog(),sd=studyDays(),rpi=sd<=3?1:sd<=8?2:3,t=0;
    LES().forEach(function(u){if(!S.done[u.id])t+=u.steps.length*0.9+qsOf(u).length*1.3});
    c.list.forEach(function(it){if(it.kind!=='mcq')return;var r=(S.sr||{})[it.id];if(it.pre&&!S.st[it.id]&&!r)t+=1.3;t+=Math.max(0,rpi-Math.max(0,(r?r.b:0)-1))*0.8});
    return t}
  function fmtT(m){if(m<60)return Math.max(1,Math.round(m))+' min';var h=Math.round(m/30)/2;return (h%1?h.toFixed(1):h)+' h'}
  function readiness(){var M=stats(),mods=LES().concat(PRE),s=0;mods.forEach(function(u){s+=(isPre(u)||S.done[u.id]?1:0)*pOf(M[u.id])});return mods.length?s/mods.length:0}
  function meter(p,show){return '<span class="smeter'+(show?'':' off')+'">'+(show?'<i style="width:'+Math.round(100*p)+'%;background:'+(p<0.5?'var(--destructive)':p<0.75?'#e5b567':'var(--success)')+'"></i>':'')+'</span>'}

  function buildSession(){srInit();var p=plan(),c=catalog(),M=stats(),now=Date.now(),B=25,q=[],used={},t=0;
    function mast(it){var o=M[it.mod];return pOf(o)}
    function ev(it){var o=M[it.mod];return o?o.w:0}
    function add(it,why,extra){var e={id:it.id,why:why};for(var k in extra||{})e[k]=extra[k];q.push(e);used[it.id]=1;t+=it.est}
    function chain(it,why){add(it,why);if(it.kind!=='mcq'||it.dep)return;var after=c.list.slice(c.list.indexOf(it)+1);
      for(var j=0;j<after.length&&after[j].dep&&after[j].mod===it.mod;j++){var r=(S.sr||{})[after[j].id];if(!used[after[j].id]&&(!r||r.d<=now))add(after[j],why)}}
    var D_=dueItems(now).sort(function(a,b){var ra=S.sr[a.id],rb=S.sr[b.id];return ra.b-rb.b||mast(a)-mast(b)||ra.d-rb.d});
    var unread=LES().filter(function(u){return !S.done[u.id]}),qLeft=p.quota-readToday(),newOK=unread.length&&qLeft>0;
    while(D_.length&&t<(newOK?0.3:0.8)*B){var it=D_.shift();if(!used[it.id])chain(it,mast(it)<0.5&&ev(it)>=1?'weak':'due')}
    var nl=0;for(var i=0;i<unread.length&&nl<2&&nl<qLeft&&t<B;i++){var u=unread[i];
      add(c.by['L:'+u.id],'new',{k:(S.last||'').split('/')[0]===u.id?+S.last.split('/')[1]||0:0});
      c.list.forEach(function(it){if(it.kind==='mcq'&&it.les===u.id&&!used[it.id])add(it,'new')});
      var other=D_.filter(function(x){return x.mod!==u.id&&!used[x.id]})[0];if(other)chain(other,'due');nl++}
    while(D_.length&&t<B){var d2=D_.shift();if(!used[d2.id])chain(d2,mast(d2)<0.5&&ev(d2)>=1?'weak':'due')}
    if(t<B-6){var rf=S.rf||{},cand=LES().filter(function(u){var o=M[u.id];return S.done[u.id]&&o&&o.w>=1.5&&pOf(o)<0.45&&!(rf[u.id]>now-3*DAY)})
        .sort(function(a,b){return pOf(M[a.id])-pOf(M[b.id])})[0];
      if(cand){add(c.by['L:'+cand.id],'refresh',{k:0});c.list.filter(function(it){return it.kind==='mcq'&&it.les===cand.id&&!used[it.id]&&!it.dep}).slice(0,2).forEach(function(it){add(it,'refresh')})}}
    var pool=c.list.filter(function(it){return isOpen(it)&&!used[it.id]&&!it.dep}),kw={},mw={};
    while(t<B&&pool.length){var tot=0,ws=pool.map(function(it){var r=(S.sr||{})[it.id],m=mast(it),fr=!r?1.5:r.d<=now?1:Math.max(0.05,0.6-(r.d-now)/DAY/10);
        var w=(0.2+1-m)*(KF[it.kind]||0.5)*fr*(kw[it.kind]||1)*(mw[it.mod]||1);tot+=w;return w});
      var x=Math.random()*tot,j=0;while(j<ws.length-1&&(x-=ws[j])>0)j++;var pk=pool.splice(j,1)[0];
      chain(pk,mast(pk)<0.5&&ev(pk)>=1?'weak':'mix');kw[pk.kind]=(kw[pk.kind]||1)*0.75;mw[pk.mod]=(mw[pk.mod]||1)*0.6}
    S.ss={day:dayKey(),t0:now,q:q,i:0,n:0,ok:0,log:[]};save()}
  function sessionLive(){var s=S.ss;return s&&s.day===dayKey()&&Date.now()-s.t0<12*36e5&&s.i<s.q.length}
  function tagLine(e,it){var w=WHY[e.why]||WHY.mix;return '<div class="stag"><i style="background:'+w[1]+'"></i>'+w[0]+'<span>·</span>'+(it.u?it.u.title:'')+'</div>'}
  var T0=0;
  function advance(res){var s=S.ss,e=s.q[s.i],it=catalog().by[e.id];
    if(res!=null&&it){if(!e.retry){srRecord(it.id,res,it.mod);s.n++;s.ok+=res;s.log.push([it.mod,res])}
      if(it.kind==='mcq'){var st=S.st[it.id]||{r:0,w:0};if(!e.retry){st.l=res>=1?1:0;res>=1?st.r++:st.w++;S.st[it.id]=st}}
      if(it.kind==='card'&&!e.retry){var r=S.sr[it.id];S.oe[it.id]={b:r.b,t:r.d}}}
    var p=plan();p.tt=(p.tt||0)+Math.min((Date.now()-T0)/6e4,6);s.i++;save();study()}
  function study(fresh){
    if(fresh){buildSession();history.replaceState(null,'','#/study')}
    else if(!S.ss||S.ss.day!==dayKey()||Date.now()-S.ss.t0>12*36e5)buildSession();
    var s=S.ss;if(s.i>=s.q.length)return studyEnd();var e=s.q[s.i];var it=catalog().by[e.id];if(!it){s.i++;save();return study()}
    T0=Date.now();onKey=null;nav.hidden=true;nav.innerHTML='';sidebar('study');
    var bar=it.kind==='lesson'?'':'<div class="qhead"><div class="prog"><i style="width:'+(100*s.i/s.q.length)+'%"></i></div><span class="ctr">'+(s.i+1)+'/'+s.q.length+'</span></div>';
    if(it.kind==='lesson')return sLesson(e,it);
    if(it.kind==='mcq')return sMcq(e,it,bar);
    return sCard(e,it,bar)}
  function sLesson(e,it){var u=it.u,k=Math.max(0,Math.min(e.k||0,u.steps.length-1)),last=k===u.steps.length-1;
    paint(top('Study','#/','<span class="meta">'+(k+1)+'/'+u.steps.length+'</span>')+'<div class="page read fade">'+tagLine(e,it)+'<h1 class="slh">'+u.title+'</h1><div class="sls">Unit '+(D.units.indexOf(u)+1)+(u.sub?' · '+u.sub:'')+'</div><div class="steps">'+u.steps.map(function(_,i){return '<a href="#" data-k="'+i+'" class="'+(i<k?'past':i===k?'on':'')+'" aria-label="Step '+(i+1)+'"></a>'}).join('')+'</div><div class="step">'+u.steps[k]+'</div></div>');
    wireStep();S.last=u.id+'/'+k;if(last){S.done[u.id]=1;if(e.why==='refresh'){S.rf=S.rf||{};S.rf[u.id]=Date.now()}}save();
    function go(n){e.k=n;save();sLesson(e,it);window.scrollTo(0,0)}
    [].forEach.call(app.querySelectorAll('.steps a'),function(a){a.onclick=function(ev){ev.preventDefault();go(+a.dataset.k)}});
    nav.hidden=false;nav.innerHTML=(k?'<button class="btn" id="sb">Back</button>':'')+'<button class="btn dark" id="sn">'+(last?'Practice →':'Next')+'</button>';
    if(k)document.getElementById('sb').onclick=function(){go(k-1)};
    document.getElementById('sn').onclick=function(){if(last){nav.hidden=true;advance(null)}else go(k+1)};
    onKey=function(ev){if(ev.key==='ArrowRight'){ev.preventDefault();last?(nav.hidden=true,advance(null)):go(k+1)}if(ev.key==='ArrowLeft'&&k){ev.preventDefault();go(k-1)}};
    tex(app);window.scrollTo(0,0)}
  function sMcq(e,it,bar){var q=it.q,order=q.o.map(function(_,i){return i});if(!q.fix)shuffle(order);
    var root=null;if(it.dep){var L=catalog().list,ix=L.indexOf(it);for(var j=ix-1;j>=0;j--){if(L[j].mod!==it.mod)break;if(L[j].kind==='mcq'&&!L[j].dep){root=L[j];break}}}
    paint(top('Study','#/',scrBtn())+'<div class="page fade'+(window.Scratch&&scrOpen()?' wide':'')+'">'+qwrap(bar+tagLine(e,it)+(q.off?'<div class="qmeta"><span class="qopt">Optional · not on the final</span></div>':'')+
      (root?'<div class="bldon"><span>Builds on</span>'+root.q.q+'</div>':'')+'<div class="q">'+q.q+'</div><div id="os">'+
      order.map(function(oi,k){return '<button class="opt" data-i="'+oi+'"><span class="k">'+(k+1)+'</span><span class="ot">'+q.o[oi]+'</span></button>'}).join('')+
      '</div><div id="why"></div><div class="bar end"><button class="btn sk" id="sk">Skip</button><button class="btn dark" id="nx" disabled>Next</button></div>')+'</div>');
    mountScr();var done=false,res=null,btns=[].slice.call(app.querySelectorAll('.opt'));
    function pick(oi){if(done)return;done=true;var ok=oi===q.a;res=ok?1:0;document.getElementById('os').classList.add('answered');
      btns.forEach(function(b){var i=+b.dataset.i;if(i===q.a)b.classList.add('right');else if(i===oi)b.classList.add('wrong')});
      if(!ok&&!e.retry){var s=S.ss;s.q.splice(Math.min(s.i+5,s.q.length),0,{id:e.id,why:'retry',retry:1});save()}
      var w=document.getElementById('why');w.innerHTML='<div class="sol '+(ok?'ok':'bad')+'"><div class="sol-h"><span class="sol-i">'+(ok?'✓':'✕')+'</span>'+(ok?'Correct':'Not quite')+(!ok&&!e.retry?'<span class="sol-back">Comes back in a few minutes</span>':'')+'</div>'+
        (ok?'':'<div class="sol-a"><span class="sol-l">Answer</span><span class="sol-v">'+q.o[q.a]+'</span></div>')+(q.w?'<div class="sol-w">'+q.w+'</div>':'')+
        '<div class="sol-f">'+(window.aiAsk?'<a href="#" id="sol-ask">Ask the tutor</a>':'')+'<span class="sol-k">Enter for next</span></div></div>';
      var sa=document.getElementById('sol-ask');if(sa)sa.onclick=function(ev){ev.preventDefault();aiAsk('Question: '+clean(q.q)+'\nOptions: '+q.o.map(function(x,i){return (i+1)+') '+clean(x)}).join(' | ')+'\nI picked: '+clean(q.o[oi])+'\nCorrect: '+clean(q.o[q.a]),ok?'Explain briefly why that answer is correct and why the others are wrong':'Explain briefly why the correct answer is right and what was wrong with my pick')};
      tex(w);var nx=document.getElementById('nx');nx.disabled=false;nx.focus({preventScroll:true})}
    btns.forEach(function(b){b.onclick=function(){pick(+b.dataset.i)}});
    document.getElementById('nx').onclick=function(){advance(res)};document.getElementById('sk').onclick=function(){advance(done?res:null)};
    onKey=function(ev){var n=+ev.key;if(n>=1&&n<=btns.length&&!done){ev.preventDefault();pick(+btns[n-1].dataset.i)}else if((ev.key==='Enter'||ev.key==='ArrowRight')&&done){ev.preventDefault();advance(res)}};
    tex(app)}
  function sCard(e,it,bar){var x=it.c;
    paint(top('Study','#/',scrBtn())+'<div class="page fade'+(window.Scratch&&scrOpen()?' wide':'')+'">'+qwrap(bar+tagLine(e,it)+'<div class="q">'+x[0]+'</div><div class="shint">Answer it in your head (or on the scratch pad), then check.</div><div class="why" id="ra" hidden>'+x[1]+'</div>'+
      '<div class="bar end" id="rb"><button class="btn sk" id="sk">Skip</button><button class="btn dark" id="rs">Show answer</button></div><div class="also rask"><a href="#" id="rask">Ask about this</a></div>')+'</div>');
    mountScr();
    function reveal(){document.getElementById('ra').hidden=false;tex(document.getElementById('ra'));
      document.getElementById('rb').innerHTML='<button class="btn" id="rn">Didn’t know</button><button class="btn dark" id="ry">Knew it</button>';
      document.getElementById('rn').onclick=function(){advance(0)};document.getElementById('ry').onclick=function(){advance(1)};
      onKey=function(ev){if(ev.key==='1'){ev.preventDefault();advance(0)}if(ev.key==='2'||ev.key==='Enter'){ev.preventDefault();advance(1)}}}
    document.getElementById('rs').onclick=reveal;document.getElementById('sk').onclick=function(){advance(null)};
    document.getElementById('rask').onclick=function(ev){ev.preventDefault();if(window.aiAsk)aiAsk('Recall question: '+clean(x[0])+(document.getElementById('ra').hidden?'':'\nModel answer: '+clean(x[1])))};
    onKey=function(ev){if(ev.key===' '||ev.key==='Enter'){ev.preventDefault();reveal()}};tex(app)}
  function studyEnd(){var s=S.ss,p=plan(),M=stats();onKey=null;nav.hidden=true;nav.innerHTML='';sidebar('study');
    var by={};(s.log||[]).forEach(function(l){var o=by[l[0]]||(by[l[0]]={n:0,ok:0});o.n++;o.ok+=l[1]});
    var mods=Object.keys(by).sort(function(a,b){return pOf(M[a])-pOf(M[b])}).slice(0,5);
    var half=function(v){return v%1?(Math.floor(v)?Math.floor(v):'')+'½':v};
    paint(top('Study','#/')+'<div class="page fade"><div class="end-state">'+ill(s.n&&s.ok===s.n?'trophy':'books')+'<div class="q">'+half(s.ok)+' / '+s.n+' right first try</div><div class="send">'+todayLine()+'</div>'+
      (mods.length?'<div class="panel sendp">'+mods.map(function(m){var u=U(m)||{title:m},o=by[m];return '<div class="mrow"><span class="mrow-b"><span class="mrow-t">'+u.title+'</span><span class="mrow-s">'+half(o.ok)+' of '+o.n+' right this session</span></span>'+meter(pOf(M[m]),true)+'</div>'}).join('')+'</div>':'')+
      '<div class="bar end"><a class="btn" href="#/">Done for now</a><button class="btn dark" id="kg">Keep going</button></div></div></div>');
    function more(){study(true)}document.getElementById('kg').onclick=more;onKey=function(ev){if(ev.key==='Enter'){ev.preventDefault();more()}}}
  function todayLine(){var p=plan(),rd=readToday(),dn=dueItems().length,left=Math.max(0,timeLeft()/studyDays()-(p.tt||0));
    if(rd>=p.quota&&!dn)return 'Today’s plan is done. More sessions go after your weak spots.';
    return 'Today: '+rd+' of '+p.quota+' units · '+dn+' reviews due · about '+fmtT(left)+' left'}
  function studyCard(){var p=plan(),rd=readToday(),dn=dueItems().length,live=sessionLive(),unread=LES().filter(function(u){return !S.done[u.id]});
    var doneToday=rd>=p.quota&&!dn,left=Math.max(0,timeLeft()/studyDays()-(p.tt||0));
    var title=doneToday?'Extra practice on your weak spots':(rd<p.quota&&unread[0]?'Next unit: '+unread[0].title:'Next up: Reviews');
    var prog=Math.min(1,(rd+Math.max(0,p.rev0-dn))/Math.max(1,p.quota+p.rev0));
    return '<a class="next scard" href="'+(live?'#/study':'#/study/new')+'">'+art(subj(unread[0]||LES()[0]||D.units[0]),'lg')+'<span class="next-b"><span class="sk-k">'+(doneToday?'Today’s plan is done':'Today · '+rd+' of '+p.quota+' units · '+dn+' reviews due')+'</span>'+
      '<span class="next-t">'+title+'</span><span class="sk-m">'+(doneToday?'Optional. Everything due is reviewed.':'About '+fmtT(left)+' left today')+'</span><span class="sk-bar"><i style="width:'+Math.round(prog*100)+'%"></i></span></span>'+
      '<span class="btn dark">'+(live?'Continue':doneToday?'Keep going':'Study')+'</span></a>'}
  function statStrip(){var d=days(),L=LES(),dn=L.filter(function(u){return S.done[u.id]}).length,tl=timeLeft(),rd=readiness();
    return '<div class="sstrip"><div><b>'+(d!=null?Math.max(0,d):'–')+'</b><span>days left</span></div>'+
      '<div><b>'+dn+'<small>/'+L.length+'</small></b><span>units read</span><i class="sbar"><i style="width:'+Math.round(100*dn/Math.max(1,L.length))+'%"></i></i></div>'+
      '<div title="Unread units (about 0.9 min per step and 1.3 min per question), a first pass over pre-midterm questions, and the spaced reviews still to come before the exam."><b>'+fmtT(tl).replace(/ (h|min)$/,'<small> $1</small>')+'</b><span>to go</span><em>'+fmtT(tl/studyDays())+' a day</em></div>'+
      '<div title="Units read, weighted by how well you answer their questions lately (recent answers count more)."><b>'+Math.round(rd*100)+'<small>%</small></b><span>ready</span><i class="sbar"><i style="width:'+Math.round(rd*100)+'%"></i></i></div></div>'}

  /* course notes reader: one PDF, chapter picker that follows the scroll, page count, zoom; reopens where you left off */
  function notes(){
    var N=window.COURSE_NOTES;if(!N){home();return}
    onKey=null;nav.hidden=true;nav.innerHTML='';sidebar('notes');
    var KP='nv-p-'+D.course,z=Math.min(2.5,Math.max(.6,+localStorage.getItem('nv-zoom')||1)),
      href=/wzeng\.dev$/.test(location.hostname)?N.src.replace('http://127.0.0.1:8763/','/f/'):N.src.replace('http://127.0.0.1:8763','');
    var ctl='<div class="nv-c"><label class="nv-ch"><select id="nv-sel" aria-label="Chapter">'+N.toc.map(function(t){return '<option value="'+t[1]+'">'+t[0]+'</option>'}).join('')+'</select>'+CARET+'</label>'+
      '<span class="nv-pg" id="nv-pg"></span><span class="nv-z"><button class="nv-b" id="nv-zo" aria-label="Zoom out">−</button><button class="nv-b" id="nv-zi" aria-label="Zoom in">+</button></span>'+
      '<a class="nv-b" href="'+href+'" target="_blank" rel="noopener" title="Open the PDF (⌘F searches it)" aria-label="Open PDF">'+ICON.ext+'</a></div>';
    paint(top('Course notes',null,ctl).replace('class="top"','class="top nv-top"')+'<div class="nv" id="nv" style="--nvz:'+z+'"><div class="pdfv" id="npdf" data-crop="0" data-lazy="1" data-src="'+N.src+'"></div></div>');
    var el=document.getElementById('npdf'),sel=document.getElementById('nv-sel'),pg=document.getElementById('nv-pg'),last=+localStorage.getItem(KP)||0;
    sel.onchange=function(){pdfGoto(el,+sel.value)};
    function zoom(d){z=Math.round(Math.min(2.5,Math.max(.6,z+d))*10)/10;localStorage.setItem('nv-zoom',z);var c=NV.page;document.getElementById('nv').style.setProperty('--nvz',z);setTimeout(function(){pdfGoto(el,c)},450)}
    document.getElementById('nv-zo').onclick=function(){zoom(-.2)};document.getElementById('nv-zi').onclick=function(){zoom(.2)};
    NV={el:el,sel:sel,pg:pg,toc:N.toc,key:KP,page:last||1};
    if(last>1)pdfGoto(el,last);
    nvTick();
  }
  var NV=null,nvRaf=0;
  function nvTick(){if(!NV||!document.body.contains(NV.el))return;var bs=NV.el.querySelectorAll('.pdfpage'),n=NV.page,lo=0,hi=bs.length-1,y=90;
    if(bs.length){while(lo<hi){var m=(lo+hi+1)>>1;if(bs[m].getBoundingClientRect().top<=y)lo=m;else hi=m-1}n=+bs[lo].dataset.p}
    NV.page=n;NV.pg.textContent=bs.length?n+' / '+bs.length:'';
    var ch=NV.toc[0][1];NV.toc.forEach(function(t){if(t[1]<=n)ch=t[1]});if(+NV.sel.value!==ch)NV.sel.value=ch;
    if(bs.length)localStorage.setItem(NV.key,n)}
  window.addEventListener('scroll',function(){if(!NV||nvRaf)return;nvRaf=requestAnimationFrame(function(){nvRaf=0;nvTick()})},{passive:true});
  setInterval(function(){if(NV&&document.body.contains(NV.el)&&!NV.pg.textContent)nvTick()},700);
  function route(){
    document.body.classList.remove('side-open');
    var p=(location.hash||'#/').slice(2).split('/');
    if(p[0]==='notes')notes();else if(p[0]==='u')learn(p[1],p[2]);else if(p[0]==='m')unit(p[1]);else if(p[0]==='g')grind(p[1],p[2]);else if(p[0]==='r')recall(p[1]||'');else if(p[0]==='study')study(p[1]==='new');else{R=null;home()}
  }
  window.addEventListener('hashchange',route);route();
});
})();
