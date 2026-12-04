/* Ask panel for the study sites. Talks to ai.wzeng.dev (OpenAI-compatible).
   One chat per course. Storage is shared by every *.wzeng.dev course site through store.html on a single origin
   (one key for all; each course's tutor can read the other courses' recent chats), with a per-site copy as fallback. */
(function(){
var API='https://ai.wzeng.dev/v1',STORE='https://ece203.wzeng.dev/store.html';
var D=window.POST||{course:document.title,key:'site',units:[]};
var EXAMS={'ECE 252':'Sun Dec 13, 7:30 PM','ECE 208':'Tue Dec 15, 4 PM','ECE 203':'Thu Dec 17, 9 AM','ECE 207':'Sat Dec 19, 9 AM','ECE 224':'Tue Dec 22, 9 AM'};
var COURSES=['ECE 203','ECE 207','ECE 208','ECE 224','ECE 252'];
var ck=function(c){return 'ai-chat:'+c},K_CHAT=ck(D.course),K_KEY='ai-key',K_PREF='ai-pref';

/* ---------- shared storage ---------- */
var S=(function(){
  var frame=null,ready=null,seq=0,wait={},listeners=[],remote=/\.wzeng\.dev$/.test(location.hostname);
  function local(op,k,v){try{if(op==='get')return localStorage.getItem(k);if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null}
  if(remote){
    ready=new Promise(function(res){
      var done=false,t=setTimeout(function(){if(!done){done=true;remote=false;res()}},2500);
      addEventListener('message',function(e){if(e.origin!==new URL(STORE).origin)return;var d=e.data||{};if(d.ns!=='aistore')return;
        if(d.ready&&!done){done=true;clearTimeout(t);res()}
        if(d.changed)listeners.forEach(function(f){f(d.changed)});
        if(d.id&&wait[d.id]){wait[d.id](d);delete wait[d.id]}});
      frame=document.createElement('iframe');frame.src=STORE;frame.hidden=true;frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
      (document.body||document.documentElement).appendChild(frame);
    });
  }
  function call(op,k,v){
    if(!remote)return Promise.resolve(local(op,k,v));
    return ready.then(function(){if(!remote)return local(op,k,v);
      return new Promise(function(res){var id=++seq;wait[id]=function(d){res(d.value==null?null:d.value)};
        frame.contentWindow.postMessage({ns:'aistore',id:id,op:op,k:k,v:v},new URL(STORE).origin);
        setTimeout(function(){if(wait[id]){delete wait[id];res(local(op,k,v))}},2000)})});
  }
  return {get:function(k){return call('get',k).then(function(v){if(v!=null)local('set',k,v);return v})},
          set:function(k,v){local('set',k,v);return call('set',k,v)},
          on:function(f){listeners.push(f)}};
})();

var chat=[],pref={base:'gpt-6.2-astra',fast:true},KEY='',busy=false,ctrl=null,list=[],img=null,loaded=false;
function parse(v,d){try{return JSON.parse(v)||d}catch(e){return d}}
/* one-time: split the old shared chat into per-course chats */
function migrate(){return S.get('ai-master').then(function(v){var old=parse(v,[]);if(!old.length)return;var by={};
  for(var i=0;i<old.length;i++){var m=old[i];if(m.role!=='user')continue;var c=COURSES.filter(function(x){return (m.tag||'').indexOf(x)===0})[0]||D.course;(by[c]=by[c]||[]).push(m);if(old[i+1]&&old[i+1].role==='assistant')by[c].push(old[++i])}
  return Promise.all(Object.keys(by).map(function(c){return S.get(ck(c)).then(function(cur){return S.set(ck(c),JSON.stringify(parse(cur,[]).concat(by[c]).slice(-80)))})})).then(function(){return S.set('ai-master',null)})})}
function loadAll(){return migrate().then(function(){return Promise.all([S.get(K_CHAT),S.get(K_KEY),S.get(K_PREF)])}).then(function(r){
  chat=parse(r[0],[]);KEY=r[1]||'';pref=parse(r[2],pref);loaded=true})}
/* what this course is about, so the other courses' agents can see it */
S.set('ai-units:'+D.course,JSON.stringify((D.units||[]).map(function(u){return u.title})));
function others(){
  return Promise.all(COURSES.filter(function(c){return c!==D.course}).map(function(c){return Promise.all([S.get(ck(c)),S.get('ai-units:'+c)]).then(function(r){
    var h=parse(r[0],[]).filter(function(m){return !m.err}).slice(-6),u=parse(r[1],[]);
    if(!h.length&&!u.length)return '';
    return '### '+c+' (final '+EXAMS[c]+')'+(u.length?'\nUnits: '+u.join('; '):'')+(h.length?'\nRecent chat:\n'+h.map(function(m){return (m.role==='user'?'William: ':'Tutor: ')+m.content.replace(/\s+/g,' ').slice(0,350)}).join('\n'):'')})}))
  .then(function(a){return a.filter(Boolean).join('\n\n')});
}
function saveChat(){return S.set(K_CHAT,JSON.stringify(chat.slice(-80)))}
S.on(function(k){if(k===K_CHAT||k===K_KEY)loadAll().then(function(){if(!el.hidden&&!busy){KEY?start(true):setup()}})});

/* ---------- UI ---------- */
var ic=function(d,w){return '<svg viewBox="0 0 16 16" width="'+(w||16)+'" height="'+(w||16)+'" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
var I={chat:ic('<path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5A1.5 1.5 0 0 1 11.5 11H7l-3 2.5V11a1 1 0 0 1-1-1z"/>'),
  x:ic('<path d="M4 4l8 8M12 4l-8 8"/>'),send:ic('<path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/>'),stop:ic('<rect x="5" y="5" width="6" height="6" rx="1" fill="currentColor"/>'),
  trash:ic('<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5"/>'),down:ic('<path d="M4.5 6.5L8 10l3.5-3.5"/>',14),check:ic('<path d="M3.5 8.5l3 3 6-7"/>'),
  bolt:ic('<path d="M9 2.5L4 9h4l-1 4.5L12 7H8z"/>',14),img:ic('<rect x="2.5" y="3.5" width="11" height="9" rx="1.5"/><circle cx="6" cy="6.8" r="1.1"/><path d="M13.5 10.5l-3-3-5.5 5"/>')};
var el=document.createElement('aside');el.className='ai';el.hidden=true;el.setAttribute('aria-label','Ask');
el.innerHTML='<div class="ai-top"><span class="ai-tt">Ask · '+D.course.replace('ECE ','')+'</span><div class="ai-mw" hidden><button class="ai-mb" id="ai-mb" aria-haspopup="true"><span id="ai-ml"></span>'+I.down+'</button><div class="ai-pop" id="ai-pop" hidden></div></div>'+
  '<button class="ai-ib" id="ai-new" aria-label="Clear chat" title="Clear this course chat" hidden>'+I.trash+'</button><button class="ai-ib" id="ai-close" aria-label="Close">'+I.x+'</button></div>'+
  '<div class="ai-body" id="ai-body"></div>'+
  '<form class="ai-comp" id="ai-form" hidden><div class="ai-ctx" id="ai-ctx"></div><div class="ai-att" id="ai-att" hidden></div><div class="ai-box"><button type="button" class="ai-ib ai-pic" id="ai-pic" aria-label="Attach photo" title="Attach photo">'+I.img+'</button><input type="file" id="ai-file" accept="image/*" hidden><textarea id="ai-in" rows="1" placeholder="Ask about this page"></textarea><button class="ai-send" id="ai-send" aria-label="Send">'+I.send+'</button></div></form>';
document.body.appendChild(el);
var $=function(s){return el.querySelector(s)},body=$('#ai-body'),inp=$('#ai-in'),send=$('#ai-send'),pop=$('#ai-pop');
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function md(s){
  var blocks=[],out=esc(s).replace(/```[\w-]*\n?([\s\S]*?)```/g,function(_,c){blocks.push('<pre class="code"><code>'+c.replace(/\n$/,'')+'</code></pre>');return '\u0000'+(blocks.length-1)+'\u0000'});
  out=out.replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*\w$])\*([^*\n]+)\*(?!\*)/g,'$1<em>$2</em>');
  return out.split(/\n{2,}/).map(function(p){
    if(/^\u0000\d+\u0000$/.test(p.trim()))return p.trim();
    var rows=p.trim().split('\n');
    if(rows.length>1&&rows.every(function(r){return /^\s*\|.*\|\s*$/.test(r)})&&/^\s*\|[\s:|-]+\|\s*$/.test(rows[1])){
      var cells=function(r){return r.trim().replace(/^\||\|$/g,'').split('|').map(function(c){return c.trim()})};
      return '<div class="tw"><table class="pt"><tr>'+cells(rows[0]).map(function(c){return '<th>'+c+'</th>'}).join('')+'</tr>'+rows.slice(2).map(function(r){return '<tr>'+cells(r).map(function(c){return '<td>'+c+'</td>'}).join('')+'</tr>'}).join('')+'</table></div>'}
    if(/^\s*([-*]|\d+\.)\s/.test(p)){var ol=/^\s*\d+\./.test(p);return '<'+(ol?'ol':'ul')+'>'+p.split(/\n(?=\s*(?:[-*]|\d+\.)\s)/).map(function(li){return '<li>'+li.replace(/^\s*([-*]|\d+\.)\s/,'')+'</li>'}).join('')+'</'+(ol?'ol':'ul')+'>'}
    if(/^#{1,4}\s/.test(p))return '<p><b>'+p.replace(/^#+\s/,'')+'</b></p>';
    return '<p>'+p.replace(/\n/g,'<br>')+'</p>'}).join('').replace(/\u0000(\d+)\u0000/g,function(_,i){return blocks[+i]});
}
function tex(n){if(window.renderMathInElement)renderMathInElement(n,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false},{left:'$',right:'$',display:false}],throwOnError:false})}
function art(n){return window.ART?ART.svg(n):''}
function ready(on){$('.ai-mw').hidden=!on;$('#ai-new').hidden=!on;$('#ai-form').hidden=!on}

