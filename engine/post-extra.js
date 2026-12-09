(function(){
if(!window.POST)return;var P=window.PROB||{units:{}};
(P.extra||[]).forEach(function(u){POST.units.push(u)});
function esc(s){return s}
POST.units.forEach(function(u){
  var x=P.units[u.id];if(!x)return;
  if(x.pdfs||x.videos){
    var r='<h3>Watch, then read</h3>';
    if(x.notes)r+='<div class="keep"><b>While reading, note</b><ul>'+x.notes.map(function(n){return '<li>'+n+'</li>'}).join('')+'</ul></div>';
    if(x.videos&&x.videos.length){r+='<div class="vlist">'+x.videos.map(function(v){return '<div class="yt" data-id="'+v[0]+'"'+(v[2]?' data-t="'+v[2]+'"':'')+' style="background-image:url(https://i.ytimg.com/vi/'+v[0]+'/hqdefault.jpg)"><div class="pl"><i><svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#111"/></svg></i></div><div class="cap">'+v[1]+'</div></div>'}).join('')+'</div>'}
    if(x.pdfs&&x.pdfs.length){r+='<div class="rsw"><div class="rtabs">'+x.pdfs.map(function(p,i){return '<button class="rtab'+(i?'':' on')+'" data-k="'+i+'">'+p[0]+'</button>'}).join('')+'</div>'+
      x.pdfs.map(function(p,i){return '<div class="rpane" data-k="'+i+'"'+(i?' hidden':'')+'><div class="pdfv"'+(p[2]?' data-crop="0"':'')+' data-src="'+p[1]+'"></div></div>'}).join('')+'</div>'}
    u.steps=[r].concat(u.steps);
  }else if(x.read||x.notes){
    var r='<h3>Read first</h3>'+(x.read||[]).map(function(l){return '<p>'+(l[1]?'<a href="'+l[1]+'" target="_blank" rel="noopener"><b>'+l[0]+'</b></a>':'<b>'+l[0]+'</b>')+'</p>'}).join('');
    if(x.notes)r+='<div class="keep"><b>Your notes should capture</b><ul>'+x.notes.map(function(n){return '<li>'+n+'</li>'}).join('')+'</ul></div>';
    u.steps=[r].concat(u.steps);
  }
  if((x.probs&&x.probs.length)||x.course){
    var p='<h3>Problems</h3>'+(x.probs||[]).map(function(q,i){
      return '<div class="pq"><div class="pqh"><b>'+(i+1)+'. '+q.tag+'</b><span>'+q.lvl+'</span></div>'+q.q+'<details><summary>Solution</summary>'+q.s+'</details></div>'}).join('');
    if(x.course)p+='<div class="pq"><div class="pqh"><b>From the course</b><span>solutions in your folder</span></div>'+x.course+'</div>';
    u.steps=u.steps.concat([p]);
  }
  if(x.oe)u.oe=x.oe;
});
/* extra generated MCQs: appended so existing question ids stay stable */
if(window.MCQ_EXTRA)POST.units.forEach(function(u){var e=MCQ_EXTRA[u.id];if(e&&e.length)u.qs=(u.qs||[]).concat(e)});
if(window.RECALL_EXTRA)POST.units.forEach(function(u){var e=RECALL_EXTRA[u.id];if(e&&e.length)u.oe=(u.oe||[]).concat(e)});
/* final-exam info: instructor notes on the overview, plus extra units (past finals, labs) built from PDF lists */
if(window.EXAM_INFO){
  var XD='http://127.0.0.1:8763/'+POST.course.replace(' ','')+'/',xenc=function(f){return XD+f.split('/').map(encodeURIComponent).join('/')};
  var xtabs=function(list){return '<div class="rsw"><div class="rtabs">'+list.map(function(p,i){return '<button class="rtab'+(i?'':' on')+'" data-k="'+i+'">'+p[0]+'</button>'}).join('')+'</div>'+
    list.map(function(p,i){return '<div class="rpane" data-k="'+i+'"'+(i?' hidden':'')+'><div class="pdfv" data-crop="0" data-src="'+xenc(p[1])+'"></div></div>'}).join('')+'</div>'};
  POST.examNotes=EXAM_INFO.notes||[];
  var AID=EXAM_INFO.aids;
  if(AID){POST.aids={rules:AID.rules||[],files:AID.files||[]};
    var rl='<ul>'+POST.aids.rules.map(function(n){return '<li>'+n+'</li>'}).join('')+'</ul>';
    POST.units.push({id:'x-aids',title:'Aids',sub:'What you get in the exam room',aid:1,qs:[],oe:[],steps:POST.aids.files.length?POST.aids.files.map(function(f,i){
      return '<h3>'+f[0]+'</h3>'+(i?'':rl)+'<div class="pdfv" data-crop="0" data-src="'+xenc(f[1])+'"></div>'}):['<h3>Exam aids</h3>'+rl]});}
  (EXAM_INFO.units||[]).forEach(function(u){
    var lab=/lab/i.test(u.id);
    POST.units.push({id:u.id,title:u.title,sub:u.sub,qs:[],oe:[],steps:u.files.map(function(f){
      var tabs=f.slice(1).map(function(path,i){return [lab?(i===0?'Manual':/201/.test(path)?'Lab test · 201':'Lab test'):(i===0?'Questions':'Solutions'),path]});
      return '<h3>'+f[0]+'</h3>'+xtabs(tabs)})});
  });
}
/* pre-midterm units: hidden under a collapsed "Pre-midterm" section; practice shares ids with the Pre scope (pre.<n>) */
if(window.PRE_UNITS){
  var CD=POST.course.replace(' ',''),base='http://127.0.0.1:8763/'+CD+'/',enc=function(f){return base+f.split('/').map(encodeURIComponent).join('/')};
  var pdfTabs=function(list){return '<div class="rsw"><div class="rtabs">'+list.map(function(p,i){return '<button class="rtab'+(i?'':' on')+'" data-k="'+i+'">'+p[0]+'</button>'}).join('')+'</div>'+
    list.map(function(p,i){return '<div class="rpane" data-k="'+i+'"'+(i?' hidden':'')+'><div class="pdfv" data-crop="0" data-src="'+enc(p[1])+'"'+(p[2]?' data-from="'+p[2]+'" data-to="'+p[3]+'"':'')+'></div></div>'}).join('')+'</div>'};
  var B=window.MCQ_PRE||{mcq:[]};
  POST.pre=PRE_UNITS.map(function(x){
    var qs=[];B.mcq.forEach(function(m,i){if(m[0]===x.topic)qs.push({id:'pre.'+i,q:m[1],o:m[2],a:m[3],w:m[4]||''})});
    var read='<h3>Lecture</h3>'+(x.pdfs[0]&&x.pdfs[0][2]?'<p class="sub">Slides p.'+x.pdfs[0][2]+'–'+x.pdfs[0][3]+'</p>':'')+pdfTabs(x.pdfs)+
      (x.tools&&x.tools.length?'<div class="tools">'+x.tools.map(function(t){return '<a class="btn" href="'+t[1]+'">'+t[0]+'</a>'}).join('')+'</div>':'');
    return {id:x.id,title:x.title,sub:x.sub,steps:(x.steps||[]).concat([read]),qs:qs,oe:x.oe||[]};
  });
  if(window.PRE_MIDTERMS&&PRE_MIDTERMS.length)POST.pre.push({id:'p-mid',title:'Past midterms',sub:PRE_MIDTERMS.length+' papers with solutions',qs:[],oe:[],
    steps:PRE_MIDTERMS.map(function(m){return '<h3>'+m[0]+'</h3>'+pdfTabs([['Questions',m[1]]].concat(m[2]&&m[2]!==m[1]?[['Solutions',m[2]]]:[]))})});
}
if(P.scope)POST.scope=P.scope;
if(POST.scope.indexOf('/review')<0)POST.scope+=' · <a href="/review">Legacy pre-midterm</a>';
/* units the final won't test: keep them, badge them Optional, drop them from Study, list them last */
if(window.EXAM_INFO&&EXAM_INFO.offUnits){var OFF=EXAM_INFO.offUnits;
  POST.offTopics=OFF.filter(function(id){return id.indexOf('p-')===0}).map(function(id){return id.slice(2)});
  var mark=function(u){if(OFF.indexOf(u.id)<0)return;u.off=1;(u.qs||[]).forEach(function(q){q.off=1});u.oe=(u.oe||[]).map(function(x){return [x[0],x[1],'off']})};
  POST.units.forEach(mark);(POST.pre||[]).forEach(mark);
  var last=function(a){return a.filter(function(u){return !u.off}).concat(a.filter(function(u){return u.off}))};
  POST.units=last(POST.units);if(POST.pre)POST.pre=last(POST.pre);}
/* the whole course's notes as one PDF: chapter list on top, pages drawn as you scroll */
if(window.COURSE_NOTES){var N=COURSE_NOTES;
  POST.notesPdf=1;
  POST.units.push({id:'x-notes',title:'Course notes',sub:N.label,aid:1,qs:[],oe:[],steps:['<h3>Course notes</h3><p class="sub">'+N.label+' · <a href="'+(/wzeng\.dev$/.test(location.hostname)?N.src.replace('http://127.0.0.1:8763/','/f/'):N.src)+'" target="_blank" rel="noopener">Open PDF</a> (search with ⌘F)</p><div class="ntoc">'+N.toc.map(function(t){return '<button class="ntoc-b" onclick="pdfGoto(document.getElementById(\'npdf\'),'+t[1]+')">'+t[0]+'</button>'}).join('')+'</div><div class="pdfv" id="npdf" data-crop="0" data-lazy="1" data-src="'+N.src+'"></div>']});}
})();
