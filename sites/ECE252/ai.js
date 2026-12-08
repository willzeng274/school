/* Ask panel. Chats live in the tutor app on William's laptop (ai.wzeng.dev/app): one durable conversation per course,
   shared by all his devices. The key and model choice stay in this browser. */
(function(){
var API='https://ai.wzeng.dev/app';
var D=window.POST||{course:document.title,key:'site',units:[]},COURSE=D.course,CK='ai-cache:'+COURSE;
var K_KEY='ai-key',K_PREF='ai-pref';

/* ---------- storage: every course lives on study.wzeng.dev, so one origin holds the key and prefs ---------- */
var S={get:function(k){try{return Promise.resolve(localStorage.getItem(k))}catch(e){return Promise.resolve(null)}},
  set:function(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return Promise.resolve()}};

/* ---------- rendering: markdown + KaTeX, math protected from markdown first (Kap's segmenter, in the browser) ---------- */
var libs=null;
function loadLibs(){if(libs)return libs;function js(src){return new Promise(function(r,j){var s=document.createElement('script');s.src=src;s.onload=r;s.onerror=j;document.head.appendChild(s)})}
  var need=[];if(!window.marked)need.push(js('https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js'));if(!window.DOMPurify)need.push(js('https://cdn.jsdelivr.net/npm/dompurify@3.2.6/dist/purify.min.js'));
  if(!window.katex){need.push(js('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js'));var l=document.createElement('link');l.rel='stylesheet';l.href='https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';document.head.appendChild(l)}
  libs=Promise.all(need).catch(function(){});return libs}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function codeMask(t){var m=new Uint8Array(t.length),re=/```[\s\S]*?(```|$)|~~~[\s\S]*?(~~~|$)|`[^`\n]+`/g,x;while((x=re.exec(t)))for(var i=x.index;i<x.index+x[0].length;i++)m[i]=1;return m}
function extractMath(t){
  var mask=codeMask(t),out='',math=[],i=0,start=0;
  function esc_(k){var n=0;while(k>0&&t[k-1]==='\\'){n++;k--}return n%2===1}
  function find(tok,from){for(var k=from;k<=t.length-tok.length;k++)if(!mask[k]&&t.substr(k,tok.length)===tok&&!esc_(k))return k;return -1}
  function put(tex,disp,end){out+=t.slice(start,i)+(disp?'\n\nMATHX'+math.length+'X\n\n':'MATHX'+math.length+'X');math.push({tex:tex.trim(),d:disp});i=start=end}
  while(i<t.length){
    if(mask[i]||esc_(i)){i++;continue}
    var two=t.substr(i,2),c;
    if(two==='\\['&&(c=find('\\]',i+2))>0){put(t.slice(i+2,c),1,c+2);continue}
    if(two==='$$'&&(c=find('$$',i+2))>0){put(t.slice(i+2,c),1,c+2);continue}
    if(two==='\\('&&(c=find('\\)',i+2))>0){put(t.slice(i+2,c),0,c+2);continue}
    if(t[i]==='$'&&t[i+1]&&!/\s/.test(t[i+1])){
      /* inline $...$: closing $ not after a space, not before a digit, no blank line inside (so "$5 and $10" stays text) */
      for(c=i+1;c<t.length;c++){if(t[c]==='\n'&&t[c+1]==='\n'){c=-1;break}if(t[c]==='$'&&!mask[c]&&!esc_(c))break}
      if(c>i+1&&c<t.length&&!/\s/.test(t[c-1])&&!/\d/.test(t[c+1]||'')){put(t.slice(i+1,c),0,c+1);continue}
    }
    i++;
  }
  return {text:out+t.slice(start),math:math};
}
function renderMath(m){
  if(!window.katex)return '<code>'+esc(m.tex)+'</code>';
  try{var h=katex.renderToString(m.tex,{displayMode:!!m.d,throwOnError:false,strict:'ignore',trust:false,output:'html'});
    return m.d?'<div class="ai-math" title="Click to copy LaTeX" data-tex="'+esc(m.tex).replace(/"/g,'&quot;')+'">'+h+'</div>':h}catch(e){return '<code>'+esc(m.tex)+'</code>'}
}
function md(s){
  var x=extractMath(s||''),html;
  if(window.marked){html=marked.parse(x.text,{gfm:true,breaks:true});if(window.DOMPurify)html=DOMPurify.sanitize(html,{ADD_ATTR:['target']})}
  else html='<p>'+esc(x.text).replace(/\n\n+/g,'</p><p>').replace(/\n/g,'<br>')+'</p>';
  html=html.replace(/<p>\s*MATHX(\d+)X\s*<\/p>/g,function(_,n){return renderMath(x.math[+n])}).replace(/MATHX(\d+)X/g,function(_,n){return renderMath(x.math[+n])});
  if(window.DIAGRAM)html=DIAGRAM.apply(html);
  return html.replace(/<table>/g,'<div class="tw"><table class="pt">').replace(/<\/table>/g,'</table></div>').replace(/<a /g,'<a target="_blank" rel="noopener" ');
}

/* ---------- UI ---------- */
var ic=function(d,w){return '<svg viewBox="0 0 16 16" width="'+(w||16)+'" height="'+(w||16)+'" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
var I={chat:ic('<path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5A1.5 1.5 0 0 1 11.5 11H7l-3 2.5V11a1 1 0 0 1-1-1z"/>'),x:ic('<path d="M4 4l8 8M12 4l-8 8"/>'),
  send:ic('<path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/>'),stop:ic('<rect x="5" y="5" width="6" height="6" rx="1" fill="currentColor"/>'),trash:ic('<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5"/>'),
  down:ic('<path d="M4.5 6.5L8 10l3.5-3.5"/>',14),check:ic('<path d="M3.5 8.5l3 3 6-7"/>'),bolt:ic('<path d="M9 2.5L4 9h4l-1 4.5L12 7H8z"/>',14),
  pen:ic('<path d="M10.5 2.5l3 3L6 13H3v-3z"/>',13),img:ic('<rect x="2.5" y="3.5" width="11" height="9" rx="1.5"/><circle cx="6" cy="6.8" r="1.1"/><path d="M13.5 10.5l-3-3-5.5 5"/>'),copy:ic('<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V3.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/>',14)};
var TOOL={search_course_files:'Searching course files',read_course_file:'Reading notes',view_pdf_page:'Looking at a page',list_course_files:'Browsing files',grep_history:'Searching past chats',read_course_chat:'Checking your other course',remember:'Noting that',recall_facts:'Checking memory',load_skill:'Switching to Socratic mode'};
var el=document.createElement('aside');el.className='ai';el.hidden=true;el.setAttribute('aria-label','Ask');
el.innerHTML='<div class="ai-top"><span class="ai-tt">Ask · '+COURSE.replace('ECE ','')+'</span><div class="ai-mw" hidden><button class="ai-mb" id="ai-mb" aria-haspopup="true"><span id="ai-ml"></span>'+I.down+'</button><div class="ai-pop" id="ai-pop" hidden></div></div>'+
  '<button class="ai-ib" id="ai-close" aria-label="Close">'+I.x+'</button></div>'+
  '<div class="ai-body" id="ai-body"></div>'+
  '<form class="ai-comp" id="ai-form" hidden><div class="ai-ctx" id="ai-ctx"></div><div class="ai-chip" id="ai-chip" hidden></div><div class="ai-att" id="ai-att" hidden></div><div class="ai-box"><button type="button" class="ai-ib ai-pic" id="ai-pic" aria-label="Attach photo" title="Attach photo">'+I.img+'</button><input type="file" id="ai-file" accept="image/*" hidden><textarea id="ai-in" rows="1" placeholder="Ask about this page"></textarea><button class="ai-send" id="ai-send" aria-label="Send">'+I.send+'</button></div></form>';
document.body.appendChild(el);
/* resizable: drag the panel's left edge; width is remembered on this device (double-click the edge to reset) */
var grip=document.createElement('div');grip.className='ai-grip';grip.title='Drag to resize';el.appendChild(grip);
function setW(w){w=Math.round(Math.max(320,Math.min(w,Math.max(360,innerWidth-480))));document.documentElement.style.setProperty('--ai-w',w+'px');return w}
try{var sw=+localStorage.getItem('ai-width');if(sw)setW(sw)}catch(e){}
grip.addEventListener('pointerdown',function(e){e.preventDefault();grip.setPointerCapture(e.pointerId);document.body.classList.add('ai-resizing');
  function mv(ev){setW(innerWidth-ev.clientX)}
  function up(ev){grip.releasePointerCapture(e.pointerId);grip.removeEventListener('pointermove',mv);grip.removeEventListener('pointerup',up);document.body.classList.remove('ai-resizing');
    try{localStorage.setItem('ai-width',String(setW(innerWidth-ev.clientX)))}catch(x){}}
  grip.addEventListener('pointermove',mv);grip.addEventListener('pointerup',up)});
grip.addEventListener('dblclick',function(){document.documentElement.style.removeProperty('--ai-w');try{localStorage.removeItem('ai-width')}catch(e){}});
var $=function(s){return el.querySelector(s)},body=$('#ai-body'),inp=$('#ai-in'),send=$('#ai-send'),pop=$('#ai-pop');
var KEY='',pref={base:'gpt-6.2-astra',fast:true},models=[],msgs=[],busy=false,ctrl=null,img=null,loaded=false,quote='';
try{msgs=JSON.parse(localStorage.getItem(CK))||[]}catch(e){}
function api(path,opt){opt=opt||{};opt.headers=Object.assign({Authorization:'Bearer '+KEY},opt.headers||{});return fetch(API+path,opt)}
function chatPath(){return '/chats/'+encodeURIComponent(COURSE)}
function ready(on){$('.ai-mw').hidden=!on;$('#ai-form').hidden=!on}
function art(n){return window.ART?ART.svg(n):''}

/* where am I */
function where(){var app=document.getElementById('app'),t=app&&app.querySelector('.top .tt'),ctr=app&&app.querySelector('.top .meta, .ctr');return ((t&&t.textContent.trim())||'Overview')+(ctr?' · '+ctr.textContent.trim():'')}
function selection(){var s=String(window.getSelection&&getSelection()||'').trim();var a=s&&getSelection().anchorNode;return s&&!(a&&el.contains(a))?s.slice(0,2000):''}
function pageText(){var app=document.getElementById('app');if(!app)return '';var main=app.querySelector('.page')||app,c=main.cloneNode(true);
  c.querySelectorAll('.katex').forEach(function(k){var a=k.querySelector('annotation');k.replaceWith(document.createTextNode(a?(k.closest('.katex-display')?' \\['+a.textContent+'\\] ':' \\('+a.textContent+'\\) '):k.textContent))});
  c.querySelectorAll('.pdfv,.yt,.ai-btn,svg,.steps,.hero-art,script,style').forEach(function(n){n.remove()});
  return (c.innerText||'').replace(/\n{3,}/g,'\n\n').trim().slice(0,9000)}
function page(){var p={title:where(),url:location.pathname+location.hash,text:pageText(),selection:quote||selection()||undefined};
  return (window.pdfVisibleText?pdfVisibleText():Promise.resolve(null)).then(function(x){if(x)p.pdf={file:x.src,page:x.page,pages:x.pages,text:(x.text||'').slice(0,5000)};return p})}

/* key screen */
function setup(err){ready(false);
  body.innerHTML='<div class="ai-key">'+art('key')+'<div class="ai-kt">Connect</div><input class="inp" id="ai-k" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste key" aria-label="API key"><p class="ai-err">'+(err||'')+'</p><button class="btn dark" id="ai-ks">Connect</button></div>';
  var k=$('#ai-k'),b=$('#ai-ks');setTimeout(function(){k.focus({preventScroll:true})},30);
  function go(){var v=k.value.trim();if(!v)return;b.disabled=true;b.innerHTML='<span class="spin"></span>';
    fetch(API+'/me',{headers:{Authorization:'Bearer '+v}}).then(function(r){if(r.status===401)throw new Error('Key not recognized.');if(!r.ok)throw new Error('Gateway error.');KEY=v;return S.set(K_KEY,v).then(function(){if(window.studySync)studySync()})})
    .then(start).catch(function(e){setup(/fetch|network|Load failed/i.test(e.message)?'Laptop offline.':e.message)})}
  b.onclick=go;k.onkeydown=function(e){if(e.key==='Enter')go()}}

/* model menu */
function short(n){return n.replace(/ \(Personal\)/,'').replace(/^GPT-/,'GPT ')}
function cur(){return models.filter(function(m){return m.id===pref.base})[0]}
function label(){var m=cur();$('#ai-ml').innerHTML=(m?esc(short(m.name)):'Model')+(pref.fast&&m&&m.fast?'<span class="ai-bolt">'+I.bolt+'</span>':'')}
function menu(){var g={};models.forEach(function(m){var k=/claude/.test(m.id)?'Claude':/cursor/.test(m.id)?'Cursor':'GPT';(g[k]=g[k]||[]).push(m)});var m=cur(),can=!!(m&&m.fast);
  pop.innerHTML=Object.keys(g).map(function(k){return '<div class="ai-pg">'+k+'</div>'+g[k].map(function(x){return '<button class="ai-pi'+(x.id===pref.base?' on':'')+'" data-id="'+x.id+'"><span>'+esc(short(x.name))+'</span>'+(x.id===pref.base?I.check:'')+'</button>'}).join('')}).join('')+
    '<div class="ai-psep"></div><label class="ai-pf'+(can?'':' off')+'"><span>'+I.bolt+'Fast</span><input type="checkbox" id="ai-fast"'+(pref.fast?' checked':'')+(can?'':' disabled')+'><i class="sw"></i></label>';
  [].forEach.call(pop.querySelectorAll('.ai-pi'),function(b){b.onclick=function(){pref.base=b.dataset.id;savePref();menu()}});$('#ai-fast').onchange=function(e){pref.fast=e.target.checked;savePref()}}
function savePref(){S.set(K_PREF,JSON.stringify(pref));label()}
$('#ai-mb').onclick=function(e){e.stopPropagation();pop.hidden=!pop.hidden;this.setAttribute('aria-expanded',!pop.hidden);if(!pop.hidden)menu()};
document.addEventListener('click',function(e){if(!pop.hidden&&!e.target.closest('.ai-mw')){pop.hidden=true;$('#ai-mb').setAttribute('aria-expanded',false)}});

/* chat */
var SUG=['Explain this page','Quiz me on this','Check my work'];
function bubble(m,i){
  if(m.role==='note')return '<div class="ai-note">'+esc(m.text)+'</div>';
  if(m.role==='user')return '<div class="msg u" data-i="'+i+'">'+(m.id?'<button class="ai-edit" aria-label="Edit message" title="Edit">'+I.pen+'</button>':'')+'<div>'+(m.quote?'<span class="ai-q">'+esc(m.quote.length>160?m.quote.slice(0,160)+'…':m.quote)+'</span>':'')+(m.images?'<span class="ai-ph">'+I.img+'Photo</span>':'')+esc(m.text)+'</div></div>';
  return '<div class="msg a'+(m.err?' err':'')+'">'+md(m.text)+'</div>';
}
function paint(){
  if(!msgs.length){body.innerHTML='<div class="ai-empty">'+art('bulb')+'<div class="ai-kt">Ask anything</div><div class="ai-sug">'+SUG.map(function(s){return '<button class="chip">'+s+'</button>'}).join('')+'</div></div>';
    [].forEach.call(body.querySelectorAll('.ai-sug .chip'),function(c){c.onclick=function(){if(c.textContent==='Check my work'){inp.value='Check my work';$('#ai-file').click();return}ask(c.textContent)}});return}
  body.innerHTML=msgs.map(bubble).join('');body.scrollTop=body.scrollHeight;
}
function cache(){try{localStorage.setItem(CK,JSON.stringify(msgs.slice(-60)))}catch(e){}}
function refresh(){return api(chatPath()).then(function(r){if(r.status===401){KEY='';S.set(K_KEY,null);setup('Key no longer works.');throw 0}return r.json()})
  .then(function(d){if(busy)return;msgs=d.messages||[];cache();paint();if(d.busy)body.insertAdjacentHTML('beforeend','<div class="ai-note">Still answering on another device…</div>')}).catch(function(e){if(e!==0&&!msgs.length)body.innerHTML='<div class="ai-empty">'+art('bulb')+'<div class="ai-kt">Laptop offline</div></div>'})}
function ask(q,editOf){
  if(busy||(!q.trim()&&!img))return;busy=true;send.innerHTML=I.stop;send.classList.add('stop');
  var photo=img;img=null;$('#ai-att').hidden=true;$('#ai-att').innerHTML='';
  var u={role:'user',text:q.trim()||'Check my work',images:photo?1:0,quote:quote||undefined},a={role:'assistant',text:''};
  if(editOf!=null){var at=msgs.findIndex(function(m){return m.id===editOf});if(at>=0)msgs=msgs.slice(0,at)}
  msgs.push(u,a);paint();
  var node=body.lastChild;node.innerHTML='<div class="ai-work"><div class="think"><i></i><i></i><i></i></div><span class="ai-st"></span></div>';
  var raf=0;function draw(){raf=0;node.innerHTML=md(a.text);body.scrollTop=body.scrollHeight}
  ctrl=new AbortController();
  page().then(function(p){return api(chatPath(),{method:'POST',signal:ctrl.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({text:u.text,page:p,images:photo?[photo]:[],model:pref.base,fast:!!pref.fast,tag:where(),quote:quote||undefined,editOf:editOf==null?undefined:editOf})})
    .then(function(r){setQuote('');return r})})
  .then(function(r){
    if(r.status===401)throw new Error('key');if(!r.ok)return r.json().then(function(j){throw new Error(j.error||('Error '+r.status))});
    var rd=r.body.getReader(),dec=new TextDecoder(),buf='';
    return (function pump(){return rd.read().then(function(x){if(x.done)return;buf+=dec.decode(x.value,{stream:true});var parts=buf.split('\n\n');buf=parts.pop();
      parts.forEach(function(p){if(p.indexOf('data:')!==0)return;var e;try{e=JSON.parse(p.slice(5))}catch(_){return}
        if(e.t==='delta'){a.text+=e.text;if(!raf)raf=requestAnimationFrame(draw)}
        else if(e.t==='tool'&&e.status!=='done'){var st=node.querySelector('.ai-st');if(st)st.textContent=(TOOL[e.name]||e.name)+'…';else{a.status=TOOL[e.name]||e.name}}
        else if(e.t==='final'){a.text=e.text||a.text;if(e.messages&&e.messages.length){msgs=e.messages;a=msgs[msgs.length-1]}draw()}
        else if(e.t==='error')throw new Error(e.error)});return pump()})})();
  })
  .catch(function(e){if(e.name==='AbortError')return;if(e.message==='key'){msgs.splice(-2);KEY='';S.set(K_KEY,null);setup('Key no longer works.');return}
    a.text+=(a.text?'\n\n':'')+(/fetch|network|Load failed/i.test(e.message)?'Laptop offline.':e.message);a.err=1})
  .then(function(){busy=false;ctrl=null;send.innerHTML=I.send;send.classList.remove('stop');if(!a.text)msgs.splice(-2);cache();if(KEY)paint()});
}
function stop(){if(ctrl)ctrl.abort();api(chatPath()+'/stop',{method:'POST'}).catch(function(){});busy=false;send.innerHTML=I.send;send.classList.remove('stop');setTimeout(refresh,600)}

/* photos */
function attach(file){if(!file||!/^image\//.test(file.type))return;var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){
  var k=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);img=c.toDataURL('image/jpeg',.88);
  var a=$('#ai-att');a.hidden=false;a.innerHTML='<img src="'+img+'" alt=""><button type="button" class="ai-ib" aria-label="Remove photo">'+I.x+'</button>';a.querySelector('button').onclick=function(){img=null;a.hidden=true;a.innerHTML=''};inp.focus()};im.src=r.result};r.readAsDataURL(file)}
$('#ai-pic').onclick=function(){$('#ai-file').click()};$('#ai-file').onchange=function(e){attach(e.target.files[0]);e.target.value=''};
inp.addEventListener('paste',function(e){var it=[].filter.call(e.clipboardData&&e.clipboardData.items||[],function(i){return /^image\//.test(i.type)})[0];if(it){e.preventDefault();attach(it.getAsFile())}});
el.addEventListener('dragover',function(e){e.preventDefault()});el.addEventListener('drop',function(e){e.preventDefault();attach(e.dataTransfer.files[0])});

/* edit an earlier message: the tutor continues from just before it */
body.addEventListener('click',function(e){var b=e.target.closest('.ai-edit');if(!b||busy)return;var row=b.closest('.msg.u'),m=msgs[+row.dataset.i];if(!m||!m.id)return;
  row.classList.add('editing');row.innerHTML='<textarea class="ai-et" rows="2"></textarea><div class="ai-eb"><button class="btn sm" data-x="c">Cancel</button><button class="btn sm dark" data-x="s">Save</button></div>';
  var ta=row.querySelector('textarea');ta.value=m.text;ta.style.height=Math.min(ta.scrollHeight+4,220)+'px';ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);
  function save(){var v=ta.value.trim();if(!v||v===m.text){paint();return}ask(v,m.id)}
  row.querySelector('[data-x=c]').onclick=paint;row.querySelector('[data-x=s]').onclick=save;
  ta.onkeydown=function(k){if(k.key==='Enter'&&!k.shiftKey&&!k.isComposing){k.preventDefault();save()}if(k.key==='Escape'){k.stopPropagation();paint()}}});
/* copy LaTeX of a display equation, copy code */
body.addEventListener('click',function(e){var m=e.target.closest('.ai-math');if(m&&navigator.clipboard){navigator.clipboard.writeText(m.dataset.tex);m.classList.add('copied');setTimeout(function(){m.classList.remove('copied')},900)}});

function ctxLine(){var s=quote?'':selection();$('#ai-ctx').textContent=where()+(s?' · selection':'')}
/* quoted context: text selected on the page, attached to the next question */
function setQuote(s){quote=(s||'').trim().slice(0,4000);var c=$('#ai-chip');c.hidden=!quote;
  c.innerHTML=quote?'<span class="ai-chip-t">'+esc(quote.length>220?quote.slice(0,220)+'…':quote)+'</span><button type="button" aria-label="Remove quote">'+I.x+'</button>':'';
  if(quote)c.querySelector('button').onclick=function(){setQuote('');inp.focus()};ctxLine()}
window.aiAsk=function(text,prompt){setQuote(text);toggle(true);setTimeout(function(){if(prompt){inp.value=prompt;inp.oninput()}inp.focus({preventScroll:true})},80)};
var selBtn=document.createElement('div');selBtn.className='ai-selbtn';selBtn.innerHTML='<button type="button" data-a="ex">'+I.bolt+'<span>Explain</span></button><i></i><button type="button" data-a="ask">'+I.chat+'<span>Ask</span></button>';selBtn.hidden=true;document.body.appendChild(selBtn);
var EXPLAIN='Explain this simply and briefly: what it means, why it is true, and a tiny example if it helps.';
/* one tap: quote the selection and send the explain prompt as soon as the chat is ready */
window.aiExplain=function(text){setQuote(text);toggle(true);var n=0;(function go(){if(loaded&&KEY&&!busy&&window.marked)ask(EXPLAIN);else if(loaded&&!KEY)return;else if(++n<80)setTimeout(go,100)})()};
var selText='';
function placeSel(){var s=window.getSelection&&getSelection();if(!s||s.isCollapsed||!s.rangeCount){selBtn.hidden=true;return}
  var t=String(s).trim(),node=s.anchorNode&&(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement),app=document.getElementById('app');
  if(t.length<2||!node||!app||!app.contains(node)||el.contains(node)||node.closest('textarea,input')){selBtn.hidden=true;return}
  /* math keeps its LaTeX: rebuild the selection's text with KaTeX annotations */
  var frag=s.getRangeAt(0).cloneContents(),box=document.createElement('div');box.appendChild(frag);
  box.querySelectorAll('.katex').forEach(function(k){var a=k.querySelector('annotation');k.replaceWith(document.createTextNode(a?'$'+a.textContent+'$':k.textContent))});
  selText=(box.innerText||box.textContent||t).trim()||t;
  var r=s.getRangeAt(0).getBoundingClientRect();selBtn.hidden=false;
  var x=Math.min(innerWidth-selBtn.offsetWidth-8,Math.max(8,r.left+r.width/2-selBtn.offsetWidth/2)),y=r.top-selBtn.offsetHeight-8;if(y<60)y=r.bottom+8;
  selBtn.style.left=x+'px';selBtn.style.top=y+'px'}
document.addEventListener('mouseup',function(){setTimeout(placeSel,10)});document.addEventListener('keyup',function(e){if(e.shiftKey||e.key==='Shift')placeSel()});
document.addEventListener('touchend',function(){setTimeout(placeSel,250)});
document.addEventListener('selectionchange',function(){var s=getSelection();if(!s||s.isCollapsed)selBtn.hidden=true});
addEventListener('scroll',function(){selBtn.hidden=true},true);
selBtn.addEventListener('mousedown',function(e){e.preventDefault()});
selBtn.onclick=function(e){var b=e.target.closest('button');if(!b)return;selBtn.hidden=true;var t=selText;getSelection().removeAllRanges();if(b.dataset.a==='ex')aiExplain(t);else aiAsk(t)};
$('#ai-form').onsubmit=function(e){e.preventDefault();if(busy){stop();return}var q=inp.value;inp.value='';inp.style.height='';ask(q)};
inp.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#ai-form').requestSubmit()}};
inp.oninput=function(){inp.style.height='';inp.style.height=Math.min(inp.scrollHeight,160)+'px'};
inp.onfocus=ctxLine;document.addEventListener('selectionchange',function(){if(!el.hidden)ctxLine()});
/* no clearing: each course has one chat that never resets (edit an earlier message to change course) */
function start(){ready(true);loadLibs().then(function(){paint();refresh()});
  api('/models').then(function(r){return r.json()}).then(function(d){models=d.models||[];if(!cur()&&models[0])pref.base=d.default||models[0].id;label()}).catch(function(){$('#ai-ml').textContent='Offline'});
  ctxLine();setTimeout(function(){inp.focus({preventScroll:true})},30)}
function toggle(on){on=on===undefined?el.hidden:on;el.hidden=!on;document.body.classList.toggle('ai-open',on);pop.hidden=true;
  if(on){(loaded?Promise.resolve():Promise.all([S.get(K_KEY),S.get(K_PREF)]).then(function(r){KEY=r[0]||'';try{pref=JSON.parse(r[1])||pref}catch(e){}loaded=true})).then(function(){KEY?start():setup()})}}
$('#ai-close').onclick=function(){toggle(false)};window.aiToggle=toggle;
document.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();toggle()}if(e.key==='Escape'&&!el.hidden){if(!pop.hidden)pop.hidden=true;else toggle(false)}});
window.addEventListener('hashchange',function(){if(!el.hidden)setTimeout(ctxLine,50)});
function btn(){var t=document.querySelector('#app .top');if(t&&!t.querySelector('.ai-btn')){var b=document.createElement('button');b.className='ai-btn';b.setAttribute('aria-label','Ask');b.innerHTML=I.chat+'<span>Ask</span>';b.onclick=function(){toggle()};t.appendChild(b)}}
new MutationObserver(btn).observe(document.getElementById('app')||document.body,{childList:true});btn();
window.aiRender=md;
})();
