const fs=require('fs');global.window=global;
eval(fs.readFileSync(__dirname+'/post.js','utf8').replace(/document\.addEventListener\('DOMContentLoaded'[\s\S]*$/,'})();'));
for(const f of process.argv.slice(2)){
  delete global.POST;eval(fs.readFileSync(f,'utf8'));const lf=__dirname+'/learn'+require('path').basename(f);if(fs.existsSync(lf))eval(fs.readFileSync(lf,'utf8'));
  const P=global.POST;let n=0,bad=[];const ids=new Set();
  for(const u of P.units){
    if(ids.has(u.id))bad.push('dup unit '+u.id);ids.add(u.id);
    u.steps.forEach((s,i)=>{if(typeof s!=='string'||s.includes('undefined')||s.includes('$'+'{'))bad.push(u.id+' step '+i);
      const o=(s.match(/\\\(/g)||[]).length,c=(s.match(/\\\)/g)||[]).length;if(o!==c)bad.push(u.id+' step '+i+' \\( mismatch '+o+'/'+c);});
    u.qs.forEach((q,i)=>{n++;if(!(q.a>=0&&q.a<q.o.length))bad.push(u.id+'.'+i+' a');if(!q.w)bad.push(u.id+'.'+i+' no why');
      if(new Set(q.o).size!==q.o.length)bad.push(u.id+'.'+i+' dup opt');
      [q.q,q.w,...q.o].forEach(t=>{const o=(t.match(/\\\(/g)||[]).length,c=(t.match(/\\\)/g)||[]).length;if(o!==c)bad.push(u.id+'.'+i+' \\( mismatch')});});
  }
  console.log(f, P.units.length+' units', n+' qs', bad.length?bad:'ok');
}
