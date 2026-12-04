(function(){
var LIB='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
var docs={},loading=null;
function lib(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);if(loading)return loading;
  loading=new Promise(function(res,rej){var s=document.createElement('script');s.src=LIB+'pdf.min.js';s.onload=function(){pdfjsLib.GlobalWorkerOptions.workerSrc=LIB+'pdf.worker.min.js';res(pdfjsLib)};s.onerror=rej;document.head.appendChild(s)});return loading}
function render(el){
  if(el.dataset.done)return;el.dataset.done=1;
  var src=el.dataset.src;if(location.host==='127.0.0.1:8763')src=src.replace('http://127.0.0.1:8763','');el.innerHTML='<div class="pdfload">Loading…</div>';
  if(/^http:\/\/127\.0\.0\.1/.test(src))setTimeout(function(){var l=el.querySelector('.pdfload');if(l&&!el.querySelector('canvas'))l.innerHTML='Loading from your laptop…<br><span style="font-size:13px">If your browser asks to <b>access devices on your local network</b>, click Allow. Or open the <a href="http://127.0.0.1:8763/.slop/'+location.host.split('.')[0].toUpperCase()+'/site/'+location.hash+'">laptop version of this page</a>.</span>'},4000);
  lib().then(function(L){return docs[src]||(docs[src]=L.getDocument(src).promise)}).then(function(doc){
    el.innerHTML='';
    var w=el.clientWidth||700,dpr=Math.min(window.devicePixelRatio||1,2.5),chain=Promise.resolve();
    for(var i=1;i<=doc.numPages;i++)(function(i){
      var box=document.createElement('div');box.className='pdfpage';var c=document.createElement('canvas');box.appendChild(c);el.appendChild(box);
      chain=chain.then(function(){return doc.getPage(i)}).then(function(p){
        var v=p.getViewport({scale:1}),cr=el.dataset.crop==='0',fx=cr?0:0.085,fy=cr?0:0.05,W=w/(1-2*fx),k=W/v.width,dd=Math.min(dpr,Math.sqrt(14e6/(W*v.height*k))),vp=p.getViewport({scale:k*dd});
        c.width=Math.round(vp.width);c.height=Math.round(vp.height);
        c.style.width=W+'px';c.style.height=(v.height*k)+'px';c.style.marginLeft=(-fx*W)+'px';c.style.marginTop=(-fy*v.height*k)+'px';c.style.display='block';
        box.style.width=w+'px';box.style.height=(v.height*k*(1-2*fy))+'px';
        return p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise});
    })(i);
  }).catch(function(){delete docs[src];el.removeAttribute('data-done');
    el.innerHTML=/127\.0\.0\.1/.test(src)?'<div class="pdfload"><b>These notes load from your laptop.</b><br>Open this page on your laptop with the study server running (<code>tutor/start.sh</code>), then <a href="#" onclick="window.pdfScan();return false">try again</a>.</div>'
      :'<div class="pdfload">Couldn\'t load the notes. <a href="'+src+'" target="_blank">Open the PDF</a></div>'});
}
function scan(){document.querySelectorAll('.yt:not([data-done])').forEach(function(el){el.dataset.done=1;el.onclick=function(){el.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+el.dataset.id+'?autoplay=1&rel=0'+(el.dataset.t?'&start='+el.dataset.t:'')+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'}});
  document.querySelectorAll('.pdfv:not([data-done])').forEach(function(el){if(el.offsetParent!==null)render(el)})}
window.pdfScan=scan;
document.addEventListener('click',function(e){var b=e.target.closest('.rtab');if(!b)return;var box=b.closest('.rsw');
  box.querySelectorAll('.rtab').forEach(function(x){x.classList.toggle('on',x===b)});
  box.querySelectorAll('.rpane').forEach(function(x){x.hidden=x.dataset.k!==b.dataset.k});scan()});
new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',scan);
var st=document.createElement('style');st.textContent='.pdfv{margin:10px -16px -16px;background:#e9e9e6;border-radius:0 0 16px 16px;padding:8px 0;overflow:hidden}.pdfpage{display:block;overflow:hidden;margin:0 auto 8px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.12)}.pdfpage:last-child{margin-bottom:0}.pdfload{padding:30px;text-align:center;color:#777;font-size:15px}.yt{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#111 center/cover no-repeat;cursor:pointer;margin:8px 0 4px}.yt iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.yt .pl{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(transparent 50%,rgba(0,0,0,.55))}.yt .pl i{width:64px;height:64px;border-radius:50%;background:rgba(255,255,255,.92);display:grid;place-items:center;box-shadow:0 6px 20px rgba(0,0,0,.3)}.yt .cap{position:absolute;left:14px;bottom:10px;color:#fff;font-size:14px;font-weight:600;text-shadow:0 1px 4px rgba(0,0,0,.5)}.vlist{display:flex;flex-direction:column;gap:12px}.rsw .rtabs{display:flex;gap:18px;margin:14px 0 0;font-size:14px}.rtab{border:0;background:none;padding:0 0 6px;color:#888;cursor:pointer;border-bottom:2px solid transparent;font:inherit}.rtab.on{color:#1b1b1b;border-color:#1b1b1b}.rpane[hidden]{display:none}.pdfv[data-crop="0"] .pdfpage{margin-bottom:10px}.rnotes{background:#f5f5f2;border-radius:12px;padding:10px 14px;margin:8px 0;font-size:15px}.rnotes ul{margin:4px 0;padding-left:20px}';
document.head.appendChild(st);
})();
