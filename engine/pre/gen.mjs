// Builds pre<c>.js: pre-midterm units (lecture PDFs, generated notes, recall prompts) + past-midterm list.
import fs from 'fs';import {execFileSync} from 'child_process';import {SPEC} from './spec.mjs';
const ROOT=process.env.HOME+'/Desktop/school/2B Fall 2026/',K=fs.readFileSync(process.env.HOME+'/.ai-proxy/key','utf8').trim();
const only=process.argv[2];
const NAME={'203':'ECE 203 Probability','207':'ECE 207 Signals and Systems (Oleg)','208':'ECE 208 Logic and Computation (Aagaard)','224':'ECE 224 Embedded Systems (Bishop)','252':'ECE 252 Systems Programming (Zarnett)'};
function text(c,[,p,a,b]){try{return execFileSync('pdftotext',[...(a?['-f',a,'-l',b]:[]),'-layout',ROOT+'ECE'+c+'/'+p,'-'],{maxBuffer:1e8}).toString().replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n')}catch(e){return ''}}
function midterms(c){
  const s=fs.readFileSync(ROOT+'ECE'+c+'/Study Desk.html','utf8'),D=JSON.parse(/const D=(\{.*?\});\n/s.exec(s)[1]),seen=new Set(),out=[];
  for(const [,g,,f,,sol] of D.practice||[]){if(!/midterm/i.test(g)||seen.has(f))continue;seen.add(f);out.push([g.replace(/\s*\(.*\)|\s*·.*$/,''),f,sol||null])}
  return out}
async function ask(prompt){
  for(let t=0;t<3;t++){try{
    const r=await fetch('http://127.0.0.1:8764/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+K,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-6.2-astra-fast',reasoning_effort:'medium',messages:[{role:'system',content:'You write precise, clear study notes for university engineering courses. Output strict JSON only.'},{role:'user',content:prompt}]})});
    const j=await r.json();return JSON.parse(/\{[\s\S]*\}/.exec(j.choices[0].message.content)[0]);
  }catch(e){if(t===2)throw e}}}
for(const c of Object.keys(SPEC)){
  if(only&&c!==only)continue;
  global.window=global;delete global.MCQ_PRE;eval(fs.readFileSync('../drill/pre'+c+'.js','utf8'));const B=MCQ_PRE,sp=SPEC[c];
  const units=[];let i=0;
  await Promise.all(Array.from({length:6},async()=>{while(i<sp.order.length){const k=sp.order[i++],u=sp.units[k],title=B.topics[k];
    const lec=u.pdfs.map(p=>text(c,p)).join('\n').slice(0,22000);
    const mcq=B.mcq.filter(m=>m[0]===k).map(m=>'Q: '+m[1].replace(/<[^>]+>/g,' ')+' A: '+m[2][m[3]]+' — '+m[4]).join('\n').slice(0,7000);
    const prompt=`Course: ${NAME[c]}. Pre-midterm topic: "${title}". This is review material the student uses to relearn the topic before a cumulative final.
Lecture text${lec.trim().length<300?' (the lecture notes are handwritten scans with no text; rely on the questions below and standard treatment)':''}:
"""${lec}"""
The course's own question bank for this topic (shows the notation, framing and what gets tested):
"""${mcq}"""

Write the topic as 3 to 5 short learning steps, as HTML strings. Each step starts with <h3>Step title</h3>, then short <p> paragraphs (plain, friendly, exact), one worked example somewhere, and the formulas or rules that must be memorized. Use LaTeX \\( \\) inline and \\[ \\] display for math (escape backslashes properly in JSON). You may use <ul>, <table>, <pre><code> for C code, <div class="keep"><b>Remember</b>…</div> for the must-know summary and <div class="warn">…</div> for the classic mistake. Use the course's notation. No fluff, no intros like "In this step".
Also write 6 recall prompts (open-ended, answerable from memory in 1-3 sentences, exam-relevant) with model answers.
Reply ONLY with JSON: {"sub":"one-line subtitle","steps":["<h3>…",…],"recall":[["question","answer"],…]}`;
    try{const r=await ask(prompt);units.push({id:'p-'+k,topic:k,title,sub:r.sub||'',pdfs:u.pdfs,tools:u.tools||[],steps:r.steps,oe:r.recall});console.log(c,k,'ok',r.steps.length)}
    catch(e){console.log(c,k,'FAIL',e.message);units.push({id:'p-'+k,topic:k,title,sub:'',pdfs:u.pdfs,tools:u.tools||[],steps:[],oe:[]})}
  }}));
  units.sort((a,b)=>sp.order.indexOf(a.topic)-sp.order.indexOf(b.topic));
  fs.writeFileSync('pre'+c+'.js','/* Pre-midterm units: lecture PDFs, notes and recall, generated from the lectures + midterm question bank. */\nwindow.PRE_UNITS='+JSON.stringify(units)+';\nwindow.PRE_MIDTERMS='+JSON.stringify(midterms(c))+';\n');
}