/* ---------- where am I ---------- */
function where(full){
  var app=document.getElementById('app'),t=app&&app.querySelector('.top .tt'),ctr=app&&app.querySelector('.top .meta, .ctr');
  return (full===false?'':D.course+' · ')+((t&&t.textContent.trim())||'Overview')+(ctr?' · '+ctr.textContent.trim():'');
}
function selection(){var s=String(window.getSelection&&getSelection()||'').trim();var a=s&&getSelection().anchorNode;return s&&!(a&&el.contains(a))?s.slice(0,2000):''}
function pageText(){
  var app=document.getElementById('app');if(!app)return '';
  var main=app.querySelector('.page')||app,c=main.cloneNode(true);
  c.querySelectorAll('.katex-mathml,.pdfv,.yt,.ai-btn,svg,.steps,.hero-art').forEach(function(n){n.remove()});
  c.querySelectorAll('.katex').forEach(function(k){var a=k.closest('.katex-display')?'$$':'$';var src=k.parentNode&&k.parentNode.querySelector&&k.parentNode.querySelector('annotation');});
  var tx=c.innerText||'';
  /* KaTeX: use the TeX source instead of the rendered glyph soup */
  var srcs=[].map.call(main.querySelectorAll('.katex annotation'),function(a){return a.textContent});
  return tx.replace(/\n{3,}/g,'\n\n').trim().slice(0,9000)+(srcs.length?'\n\n[Math on the page, as TeX: '+srcs.slice(0,60).join(' ; ').slice(0,2500)+']':'');
}
function context(){
  var sel=selection();
  var pdf=window.pdfVisibleText?pdfVisibleText():Promise.resolve(null);
  return Promise.all([pdf,others()]).then(function(r){var p=r[0],oth=r[1];
    var units=(D.units||[]).map(function(u,i){return (i+1)+'. '+u.title}).join('; ');
    var s='You are William\'s study tutor inside his course study site. He is a 2B Electrical/Computer Engineering student at Waterloo preparing for finals: '+
      Object.keys(EXAMS).map(function(k){return k+' '+EXAMS[k]}).join(', ')+'.\n'+
      'Style: casual, short, direct. Lead with the answer. Prefer a worked example or a small table over paragraphs. Math in LaTeX ($...$ inline, $$...$$ display). No filler.\n'+
      'Teaching: if he shares an attempt (text or photo), find the exact mistake and give a hint first unless he asks for the full solution. "Quiz me" = one question at a time, wait for his answer, then mark it. If a question in the page is unanswered, do not reveal its answer unless he asks.\n'+
      'You are the '+D.course+' tutor. Tutors for his other courses exist; their recent conversations are summarized below so you can connect ideas across courses (e.g. a 203 probability idea used in 224 error codes) and know what he has been working on. Stay focused on '+D.course+' unless he asks otherwise. Each of his messages is tagged with the page it was sent from.\n\n'+
      'CURRENT CONTEXT\nSite: '+D.course+(units?' (units: '+units+')':'')+'\nPage: '+where()+' ['+location.pathname+location.hash+']\n'+
      (sel?'\nHe highlighted:\n"""'+sel+'"""\n':'')+
      (p&&p.text?'\nPDF in view: '+p.src+', page '+p.page+' of '+p.pages+':\n"""'+p.text.slice(0,5000)+'"""\n':'')+
      '\nPage content:\n"""'+pageText()+'"""'+
      (oth?'\n\nOTHER COURSES (read-only context)\n'+oth:'');
    return {system:s,tag:where(false)+(sel?' · selection':'')+(p?' · '+p.src+' p'+p.page:'')};
  });
}

