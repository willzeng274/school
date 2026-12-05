// Pre-midterm units: one per pre-midterm MCQ topic. pdfs: [label, path under the course folder, from, to]. tools: links to the old interactive pages.
const L3='Lecture Notes/long_sol/';
const l3=(n,f,lab)=>[lab||'L'+String(n).padStart(2,'0'),L3+f];
const S224='ECE224 - Complete Lecture Slides - Fall 2026.pdf';
const C1=['Chapter 1','Lecture Notes/Chapter 1.pdf'],C2=['Chapter 2','Lecture Notes/Chapter 2.pdf'],ASH=['Ashley’s notes','Ashley - ECE207 Class Notes.pdf'];
const CH='Current Course/slides/',c2=['Ch2',CH+'ch02-prelim/ch02-prelim-anno.pdf'],c3=['Ch3',CH+'ch03-sat/ch03-sat-anno.pdf'];
const LL='ece252/lectures/compiled/',l2=(n,f)=>['L'+String(n).padStart(2,'0'),LL+f];
export const SPEC={
'203':{units:{
  ax:{pdfs:[l3(2,'02_axioms_of_prob1.pdf'),l3(3,'03_axioms_of_prob2.pdf')],tools:[['Formula sheet','/ece203/sheet']]},
  cnt:{pdfs:[l3(4,'04_axioms_of_prob3.pdf')],tools:[['Watch solved problems','/ece203/watch']]},
  cond:{pdfs:[l3(5,'05_cond_prob1.pdf')]},
  bayes:{pdfs:[l3(6,'06_cond_prob2.pdf')],tools:[['Watch solved problems','/ece203/watch']]},
  ind:{pdfs:[l3(7,'07_cond_prob3.pdf')]},
  rv:{pdfs:[l3(8,'08_rand_vars1.pdf'),l3(9,'09_rand_vars2.pdf'),l3(10,'10_rand_vars3.pdf'),l3(11,'11_rand_vars4.pdf')]},
  dist:{pdfs:[l3(12,'12_rand_vars5.pdf'),l3(13,'13_rand_vars6.pdf'),l3(14,'14_rand_vars7.pdf')],tools:[['Formula sheet','/ece203/sheet']]},
  cont:{pdfs:[l3(15,'15_cont_rand_vars1.pdf'),l3(16,'16_cont_rand_vars2.pdf'),l3(17,'17_cont_rand_vars3.pdf'),l3(18,'18_cont_rand_vars4.pdf'),['Φ table','Lecture Notes/letter_sol/phi_table.pdf']]},
},order:['ax','cnt','cond','bayes','ind','rv','dist','cont']},
'207':{units:Object.fromEntries([['per',C1],['ep',C1],['eo',C1],['tf',C1],['sig',C1],['sys',C1],['lti',C1],['circ',C1],['zir',C2],['stab',C2],['imp',C2],['conv',C2]].map(([k,c])=>[k,{pdfs:[c,ASH],tools:k==='sig'||k==='imp'?[['Impulse visuals','/ece207/impulse'],['Watch solved problems','/ece207/watch']]:k==='circ'?[['Circuit practice','/ece207/practice']]:[['Watch solved problems','/ece207/watch']]}])),
  order:['per','ep','eo','tf','sig','sys','lti','circ','zir','stab','imp','conv']},
'208':{units:{
  basics:{pdfs:[c2],tools:[['Interactive lesson','/ece208/learn#vocab/0']]},
  lattice:{pdfs:[c2],tools:[['Interactive lesson','/ece208/learn#lattice/0']]},
  kmap:{pdfs:[c3],tools:[['Interactive lesson','/ece208/learn#kmap/0']]},
  cnf:{pdfs:[c3],tools:[['Interactive lesson','/ece208/learn#cnfspec/0'],['Speed drill','/ece208/drill']]},
  tseitin:{pdfs:[c3],tools:[['Interactive lesson','/ece208/learn#tseitin/0'],['Speed drill','/ece208/drill']]},
  dpll:{pdfs:[c3],tools:[['Interactive lesson','/ece208/learn#dpll/0']]},
  ce:{pdfs:[c3],tools:[['Interactive lesson','/ece208/learn#ce/0']]},
  satapp:{pdfs:[c3]},
  fsm:{pdfs:[['Ch4a',CH+'ch04-fsm/ch04a-fsm-anno.pdf'],['Ch4b',CH+'ch04-fsm/ch04b-fsm-anno.pdf'],['Ch4c',CH+'ch04-fsm/ch04c-fsm-anno.pdf']],tools:[['Mealy machines','/ece208/learn#mealy/0'],['Mealy → Kripke','/ece208/learn#kripke/0']]},
},order:['basics','lattice','kmap','cnf','tseitin','dpll','ce','satapp','fsm']},
'224':{units:{
  emb:{pdfs:[['Slides',S224,48,77]]},
  sw:{pdfs:[['Slides',S224,78,84]]},
  sync:{pdfs:[['Slides',S224,86,96]],tools:[['Midterm memo','/ece224/memo']]},
  isr:{pdfs:[['Slides',S224,97,104]]},
  model:{pdfs:[['Slides',S224,105,129]],tools:[['Midterm memo','/ece224/memo']]},
  cpu:{pdfs:[['Slides',S224,130,139]]},
  sig:{pdfs:[['Signals',S224,140,148],['Metastability & skew',S224,212,217]]},
  drv:{pdfs:[['Slides',S224,166,196]],tools:[['Midterm memo','/ece224/memo']]},
  addr:{pdfs:[['Slides',S224,197,200]]},
  bus:{pdfs:[['Slides',S224,201,217]],tools:[['Midterm memo','/ece224/memo']]},
  par:{pdfs:[['Slides',S224,218,254]],tools:[['Midterm memo','/ece224/memo']]},
  ecc:{pdfs:[['Slides',S224,255,303]],tools:[['Midterm memo','/ece224/memo']]},
},order:['emb','sw','sync','isr','model','cpu','sig','drv','addr','bus','par','ecc']},
'252':{units:{
  os:{pdfs:[l2(1,'L01-Introduction_and_Our_C_Toolkit.pdf'),l2(2,'L02-Interrupts_System_Calls.pdf')]},
  file:{pdfs:[l2(3,'L03-The_File_System.pdf')],tools:[['Copy sheet','/ece252/copy']]},
  proc:{pdfs:[l2(4,'L04-Processes.pdf')]},
  fork:{pdfs:[l2(5,'L05-Processes_in_UNIX.pdf')],tools:[['Copy sheet','/ece252/copy']]},
  sig:{pdfs:[l2(6,'L06-Inter-Process_Communication.pdf')]},
  mq:{pdfs:[l2(6,'L06-Inter-Process_Communication.pdf')],tools:[['Copy sheet','/ece252/copy']]},
  sock:{pdfs:[l2(7,'L07-Sockets.pdf'),l2(8,'L08-Network_Communication.pdf')],tools:[['Copy sheet','/ece252/copy']]},
  pipe:{pdfs:[l2(9,'L09-Pipes_and_Shared_Memory.pdf')],tools:[['Copy sheet','/ece252/copy']]},
  thr:{pdfs:[l2(10,'L10-Threads.pdf'),l2(11,'L11-Threads_and_Concurrency.pdf')],tools:[['Copy sheet','/ece252/copy']]},
  sync:{pdfs:[l2(12,'L12-Concurrency_Synchronization_and_Atomicity.pdf')]},
  sem:{pdfs:[l2(13,'L13-Semaphores.pdf')],tools:[['Copy sheet','/ece252/copy']]},
  trace:{pdfs:[l2(5,'L05-Processes_in_UNIX.pdf'),l2(11,'L11-Threads_and_Concurrency.pdf')]},
},order:['os','file','proc','fork','sig','mq','sock','pipe','thr','sync','sem','trace']},
};
