/* AI answer checking on study.wzeng.dev, through the tutor app (ai.wzeng.dev/app/grade).
   1. Drill pages' short-answer and drawing modes: their /api/grade call goes to the AI grader.
   2. 203/207 tablet practice: a Check button grades the Pencil pad and marks the part.
   3. Post-midterm problems: type an answer or attach a photo of your paper work, then Check. */
(function(){
  var API='https://ai.wzeng.dev/app/grade';
  var COURSE=(location.pathname.match(/\/ece(\d{3})\//)||[])[1];COURSE=COURSE?'ECE '+COURSE:'';
  function key(){try{return localStorage.getItem('ai-key')}catch(e){return null}}
  function post(body){var k=key();if(!k)return Promise.reject(new Error('Connect your key in Ask first.'));
    body.course=body.course||COURSE;
    return fetch(API,{method:'POST',headers:{Authorization:'Bearer '+k,'Content-Type':'application/json'},body:JSON.stringify(body)})
      .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(r.status===401?'Key not recognized. Reconnect in Ask.':(j.error||'Grader error'));return j})},
        function(){throw new Error('Laptop offline.')})}
  window.studyGrade=post;

  /* 1. drills: route the old local grader to the AI */
  var f0=window.fetch;
  window.fetch=function(u,o){
    if(typeof u==='string'&&/^\/api\/grade$/.test(u)){var b={};try{b=JSON.parse(o&&o.body||'{}')}catch(e){}
      if(/^ECE\d{3}$/.test(b.course||''))b.course=b.course.replace('ECE','ECE ');
      return post(b).then(function(j){return new Response(JSON.stringify(j),{status:200,headers:{'Content-Type':'application/json'}})},
        function(e){return new Response(JSON.stringify({error:e.message}),{status:502,headers:{'Content-Type':'application/json'}})})}
    return f0.apply(this,arguments)};

  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function txt(el){if(!el)return '';var c=el.cloneNode(true);c.querySelectorAll('.katex').forEach(function(k){var a=k.querySelector('annotation');k.replaceWith(document.createTextNode(a?' $'+a.textContent+'$ ':k.textContent))});
    c.querySelectorAll('.aic,button,canvas,.tools,details,script,style').forEach(function(n){n.remove()});return (c.innerText||c.textContent||'').replace(/\n{3,}/g,'\n\n').trim()}
  function html2txt(h){var d=document.createElement('div');d.innerHTML=h;return txt(d)}
  function verdict(res){var v=['correct','partial','incorrect'].indexOf(res.verdict)>=0?res.verdict:'partial',L={correct:'Right',partial:'Partly right',incorrect:'Not quite'}[v];
    return '<div class="aic-res '+v+'"><div class="aic-h"><span class="aic-v">'+L+'</span>'+(res.score!=null?'<span class="aic-s">'+res.score+'/100</span>':'')+'</div><div class="aic-f">'+esc(res.feedback||'').replace(/`([^`]+)`/g,'<code>$1</code>')+'</div>'+
      (res.missing&&res.missing.length&&v!=='correct'?'<div class="aic-m">'+res.missing.map(function(m){return '<span>'+esc(m)+'</span>'}).join('')+'</div>':'')+'</div>'}
  function render(el){if(window.renderMathInElement)try{renderMathInElement(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false}],throwOnError:false})}catch(e){}}
  function busy(b,on,label){b.disabled=on;b.innerHTML=on?'<span class="aic-spin"></span>Checking':label}
  function shrink(file){return new Promise(function(res){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var k=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.88))};im.src=r.result};r.readAsDataURL(file)})}

  /* 2. tablet practice pads */
  function padImage(pad){var cv=pad&&pad.querySelector('canvas');if(!cv||!cv.width)return null;
    var x=cv.getContext('2d'),d=x.getImageData(0,0,cv.width,cv.height).data,ink=false;for(var i=3;i<d.length;i+=16)if(d[i]>0){ink=true;break}if(!ink)return null;
    var c=document.createElement('canvas'),k=Math.min(1,1600/cv.width);c.width=Math.round(cv.width*k);c.height=Math.round(cv.height*k);var y=c.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,c.width,c.height);y.drawImage(cv,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.9)}
  function enhanceParts(){
    if(typeof window.lookup!=='function')return;
    document.querySelectorAll('.part[data-k]:not([data-aic])').forEach(function(el){
      el.setAttribute('data-aic','1');var row=el.querySelector('.row');if(!row)return;
      var b=document.createElement('button');b.className='btn aic-btn';b.textContent='Check';row.insertBefore(b,row.firstChild);
      var out=document.createElement('div');out.className='aic';row.parentNode.insertBefore(out,row.nextSibling);
      b.onclick=function(){
        var p=window.lookup(el.dataset.k),img=padImage(el.querySelector('.pad'));
        if(!img){out.innerHTML='<div class="aic-res partial"><div class="aic-f">Write your work in the pad first.</div></div>';return}
        var card=el.closest('.card'),stem=card&&card.querySelector(':scope > .q');
        var q=(stem?txt(stem)+'\n\nPart: ':'')+html2txt(p.q),rub=(p.s||[]).map(html2txt).join('\n')+'\nFinal answer: '+html2txt(p.a);
        busy(b,true);post({question:q,rubric:rub,image:img}).then(function(r){out.innerHTML=verdict(r);render(out);
          var mk=r.verdict==='correct'?el.querySelector('.ok'):el.querySelector('.no');if(mk&&!mk.classList.contains('on'))mk.click()})
        .catch(function(e){out.innerHTML='<div class="aic-res incorrect"><div class="aic-f">'+esc(e.message)+'</div></div>'}).then(function(){busy(b,false,'Check')})};
    });
  }

  /* 3. post-midterm problems (.pq): typed answer and/or photos */
  function enhancePQ(){
    document.querySelectorAll('.pq:not([data-aic])').forEach(function(pq){
      var sol=pq.querySelector('details');if(!sol)return;pq.setAttribute('data-aic','1');
      var box=document.createElement('div');box.className='aic aic-pq';
      box.innerHTML='<textarea class="ans aic-ta" rows="3" placeholder="Your answer (or attach a photo of your work)"></textarea><div class="aic-ph"></div>'+
        '<div class="bar"><label class="btn sm aic-up">Photo<input type="file" accept="image/*" multiple hidden></label><button class="btn sm dark aic-go">Check</button></div><div class="aic-out"></div>';
      pq.insertBefore(box,sol);
      var imgs=[],ph=box.querySelector('.aic-ph'),ta=box.querySelector('textarea'),go=box.querySelector('.aic-go'),out=box.querySelector('.aic-out');
      function thumbs(){ph.innerHTML=imgs.map(function(u,i){return '<span><img src="'+u+'" alt=""><button data-i="'+i+'" aria-label="Remove">×</button></span>'}).join('');
        ph.querySelectorAll('button').forEach(function(x){x.onclick=function(){imgs.splice(+x.dataset.i,1);thumbs()}})}
      box.querySelector('input').onchange=function(e){Promise.all([].slice.call(e.target.files,0,4).map(shrink)).then(function(a){imgs=imgs.concat(a).slice(0,4);thumbs()});e.target.value=''};
      ta.addEventListener('paste',function(e){var it=[].filter.call(e.clipboardData&&e.clipboardData.items||[],function(i){return /^image\//.test(i.type)})[0];if(it){e.preventDefault();shrink(it.getAsFile()).then(function(u){imgs.push(u);thumbs()})}});
      go.onclick=function(){
        if(!ta.value.trim()&&!imgs.length){ta.focus();return}
        var q=txt(pq),rub=txt(sol.cloneNode(true).querySelector('summary')?(function(){var c=sol.cloneNode(true);c.querySelector('summary').remove();return c})():sol);
        busy(go,true);post({question:q,rubric:rub,answer:ta.value,images:imgs}).then(function(r){out.innerHTML=verdict(r);render(out)})
        .catch(function(e){out.innerHTML='<div class="aic-res incorrect"><div class="aic-f">'+esc(e.message)+'</div></div>'}).then(function(){busy(go,false,'Check')})};
    });
  }
  function scan(){enhanceParts();enhancePQ()}
  new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('DOMContentLoaded',scan);

  var st=document.createElement('style');st.textContent=
    '.aic-res{margin:10px 0;padding:12px 14px;border-radius:10px;border:1px solid rgb(127 127 127/.25);font-size:14px;line-height:1.55}'+
    '.aic-res.correct{border-color:rgb(74 222 128/.45);background:rgb(74 222 128/.08)}.aic-res.partial{border-color:rgb(250 204 21/.4);background:rgb(250 204 21/.07)}.aic-res.incorrect{border-color:rgb(248 113 113/.45);background:rgb(248 113 113/.08)}'+
    '.aic-h{display:flex;align-items:center;gap:8px;margin-bottom:4px}.aic-v{font-weight:600}.aic-s{font-size:12.5px;opacity:.7;font-variant-numeric:tabular-nums}'+
    '.aic-res.correct .aic-v{color:#16a34a}.aic-res.partial .aic-v{color:#ca8a04}.aic-res.incorrect .aic-v{color:#dc2626}'+
    '.aic-m{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.aic-m span{font-size:12px;padding:2px 9px;border-radius:999px;background:rgb(127 127 127/.14)}'+
    '.aic-spin{display:inline-block;width:12px;height:12px;margin-right:7px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:aicsp .7s linear infinite;vertical-align:-1px}@keyframes aicsp{to{transform:rotate(360deg)}}'+
    '.aic-pq{margin:12px 0 4px}.aic-ta{min-height:76px}.aic-pq .bar{justify-content:flex-end;margin:8px 0 0}.aic-up{cursor:pointer}'+
    '.aic-ph{display:flex;gap:8px;flex-wrap:wrap}.aic-ph span{position:relative;margin-top:8px}.aic-ph img{height:64px;border-radius:8px;border:1px solid rgb(127 127 127/.3);display:block}'+
    '.aic-ph button{position:absolute;top:-7px;right:-7px;width:20px;height:20px;border-radius:50%;border:0;background:#333;color:#fff;font-size:13px;line-height:20px;cursor:pointer}';
  document.head.appendChild(st);
})();
