/* Ask panel: chats with ai.wzeng.dev (OpenAI-compatible). Key stays in this browser. One chat per course. */
(function(){
var API='https://ai.wzeng.dev/v1',D=window.POST||{course:document.title,key:'site'},CK='ai-chat:'+D.key,LK='ai-key',MK='ai-model';
var chat=[];try{chat=JSON.parse(localStorage.getItem(CK))||[]}catch(e){}
var busy=false,ctrl=null;
var ic=function(d){return '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
var I={chat:ic('<path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5A1.5 1.5 0 0 1 11.5 11H7l-3 2.5V11a1 1 0 0 1-1-1z"/>'),x:ic('<path d="M4 4l8 8M12 4l-8 8"/>'),send:ic('<path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/>'),stop:ic('<rect x="4.5" y="4.5" width="7" height="7" rx="1"/>')};
var el=document.createElement('aside');el.className='ai';el.hidden=true;
el.innerHTML='<div class="ai-top"><span class="ai-tt">Ask</span><select class="ai-model" aria-label="Model"></select><button class="ai-ib" id="ai-clear" title="New chat" aria-label="New chat">'+ic('<path d="M8 3.5v9M3.5 8h9"/>')+'</button><button class="ai-ib" id="ai-close" aria-label="Close">'+I.x+'</button></div><div class="ai-body" id="ai-body"></div><form class="ai-comp" id="ai-form"><div class="ai-box"><textarea id="ai-in" rows="1" placeholder="Ask about this page"></textarea><button class="ai-send" id="ai-send" aria-label="Send">'+I.send+'</button></div></form>';
document.body.appendChild(el);
var body=el.querySelector('#ai-body'),inp=el.querySelector('#ai-in'),sel=el.querySelector('.ai-model'),send=el.querySelector('#ai-send');
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function md(s){
  var blocks=[],out=esc(s).replace(/```[\w-]*\n?([\s\S]*?)```/g,function(_,c){blocks.push('<pre class="code"><code>'+c.replace(/\n$/,'')+'</code></pre>');return '\u0000'+(blocks.length-1)+'\u0000'});
  out=out.replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
  out=out.split(/\n{2,}/).map(function(p){
    if(/^\u0000\d+\u0000$/.test(p.trim()))return p.trim();
    if(/^\s*([-*]|\d+\.)\s/.test(p)){var ol=/^\s*\d+\./.test(p);return '<'+(ol?'ol':'ul')+'>'+p.split(/\n(?=\s*(?:[-*]|\d+\.)\s)/).map(function(li){return '<li>'+li.replace(/^\s*([-*]|\d+\.)\s/,'')+'</li>'}).join('')+'</'+(ol?'ol':'ul')+'>'}
    if(/^#{1,4}\s/.test(p))return '<p><b>'+p.replace(/^#+\s/,'')+'</b></p>';
    return '<p>'+p.replace(/\n/g,'<br>')+'</p>'}).join('');
  return out.replace(/\u0000(\d+)\u0000/g,function(_,i){return blocks[+i]});
}
function tex(n){if(window.renderMathInElement)renderMathInElement(n,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false},{left:'$',right:'$',display:false}],throwOnError:false})}
function key(){return localStorage.getItem(LK)||''}
function setup(msg){
  body.innerHTML='<div class="ai-key"><p>'+(msg||'Paste your ai.wzeng.dev key.')+'</p><input class="inp" id="ai-k" type="password" autocomplete="off" placeholder="wz_…"><div class="bar end"><button class="btn dark" id="ai-ks">Save</button></div></div>';
  el.querySelector('.ai-comp').hidden=true;
  var k=el.querySelector('#ai-k');k.focus();
  function go(){var v=k.value.trim();if(!v)return;fetch(API+'/me',{headers:{Authorization:'Bearer '+v}}).then(function(r){if(!r.ok)throw 0;localStorage.setItem(LK,v);el.querySelector('.ai-comp').hidden=false;loadModels();paint()}).catch(function(){setup('That key didn’t work. Is your laptop on?')})}
  el.querySelector('#ai-ks').onclick=go;k.onkeydown=function(e){if(e.key==='Enter')go()};
}
function loadModels(){
  fetch(API+'/models',{headers:{Authorization:'Bearer '+key()}}).then(function(r){return r.json()}).then(function(d){
    var cur=localStorage.getItem(MK)||'gpt-6.2-astra-fast';
    sel.innerHTML=d.data.map(function(m){return '<option value="'+m.id+'"'+(m.id===cur?' selected':'')+'>'+esc(m.name.replace(/ \(Personal\)/,''))+'</option>'}).join('');
    if(!d.data.some(function(m){return m.id===cur}))sel.value=d.data[0].id;
  }).catch(function(){sel.innerHTML='<option>Offline</option>'});
}
sel.onchange=function(){localStorage.setItem(MK,sel.value)};
function paint(){
  if(!chat.length){body.innerHTML='<div class="empty">'+(window.ART?ART.svg('bulb'):'')+'<p>Ask anything</p></div>';return}
  body.innerHTML=chat.map(function(m){return m.role==='user'?'<div class="msg u"><div>'+esc(m.content)+'</div></div>':'<div class="msg a">'+md(m.content)+'</div>'}).join('');
  tex(body);body.scrollTop=body.scrollHeight;
}
function context(){
  var app=document.getElementById('app'),main=app&&(app.querySelector('.step')||app.querySelector('.page'));
  var title=(app&&app.querySelector('.top .tt')||{}).textContent||'';
  var txt=main?main.innerText.replace(/\n{3,}/g,'\n\n').slice(0,7000):'';
  return 'You are a study tutor for '+D.course+'. The student is studying for the final. Be concise and direct; write math in LaTeX ($...$ inline, $$...$$ display). If they share an attempt, find the specific mistake and hint before giving the full solution.\n\nThe student is viewing: '+title+' ('+location.hash+').\nPage content:\n'+txt;
}
function ask(q){
  if(busy||!q.trim())return;busy=true;send.innerHTML=I.stop;
  chat.push({role:'user',content:q});var a={role:'assistant',content:''};chat.push(a);paint();
  var node=body.lastChild;node.innerHTML='<div class="think"><i></i><i></i><i></i></div>';ctrl=new AbortController();
  fetch(API+'/chat/completions',{method:'POST',signal:ctrl.signal,headers:{Authorization:'Bearer '+key(),'Content-Type':'application/json'},
    body:JSON.stringify({model:sel.value,stream:true,messages:[{role:'system',content:context()}].concat(chat.slice(0,-1).slice(-20))})})
  .then(function(r){
    if(r.status===401){localStorage.removeItem(LK);throw new Error('key')}
    if(!r.ok)return r.json().then(function(j){throw new Error(j.error&&j.error.message||'HTTP '+r.status)});
    var rd=r.body.getReader(),dec=new TextDecoder(),buf='';
    return (function pump(){return rd.read().then(function(x){
      if(x.done)return;buf+=dec.decode(x.value,{stream:true});var parts=buf.split('\n\n');buf=parts.pop();
      parts.forEach(function(p){var l=p.replace(/^data:\s*/,'');if(!l||l==='[DONE]')return;try{var j=JSON.parse(l)}catch(e){return}
        if(j.error)throw new Error(j.error.message);var c=j.choices&&j.choices[0].delta.content;if(c){a.content+=c;node.innerHTML=md(a.content);body.scrollTop=body.scrollHeight}});
      return pump()})})();
  })
  .catch(function(e){if(e.name==='AbortError')return;if(e.message==='key'){chat.splice(-2);setup('Key no longer works. Paste a new one.');return}
    a.content+=(a.content?'\n\n':'')+(/fetch|network/i.test(e.message)?'Can’t reach ai.wzeng.dev. Is your laptop on?':e.message)})
  .then(function(){busy=false;ctrl=null;send.innerHTML=I.send;if(!a.content)chat.splice(-2);localStorage.setItem(CK,JSON.stringify(chat.slice(-60)));if(key())paint()});
}
el.querySelector('#ai-form').onsubmit=function(e){e.preventDefault();if(busy){ctrl&&ctrl.abort();return}var q=inp.value;inp.value='';inp.style.height='';ask(q)};
inp.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();el.querySelector('#ai-form').requestSubmit()}};
inp.oninput=function(){inp.style.height='';inp.style.height=Math.min(inp.scrollHeight,160)+'px'};
el.querySelector('#ai-clear').onclick=function(){chat=[];localStorage.removeItem(CK);paint()};
function toggle(on){on=on===undefined?el.hidden:on;el.hidden=!on;document.body.classList.toggle('ai-open',on);
  if(on){if(!key())setup();else{if(!sel.options.length)loadModels();paint();inp.focus({preventScroll:true})}}}
el.querySelector('#ai-close').onclick=function(){toggle(false)};
window.aiToggle=toggle;
document.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();toggle()}if(e.key==='Escape'&&!el.hidden)toggle(false)});
/* top-bar button, re-added whenever the page repaints */
function btn(){var t=document.querySelector('#app .top');if(t&&!t.querySelector('.ai-btn')){var b=document.createElement('button');b.className='ai-btn';b.setAttribute('aria-label','Ask');b.innerHTML=I.chat+'<span>Ask</span>';b.onclick=function(){toggle()};t.appendChild(b)}}
new MutationObserver(btn).observe(document.getElementById('app')||document.body,{childList:true});btn();
})();
