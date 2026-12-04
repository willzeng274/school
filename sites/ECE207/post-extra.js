(function(){
if(!window.POST)return;var P=window.PROB||{units:{}};
(P.extra||[]).forEach(function(u){POST.units.push(u)});
function esc(s){return s}
POST.units.forEach(function(u){
  var x=P.units[u.id];if(!x)return;
  if(x.read||x.notes){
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
