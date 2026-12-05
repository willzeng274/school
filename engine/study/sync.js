/* Syncs study progress between devices through the tutor app on William's laptop (ai.wzeng.dev/app/state).
   Every course key (ece203-*, ece252-*, ...) and Ask preferences sync; the key itself never leaves this browser.
   Each write is timestamped here; per key, the newest write wins on every device. */
(function(){
  var API='https://ai.wzeng.dev/app/state',MT='study-mtime',SYNC=/^(ece\d{3}-|ai-pref$)/;
  var ls;try{ls=window.localStorage}catch(e){return}
  var set=Storage.prototype.setItem,rem=Storage.prototype.removeItem,timer=0,running=false,again=false;
  function mt(){try{return JSON.parse(ls.getItem(MT))||{}}catch(e){return {}}}
  function saveMt(m){set.call(ls,MT,JSON.stringify(m))}
  /* before this device's first sync, its writes count as oldest, so a new device adopts your real progress first */
  function stamp(k){if(!SYNC.test(k))return;var m=mt();m[k]=ls.getItem('study-synced')?Date.now():1;saveMt(m);clearTimeout(timer);timer=setTimeout(sync,4000)}
  Storage.prototype.setItem=function(k,v){set.call(this,k,v);if(this===ls)stamp(k)};
  Storage.prototype.removeItem=function(k){rem.call(this,k);if(this===ls)stamp(k)};
  function key(){return ls.getItem('ai-key')}
  function sync(){
    var k=key();if(!k)return Promise.resolve();
    if(running){again=true;return Promise.resolve()}running=true;
    return fetch(API,{headers:{Authorization:'Bearer '+k}}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
      var remote=d.items||{},m=mt(),changed=false,push={},i,name;
      for(name in remote){if(!SYNC.test(name))continue;var r=remote[name],lt=m[name]||(ls.getItem(name)!=null?1:0);
        if(r.t>lt){if(r.v==null)rem.call(ls,name);else{try{set.call(ls,name,r.v)}catch(e){continue}}m[name]=r.t;changed=true}}
      for(i=0;i<ls.length;i++){name=ls.key(i);if(!SYNC.test(name))continue;var t=m[name]||1;if(!remote[name]||t>remote[name].t)push[name]={v:ls.getItem(name),t:t}}
      for(name in m)if(SYNC.test(name)&&ls.getItem(name)==null&&(!remote[name]||(m[name]>remote[name].t&&remote[name].v!=null)))push[name]={v:null,t:m[name]};
      saveMt(m);set.call(ls,'study-synced','1');
      var p=Object.keys(push).length?fetch(API,{method:'POST',headers:{Authorization:'Bearer '+k,'Content-Type':'application/json'},body:JSON.stringify({items:push})}):null;
      return Promise.resolve(p).then(function(){
        /* another device changed something this page already loaded: reload once so it shows */
        if(changed&&!document.querySelector('.ai-send.stop')){var last=+sessionStorage.getItem('study-sync-reload')||0;if(Date.now()-last>15000){sessionStorage.setItem('study-sync-reload',String(Date.now()));location.reload()}}
      });
    }).catch(function(){}).then(function(){running=false;if(again){again=false;sync()}});
  }
  window.studySync=sync;
  sync();
  document.addEventListener('visibilitychange',function(){sync()});
  addEventListener('online',function(){sync()});
})();
