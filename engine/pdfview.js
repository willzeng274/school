(function(){
var LIB='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
var docs={},loading=null;
function lib(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);if(loading)return loading;
  loading=new Promise(function(res,rej){var s=document.createElement('script');s.src=LIB+'pdf.min.js';s.onload=function(){pdfjsLib.GlobalWorkerOptions.workerSrc=LIB+'pdf.worker.min.js';res(pdfjsLib)};s.onerror=rej;document.head.appendChild(s)});return loading}
function render(el){
  if(el.dataset.done)return;el.dataset.done=1;
  var src=el.dataset.src;if(location.host==='127.0.0.1:8763')src=src.replace('http://127.0.0.1:8763','');
  /* hosted: course files are served from /f/ behind the study-key check; the cookie carries the saved key */
  else if(/wzeng\.dev$/.test(location.hostname)){src=src.replace('http://127.0.0.1:8763/','/f/');try{var k=localStorage.getItem('ai-key');if(k)document.cookie='sk='+encodeURIComponent(k)+';path=/f;max-age=31536000;secure;samesite=strict'}catch(e){}}el.innerHTML='<div class="pdfload">Loading…</div>';
  if(/^http:\/\/127\.0\.0\.1/.test(src))setTimeout(function(){var l=el.querySelector('.pdfload');if(l&&!el.querySelector('canvas'))l.innerHTML='Loading from your laptop…<br><span style="font-size:13px">If your browser asks to <b>access devices on your local network</b>, click Allow. Or open the <a href="http://127.0.0.1:8763/.slop/'+location.host.split('.')[0].toUpperCase()+'/site/'+location.hash+'">laptop version of this page</a>.</span>'},4000);
  lib().then(function(L){return docs[src]||(docs[src]=L.getDocument(src).promise)}).then(function(doc){
    el.innerHTML='';
    el._doc=doc;var w=el.clientWidth||700;el._w=w,dpr=Math.min(window.devicePixelRatio||1,2.5),chain=Promise.resolve();
    var p0=Math.max(1,+el.dataset.from||1),p1=Math.min(doc.numPages,+el.dataset.to||doc.numPages);
    if(el.dataset.lazy){lazy(el,doc,p0,p1,w,dpr);return}
    for(var i=p0;i<=p1;i++)(function(i){
      var box=document.createElement('div');box.className='pdfpage';box.dataset.p=i;var c=document.createElement('canvas');box.appendChild(c);el.appendChild(box);
      chain=chain.then(function(){return doc.getPage(i)}).then(function(p){
        var v=p.getViewport({scale:1}),cr=el.dataset.crop==='0',fx=cr?0:0.085,fy=cr?0:0.05,W=w/(1-2*fx),k=W/v.width,dd=Math.min(dpr,Math.sqrt(14e6/(W*v.height*k))),vp=p.getViewport({scale:k*dd});
        c.width=Math.round(vp.width);c.height=Math.round(vp.height);
        c.style.width=W+'px';c.style.height=(v.height*k)+'px';c.style.marginLeft=(-fx*W)+'px';c.style.marginTop=(-fy*v.height*k)+'px';c.style.display='block';
        box.style.width=w+'px';box.style.height=(v.height*k*(1-2*fy))+'px';
        return p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise});
    })(i);
  }).catch(function(){delete docs[src];el.removeAttribute('data-done');
    el.innerHTML=/127\.0\.0\.1/.test(src)?'<div class="pdfload"><b>These notes load from your laptop.</b><br>Open this page on your laptop with the study server running (<code>.slop/desk/start.sh</code>), then <a href="#" onclick="window.pdfScan();return false">try again</a>.</div>'
      :(/^\/f\//.test(src)?'<div class="pdfload"><b>Course files need your study key.</b><br>Open <b>Ask</b>, paste your key, then <a href="#" onclick="window.pdfScan();return false">try again</a>.</div>':'<div class="pdfload">Couldn\'t load the notes. <a href="'+src+'" target="_blank">Open the PDF</a></div>')});
}
/* long documents: size every page first, draw only the ones near the screen, and free the far ones */
function lazy(el,doc,p0,p1,w,dpr){
  if(el._obs)el._obs.forEach(function(o){o.disconnect()});
  var boxes={},cr=el.dataset.crop==='0';
  function draw(box){if(box._busy||box._on)return;box._busy=1;var i=+box.dataset.p;
    doc.getPage(i).then(function(p){var v=p.getViewport({scale:1}),k=w/v.width,dd=Math.min(dpr,Math.sqrt(14e6/(w*v.height*k))),vp=p.getViewport({scale:k*dd}),c=document.createElement('canvas');
      c.width=Math.round(vp.width);c.height=Math.round(vp.height);c.style.width=w+'px';c.style.height=(v.height*k)+'px';c.style.display='block';
      return p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise.then(function(){box.innerHTML='';box.appendChild(c);box._on=1})}).finally(function(){box._busy=0})}
  function drop(box){if(!box._on)return;var c=box.querySelector('canvas');if(c){c.width=c.height=0}box.innerHTML='';box._on=0}
  var near=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)draw(e.target)})},{rootMargin:'1500px 0px'});
  var far=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)drop(e.target)})},{rootMargin:'6000px 0px'});
  el._obs=[near,far];el.innerHTML='';
  var chain=Promise.resolve();
  for(var i=p0;i<=p1;i++)(function(i){var box=document.createElement('div');box.className='pdfpage';box.dataset.p=i;box.style.width=w+'px';box.style.height=Math.round(w*1.3)+'px';el.appendChild(box);boxes[i]=box;
    chain=chain.then(function(){return doc.getPage(i)}).then(function(p){var v=p.getViewport({scale:1});box.style.height=Math.round(v.height*w/v.width)+'px';near.observe(box);far.observe(box)})})(i);
  el._goto=function(n){chain.then(function(){var b=boxes[n];if(b)scrollTo({top:b.getBoundingClientRect().top+scrollY-72})})};
}
window.pdfGoto=function(el,n){if(el&&el._goto)el._goto(n);else setTimeout(function(){window.pdfGoto(el,n)},300)};
function scan(){document.querySelectorAll('.yt:not([data-done])').forEach(function(el){el.dataset.done=1;el.onclick=function(){el.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+el.dataset.id+'?autoplay=1&rel=0'+(el.dataset.t?'&start='+el.dataset.t:'')+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'}});
  document.querySelectorAll('.pdfv:not([data-done])').forEach(function(el){if(el.offsetParent!==null)render(el)})}
window.pdfScan=scan;
/* text of the PDF page nearest the middle of the screen, for the Ask panel */
window.pdfVisibleText=function(){var best=null,bd=1e9,mid=innerHeight/2;
  document.querySelectorAll('.pdfpage').forEach(function(b){if(b.offsetParent===null)return;var r=b.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;var d=Math.abs((r.top+r.bottom)/2-mid);if(d<bd){bd=d;best=b}});
  if(!best)return Promise.resolve(null);var v=best.closest('.pdfv'),doc=v&&v._doc;if(!doc)return Promise.resolve(null);var n=+best.dataset.p;
  return doc.getPage(n).then(function(p){return p.getTextContent()}).then(function(t){return {page:n,pages:doc.numPages,src:v.dataset.src.split('/').pop(),text:t.items.map(function(i){return i.str+(i.hasEOL?'\n':'')}).join(' ').replace(/[ \t]+/g,' ')}}).catch(function(){return null})};
document.addEventListener('click',function(e){var b=e.target.closest('.rtab');if(!b)return;var box=b.closest('.rsw');
  box.querySelectorAll('.rtab').forEach(function(x){x.classList.toggle('on',x===b)});
  box.querySelectorAll('.rpane').forEach(function(x){x.hidden=x.dataset.k!==b.dataset.k});scan()});
/* re-fit PDFs when the column width changes (Ask panel opening, window resize) */
var RO=window.ResizeObserver&&new ResizeObserver(function(es){es.forEach(function(e){var el=e.target;if(!el._w||!el.querySelector('canvas'))return;
  var cw=el.clientWidth;if(Math.abs(cw-el._w)<=2)return;
  /* a width we just left (scrollbar appearing/disappearing) would only bounce back: ignore it */
  var now=Date.now();el._hist=(el._hist||[]).filter(function(h){return now-h[1]<3000});if(el._hist.filter(function(h){return Math.abs(h[0]-cw)<=2}).length>=2)return;
  clearTimeout(el._t);el._t=setTimeout(function(){var y=scrollY,lz=el.dataset.lazy;el._hist.push([el._w,Date.now()]);if(!lz)el.style.minHeight=el.offsetHeight+'px';el.removeAttribute('data-done');render(el);
    setTimeout(function(){scrollTo(0,y)},60);if(!lz)setTimeout(function(){el.style.minHeight=''},2500)},250)})});
document.addEventListener('DOMContentLoaded',function(){});
new MutationObserver(function(){if(RO)document.querySelectorAll('.pdfv:not([data-ro])').forEach(function(el){el.dataset.ro=1;RO.observe(el)})}).observe(document.documentElement,{childList:true,subtree:true});
new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',scan);
var st=document.createElement('style');st.textContent='html{overflow-y:scroll;scrollbar-gutter:stable}.pdfv{margin:12px 0 0;background:var(--panel);border:1px solid var(--hairline);border-radius:12px;padding:10px 0;overflow:hidden}.pdfpage{display:block;overflow:hidden;margin:0 auto 10px;background:#fff;border-radius:4px}.pdfpage:last-child{margin-bottom:0}.pdfload{padding:30px;text-align:center;color:var(--muted-fg);font-size:14px}.pdfload a{color:var(--foreground)}.yt{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#0d0c0c center/cover no-repeat;cursor:pointer;margin:8px 0 4px;border:1px solid var(--hairline)}.yt iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.yt .pl{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(transparent 50%,rgb(0 0 0/.6))}.yt .pl i{width:56px;height:56px;border-radius:50%;background:rgb(252 252 252/.92);display:grid;place-items:center}.yt .cap{position:absolute;left:14px;bottom:10px;color:#fff;font:500 14px var(--sans)}.vlist{display:flex;flex-direction:column;gap:12px;margin:12px 0}.rsw .rtabs{display:inline-flex;gap:0;margin:16px 0 0;border-radius:999px}.rtab{border:0;background:none;height:32px;padding:0 14px;border-radius:999px;color:var(--muted-fg);cursor:pointer;font:550 13px var(--sans);letter-spacing:-.2px}.rtab.on{background:var(--accent);color:var(--foreground)}.rpane[hidden]{display:none}.pdfv[data-crop="0"] .pdfpage{margin-bottom:10px}';
document.head.appendChild(st);
})();
