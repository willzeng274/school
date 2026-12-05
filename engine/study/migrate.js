/* One-time move of this device's progress from the old ece2xx.wzeng.dev sites. Each old site serves export.html,
   which posts its localStorage here (same site, so the browser gives it its real storage). Keys already set here win. */
(function(){
  if(location.hostname!=='study.wzeng.dev')return;
  var old=['203','207','208','224','252'].map(function(c){return 'https://ece'+c+'.wzeng.dev'});
  var todo=old.filter(function(o){return !localStorage.getItem('study-migrated:'+o)});
  if(!todo.length)return;
  var pending=todo.length,added=0,timer=setTimeout(finish,6000);
  function finish(){clearTimeout(timer);if(added&&!sessionStorage.getItem('study-migrated-reload')){sessionStorage.setItem('study-migrated-reload','1');location.reload()}}
  addEventListener('message',function(e){
    if(todo.indexOf(e.origin)<0||!e.data||e.data.ns!=='study-export')return;
    var d=e.data.data||{};
    for(var k in d){if(/^(ai-chat:|ai-master|ai-units:|study-)/.test(k))continue;if(localStorage.getItem(k)==null){try{localStorage.setItem(k,d[k]);added++}catch(x){}}}
    localStorage.setItem('study-migrated:'+e.origin,String(Date.now()));
    if(--pending===0)finish();
  });
  todo.forEach(function(o){var f=document.createElement('iframe');f.src=o+'/export.html';f.hidden=true;f.tabIndex=-1;f.setAttribute('aria-hidden','true');(document.body||document.documentElement).appendChild(f)});
})();
