/* Scratch: an infinite doodle canvas beside questions. One canvas per course, kept across questions
   (localStorage <course>-scratch, synced like other progress). Pen, eraser, colours, undo/redo, clear.
   Pan: drag with two fingers / middle mouse / Space+drag / hand tool, or scroll. Zoom: pinch or Ctrl/Cmd+scroll. */
(function(){
var COLORS=['#ededec','#f2715e','#5ea2f2','#5ec98a','#f2c45e'];
var SVG=function(d){return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
var IC={pen:SVG('<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z"/>'),eraser:SVG('<path d="M8 20h12M5.5 14.5l7-7a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 18H8.5z"/>'),
  hand:SVG('<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-5.5V5a1.5 1.5 0 0 1 3 0v6m0-4.5a1.5 1.5 0 0 1 3 0V13c0 4-2.5 7-6 7-2.5 0-4-1.2-5.5-3.5L4 13.8a1.5 1.5 0 0 1 2.4-1.8L8 14"/>'),
  undo:SVG('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),redo:SVG('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
  fit:SVG('<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/>'),trash:SVG('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>')};
function Scratch(host,key){
  var S;try{S=JSON.parse(localStorage.getItem(key)||'null')}catch(e){}
  S=S&&S.strokes?S:{strokes:[],view:{x:0,y:0,k:1},v:1};
  var undo=[],redo=[],tool='pen',color=0,space=false;
  host.innerHTML='<div class="scr-bar"><div class="scr-g">'+
    btn('pen','Pen (P)')+btn('eraser','Eraser (E)')+btn('hand','Pan (H, or hold Space)')+'</div><div class="scr-g scr-c">'+
    COLORS.map(function(c,i){return '<button class="scr-col" data-c="'+i+'" style="--c:'+c+'" aria-label="Colour"></button>'}).join('')+'</div><div class="scr-g">'+
    btn('undo','Undo (⌘Z)')+btn('redo','Redo (⇧⌘Z)')+btn('fit','Back to drawing')+btn('trash','Clear')+'</div></div><canvas class="scr-cv"></canvas><div class="scr-hint">Draw anywhere · two fingers or Space to move · pinch to zoom</div>';
  function btn(t,l){return '<button class="scr-b" data-t="'+t+'" title="'+l+'" aria-label="'+l+'">'+IC[t]+'</button>'}
  var cv=host.querySelector('canvas'),cx=cv.getContext('2d'),hint=host.querySelector('.scr-hint'),dpr=1,W=0,H=0;
  function sync(){[].forEach.call(host.querySelectorAll('[data-t]'),function(b){var t=b.dataset.t;b.classList.toggle('on',t===tool);if(t==='undo')b.disabled=!undo.length;if(t==='redo')b.disabled=!redo.length});
    [].forEach.call(host.querySelectorAll('.scr-col'),function(b){b.classList.toggle('on',+b.dataset.c===color&&tool==='pen')});hint.hidden=S.strokes.length>0;cv.style.cursor=tool==='hand'||space?'grab':tool==='eraser'?'cell':'crosshair'}
  var saveT=0;function save(){clearTimeout(saveT);saveT=setTimeout(function(){var s=JSON.stringify(S);if(s.length>1500000){S.strokes=S.strokes.slice(-400);s=JSON.stringify(S)}try{localStorage.setItem(key,s)}catch(e){}},300)}
  function size(){var r=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2.5);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);draw()}
  function w2s(p){var v=S.view;return [(p[0]-v.x)*v.k,(p[1]-v.y)*v.k]}
  function s2w(x,y){var v=S.view;return [x/v.k+v.x,y/v.k+v.y]}
  function draw(){
    cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);
    var v=S.view,g=24*v.k;while(g<12)g*=2;var ox=-((v.x*v.k)%g),oy=-((v.y*v.k)%g);cx.fillStyle='rgba(255,255,255,.07)';
    for(var x=ox;x<W;x+=g)for(var y=oy;y<H;y+=g){cx.fillRect(x,y,1.2,1.2)}
    cx.lineCap='round';cx.lineJoin='round';
    S.strokes.forEach(stroke);if(live)stroke(live);
  }
  function stroke(s){var p=s.p;if(!p.length)return;cx.strokeStyle=COLORS[s.c]||COLORS[0];cx.fillStyle=cx.strokeStyle;
    var k=S.view.k;if(p.length<3){var a=w2s(p[0]);cx.beginPath();cx.arc(a[0],a[1],Math.max(1,s.w*k/2),0,7);cx.fill();return}
    for(var i=3;i<p.length;i+=3){var a=w2s([p[i-3],p[i-2]]),b=w2s([p[i],p[i+1]]);cx.lineWidth=Math.max(.6,s.w*k*(0.55+0.9*(p[i+2]||.5)));cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke()}}
  function push(op){undo.push(op);if(undo.length>200)undo.shift();redo=[];save();sync()}
  function apply(op,back){if(op.t==='add'){if(back)S.strokes.splice(S.strokes.indexOf(op.s),1);else S.strokes.push(op.s)}
    else if(op.t==='del'){if(back)op.items.forEach(function(it){S.strokes.splice(Math.min(it.i,S.strokes.length),0,it.s)});else op.items.slice().reverse().forEach(function(it){var j=S.strokes.indexOf(it.s);if(j>=0)S.strokes.splice(j,1)})}
    else if(op.t==='clear'){S.strokes=back?op.all.slice():[]}draw();save();sync()}
  function doUndo(){var o=undo.pop();if(o){apply(o,true);redo.push(o);sync()}}
  function doRedo(){var o=redo.pop();if(o){apply(o,false);undo.push(o);sync()}}
  function fit(){if(!S.strokes.length){S.view={x:0,y:0,k:1}}else{var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;S.strokes.forEach(function(s){for(var i=0;i<s.p.length;i+=3){x0=Math.min(x0,s.p[i]);x1=Math.max(x1,s.p[i]);y0=Math.min(y0,s.p[i+1]);y1=Math.max(y1,s.p[i+1])}});
    var k=Math.min(2,Math.max(.25,Math.min((W-60)/Math.max(1,x1-x0),(H-90)/Math.max(1,y1-y0))));S.view={k:k,x:(x0+x1)/2-W/2/k,y:(y0+y1)/2-(H+40)/2/k}}draw();save()}
  function eraseAt(wx,wy,del){var r=10/S.view.k;for(var j=S.strokes.length-1;j>=0;j--){var s=S.strokes[j],p=s.p;for(var i=0;i<p.length;i+=3){if(Math.abs(p[i]-wx)<r&&Math.abs(p[i+1]-wy)<r){del.push({i:j,s:s});S.strokes.splice(j,1);break}}}draw()}
  /* pointers */
  var pts={},live=null,mode=null,last=null,pinch=null,erased=null;
  function pos(e){var r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  cv.addEventListener('pointerdown',function(e){
    cv.setPointerCapture(e.pointerId);pts[e.pointerId]=pos(e);var n=Object.keys(pts).length;
    if(n===2){if(live&&live.p.length<9)live=null;else if(live){S.strokes.push(live);push({t:'add',s:live});live=null}mode='pinch';var a=Object.values(pts);pinch={d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),m:[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2]};draw();return}
    if(n>2)return;last=pos(e);
    if(e.button===1||tool==='hand'||space){mode='pan';cv.style.cursor='grabbing';return}
    if(e.pointerType==='touch'&&window.__scrPencil){mode='pan';return}
    var w=s2w(last[0],last[1]);
    if(tool==='eraser'||e.button===5||e.buttons===32){mode='erase';erased=[];eraseAt(w[0],w[1],erased);return}
    mode='draw';live={c:color,w:e.pointerType==='pen'?2.4:2.2,p:[w[0],w[1],e.pressure||.5]};if(e.pointerType==='pen')window.__scrPencil=true;
  });
  cv.addEventListener('pointermove',function(e){
    if(!(e.pointerId in pts))return;pts[e.pointerId]=pos(e);var p=pos(e);
    if(mode==='pinch'){var a=Object.values(pts);if(a.length<2)return;var d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),m=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],v=S.view;
      var w=s2w(pinch.m[0],pinch.m[1]),k=Math.min(6,Math.max(.15,v.k*d/pinch.d));v.k=k;v.x=w[0]-m[0]/k;v.y=w[1]-m[1]/k;pinch={d:d,m:m};draw();return}
    if(mode==='pan'){S.view.x-=(p[0]-last[0])/S.view.k;S.view.y-=(p[1]-last[1])/S.view.k;last=p;draw();return}
    var ev=e.getCoalescedEvents?e.getCoalescedEvents():[e];
    ev.forEach(function(ce){var q=pos(ce),w=s2w(q[0],q[1]);
      if(mode==='erase')eraseAt(w[0],w[1],erased);
      else if(mode==='draw'){var L=live.p,lx=L[L.length-3],ly=L[L.length-2];if(Math.hypot(w[0]-lx,w[1]-ly)*S.view.k>1.2){L.push(+w[0].toFixed(1),+w[1].toFixed(1),+(ce.pressure||.5).toFixed(2))}}});
    if(mode==='draw')draw();
  });
  function end(e){delete pts[e.pointerId];
    if(mode==='draw'&&live){S.strokes.push(live);push({t:'add',s:live});live=null}
    else if(mode==='erase'&&erased&&erased.length){push({t:'del',items:erased.reverse()})}
    if(!Object.keys(pts).length){mode=null;erased=null;save();sync()}else if(mode==='pinch'&&Object.keys(pts).length<2){mode=null}}
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('wheel',function(e){e.preventDefault();var v=S.view,p=pos(e);
    if(e.ctrlKey||e.metaKey){var w=s2w(p[0],p[1]),k=Math.min(6,Math.max(.15,v.k*Math.exp(-e.deltaY*.01)));v.k=k;v.x=w[0]-p[0]/k;v.y=w[1]-p[1]/k}
    else{v.x+=e.deltaX/v.k;v.y+=e.deltaY/v.k}draw();save()},{passive:false});
  host.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    if(b.dataset.c!=null){color=+b.dataset.c;tool='pen'}else{var t=b.dataset.t;
      if(t==='undo')doUndo();else if(t==='redo')doRedo();else if(t==='fit')fit();
      else if(t==='trash'){if(S.strokes.length){push({t:'clear',all:S.strokes.slice()});S.strokes=[];draw();save()}}else tool=t}sync()});
  function onKey(e){if(!host.isConnected)return;
    if(/INPUT|TEXTAREA/.test((e.target||{}).tagName||''))return;
    var over=host.matches(':hover');
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&over){e.preventDefault();e.stopPropagation();e.shiftKey?doRedo():doUndo();return}
    if(e.code==='Space'&&over){e.preventDefault();e.stopPropagation();if(!space){space=true;sync()}return}
    if(over&&!e.metaKey&&!e.ctrlKey){var m={p:'pen',e:'eraser',h:'hand'}[e.key.toLowerCase()];if(m){e.stopPropagation();tool=m;sync()}}}
  function onUp(e){if(e.code==='Space'&&space){space=false;sync()}}
  document.addEventListener('keydown',onKey,true);document.addEventListener('keyup',onUp,true);
  new ResizeObserver(function(){if(cv.clientWidth)size()}).observe(cv);size();sync();
  this.refresh=function(){size()};
}
window.Scratch=Scratch;
})();
