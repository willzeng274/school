/* Diagrams for tutor answers: fenced ```tree / array / graph / wave / bits / svg blocks become SVG.
   DIAGRAM.render(kind, source) returns HTML or throws; specs are lenient JSON (no eval). */
(function(){
var C={fg:'#e7e4df',mute:'#8f8c88',line:'#6f6b66',fill:'#242220',hl:'#e5b567',ok:'#5ec98a',bad:'#f2715e',blue:'#62b2ff',dim:'#4a4744'};
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function tone(c){return c==='hl'?C.hl:c==='ok'?C.ok:c==='bad'?C.bad:c==='blue'?C.blue:c==='dim'?C.dim:null}
/* lenient JSON: line and block comments, single quotes, unquoted keys, trailing commas */
function parse(src){var s=String(src).trim(),o='',i=0,q=null,last='';
  while(i<s.length){var ch=s[i];
    if(q){if(ch==='\\'){o+=ch+(s[i+1]||'');i+=2;continue}if(ch===q){o+='"';q=null;last='"';i++;continue}if(ch==='"'&&q==="'"){o+='\\"';i++;continue}o+=ch;i++;continue}
    if(ch==='"'||ch==="'"){q=ch;o+='"';i++;continue}
    if(ch==='/'&&s[i+1]==='/'){while(i<s.length&&s[i]!=='\n')i++;continue}
    if(ch==='/'&&s[i+1]==='*'){var e=s.indexOf('*/',i+2);i=e<0?s.length:e+2;continue}
    if((last==='{'||last===',')&&/[A-Za-z_$0-9-]/.test(ch)){var m=/^[A-Za-z_$][\w$-]*|^-?\d+(?:\.\d+)?/.exec(s.slice(i));
      if(m){var k=i+m[0].length;while(/\s/.test(s[k]||''))k++;if(s[k]===':'){o+='"'+m[0]+'"';i+=m[0].length;last='"';continue}}}
    if(!/\s/.test(ch))last=ch;o+=ch;i++}
  return JSON.parse(o.replace(/,(\s*[}\]])/g,'$1'))}
function wrap(svg,w,h,cls){return '<div class="dg'+(cls?' '+cls:'')+'"><svg viewBox="0 0 '+Math.ceil(w)+' '+Math.ceil(h)+'" width="'+Math.ceil(w)+'" style="max-width:100%;height:auto" xmlns="http://www.w3.org/2000/svg" font-family="ui-sans-serif,system-ui,sans-serif">'+svg+'</svg></div>'}
function lab(x){return x&&typeof x==='object'&&!Array.isArray(x)?x:{t:x}}
/* ---- tree ---- */
function tree(spec){var bin=true,root=spec;if(spec&&!Array.isArray(spec)&&spec.root!==undefined){root=spec.root;bin=spec.bin!==false}
  var nodes=[],edges=[],col=0,maxd=0;
  function kids(n){if(!Array.isArray(n))return [];return n.slice(1)}
  function lay(n,d){if(n==null)return null;var L=lab(Array.isArray(n)?n[0]:n),me={L:L,d:d};maxd=Math.max(maxd,d);
    var ks=kids(n);
    if(bin){var l=ks[0],r=ks[1],a=l!=null?lay(l,d+1):null;if(a==null&&r!=null&&l===null)col+=0.5;me.x=col++;var b=r!=null?lay(r,d+1):null;if(b==null&&l!=null&&r===null)col+=0.5;
      if(a){edges.push([me,a,a.L.e])}if(b){edges.push([me,b,b.L.e])}}
    else{var cs=ks.map(function(k){return lay(k,d+1)}).filter(Boolean);if(!cs.length)me.x=col++;else{me.x=(cs[0].x+cs[cs.length-1].x)/2;cs.forEach(function(c){edges.push([me,c,c.L.e])})}}
    nodes.push(me);return me}
  lay(root,0);if(!nodes.length)throw new Error('empty tree');
  var dx=46,dy=64,r=17,pad=24,W=Math.max(col,1)*dx+pad*2,H=(maxd+1)*dy+pad+10,P=function(n){return [pad+dx/2+n.x*dx,pad+r+n.d*dy]},s='';
  edges.forEach(function(e){var a=P(e[0]),b=P(e[1]);s+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+C.line+'" stroke-width="1.5"/>';
    if(e[2]!=null)s+='<text x="'+((a[0]+b[0])/2+(b[0]<a[0]?-8:8))+'" y="'+((a[1]+b[1])/2)+'" fill="'+C.mute+'" font-size="11" text-anchor="middle">'+esc(e[2])+'</text>'});
  nodes.forEach(function(n){var p=P(n),c=tone(n.L.c),t=String(n.L.t==null?'':n.L.t),w=Math.max(2*r,t.length*7.5+12);
    s+='<rect x="'+(p[0]-w/2)+'" y="'+(p[1]-r)+'" width="'+w+'" height="'+2*r+'" rx="'+r+'" fill="#161514"/>';
    s+='<rect x="'+(p[0]-w/2)+'" y="'+(p[1]-r)+'" width="'+w+'" height="'+2*r+'" rx="'+r+'" fill="'+(c?c+'33':C.fill)+'" stroke="'+(c||C.line)+'" stroke-width="1.5"/>';
    s+='<text x="'+p[0]+'" y="'+(p[1]+4.5)+'" fill="'+(n.L.c==='dim'?C.mute:C.fg)+'" font-size="13" font-weight="600" text-anchor="middle">'+esc(t)+'</text>';
    if(n.L.n!=null)s+='<text x="'+p[0]+'" y="'+(p[1]+r+14)+'" fill="'+C.mute+'" font-size="11" text-anchor="middle">'+esc(n.L.n)+'</text>'});
  var minX=Infinity,maxX=0;nodes.forEach(function(n){var p=P(n);minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0])});
  return wrap(s,Math.max(W,maxX+pad+r),H+12)}
