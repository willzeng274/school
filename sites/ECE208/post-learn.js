(function(){
var L={
reach:[
h`<h3>The one question this chapter answers</h3><p class="big">You built a machine (an FSM). Can it <b>ever</b> get into a bad state?</p><p>Think of the states as rooms and the edges as one-way doors. You start in the initial room. A room is <b>reachable</b> if you can walk there through doors. A bad room only matters if you can walk into it.</p>`+
graph({w:470,h:210,nodes:{S0:[70,110,'S0','init'],S1:[200,55],S2:[200,165],S3:[340,55],B:[340,165,'B','bad','no door in']},edges:[['S0','S1'],['S1','S2'],['S2','S0'],['S1','S3'],['S3','S3'],['B','S2']]})+
h`<div class="rule">Design is <b>correct</b> ⟺ every reachable state satisfies the invariant ("good").</div><p>B is bad, but its only door points <b>out</b>. Nothing gets in, so this design is correct.</p>`,
h`<h3>Words you'll see</h3>`+tbl([['word','plain meaning'],['state','one setting of all the state bits (e.g. a=1,b=0 → "10")'],['init','the set of start states'],['invariant (inv)','the property that should always hold, i.e. the "good" states'],['succ(X)','every state one door away from some state in X'],['fixpoint','a pass of the loop that adds nothing new, so stop'],["a' (primed)",'the value of a in the <b>next</b> state']])+h`<p>Two bits a,b give 4 states: 00, 01, 10, 11. n bits give \(2^n\) states. That doubling is why we'll need formulas instead of lists.</p>`,
h`<h3>The loop: flood fill</h3><p>Like pouring water into the start room and letting it spread one door per tick.</p>`+code(`
reachable = init
prv = {}
while reachable != prv:
    next = succ(reachable)
    prv = reachable
    reachable = reachable ∪ next
`)+walk(h`Trace it on the picture above`,[h`Pass 0: reachable = {S0}.`,h`Pass 1: succ({S0}) = {S1}. Reachable = {S0,S1}.`,h`Pass 2: succ = {S1,S2,S3}. Reachable = {S0,S1,S2,S3}.`,h`Pass 3: succ = {S0,S1,S2,S3}, all old. Nothing new, so it's a fixpoint. Stop.`,h`B never got in. Check inv on those 4 states only.`]),
h`<h3>Why it must stop</h3><p>Each pass, the reachable set either grows or stays the same. A finite set of \(2^n\) states can only grow so many times, so at most \(2^n\) passes.</p><p>The number of passes that <b>add</b> something equals the longest shortest-path distance from init.</p>`+check(h`Chain A→B→C→D, init A. Passes that add a state?`,['3','4','2','1'],0,h`B, then C, then D. The 4th pass adds nothing and the loop stops.`)+check(h`Edges A→B, B→A, C→A. Init A. Reachable?`,['{A,B}','{A,B,C}','{A}','{B}'],0,h`C only has a door out. Nothing enters C.`),
key(h`<ul><li>Correct ⟺ every <b>reachable</b> state is good. Unreachable bad states don't matter.</li><li>Loop: reachable ∪= succ(reachable) until nothing changes.</li><li>Primed = next state.</li><li>Ch05 does exactly this loop, but with Boolean formulas instead of lists.</li></ul>`)],

rel:[
h`<h3>Goal: write all the doors as one formula</h3><p class="big">With 100 state bits you can't draw the graph. So encode the edges as a Boolean formula over current bits (a, b) and next bits (a', b').</p><div class="rule">step(a,b,a',b') is TRUE ⟺ there's an edge from state ab to state a'b'.</div><p>So each satisfying assignment of step is one edge.</p>`,
h`<h3>Recipe: one cube per edge</h3><p>A <b>cube</b> is an AND of literals. For an edge, write the current state with plain letters and the next state with primed letters, and AND them all.</p>`+
graph({w:420,h:150,nodes:{s00:[70,75,'00','init'],s01:[220,75,'01'],s10:[360,75,'10']},edges:[['s00','s01'],['s10','s01','','',0],['s01','s10','','',-40]]})+
walk(h`Build step for this picture`,[h`Edge 00→01: current a=0,b=0 → ¬a ¬b. Next a'=0,b'=1 → ¬a' b'. Cube: <span class="mono">¬a ¬b ¬a' b'</span>.`,h`Edge 10→01: <span class="mono">a ¬b ¬a' b'</span>.`,h`Edge 01→10: <span class="mono">¬a b a' ¬b'</span>.`,h`step = OR of the three cubes.`,h`Simplify: the first two differ only in a vs ¬a, so a drops out → <span class="mono">¬b ¬a' b'</span>. Final: <span class="mono">(¬b ¬a' b') ∨ (¬a b a' ¬b')</span>.`]),
h`<h3>Reading a cube back as edges</h3><p>Variables missing from a cube are free and can be anything. Each free variable doubles the count.</p><div class="expr">¬b ¬a' b' → a is free → from 00 and from 10, go to 01 → 2 edges</div><p>A cube with k free variables (out of the 2n) stands for \(2^k\) edges.</p>`+check(h`How many edges does <span class="mono">¬b a'</span> stand for? (vars a,b,a',b')`,['4','2','1','8'],0,h`a and b' are free: 2² = 4. From 00 or 10, to 10 or 11.`),
h`<h3>Update equations → ⇔</h3><p>Hardware is usually given as equations like a' = ¬a, b' = a. Each equation x' = f becomes <b>x' ⇔ f</b>, and you AND them together:</p><div class="expr">step = (a' ⇔ ¬a) ∧ (b' ⇔ a)</div><p>Inputs (like i) appear only unprimed and are just free, meaning "for some input value".</p><ul><li><b>Relation, not function</b>: one state can have two outgoing edges (nondeterminism). That's just two cubes.</li><li>A state with no outgoing edges: step is UNSAT once you fix that current state.</li></ul>`+check(h`Cube for edge 01 → 11?`,["¬a b a' b'","a b ¬a' b'","b a'","¬a b ∨ a' b'"],0,h`Current 01 = ¬a b, next 11 = a' b'. AND them.`),
key(h`<ul><li>step = OR over edges of (current literals ∧ primed literals).</li><li>Merge cubes that differ in one variable.</li><li>k free vars in a cube = 2<sup>k</sup> edges.</li><li>Equation x' = f → (x' ⇔ f), AND them all.</li></ul>`)],

sets:[
h`<h3>The trick: a formula IS a set</h3><p class="big">A formula over a,b,c describes the set of states (environments) that make it true.</p>`+tbl([['formula (vars a,b)','set of states'],['a','{10, 11}'],['¬a ∧ b','{01}'],['a ∨ b','{01, 10, 11}'],['T','all 4'],['F','∅ (empty)']])+h`<p>So instead of storing a list of a million states, store one short formula.</p>`,
h`<h3>The dictionary</h3>`+tbl([['set idea','formula version'],['x ∈ X','x satisfies X'],['X ∩ Y','X ∧ Y'],['X ∪ Y','X ∨ Y'],['complement','¬X'],['X \\ Y','X ∧ ¬Y'],['X empty','X is UNSAT'],['X ⊆ Y','X ⇒ Y is valid'],['X = Y','X ⇔ Y is valid']])+h`<p>Counting: a formula over n variables that holds in m rows of its own truth table, plus k extra variables it doesn't mention, has \(m\cdot2^k\) elements. Example: a∨b over {a,b,c} has 3·2 = 6.</p>`,
h`<h3>Every question becomes ONE SAT call</h3><p>SAT solvers answer "is there an assignment that makes this true?" So phrase each question that way:</p><div class="rule">X ⊆ Y ⟺ <b>X ∧ ¬Y is UNSAT</b></div><p>Why: X ⊆ Y fails exactly when some state is in X but not in Y, which is a model of X ∧ ¬Y. If the solver finds one, that model <b>is your counterexample</b>.</p>`+
walk(h`Asn06-style: is b∧c ⊆ (a∧b) ∪ (a∧c)?`,[h`Form X ∧ ¬Y: <span class="mono">(b∧c) ∧ ¬((a∧b) ∨ (a∧c))</span>.`,h`Look for a model. The union needs a=1, so try a=0: the union is false and its negation is true.`,h`Then b=1, c=1 makes b∧c true. SAT with a=0, b=1, c=1.`,h`Conclusion: <b>not a subset</b>. Counterexample state 011 is in b∧c but not in the union.`]),
check(h`X = a∧b, Y = a. X ⊆ Y?`,['Yes','No','Only when b','Can’t tell'],0,h`X∧¬Y = a∧b∧¬a, which is UNSAT. So yes.`)+check(h`Which single SAT check proves X = Y?`,['X ⊕ Y is UNSAT','X ∧ Y is SAT','X ∨ Y is valid','X ⇒ Y is SAT'],0,h`They differ somewhere ⟺ X⊕Y has a model.`),
key(h`<ul><li>Formula = set of satisfying states.</li><li>∩ = ∧, ∪ = ∨, complement = ¬.</li><li><b>X ⊆ Y ⟺ X ∧ ¬Y UNSAT</b>. A model is the counterexample.</li><li>Empty ⟺ UNSAT. Equal ⟺ X⊕Y UNSAT.</li></ul>`)],

quant:[
h`<h3>Why we need ∃</h3><p class="big">The next-state step needs to "forget" the current state: we only care <b>where</b> we can go, not where we came from. ∃ is the forgetting tool.</p><div class="rule">∃v. e = e[T/v] ∨ e[F/v] &nbsp;&nbsp; ∀v. e = e[T/v] ∧ e[F/v]</div><p>∃v.e: "e is true for <b>some</b> value of v". ∀v.e: "e is true for <b>both</b> values". Either way, v disappears from the result.</p>`,
walk(h`Do one by plugging in`,[h`e = (a∧b) ∨ (¬a∧c). Compute ∃a.e and ∀a.e.`,h`Plug a=T: (T∧b)∨(F∧c) = <b>b</b>.`,h`Plug a=F: (F∧b)∨(T∧c) = <b>c</b>.`,h`∃a.e = b ∨ c. ∀a.e = b ∧ c.`,h`Meaning: if you get to choose a, you're happy when b or c holds. If a is chosen against you, you need both.`]),
h`<h3>Picture: ∃ is a shadow</h3><p>Draw the set on a grid with a as the vertical axis. ∃a squashes it down: a column (fixed b,c) is in the result if <b>any</b> cell in that column was in the set. ∀a keeps a column only if <b>every</b> cell was.</p>`+tbl([['b c','a=0','a=1','∃a','∀a'],['0 0','0','0','0','0'],['0 1','1','0','1','0'],['1 0','0','1','1','0'],['1 1','1','1','1','1']])+h`<p>That's e = (a∧b)∨(¬a∧c) again: ∃ gives b∨c (three 1s), ∀ gives b∧c (one 1).</p>`,
h`<h3>Exam shortcuts</h3>`+tbl([['formula form','∃v','∀v'],['DNF (OR of cubes)','delete v and ¬v from every cube','plug in T/F (no shortcut)'],['CNF (AND of clauses)','resolve every pair on v, then drop clauses with v','delete v and ¬v from every clause']])+h`<div class="expr">∃a.(a∧b)∨(¬a∧c)∨d = b∨c∨d<br>∀a.(a∨b)∧(¬a∨c) = b∧c</div><div class="warn">∀b.(a∧b) = <b>F</b>, not a: when b=F the cube dies. If unsure, plug in T and F. That always works.</div>`+check(h`∃b.(a∧b) ∨ (¬b∧c) =`,['a ∨ c','a ∧ c','c','T'],0,h`DNF: delete b from each cube.`),
h`<h3>Order of quantifiers</h3><p>Same kind (∃∃ or ∀∀): order doesn't matter. Mixed kinds: order matters. Work from the <b>inside out</b>.</p><div class="expr">∃a.∀b.(a⇔b) = F &nbsp; (one fixed a can't equal both b's)<br>∀b.∃a.(a⇔b) = T &nbsp; (for each b, pick a=b)</div>`+walk(h`Prob06 Q2: ∀c.∃e.(a c e)∨(b ¬c ¬e)∨d`,[h`Inside first: ∃e on a DNF, so delete e and ¬e: (a c) ∨ (b ¬c) ∨ d.`,h`Now ∀c. Plug c=T: a ∨ d. Plug c=F: b ∨ d.`,h`AND them: (a∨d)∧(b∨d) = <b>(a∧b) ∨ d</b>.`]),
key(h`<ul><li>∃v = OR of v=T and v=F. ∀v = AND.</li><li>∃ on DNF: delete v. ∀ on CNF: delete v.</li><li>Mixed quantifiers: inside out, and order matters.</li><li>When stuck, plug in T/F.</li></ul>`)],

symb:[
h`<h3>Putting it together</h3><p class="big">Run the same flood-fill loop, but reachable and next are now <b>formulas</b>.</p><div class="rule">next = ( ∃a,b. reachable ∧ step )[a/a', b/b']</div>`+walk(h`What each piece does`,[h`<b>reachable ∧ step</b>: keep only edges that start in a reachable state. This mentions a,b,a',b'.`,h`<b>∃a,b</b>: forget where the edge started. Only a',b' remain: "states you can land in".`,h`<b>[a/a', b/b']</b>: rename primed back to plain, so next uses the same letters as reachable and can be OR'd in.`]),
code(`
reachable = init;  prv = F
while (reachable ⊕ prv) is SAT:        # still changing
    next = (∃ cur. reachable ∧ step)[cur/cur']
    prv = reachable
    reachable = reachable ∨ next
check: reachable ∧ ¬inv is UNSAT  →  correct
`),
walk(h`Worked: step = (¬a¬b a'¬b') ∨ (a¬b ¬a' b'), init = ¬a¬b`,[h`Pass 1: reachable ∧ step = ¬a¬b ∧ step. Only cube 1 survives: ¬a¬b a'¬b'.`,h`∃a,b → a'¬b'. Rename → a¬b (state 10). reachable = ¬a¬b ∨ a¬b = <b>¬b</b>.`,h`Pass 2: ¬b ∧ step keeps both cubes. ∃ → (a'¬b')∨(¬a'b'). Rename → (a¬b)∨(¬ab).`,h`reachable = ¬b ∨ (¬a b) = <b>¬a ∨ ¬b</b> (states 00, 10, 01).`,h`Pass 3: 01 has no outgoing edge, so nothing new. Fixpoint. Reachable = {00, 10, 01}.`]),
h`<h3>Checking correctness</h3><p>Once you have the reachable formula R, correctness is one SAT call:</p><div class="rule">R ∧ ¬inv UNSAT ⟺ every reachable state is good.</div><p>Example: inv = ¬(a∧b) ("never 11"). R = ¬a∨¬b, so R ∧ a ∧ b is UNSAT. Correct.</p>`+check(h`In next = (∃cur. R ∧ step)[cur/cur'], why rename?`,['So next uses the same variables as R and can be OR’d in','To negate it','To remove nondeterminism','To make it CNF'],0,h`After ∃, only primed variables remain. Rename them back.`),
key(h`<ul><li>∧ step → ∃ current vars → rename primed to plain.</li><li>Loop until reachable stops changing (one SAT call on ⊕).</li><li>Correct ⟺ R ∧ ¬inv UNSAT.</li></ul>`)],

front:[
h`<h3>Frontier: only expand what's new</h3><p class="big">States you already expanded can't produce anything new. So each pass, only take successors of the <b>newest</b> layer.</p>`+graph({w:500,h:150,r:26,nodes:{F0:[60,75,'F0','init ok','000'],F1:[180,75,'F1','ok','001'],F2:[310,75,'F2','hl','011, 101'],F3:[440,75,'F3','','111']},edges:[['F0','F1'],['F1','F2'],['F2','F3']]})+h`<p>Like BFS: frontier k = states whose shortest distance from init is exactly k.</p>`,
code(`
reachable = frontier = init
while frontier is SAT:                 # not empty
    if frontier ∧ ¬inv is SAT: FAIL    # bad state at this depth
    next = (∃ cur. frontier ∧ step)[cur/cur']
    frontier = next ∧ ¬reachable       # brand-new only
    reachable = reachable ∨ frontier
PASS
`)+walk(h`The two lines that matter`,[h`<b>frontier = next ∧ ¬reachable</b>: subtract old states. This is set difference.`,h`<b>while frontier is SAT</b>: stop when there's nothing new. Same fixpoint as before, just cheaper.`,h`Bonus: you check inv on each layer, so you learn the depth k of the first bad state.`]),
h`<h3>Getting the actual bad path</h3><p>Frontiers tell you a bad state exists at depth k, but not the path. To get the path, <b>unroll</b>: make a copy of the variables for each time step (\(v_0, v_1, \dots, v_k\)) and ask SAT:</p><div class="expr">init(v₀) ∧ step(v₀,v₁) ∧ … ∧ step(v_{k−1},v_k) ∧ ¬inv(v_k)</div>`+walk(h`Example with k = 2`,[h`Variables a₀,b₀, a₁,b₁, a₂,b₂.`,h`Formula: init(a₀,b₀) ∧ step(a₀,b₀,a₁,b₁) ∧ step(a₁,b₁,a₂,b₂) ∧ ¬inv(a₂,b₂).`,h`A model gives values at t=0,1,2, which is the counterexample trace.`,h`Since k is the first bad depth, this is a shortest counterexample.`]),
check(h`Why is frontier = next ∧ ¬reachable instead of just next?`,['To expand only brand-new states','To negate the invariant','To make it deterministic','To rename variables'],0,h`Old states were already expanded.`)+check(h`For a counterexample of length 3, how many copies of step?`,['3','4','1','2'],0,h`One per edge: v₀→v₁→v₂→v₃.`),
key(h`<ul><li>frontier = next ∧ ¬reachable. Stop when it's UNSAT.</li><li>Frontiers are BFS layers, so the first bad layer gives the shortest depth.</li><li>Trace: unroll k copies of step, AND init and ¬inv, then SAT.</li></ul>`)]
};
POST.units.forEach(function(u){if(L[u.id])u.steps=L[u.id]});
})();
