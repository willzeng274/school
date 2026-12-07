// Writes ~/.ai-proxy/data/syllabus.json: per course, post + pre-midterm units and past midterms, for the tutor's system prompt.
import fs from 'fs';
const out={};
for(const c of ['203','207','208','224','252']){
  const d='ECE'+c+'/site/';global.window=global;global.document={addEventListener(){}};global.h=String.raw;
  for(const f of ['code','tbl','fig','walk','check','key','graph'])global[f]=()=>'';
  for(const k of ['POST','PROB','PRE_UNITS','PRE_MIDTERMS','EXAM_INFO'])delete global[k];
  for(const f of ['post-data.js','post-learn.js','post-problems.js','pre-units.js','exam-info.js'])try{eval(fs.readFileSync(d+f,'utf8'))}catch(e){}
  const P=global.PROB||{units:{},extra:[]},post=POST.units.concat(P.extra||[]);
  out['ECE'+c]={
    post:post.map(u=>({title:u.title,sub:(u.sub||'').replace(/<[^>]+>/g,''),files:((P.units[u.id]||{}).pdfs||[]).map(p=>String(p[1]).replace(/^.*?\/ECE\d{3}\//,'').replace(/%20/g,' '))})),
    pre:(global.PRE_UNITS||[]).map(u=>({title:u.title,sub:u.sub,files:u.pdfs.map(p=>p[1]+(p[2]?` p.${p[2]}-${p[3]}`:''))})),
    exam:(global.EXAM_INFO||{}).notes||[],
    extra:((global.EXAM_INFO||{}).units||[]).map(u=>({title:u.title,sub:u.sub,files:u.files.map(f=>f[0]+': '+f.slice(1).join(' / '))})),
    midterms:(global.PRE_MIDTERMS||[]).map(m=>m[0]+': '+m[1]+(m[2]&&m[2]!==m[1]?' / '+m[2]:'')),
  };
}
fs.writeFileSync(process.env.HOME+'/.ai-proxy/data/syllabus.json',JSON.stringify(out,null,1));
console.log(Object.entries(out).map(([k,v])=>k+' post '+v.post.length+' pre '+v.pre.length).join(' | '));