/* ---- array ---- */
function array(spec){var o=Array.isArray(spec)?{cells:spec}:spec,cells=o.cells||[];if(!cells.length)throw new Error('no cells');
  var w=44,h=38,lx=o.label?Math.max(28,String(o.label).length*8+14):0,pad=14,ptr=o.ptr||{},hasP=Object.keys(ptr).length,st=o.start!=null?o.start:null,s='';
  var has=function(k,i){return (o[k]||[]).indexOf(i)>=0};
  if(o.label)s+='<text x="'+(pad+lx-10)+'" y="'+(pad+h/2+5)+'" fill="'+C.mute+'" font-size="13" text-anchor="end">'+esc(o.label)+'</text>';
  cells.forEach(function(v,i){var x=pad+lx+i*w,c=has('hl',i)?C.hl:has('ok',i)?C.ok:has('bad',i)?C.bad:null,d=has('dim',i);
    s+='<rect x="'+x+'" y="'+pad+'" width="'+w+'" height="'+h+'" fill="'+(c?c+'33':C.fill)+'" stroke="'+(c||C.line)+'" stroke-width="1.3"/>';
    s+='<text x="'+(x+w/2)+'" y="'+(pad+h/2+5)+'" fill="'+(d||v==null?C.mute:C.fg)+'" font-size="13" font-weight="600" text-anchor="middle">'+esc(v==null?'':v)+'</text>';
    if(st!=null)s+='<text x="'+(x+w/2)+'" y="'+(pad-4)+'" fill="'+C.mute+'" font-size="10" text-anchor="middle">'+(st+i)+'</text>';
    if(ptr[i]!=null)s+='<path d="M'+(x+w/2)+' '+(pad+h+16)+'v-10m-4 4l4-5 4 5" stroke="'+C.blue+'" stroke-width="1.5" fill="none"/><text x="'+(x+w/2)+'" y="'+(pad+h+30)+'" fill="'+C.blue+'" font-size="12" text-anchor="middle">'+esc(ptr[i])+'</text>'});
  return wrap(s,pad*2+lx+cells.length*w,pad+h+(hasP?38:pad)+(st!=null?0:0))}