/* ---------- key screen ---------- */
function setup(err){
  ready(false);
  body.innerHTML='<div class="ai-key">'+art('key')+'<div class="ai-kt">Connect</div><input class="inp" id="ai-k" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste key" aria-label="API key">'+
    '<p class="ai-err">'+(err||'')+'</p><button class="btn dark" id="ai-ks">Connect</button></div>';
  var k=$('#ai-k'),b=$('#ai-ks');setTimeout(function(){k.focus({preventScroll:true})},30);
  function go(){var v=k.value.trim();if(!v)return;b.disabled=true;b.innerHTML='<span class="spin"></span>';
    fetch(API+'/me',{headers:{Authorization:'Bearer '+v}}).then(function(r){if(r.status===401)throw new Error('Key not recognized.');if(!r.ok)throw new Error('Gateway error.');
      KEY=v;return S.set(K_KEY,v)}).then(function(){start()}).catch(function(e){setup(/fetch|network|Load failed/i.test(e.message)?'Laptop offline.':e.message)})}
  b.onclick=go;k.onkeydown=function(e){if(e.key==='Enter')go()};
}

/* ---------- model menu ---------- */
function short(n){return n.replace(/ \(Personal\)/,'').replace(/^GPT-/,'GPT ').replace(/ · \w+$/,'')}
function bases(){return list.filter(function(m){return !/-(fast|ultrafast)$/.test(m.id)})}
function hasFast(b){return list.some(function(m){return m.id===b+'-fast'})}
function model(){return pref.fast&&hasFast(pref.base)?pref.base+'-fast':pref.base}
function label(){var m=bases().filter(function(x){return x.id===pref.base})[0];$('#ai-ml').innerHTML=(m?esc(short(m.name)):'Model')+(pref.fast&&hasFast(pref.base)?'<span class="ai-bolt">'+I.bolt+'</span>':'')}
function menu(){
  var groups={};bases().forEach(function(m){var g=/claude/.test(m.id)?'Claude':/cursor/.test(m.id)?'Cursor':'GPT';(groups[g]=groups[g]||[]).push(m)});
  pop.innerHTML=Object.keys(groups).map(function(g){return '<div class="ai-pg">'+g+'</div>'+groups[g].map(function(m){
    return '<button class="ai-pi'+(m.id===pref.base?' on':'')+'" data-id="'+m.id+'"><span>'+esc(short(m.name))+'</span>'+(m.id===pref.base?I.check:'')+'</button>'}).join('')}).join('')+
    '<div class="ai-psep"></div><label class="ai-pf'+(hasFast(pref.base)?'':' off')+'"><span>'+I.bolt+'Fast</span><input type="checkbox" id="ai-fast"'+(pref.fast?' checked':'')+(hasFast(pref.base)?'':' disabled')+'><i class="sw"></i></label>';
  [].forEach.call(pop.querySelectorAll('.ai-pi'),function(b){b.onclick=function(){pref.base=b.dataset.id;savePref();menu()}});
  $('#ai-fast').onchange=function(e){pref.fast=e.target.checked;savePref()};
}
function savePref(){S.set(K_PREF,JSON.stringify(pref));label()}
$('#ai-mb').onclick=function(e){e.stopPropagation();pop.hidden=!pop.hidden;this.setAttribute('aria-expanded',!pop.hidden);if(!pop.hidden)menu()};
document.addEventListener('click',function(e){if(!pop.hidden&&!e.target.closest('.ai-mw')){pop.hidden=true;$('#ai-mb').setAttribute('aria-expanded',false)}});
function loadModels(){
  return fetch(API+'/models',{headers:{Authorization:'Bearer '+KEY}}).then(function(r){return r.json()}).then(function(d){list=d.data||[];
    if(!bases().some(function(m){return m.id===pref.base})&&bases()[0])pref.base=bases()[0].id;label()}).catch(function(){$('#ai-ml').textContent='Offline'});
}

