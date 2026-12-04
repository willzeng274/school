/* Ask panel: chats with ai.wzeng.dev (OpenAI-compatible). The key stays in this browser. One chat per course. */
(function(){
var API='https://ai.wzeng.dev/v1',D=window.POST||{course:document.title,key:'site'},CK='ai-chat:'+D.key,LK='ai-key',MK='ai-model2';
var chat=[];try{chat=JSON.parse(localStorage.getItem(CK))||[]}catch(e){}
var pref={base:'gpt-6.2-astra',fast:true};try{pref=JSON.parse(localStorage.getItem(MK))||pref}catch(e){}
var busy=false,ctrl=null,list=[];
var ic=function(d,w){return '<svg viewBox="0 0 16 16" width="'+(w||16)+'" height="'+(w||16)+'" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
var I={chat:ic('<path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5A1.5 1.5 0 0 1 11.5 11H7l-3 2.5V11a1 1 0 0 1-1-1z"/>'),
  x:ic('<path d="M4 4l8 8M12 4l-8 8"/>'),send:ic('<path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/>'),stop:ic('<rect x="5" y="5" width="6" height="6" rx="1" fill="currentColor"/>'),
  plus:ic('<path d="M8 3.5v9M3.5 8h9"/>'),down:ic('<path d="M4.5 6.5L8 10l3.5-3.5"/>',14),check:ic('<path d="M3.5 8.5l3 3 6-7"/>'),bolt:ic('<path d="M9 2.5L4 9h4l-1 4.5L12 7H8z"/>',14)};
var el=document.createElement('aside');el.className='ai';el.hidden=true;el.setAttribute('aria-label','Ask');
el.innerHTML='<div class="ai-top"><span class="ai-tt">Ask</span><div class="ai-mw" hidden><button class="ai-mb" id="ai-mb" aria-haspopup="true"><span id="ai-ml"></span>'+I.down+'</button><div class="ai-pop" id="ai-pop" hidden></div></div>'+
  '<button class="ai-ib" id="ai-new" aria-label="New chat" title="New chat" hidden>'+I.plus+'</button><button class="ai-ib" id="ai-close" aria-label="Close">'+I.x+'</button></div>'+
  '<div class="ai-body" id="ai-body"></div><form class="ai-comp" id="ai-form" hidden><div class="ai-box"><textarea id="ai-in" rows="1" placeholder="Ask about this page"></textarea><button class="ai-send" id="ai-send" aria-label="Send">'+I.send+'</button></div></form>';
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
function key(){return localStorage.getItem(LK)||''}
function ready(on){$('.ai-mw').hidden=!on;$('#ai-new').hidden=!on;$('#ai-form').hidden=!on}

/* ---- key screen ---- */
function setup(err){
  ready(false);
  body.innerHTML='<div class="ai-key">'+art('key')+'<div class="ai-kt">Connect</div><input class="inp" id="ai-k" type="password" autocomplete="off" spellcheck="false" placeholder="Paste key" aria-label="API key">'+
    '<p class="ai-err" id="ai-err">'+(err||'')+'</p><button class="btn dark" id="ai-ks">Connect</button></div>';
  var k=$('#ai-k'),b=$('#ai-ks');setTimeout(function(){k.focus({preventScroll:true})},30);
  function go(){var v=k.value.trim();if(!v)return;b.disabled=true;b.innerHTML='<span class="spin"></span>';
    fetch(API+'/me',{headers:{Authorization:'Bearer '+v}}).then(function(r){if(r.status===401)throw new Error('Key not recognized.');if(!r.ok)throw new Error('Gateway error.');
      localStorage.setItem(LK,v);start()}).catch(function(e){setup(/fetch|network|Load failed/i.test(e.message)?'Laptop offline.':e.message)})}
  b.onclick=go;k.onkeydown=function(e){if(e.key==='Enter')go()};
}

/* ---- model menu ---- */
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
function savePref(){localStorage.setItem(MK,JSON.stringify(pref));label()}
$('#ai-mb').onclick=function(e){e.stopPropagation();pop.hidden=!pop.hidden;this.setAttribute('aria-expanded',!pop.hidden);if(!pop.hidden)menu()};
document.addEventListener('click',function(e){if(!pop.hidden&&!e.target.closest('.ai-mw'))pop.hidden=true});
function loadModels(){
  return fetch(API+'/models',{headers:{Authorization:'Bearer '+key()}}).then(function(r){return r.json()}).then(function(d){list=d.data||[];
    if(!bases().some(function(m){return m.id===pref.base})&&bases()[0])pref.base=bases()[0].id;label()}).catch(function(){$('#ai-ml').textContent='Offline'});
}

/* ---- chat ---- */
var SUG=['Explain this page','Quiz me on this','Check my work'];
function paint(){
  if(!chat.length){body.innerHTML='<div class="ai-empty">'+art('bulb')+'<div class="ai-kt">Ask anything</div><div class="ai-sug">'+SUG.map(function(s){return '<button class="chip">'+s+'</button>'}).join('')+'</div></div>';
    [].forEach.call(body.querySelectorAll('.ai-sug .chip'),function(c){c.onclick=function(){ask(c.textContent)}});return}
  body.innerHTML=chat.map(function(m){return m.role==='user'?'<div class="msg u"><div>'+esc(m.content)+'</div></div>':'<div class="msg a">'+md(m.content)+'</div>'}).join('');
  tex(body);body.scrollTop=body.scrollHeight;
}
function context(){
  var app=document.getElementById('app'),main=app&&(app.querySelector('.step')||app.querySelector('.page'));
  var title=(app&&app.querySelector('.top .tt')||{}).textContent||'';
  var txt=main?main.innerText.replace(/\n{3,}/g,'\n\n').slice(0,7000):'';
  return 'You are a study tutor for '+D.course+'. The student is studying for the final. Be concise and direct; write math in LaTeX ($...$ inline, $$...$$ display). If they share an attempt, find the specific mistake and hint before giving the full solution. "Quiz me" means ask one question at a time and wait.\n\nThe student is viewing: '+title+' ('+location.hash+').\nPage content:\n'+txt;
}
function ask(q){
  if(busy||!q.trim())return;busy=true;send.innerHTML=I.stop;send.classList.add('stop');
  chat.push({role:'user',content:q});var a={role:'assistant',content:''};chat.push(a);paint();
  var node=body.lastChild;node.innerHTML='<div class="think"><i></i><i></i><i></i></div>';ctrl=new AbortController();
  fetch(API+'/chat/completions',{method:'POST',signal:ctrl.signal,headers:{Authorization:'Bearer '+key(),'Content-Type':'application/json'},
    body:JSON.stringify({model:model(),stream:true,messages:[{role:'system',content:context()}].concat(chat.slice(0,-1).slice(-20))})})
  .then(function(r){
    if(r.status===401){localStorage.removeItem(LK);throw new Error('key')}
    if(!r.ok)return r.json().then(function(j){throw new Error(j.error&&j.error.message||'Error '+r.status)});
    var rd=r.body.getReader(),dec=new TextDecoder(),buf='';
    return (function pump(){return rd.read().then(function(x){
      if(x.done)return;buf+=dec.decode(x.value,{stream:true});var parts=buf.split('\n\n');buf=parts.pop();
      parts.forEach(function(p){var l=p.replace(/^data:\s*/,'');if(!l||l==='[DONE]')return;var j;try{j=JSON.parse(l)}catch(e){return}
        if(j.error)throw new Error(j.error.message);var c=j.choices&&j.choices[0]&&j.choices[0].delta.content;if(c){a.content+=c;node.innerHTML=md(a.content);body.scrollTop=body.scrollHeight}});
      return pump()})})();
  })
  .catch(function(e){if(e.name==='AbortError')return;if(e.message==='key'){chat.splice(-2);setup('Key no longer works.');return}
    a.content+=(a.content?'\n\n':'')+(/fetch|network|Load failed/i.test(e.message)?'Laptop offline.':e.message);a.err=1})
  .then(function(){busy=false;ctrl=null;send.innerHTML=I.send;send.classList.remove('stop');if(!a.content)chat.splice(-2);
    localStorage.setItem(CK,JSON.stringify(chat.slice(-60)));if(key())paint()});
}
$('#ai-form').onsubmit=function(e){e.preventDefault();if(busy){ctrl&&ctrl.abort();return}var q=inp.value;inp.value='';inp.style.height='';ask(q)};
inp.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#ai-form').requestSubmit()}};
inp.oninput=function(){inp.style.height='';inp.style.height=Math.min(inp.scrollHeight,160)+'px'};
$('#ai-new').onclick=function(){if(busy&&ctrl)ctrl.abort();chat=[];localStorage.removeItem(CK);paint();inp.focus()};
function start(){ready(true);loadModels();paint();setTimeout(function(){inp.focus({preventScroll:true})},30)}
function toggle(on){on=on===undefined?el.hidden:on;el.hidden=!on;document.body.classList.toggle('ai-open',on);pop.hidden=true;
  if(on){if(!key())setup();else start()}}
$('#ai-close').onclick=function(){toggle(false)};
window.aiToggle=toggle;
document.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();toggle()}if(e.key==='Escape'&&!el.hidden){if(!pop.hidden)pop.hidden=true;else toggle(false)}});
function btn(){var t=document.querySelector('#app .top');if(t&&!t.querySelector('.ai-btn')){var b=document.createElement('button');b.className='ai-btn';b.setAttribute('aria-label','Ask');b.innerHTML=I.chat+'<span>Ask</span>';b.onclick=function(){toggle()};t.appendChild(b)}}
new MutationObserver(btn).observe(document.getElementById('app')||document.body,{childList:true});btn();
})();