/* ---- graph / state machine ---- */
function graph(o){var N=o.nodes||{},E=o.edges||[],ids=Object.keys(N);if(!ids.length)throw new Error('no nodes');
  /* normalise layout: spread nodes so pills and edge labels never collide, leave room for loops and the start arrow */
  N=JSON.parse(JSON.stringify(N));var PW=function(k){return Math.max(36,String(N[k][2]!=null?N[k][2]:k).length*7.5+12)},sc=1;
  ids.forEach(function(a,i){ids.slice(i+1).forEach(function(b){var dx=Math.abs(N[a][0]-N[b][0]),dy=Math.abs(N[a][1]-N[b][1]),rx=(PW(a)+PW(b))/2+80,ry=36+70;
    var need=Math.min(dx>0.5?rx/dx:Infinity,dy>0.5?ry/dy:Infinity);if(need!==Infinity&&need>sc)sc=need})});
  var mnx=Infinity,mny=Infinity;ids.forEach(function(k){N[k][0]*=sc;N[k][1]*=sc;mnx=Math.min(mnx,N[k][0]-PW(k)/2);mny=Math.min(mny,N[k][1])});
  ids.forEach(function(k){N[k][0]+=(o.start?56:24)-mnx;N[k][1]+=62-mny});o=Object.assign({},o,{w:0,h:0});
  var hit=function(k,ux,uy){return Math.min(Math.abs(ux)>1e-6?(PW(k)/2)/Math.abs(ux):Infinity,Math.abs(uy)>1e-6?18/Math.abs(uy):Infinity)};
  var W=Math.max.apply(null,ids.map(function(k){return N[k][0]+String(N[k][2]!=null?N[k][2]:k).length*3.75}))+70,H=Math.max.apply(null,ids.map(function(k){return N[k][1]}))+50,r=18,dir=o.directed!==false,s='';
  s+='<defs><marker id="dga" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="'+C.line+'"/></marker></defs>';
  E.forEach(function(e){var a=N[e[0]],b=N[e[1]];if(!a||!b)throw new Error('edge to unknown node '+(a?e[1]:e[0]));var c=tone(e[3])||C.line,lb=e[2],bend=e[4]||0;
    if(e[0]===e[1]){var x=a[0],y=a[1]-r;s+='<path d="M'+(x-8)+' '+(y+2)+'C'+(x-26)+' '+(y-34)+' '+(x+26)+' '+(y-34)+' '+(x+8)+' '+(y+2)+'" fill="none" stroke="'+c+'" stroke-width="1.5"'+(dir?' marker-end="url(#dga)"':'')+'/>';
      if(lb!=null)s+='<text x="'+x+'" y="'+(y-30)+'" fill="'+C.fg+'" font-size="12" text-anchor="middle">'+esc(lb)+'</text>';return}
    var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;
    /* an edge that would cut through another node curves around it (below, away from self-loops) */
    var blocked=ids.some(function(k){if(k===e[0]||k===e[1])return false;var n=N[k],t=((n[0]-a[0])*dx+(n[1]-a[1])*dy)/(L*L);if(t<0.05||t>0.95)return false;
      var px=a[0]+t*dx,py=a[1]+t*dy;return Math.abs(n[0]-px)<PW(k)/2+8&&Math.abs(n[1]-py)<30});
    if(blocked&&Math.abs(bend)<70)bend=(Math.abs(ux)>0.3?(ux>0?1:-1):(uy>0?-1:1))*Math.max(70,L*0.28);
    var ha=hit(e[0],ux,uy),hb=hit(e[1],ux,uy),x1=a[0]+ux*ha,y1=a[1]+uy*ha,x2=b[0]-ux*(hb+2),y2=b[1]-uy*(hb+2),mx=(x1+x2)/2-uy*bend,my=(y1+y2)/2+ux*bend;
    s+='<path d="M'+x1+' '+y1+'Q'+mx+' '+my+' '+x2+' '+y2+'" fill="none" stroke="'+c+'" stroke-width="1.5"'+(dir?' marker-end="url(#dga)"':'')+'/>';
    if(lb!=null){var tx=(x1+x2)/2-uy*(bend/2+10),ty=(y1+y2)/2+ux*(bend/2+10)+4;s+='<text x="'+tx+'" y="'+ty+'" fill="'+C.fg+'" font-size="12" text-anchor="middle" paint-order="stroke" stroke="#161514" stroke-width="4">'+esc(lb)+'</text>'}});
  ids.forEach(function(k){var n=N[k],c=tone(n[3]),t=n[2]!=null?n[2]:k,w=Math.max(2*r,String(t).length*7.5+12);
    s+='<rect x="'+(n[0]-w/2)+'" y="'+(n[1]-r)+'" width="'+w+'" height="'+2*r+'" rx="'+r+'" fill="#161514"/>';
    s+='<rect x="'+(n[0]-w/2)+'" y="'+(n[1]-r)+'" width="'+w+'" height="'+2*r+'" rx="'+r+'" fill="'+(c?c+'33':C.fill)+'" stroke="'+(c||C.line)+'" stroke-width="1.5"/>';
    if(n[5]==='accept'||o.accept&&o.accept.indexOf(k)>=0)s+='<rect x="'+(n[0]-w/2-4)+'" y="'+(n[1]-r-4)+'" width="'+(w+8)+'" height="'+(2*r+8)+'" rx="'+(r+4)+'" fill="none" stroke="'+(c||C.line)+'" stroke-width="1.2"/>';
    s+='<text x="'+n[0]+'" y="'+(n[1]+4.5)+'" fill="'+C.fg+'" font-size="13" font-weight="600" text-anchor="middle">'+esc(t)+'</text>';
    if(n[4]!=null)s+='<text x="'+n[0]+'" y="'+(n[1]+r+15)+'" fill="'+C.mute+'" font-size="11" text-anchor="middle">'+esc(n[4])+'</text>'});
  if(o.start&&N[o.start]){var st=N[o.start];var sw=PW(o.start)/2;s+='<path d="M'+(st[0]-sw-34)+' '+st[1]+'H'+(st[0]-sw-2)+'" stroke="'+C.line+'" stroke-width="1.5" marker-end="url(#dga)"/>'}
  return wrap(s,W,H)}