/* ---------- chat ---------- */
var SUG=['Explain this page','Quiz me on this','Check my work'];
function paint(){
  if(!chat.length){body.innerHTML='<div class="ai-empty">'+art('bulb')+'<div class="ai-kt">Ask anything</div><div class="ai-sug">'+SUG.map(function(s){return '<button class="chip">'+s+'</button>'}).join('')+'</div></div>';
    [].forEach.call(body.querySelectorAll('.ai-sug .chip'),function(c){c.onclick=function(){if(c.textContent==='Check my work'){$('#ai-file').click();inp.value='Check my work';return}ask(c.textContent)}});return}
  var last='';
  body.innerHTML=chat.map(function(m){
    if(m.role==='user'){var tag=m.tag&&m.tag!==last?'<div class="ai-tag">'+esc(m.tag)+'</div>':'';last=m.tag||last;
      return tag+'<div class="msg u"><div>'+(m.img?'<span class="ai-ph">'+I.img+'Photo</span>':'')+esc(m.content)+'</div></div>'}
    return '<div class="msg a'+(m.err?' err':'')+'">'+md(m.content)+'</div>'}).join('');
  tex(body);body.scrollTop=body.scrollHeight;
}
function history(){
  /* the model sees the last 24 turns; each user turn says where it was asked */
  return chat.slice(0,-1).slice(-24).filter(function(m){return !m.err}).map(function(m){
    return m.role==='user'?{role:'user',content:'[asked from: '+(m.tag||'?')+']'+(m.img?' [photo attached at the time]':'')+'\n'+m.content}:{role:'assistant',content:m.content}});
}
function ask(q){
  if(busy||(!q.trim()&&!img))return;busy=true;send.innerHTML=I.stop;send.classList.add('stop');
  var photo=img;img=null;$('#ai-att').hidden=true;$('#ai-att').innerHTML='';
  context().then(function(cx){
    var u={role:'user',content:q.trim()||'Check my work',tag:cx.tag,img:!!photo};chat.push(u);var a={role:'assistant',content:''};chat.push(a);paint();
    var node=body.lastChild;node.innerHTML='<div class="think"><i></i><i></i><i></i></div>';ctrl=new AbortController();
    var cur=photo?{role:'user',content:[{type:'text',text:'[asked from: '+cx.tag+']\n'+u.content},{type:'image_url',image_url:{url:photo}}]}:{role:'user',content:'[asked from: '+cx.tag+']\n'+u.content};
    return fetch(API+'/chat/completions',{method:'POST',signal:ctrl.signal,headers:{Authorization:'Bearer '+KEY,'Content-Type':'application/json'},
      body:JSON.stringify({model:model(),stream:true,messages:[{role:'system',content:cx.system}].concat(history().slice(0,-1),[cur])})})
    .then(function(r){
      if(r.status===401){throw new Error('key')}
      if(!r.ok)return r.json().then(function(j){throw new Error(j.error&&j.error.message||'Error '+r.status)});
      var rd=r.body.getReader(),dec=new TextDecoder(),buf='';
      return (function pump(){return rd.read().then(function(x){
        if(x.done)return;buf+=dec.decode(x.value,{stream:true});var parts=buf.split('\n\n');buf=parts.pop();
        parts.forEach(function(p){var l=p.replace(/^data:\s*/,'');if(!l||l==='[DONE]')return;var j;try{j=JSON.parse(l)}catch(e){return}
          if(j.error)throw new Error(j.error.message);var c=j.choices&&j.choices[0]&&j.choices[0].delta.content;if(c){a.content+=c;node.innerHTML=md(a.content);body.scrollTop=body.scrollHeight}});
        return pump()})})();
    })
    .catch(function(e){if(e.name==='AbortError')return;if(e.message==='key'){chat.splice(-2);KEY='';S.set(K_KEY,null);setup('Key no longer works.');throw e}
      a.content+=(a.content?'\n\n':'')+(/fetch|network|Load failed/i.test(e.message)?'Laptop offline.':e.message);a.err=1});
  }).catch(function(){}).then(function(){busy=false;ctrl=null;send.innerHTML=I.send;send.classList.remove('stop');
    if(chat.length&&chat[chat.length-1].role==='assistant'&&!chat[chat.length-1].content)chat.splice(-2);saveChat();if(KEY)paint()});
}

