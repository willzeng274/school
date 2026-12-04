window.POST={course:'ECE 208',key:'ece208-post',scope:'Ch05 · symbolic model checking with SAT (annotated slides, prob06, asn06)',units:[
{id:'reach',title:'Reachability',sub:'Which states can the machine actually get to?',
steps:[
h`<h3>The question model checking asks</h3>
<p>An FSM starts in its <b>initial</b> state(s). A state is <b>reachable</b> if some sequence of transitions gets there from an initial state.</p>
<div class="rule">A design is <b>correct</b> iff every <b>reachable</b> state is good. A bad state that nothing can reach does not matter.</div>`+
graph({w:470,h:210,nodes:{S0:[70,110,'S0','init'],S1:[200,55],S2:[200,165],S3:[340,55],B:[340,165,'B','bad','unreachable']},
edges:[['S0','S1'],['S1','S2'],['S2','S0'],['S1','S3'],['S3','S3'],['B','S2']]})+
h`<p>Reachable = {S0, S1, S2, S3}. B is bad but has no incoming edge, so this design is still correct.</p>`,
h`<h3>The loop</h3>`+code(`
reachable = init
prv = {}
while reachable != prv:
    next = succ(reachable)     # every state one step away
    prv = reachable
    reachable = reachable ∪ next
`)+h`<p>Each pass adds every state one more step away. It stops when a pass adds nothing (a <b>fixpoint</b>). It always stops: there are finitely many states and the set only grows.</p>
<p>Trace on the graph above:</p>`+tbl([['pass','next','reachable'],['0','',' {S0}'],['1','{S1}','{S0,S1}'],['2','{S1,S2,S3}','{S0,S1,S2,S3}'],['3','same states','unchanged → stop']]),
h`<h3>Why bother with symbols?</h3>
<p>Slides' parity checker: state bits s0 s1 s2 pr, input i, with s0'=s1, s1'=s2, s2'=i and pr' flipping when s0≠i. That is 16 states and only 8 are reachable from 0000.</p>
<p>Real hardware has hundreds of state bits, so you can't list states. Ch05 does the same loop but stores <b>sets of states as Boolean expressions</b> and asks a SAT solver every question.</p>
<div class="warn">Primed variables (a', b') always mean <b>next-state</b> values.</div>`],
qs:[
{q:h`Edges A→B, B→C, C→B, D→A. Initial state A. Reachable set?`,o:['{A,B,C}','{A,B,C,D}','{A,B}','{B,C}'],a:0,w:h`D only has an outgoing edge into A. Nothing enters D, so it is never reached.`},
{q:h`Chain A→B→C→D, init A. How many loop passes actually <b>add</b> a state?`,o:['3','4','1','2'],a:0,w:h`Pass 1 adds B, pass 2 adds C, pass 3 adds D. One more pass adds nothing and the loop ends.`},
{q:h`A bad state exists in the FSM but is unreachable. Is the design correct?`,o:['Yes','No','Only if it has no outgoing edges','Only if it is deterministic'],a:0,w:h`Correctness only looks at reachable states.`},
{q:h`Why is the reachability loop guaranteed to terminate?`,o:['Finite states and reachable only grows','The SAT solver times out','Every FSM has a cycle','prv shrinks each pass'],a:0,w:h`A growing subset of a finite set must stop growing.`},
{q:h`What does <b>a'</b> mean?`,o:['Value of a in the next state','Negation of a','Derivative of a','a in the initial state'],a:0,w:h`Primes mark next-state variables.`},
{q:h`The loop stops when…`,o:['A pass adds no new states','A bad state is found','next is empty','reachable has every state'],a:0,w:h`Fixpoint: reachable = prv. (next may be non-empty, it just contains old states.)`},
{q:h`Edges S0→S1, S2→S0, S1→S1. Init S0. Is S2 reachable?`,o:['No','Yes','Only after 2 steps','Depends on the SAT solver'],a:0,w:h`S2 has an outgoing edge but nothing leads into it.`},
{q:h`Parity FSM from the slides: how many of its 16 states are reachable?`,o:['8','16','4','2'],a:0,w:h`Starting from 0000, only states where pr matches the parity of the stored bits appear: 8 of 16.`}
]},
{id:'rel',title:'Next-state relation',sub:'One Boolean expression for every edge',
steps:[
h`<h3>Edges as a formula</h3>
<p>The transition relation <b>step(a,b,a',b')</b> is true exactly when there is an edge from state ab to state a'b'.</p>
<div class="rule">One cube per edge: current-state literals ∧ next-state literals. Then OR the cubes together.</div>`+
graph({w:420,h:150,nodes:{s00:[70,75,'00','init'],s01:[220,75,'01'],s10:[360,75,'10']},edges:[['s00','s01'],['s10','s01','','',0],['s01','s10','','',-40]]})+
h`<div class="expr">00→01: ¬a ¬b ¬a' b'<br>10→01: a ¬b ¬a' b'<br>01→10: ¬a b a' ¬b'</div>`,
h`<h3>Merge cubes that differ in one bit</h3>
<p>The first two cubes are identical except for a / ¬a, so they merge:</p>
<div class="expr">(¬a¬b¬a'b') ∨ (a¬b¬a'b') = ¬b ¬a' b'</div>
<p>Final: <b>(¬b ¬a' b') ∨ (¬a b a' ¬b')</b>. Read the first cube as “from any state with b=0, go to 01”.</p>
<p>Counting check: a cube that leaves k of the 2n variables free stands for 2<sup>k</sup> edges.</p>`,
h`<h3>Two more facts</h3>
<ul><li><b>Nondeterminism</b> is fine: a state with two outgoing edges just has two cubes. That's why step is a <b>relation</b>, not a function.</li>
<li><b>Deterministic</b> update equations turn into ⇔: a'=¬a, b'=a becomes <span class="mono">(a'⇔¬a) ∧ (b'⇔a)</span>.</li>
<li>A state with no outgoing edge has no satisfying assignment of step with that current state.</li></ul>
<p>Slides Ex 5.11: <span class="mono">(¬b a'¬b'c') ∨ (b a'b'c') ∨ (a¬bc a'b'c')</span>.</p>`],
qs:[
{q:h`Cube for the edge 01 → 11 (vars a,b)?`,o:["¬a b a' b'","a b ¬a' b'","¬a b ∨ a' b'","b a'"],a:0,w:h`Current 01 is ¬a b, next 11 is a' b'. AND them.`},
{q:h`Merge: (¬a b a' b') ∨ (a b a' b') =`,o:["b a' b'","a' b'","¬a b","a b a' b'"],a:0,w:h`They differ only in a/¬a, so a drops out.`},
{q:h`How many edges does the cube <span class="mono">¬b a'</span> describe (vars a,b,a',b')?`,o:['4','2','1','8'],a:0,w:h`Free variables: a and b'. 2² = 4 edges: from 00 and 10 to 10 and 11.`},
{q:h`Relation for the deterministic update a' = ¬a, b' = a?`,o:["(a'⇔¬a) ∧ (b'⇔a)","(a'∨¬a) ∧ (b'∨a)","a' ∧ ¬a ∧ b' ∧ a","(a'⇒¬a) ∨ (b'⇒a)"],a:0,w:h`Each equation x' = f becomes x' ⇔ f, and all must hold at once.`},
{q:h`A state has two outgoing edges. The machine is…`,o:['Nondeterministic, fine for a relation','Invalid','Deterministic','Unreachable'],a:0,w:h`A relation can pair one current state with several next states.`},
{q:h`An FSM has 5 edges and no cubes merge. How many cubes in step?`,o:['5','10','1','32'],a:0,w:h`One cube per edge.`},
{q:h`In <span class="mono">(¬b ¬a' b')</span>, which states lead to 01?`,o:['00 and 10','Only 00','Only 10','All four'],a:0,w:h`Current part is just ¬b, so a is free: 00 and 10.`},
{q:h`step(a,b,a',b') with current state 11 is unsatisfiable. Meaning?`,o:['11 has no outgoing edge','11 is unreachable','11 loops to itself','11 is initial'],a:0,w:h`No next state satisfies the relation from 11: a deadlock state. Says nothing about whether 11 is reachable.`}
]},
{id:'sets',title:'Sets as expressions',sub:'∈ ⊆ ∩ ∪ become SAT questions',
steps:[
h`<h3>The dictionary</h3>
<p>An <b>environment</b> (one assignment of all variables) is a state. An <b>expression</b> stands for the set of environments that satisfy it.</p>`+
tbl([['Sets','Logic'],['element','environment'],['set X','expression X'],['x ∈ X','x ⊢ X (x satisfies X)'],['X ⊆ Y','X ⇒ Y is valid'],['X ∩ Y','X ∧ Y'],['X ∪ Y','X ∨ Y'],['complement','¬X'],['∅ / everything','F / T']]),
h`<h3>Turning ⊆ into one SAT call</h3>
<div class="rule">X ⊆ Y  ⟺  X ⇒ Y valid  ⟺  <b>X ∧ ¬Y is UNSAT</b></div>
<p>If the solver finds a model of X ∧ ¬Y, that model is your counterexample: in X, not in Y.</p>
<p>Handy rewrite: (p∨q)⇒r ≡ (p⇒r)∧(q⇒r). So X∪Y ⊆ Z means both X⊆Z and Y⊆Z.</p>`,
h`<h3>Asn06 Q2 worked</h3>
<p>Is b∧c ⊆ (a∧b) ∪ (a∧c)?</p>
<div class="expr">(b∧c) ∧ ¬((a∧b)∨(a∧c))</div>
<p>Try a=0, b=1, c=1: left side is true, the union is false. SAT, so <b>not a subset</b>. Counterexample a=0, b=1, c=1.</p>
<p>Another: X = b∧d, Z = c∧¬d. Is X ⊆ Z? X∧¬Z = b∧d∧(¬c∨d) = b∧d, which is SAT (b=1, d=1). Not a subset: anything in X has d=1, and Z needs d=0.</p>`],
qs:[
{q:h`X = a∧b, Y = a. Is X ⊆ Y?`,o:['Yes','No','Only if b','Can’t tell'],a:0,w:h`a∧b ⇒ a is valid.`},
{q:h`Over variables a,b,c, how many elements in the set a∨b?`,o:['6','3','4','8'],a:0,w:h`a∨b holds in 3 of 4 (a,b) combos, times 2 for c.`},
{q:h`One SAT call that decides X ⊆ Y:`,o:['X ∧ ¬Y is UNSAT','X ∧ Y is SAT','X ∨ Y is valid','¬X ∧ Y is UNSAT'],a:0,w:h`A model of X∧¬Y would be in X but not in Y.`},
{q:h`Is b∧c ⊆ (a∧b)∪(a∧c)?`,o:['No: a=0,b=1,c=1','Yes','No: a=1,b=1,c=1','No: a=0,b=0,c=0'],a:0,w:h`With a=0 the union is empty, but b∧c is still true.`},
{q:h`X ∪ Y ⊆ Z is equivalent to…`,o:['(X⇒Z) ∧ (Y⇒Z)','(X⇒Z) ∨ (Y⇒Z)','X∧Y⇒Z','Z⇒X∨Y'],a:0,w:h`(p∨q)⇒r ≡ (p⇒r)∧(q⇒r).`},
{q:h`Set difference X \ Y as an expression?`,o:['X ∧ ¬Y','X ∨ ¬Y','¬X ∧ Y','X ⊕ Y'],a:0,w:h`In X and not in Y.`},
{q:h`How do you check that two sets X and Y are equal?`,o:['X ⇔ Y valid (X⊕Y UNSAT)','X ∧ Y SAT','X ∨ Y valid','X ⇒ Y SAT'],a:0,w:h`Equal sets = same satisfying environments.`},
{q:h`Complement of the set ¬a ∨ b?`,o:['a ∧ ¬b','a ∨ ¬b','¬a ∧ b','a ∧ b'],a:0,w:h`De Morgan.`},
{q:h`Set X is empty iff…`,o:['X is UNSAT','X is valid','¬X is UNSAT','X has a model'],a:0,w:h`No environment satisfies X.`}
]},
{id:'quant',title:'Quantification',sub:'∃ and ∀ to forget a variable',
steps:[
h`<h3>Definitions</h3>
<div class="rule">∃v. e = e[T/v] ∨ e[F/v]<br>∀v. e = e[T/v] ∧ e[F/v]</div>
<p>∃v: “some value of v works”. ∀v: “every value of v works”. The result no longer mentions v.</p>
<p>Example: ∃a.(a∧b)∨(¬a∧c). Plug a=T: b. Plug a=F: c. OR them: <b>b∨c</b>. With ∀ you'd AND them: <b>b∧c</b>.</p>
<p>Set picture: ∃ is a <b>projection</b>. It squashes the set onto the remaining variables.</p>`,
h`<h3>Shortcuts (fast on exams)</h3>`+tbl([['Form','∃v','∀v'],['DNF','drop v and ¬v from every cube','dual of resolution'],['CNF','resolve all clause pairs on v, keep clauses without v','drop v and ¬v from every clause']])+
h`<div class="expr">∃a.(a∨b)∧(¬a∨c)∧d = (b∨c)∧d<br>∀a.(a∨b)∧(¬a∨c) = b∧c<br>∀a.(ab)∨(¬ac)∨d = (b∧c)∨d</div>
<div class="warn">Trap: ∀ on a DNF is <b>not</b> “drop the literal”. ∀b.(a∧b) is <b>F</b> (b=F kills it), not a. When unsure, plug in T and F.</div>`,
h`<h3>Order</h3>
<p>Same kind of quantifier: order doesn't matter (∃a∃b = ∃b∃a). Mixed kinds: order matters.</p>
<div class="expr">∃a.∀b.(a⇔b) = F   (no single a matches both b)<br>∀b.∃a.(a⇔b) = T   (pick a = b)</div>
<p>Prob06 Q2: ∀c.∃e.(a c e)∨(b¬c¬e)∨d. Inside first: ∃e drops e from the DNF → (ac)∨(b¬c)∨d. Then ∀c: c=T gives a∨d, c=F gives b∨d. Answer <b>(a∧b)∨d</b>.</p>`],
qs:[
{q:h`∃a. (a∧b) ∨ (¬a∧c) =`,o:['b ∨ c','b ∧ c','a','F'],a:0,w:h`a=T gives b, a=F gives c, OR them.`},
{q:h`∀a. (a∧b) ∨ (¬a∧c) =`,o:['b ∧ c','b ∨ c','T','¬b ∧ ¬c'],a:0,w:h`a=T gives b, a=F gives c, AND them.`},
{q:h`∃a. (a∨b) ∧ (¬a∨c) ∧ d =`,o:['(b∨c) ∧ d','b ∧ c ∧ d','d','(b∧c) ∨ d'],a:0,w:h`∃ on CNF: resolve on a to get (b∨c), keep d.`},
{q:h`∀a. (a∨b) ∧ (¬a∨c) =`,o:['b ∧ c','b ∨ c','c','F'],a:0,w:h`∀ on CNF: drop a from each clause.`},
{q:h`∀b. (a∧b) =`,o:['F','a','T','¬a'],a:0,w:h`b=F makes it F, and ∀ ANDs that in.`},
{q:h`∃a.∀b.(a⇔b) =`,o:['F','T','a','b'],a:0,w:h`For fixed a, b ranges over both values, and one of them disagrees.`},
{q:h`∀b.∃a.(a⇔b) =`,o:['T','F','a⇔b','b'],a:0,w:h`For each b just choose a=b.`},
{q:h`∀c.∃e.(a c e) ∨ (b ¬c ¬e) ∨ d =`,o:['(a∧b) ∨ d','(a∨b) ∨ d','d','a∧b∧d'],a:0,w:h`∃e drops e: (ac)∨(b¬c)∨d. ∀c: (a∨d)∧(b∨d) = (a∧b)∨d.`},
{q:h`∀a,b. (a b ¬c) ∨ (¬a b c) =`,o:['F','¬c','b','c'],a:0,w:h`Take b=F: both cubes die. ∀ makes the whole thing F.`},
{q:h`∃b. (a ∧ b ∧ ¬c) =`,o:['a ∧ ¬c','F','a ∨ ¬c','T'],a:0,w:h`∃ on a cube: just drop b.`},
{q:h`Swapping ∃x∃y to ∃y∃x…`,o:['Never changes the result','Can change the result','Flips to ∀','Only works on CNF'],a:0,w:h`Same-kind quantifiers commute. Only ∃/∀ mixes are order-sensitive.`}
]},
{id:'symb',title:'Symbolic reachability',sub:'The loop, with formulas instead of sets',
steps:[
h`<h3>One step forward, symbolically</h3>
<div class="rule">next = ( ∃a,b,c. reachable ∧ step )[a/a', b/b', c/c']</div>
<ol><li><b>reachable ∧ step</b>: edges whose start state is reachable.</li>
<li><b>∃ current vars</b>: forget where the edge started. Only a', b', c' remain.</li>
<li><b>Rename</b> primed back to unprimed so next uses the same vars as reachable.</li></ol>`+code(`
reachable = init;  prv = F
while not (reachable ⇔ prv):       # SAT check on reachable ⊕ prv
    next = (∃ cur. reachable ∧ step)[cur/cur']
    prv = reachable
    reachable = reachable ∨ next
`),
h`<h3>Tiny worked example (2 bits)</h3>
<p>step = (¬a¬b a'¬b') ∨ (a¬b ¬a'b'), init = ¬a¬b.</p>`+
tbl([['pass','reachable ∧ step → ∃ → rename','reachable'],['0','','¬a¬b'],['1','¬a¬b a\'¬b\' → a\'¬b\' → a¬b','¬b'],['2','both cubes → (a\'¬b\')∨(¬a\'b\') → (a¬b)∨(¬ab)','¬a ∨ ¬b'],['3','01 has no edge, nothing new','fixpoint']])+
h`<p>Reachable states: 00, 10, 01.</p>`,
h`<h3>Slides Ex 5.21</h3>
<p>init ¬a¬b¬c with the Ex 5.11 relation.</p>
<div class="expr">pass 1: next = a¬bc → reachable = (a¬bc)∨(¬a¬b¬c)<br>pass 2: next = (a¬bc)∨(abc) → reachable = (a∧c)∨(¬a¬b¬c)<br>pass 3: nothing new → stop</div>
<p>Reachable: 000, 101, 111. Every check (fixpoint, ⊆ invariant) is one SAT call.</p>`],
qs:[
{q:h`Why ∃ the current-state variables?`,o:['To forget where the edge started','To negate the relation','To pick one successor','To rename primes'],a:0,w:h`We only want the destination states.`},
{q:h`Why rename a' → a afterwards?`,o:['So next uses the same vars as reachable','To make it CNF','To remove nondeterminism','To speed up SAT'],a:0,w:h`You can't OR sets written over different variables.`},
{q:h`step = (¬a¬b a'¬b') ∨ (a¬b ¬a'b'), reachable = ¬a¬b. next =`,o:['a ∧ ¬b','¬a ∧ b','¬b','a ∧ b'],a:0,w:h`Only the first cube matches. ∃a,b leaves a'¬b'; rename gives a¬b.`},
{q:h`Same step, reachable = ¬b. Reachable after this pass?`,o:['¬a ∨ ¬b','¬b','T','a ∨ b'],a:0,w:h`next = (a¬b)∨(¬ab). OR with ¬b gives ¬a∨¬b.`},
{q:h`Initial value of prv in the symbolic loop?`,o:['F','T','init','step'],a:0,w:h`The empty set.`},
{q:h`How does the loop test reachable = prv?`,o:['reachable ⊕ prv is UNSAT','reachable ∧ prv is SAT','reachable is valid','prv is UNSAT'],a:0,w:h`Equivalent iff their XOR has no model.`},
{q:h`Ex 5.21 final reachable expression:`,o:['(a∧c) ∨ (¬a¬b¬c)','a ∧ b ∧ c','¬b','(a∧¬b∧c) ∨ (a∧b∧c)'],a:0,w:h`States 000, 101, 111.`},
{q:h`After computing reachable, how do you check invariant P holds?`,o:['reachable ∧ ¬P is UNSAT','reachable ∧ P is SAT','P ⇒ reachable valid','reachable ∨ P valid'],a:0,w:h`reachable ⊆ P.`}
]},
{id:'front',title:'Frontier + counterexamples',sub:'Only expand new states; find the bad path',
steps:[
h`<h3>Frontier version</h3>
<p>The plain loop recomputes successors of old states every pass. Only <b>new</b> states can produce new successors.</p>`+code(`
reachable = frontier = init
while frontier is SAT:                     # not empty
    if frontier ∧ ¬inv is SAT: return FAIL
    next = (∃ cur. frontier ∧ step)[cur/cur']
    frontier = next ∧ ¬reachable           # brand-new states only
    reachable = reachable ∨ frontier
return PASS
`)+h`<p>The frontiers are BFS layers: frontier k = states whose shortest path from init has length k.</p>`,
h`<h3>Rings picture</h3>`+graph({w:500,h:150,r:26,nodes:{F0:[60,75,'F0','init ok','000'],F1:[180,75,'F1','ok','001'],F2:[310,75,'F2','hl','011, 101'],F3:[440,75,'F3','','111']},edges:[['F0','F1'],['F1','F2'],['F2','F3']]})+
h`<p>Slides Ex 5.22 frontiers: ¬a¬b¬c → ¬a¬bc → (¬abc)∨(a¬bc) → abc → F (stop).</p>`,
h`<h3>Getting the actual bad path</h3>
<p>The frontier sets tell you a bad state is reachable at depth k, not <i>how</i>. To get a trace, make k+1 copies of the variables (time-indexed: a<sub>0</sub>…a<sub>k</sub>) and ask SAT:</p>
<div class="expr">init(v₀) ∧ step(v₀,v₁) ∧ step(v₁,v₂) ∧ … ∧ step(v_{k−1},v_k) ∧ ¬inv(v_k)</div>
<p>One copy of step per edge of the path. The model is the counterexample trace. Because frontiers are BFS layers, it's a <b>shortest</b> one.</p>`],
qs:[
{q:h`frontier is updated as…`,o:['next ∧ ¬reachable','next ∨ reachable','reachable ∧ ¬next','next'],a:0,w:h`Only states we haven't seen before.`},
{q:h`Frontier loop stops when…`,o:['frontier is UNSAT (empty)','frontier = reachable','next is valid','reachable is valid'],a:0,w:h`No new states means fixpoint.`},
{q:h`Main benefit of the frontier version?`,o:['Successors are computed only from new states','It finds more states','It removes ∃','It avoids SAT'],a:0,w:h`Old states' successors are already in reachable.`},
{q:h`Invariant check each pass:`,o:['frontier ∧ ¬inv SAT ⇒ FAIL','frontier ∧ inv SAT ⇒ FAIL','frontier ⇒ ¬inv','reachable ∨ inv'],a:0,w:h`A new state outside the invariant is a violation.`},
{q:h`Bad state first appears in frontier 3 (init is frontier 0). Copies of step in the counterexample formula?`,o:['3','4','2','1'],a:0,w:h`Path v₀→v₁→v₂→v₃ has 3 edges.`},
{q:h`3 state bits, bad state at depth 3. How many Boolean variables in the unrolled formula?`,o:['12','9','6','24'],a:0,w:h`4 time steps × 3 bits.`},
{q:h`The counterexample found this way is…`,o:['A shortest path to a bad state','The longest path','Any random path','Always a cycle'],a:0,w:h`Frontiers are BFS layers.`},
{q:h`Can two different frontiers share a state?`,o:['No, they are disjoint','Yes, always','Only with nondeterminism','Only the first two'],a:0,w:h`frontier = next ∧ ¬reachable excludes everything already seen.`}
]}
]};