/* ---- timing wave: {"signals":[{"name":"CLK","wave":"0101"},{"name":"D","wave":"x=.=x","data":["A","B"]}], "marks":{"2":"t1"}} ---- */
function wave(o){var S=o.signals||o.signal||[];if(!S.length)throw new Error('no signals');var cw=o.cw||34,rh=36,lw=Math.max.apply(null,S.map(function(x){return String(x.name||'').length}))*7.5+18,n=Math.max.apply(null,S.map(function(x){return String(x.wave||'').length})),s='',pad=10;
  S.forEach(function(sg,ri){var y0=pad+ri*rh,hi=y0+6,lo=y0+rh-10,mid=(hi+lo)/2,w=String(sg.wave||''),prev=null,di=0,col=tone(sg.c)||C.fg;
    s+='<text x="'+(lw-10)+'" y="'+(mid+4)+'" fill="'+C.mute+'" font-size="12" text-anchor="end">'+esc(sg.name||'')+'</text>';
    for(var i=0;i<w.length;i++){var ch=w[i]==='.'?prev:w[i],x=lw+i*cw,x2=x+cw,tr=w[i]!=='.'&&i>0;
      if(ch==='1'||ch==='h'||ch==='H'){s+='<path d="M'+x+' '+(tr&&prev!=='1'&&prev!=='h'&&prev!=='H'?lo:hi)+'L'+x+' '+hi+'H'+x2+'" stroke="'+col+'" stroke-width="1.5" fill="none"/>'}
      else if(ch==='0'||ch==='l'||ch==='L'){s+='<path d="M'+x+' '+(tr&&prev!=='0'&&prev!=='l'&&prev!=='L'?hi:lo)+'L'+x+' '+lo+'H'+x2+'" stroke="'+col+'" stroke-width="1.5" fill="none"/>'}
      else if(ch==='z'){s+='<path d="M'+x+' '+mid+'H'+x2+'" stroke="'+C.blue+'" stroke-width="1.5"/>'}
      else if(ch==='x'){s+='<path d="M'+(x+3)+' '+hi+'L'+x2+' '+hi+'M'+(x+3)+' '+lo+'L'+x2+' '+lo+'M'+x+' '+mid+'L'+(x+3)+' '+hi+'M'+x+' '+mid+'L'+(x+3)+' '+lo+'" stroke="'+C.mute+'" stroke-width="1.2" fill="none"/><rect x="'+(x+3)+'" y="'+hi+'" width="'+(cw-3)+'" height="'+(lo-hi)+'" fill="'+C.mute+'22"/>'}
      else{var newd=w[i]!=='.';s+='<path d="M'+(x+(newd?3:0))+' '+hi+'L'+x2+' '+hi+'M'+(x+(newd?3:0))+' '+lo+'L'+x2+' '+lo+(newd?'M'+x+' '+mid+'L'+(x+3)+' '+hi+'M'+x+' '+mid+'L'+(x+3)+' '+lo:'')+'" stroke="'+col+'" stroke-width="1.5" fill="none"/>';
        if(newd){var j=i+1;while(j<w.length&&w[j]==='.')j++;var lbl=(sg.data||[])[di++];if(lbl!=null)s+='<text x="'+((x+lw+j*cw)/2)+'" y="'+(mid+4)+'" fill="'+C.fg+'" font-size="11" text-anchor="middle">'+esc(lbl)+'</text>'}}
      prev=ch}});
  var H=pad+S.length*rh+(o.marks?16:4);
  for(var k in o.marks||{}){var mx=lw+(+k)*cw;s+='<line x1="'+mx+'" y1="'+pad+'" x2="'+mx+'" y2="'+(H-14)+'" stroke="'+C.hl+'" stroke-dasharray="3 3"/><text x="'+mx+'" y="'+(H-2)+'" fill="'+C.hl+'" font-size="11" text-anchor="middle">'+esc(o.marks[k])+'</text>'}
  return wrap(s,lw+n*cw+pad,H)}