/* photo: picked, pasted or dropped; downscaled so it travels fast */
function attach(file){if(!file||!/^image\//.test(file.type))return;var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){
  var k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);img=c.toDataURL('image/jpeg',.85);
  var a=$('#ai-att');a.hidden=false;a.innerHTML='<img src="'+img+'" alt=""><button type="button" class="ai-ib" aria-label="Remove photo">'+I.x+'</button>';
  a.querySelector('button').onclick=function(){img=null;a.hidden=true;a.innerHTML=''};inp.focus()};im.src=r.result};r.readAsDataURL(file)}
$('#ai-pic').onclick=function(){$('#ai-file').click()};
$('#ai-file').onchange=function(e){attach(e.target.files[0]);e.target.value=''};
inp.addEventListener('paste',function(e){var it=[].filter.call(e.clipboardData&&e.clipboardData.items||[],function(i){return /^image\//.test(i.type)})[0];if(it){e.preventDefault();attach(it.getAsFile())}});
el.addEventListener('dragover',function(e){e.preventDefault()});el.addEventListener('drop',function(e){e.preventDefault();attach(e.dataTransfer.files[0])});

function ctxLine(){var s=selection();$('#ai-ctx').textContent=where(false)+(s?' · selection':'')}
$('#ai-form').onsubmit=function(e){e.preventDefault();if(busy){ctrl&&ctrl.abort();return}var q=inp.value;inp.value='';inp.style.height='';ask(q)};
inp.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#ai-form').requestSubmit()}};
inp.oninput=function(){inp.style.height='';inp.style.height=Math.min(inp.scrollHeight,160)+'px'};
inp.onfocus=ctxLine;document.addEventListener('selectionchange',function(){if(!el.hidden)ctxLine()});
$('#ai-new').onclick=function(){if(chat.length&&!confirm('Clear the '+D.course+' chat?'))return;if(busy&&ctrl)ctrl.abort();chat=[];saveChat();paint();inp.focus()};
function start(quiet){ready(true);loadModels();paint();ctxLine();if(!quiet)setTimeout(function(){inp.focus({preventScroll:true})},30)}
function toggle(on){on=on===undefined?el.hidden:on;el.hidden=!on;document.body.classList.toggle('ai-open',on);pop.hidden=true;
  if(on){body.innerHTML='';(loaded?Promise.resolve():loadAll()).then(function(){KEY?start():setup()})}}
$('#ai-close').onclick=function(){toggle(false)};
window.aiToggle=toggle;
document.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();toggle()}if(e.key==='Escape'&&!el.hidden){if(!pop.hidden)pop.hidden=true;else toggle(false)}});
window.addEventListener('hashchange',function(){if(!el.hidden)setTimeout(ctxLine,50)});
function btn(){var t=document.querySelector('#app .top');if(t&&!t.querySelector('.ai-btn')){var b=document.createElement('button');b.className='ai-btn';b.setAttribute('aria-label','Ask');b.innerHTML=I.chat+'<span>Ask</span>';b.onclick=function(){toggle()};t.appendChild(b)}}
new MutationObserver(btn).observe(document.getElementById('app')||document.body,{childList:true});btn();
loadAll();
})();
