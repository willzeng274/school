(function(){
if(!window.POST)return;var P=window.PROB||{units:{}};
(P.extra||[]).forEach(function(u){POST.units.push(u)});
function esc(s){return s}
POST.units.forEach(function(u){
  var x=P.units[u.id];if(!x)return;
  if(x.pdfs||x.videos){
    var r='<span class="tag">Watch, then read</span>';
    if(x.notes)r+='<p class="note" style="margin-top:8px">While reading, note:</p><ul>'+x.notes.map(function(n){return '<li>'+n+'</li>'}).join('')+'</ul>';
    if(x.videos&&x.videos.length){r+='<div class="vlist">'+x.videos.map(function(v){return '<div class="yt" data-id="'+v[0]+'"'+(v[2]?' data-t="'+v[2]+'"':'')+' style="background-image:url(https://i.ytimg.com/vi/'+v[0]+'/hqdefault.jpg)"><div class="pl"><i><svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#111"/></svg></i></div><div class="cap">'+v[1]+'</div></div>'}).join('')+'</div>'}
    if(x.pdfs&&x.pdfs.length){r+='<div class="rsw"><div class="rtabs">'+x.pdfs.map(function(p,i){return '<button class="rtab'+(i?'':' on')+'" data-k="'+i+'">'+p[0]+'</button>'}).join('')+'</div>'+
      x.pdfs.map(function(p,i){return '<div class="rpane" data-k="'+i+'"'+(i?' hidden':'')+'><div class="pdfv"'+(p[2]?' data-crop="0"':'')+' data-src="'+p[1]+'"></div></div>'}).join('')+'</div>'}
    u.steps=[r].concat(u.steps);
  }else if(x.read||x.notes){
    var r='<span class="tag">Read first</span>'+(x.read||[]).map(function(l){return '<p>'+(l[1]?'<a href="'+l[1]+'" target="_blank" rel="noopener"><b>'+l[0]+'</b></a>':'<b>'+l[0]+'</b>')+'</p>'}).join('');
    if(x.notes)r+='<p class="note">Your notes should capture:</p><ul>'+x.notes.map(function(n){return '<li>'+n+'</li>'}).join('')+'</ul>';
    u.steps=[r].concat(u.steps);
  }
  if((x.probs&&x.probs.length)||x.course){
    var p='<span class="tag">Problems · on paper</span><p class="note">Do each one before opening the solution.</p>'+(x.probs||[]).map(function(q,i){
      return '<div class="pq"><div class="pqh"><b>'+(i+1)+'. '+q.tag+'</b><span>'+q.lvl+'</span></div>'+q.q+'<details><summary>Solution</summary>'+q.s+'</details></div>'}).join('');
    if(x.course)p+='<div class="pq"><div class="pqh"><b>From the course</b><span>solutions in your folder</span></div>'+x.course+'</div>';
    u.steps=u.steps.concat([p]);
  }
  if(x.oe)u.oe=x.oe;
});
if(P.scope)POST.scope=P.scope;
if(POST.scope.indexOf('/review')<0)POST.scope+=' · <a href="/review">Pre-midterm review</a>';
})();