/* ---- bit field: {"bits":"1011001","labels":["d7",...],"hl":[2],"bad":[4],"title":"code word"} ---- */
function bits(o){var b=Array.isArray(o)?o:o.bits;b=typeof b==='string'?b.split(''):b;return array({cells:b,hl:o.hl,ok:o.ok,bad:o.bad,dim:o.dim,ptr:(o.labels||[]).reduce(function(m,l,i){if(l!=null)m[i]=l;return m},{}),label:o.title})}
/* ---- raw SVG, sanitised ---- */
function svg(src){var doc=new DOMParser().parseFromString(String(src).trim(),'image/svg+xml'),root=doc.documentElement;
  if(!root||root.nodeName.toLowerCase()!=='svg'||doc.querySelector('parsererror'))throw new Error('not valid SVG');
  root.querySelectorAll('script,foreignObject,iframe,image,a,use[href^="http"]').forEach(function(n){n.remove()});
  [root].concat([].slice.call(root.querySelectorAll('*'))).forEach(function(n){[].slice.call(n.attributes).forEach(function(a){var nm=a.name.toLowerCase(),v=a.value;
    if(/^on/.test(nm)||((nm==='href'||nm==='xlink:href')&&!/^#/.test(v))||/url\(\s*['"]?(?!#)/i.test(v)||/javascript:/i.test(v))n.removeAttribute(a.name)})});
  if(!root.getAttribute('viewBox')){var w=parseFloat(root.getAttribute('width'))||300,h=parseFloat(root.getAttribute('height'))||150;root.setAttribute('viewBox','0 0 '+w+' '+h)}
  root.setAttribute('style','max-width:100%;height:auto');if(!root.getAttribute('width'))root.setAttribute('width','100%');root.removeAttribute('height');
  return '<div class="dg">'+new XMLSerializer().serializeToString(root)+'</div>'}
var R={tree:function(s){return tree(parse(s))},array:function(s){return array(parse(s))},graph:function(s){return graph(parse(s))},fsm:function(s){return graph(parse(s))},
  wave:function(s){return wave(parse(s))},timing:function(s){return wave(parse(s))},bits:function(s){return bits(parse(s))},svg:svg};
window.DIAGRAM={kinds:Object.keys(R),render:function(kind,src){return R[kind](src)},
  /* replace <pre><code class="language-KIND">…</code></pre> in rendered markdown */
  apply:function(html){return html.replace(/<pre><code class="language-(tree|array|graph|fsm|wave|timing|bits|svg)">([\s\S]*?)<\/code><\/pre>/g,function(all,k,body){
    var src=body.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
    try{return R[k](src)}catch(e){return all+'<div class="dg-err">Couldn’t draw this '+k+': '+esc(e.message)+'</div>'}})}};
})();
