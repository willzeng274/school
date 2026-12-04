// ECE 208 core: CNF, K-maps, DPLL traces, Tseitin, conservative extension, MCQ generators.
const V = 'abcdefgh'.split('');
const L = v => v > 0 ? V[v - 1] : '¬' + V[-v - 1];
const clauseStr = c => '(' + c.map(L).join(' ∨ ') + ')';
const cnfStr = f => f.map(clauseStr).join(' ∧ ');
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const evalCNF = (f, e) => f.every(c => c.some(l => e[Math.abs(l)] === (l > 0)));
function allEnvs(n) { const r = []; for (let m = 0; m < 1 << n; m++) { const e = {}; for (let i = 1; i <= n; i++) e[i] = !!(m >> (n - i) & 1); r.push(e); } return r; }
const models = (f, n) => allEnvs(n).filter(e => evalCNF(f, e));
const varsOf = f => [...new Set(f.flat().map(Math.abs))].sort((a, b) => a - b);

// ---------- K-map ----------
const GRAY = k => k === 1 ? [[0], [1]] : [[0, 0], [0, 1], [1, 1], [1, 0]];
function kmap(rowV, colV, cell, names) {
  names = names || V;
  const nm = vs => vs.map(v => names[v - 1]).join('');
  let h = '<table class="km"><tr><th class="corner"><span>' + nm(colV) + '</span><span>' + nm(rowV) + '</span></th>';
  GRAY(colV.length).forEach(c => h += '<th>' + c.join('') + '</th>');
  h += '</tr>';
  GRAY(rowV.length).forEach(r => {
    h += '<tr><th>' + r.join('') + '</th>';
    GRAY(colV.length).forEach(c => {
      const e = {}; rowV.forEach((v, i) => e[v] = !!r[i]); colV.forEach((v, i) => e[v] = !!c[i]);
      const o = cell(e) || {};
      h += '<td class="' + (o.c || '') + '">' + (o.t == null ? '' : o.t) + '</td>';
    });
    h += '</tr>';
  });
  return h + '</table>';
}
const kmap4 = cell => kmap([1, 2], [3, 4], cell);
const kmap3 = cell => kmap([1], [2, 3], cell);
function cnfMap(f, n) {
  const cell = e => { const k = f.findIndex(c => !c.some(l => e[Math.abs(l)] === (l > 0))); return k < 0 ? { t: '1', c: 'one' } : { t: '0', c: 'z' + (k % 4) }; };
  return n === 3 ? kmap3(cell) : kmap4(cell);
}

// ---------- DPLL (lecture order: unit, pure, case split; try T first) ----------
function cells(f, A) {
  return f.map(c => {
    if (c.some(l => A[Math.abs(l)] === (l > 0))) return 'T';
    const r = c.filter(l => A[Math.abs(l)] === undefined);
    return r.length ? r : 'F';
  });
}
function nextAction(f, A) {
  const cs = cells(f, A);
  if (cs.includes('F')) return { k: 'conflict' };
  const open = cs.filter(c => c !== 'T');
  if (!open.length) return { k: 'sat' };
  const units = open.filter(c => c.length === 1).map(c => c[0]);
  for (const u of units) if (units.includes(-u)) return { k: 'conflict', both: u };
  if (units.length) return { k: 'unit', lit: units[0] };
  const pos = new Set(), neg = new Set();
  open.forEach(c => c.forEach(l => (l > 0 ? pos : neg).add(Math.abs(l))));
  const all = [...new Set([...pos, ...neg])].sort((a, b) => a - b);
  for (const v of all) { if (pos.has(v) && !neg.has(v)) return { k: 'pure', lit: v }; if (neg.has(v) && !pos.has(v)) return { k: 'pure', lit: -v }; }
  const cnt = {}; open.forEach(c => c.forEach(l => { const v = Math.abs(l); cnt[v] = (cnt[v] || 0) + 1; }));
  let best = all[0]; all.forEach(v => { if (cnt[v] > cnt[best]) best = v; });
  return { k: 'case', v: best };
}
function dpll(f) {
  const rows = [];
  function go(A) {
    const a = nextAction(f, A), row = { A: { ...A }, cs: cells(f, A), a };
    if (a.k === 'conflict') { rows.push(row); return null; }
    if (a.k === 'sat') { rows.push(row); return A; }
    if (a.k === 'unit' || a.k === 'pure') { rows.push(row); return go({ ...A, [Math.abs(a.lit)]: a.lit > 0 }); }
    rows.push({ ...row, a: { k: 'case', v: a.v, val: true } });
    const r = go({ ...A, [a.v]: true }); if (r) return r;
    rows.push({ A: { ...A }, cs: cells(f, A), a: { k: 'case', v: a.v, val: false } });
    return go({ ...A, [a.v]: false });
  }
  const res = go({});
  return { rows, res };
}
function actText(a) {
  if (a.k === 'unit') return 'unit: ' + L(a.lit);
  if (a.k === 'pure') return 'pure: ' + L(a.lit);
  if (a.k === 'case') return 'case: ' + V[a.v - 1] + ' = ' + (a.val === false ? 'F' : 'T');
  if (a.k === 'conflict') return 'Contradiction. Backtrack.';
  return 'All clauses T ✓';
}
function envStr(A, n) { const r = []; for (let i = 1; i <= n; i++) r.push(V[i - 1] + ' = ' + (A[i] === undefined ? '–' : A[i] ? 'T' : 'F')); return r.join(', '); }
function traceTable(f, tr, upto) {
  const n = Math.max(...varsOf(f));
  let h = '<div class="tw"><table class="tr"><tr>';
  for (let i = 1; i <= n; i++) h += '<th class="v">' + V[i - 1] + '</th>';
  f.forEach(c => h += '<th>' + clauseStr(c) + '</th>');
  h += '<th>action</th></tr>';
  tr.rows.slice(0, upto).forEach((r, k) => {
    h += '<tr' + (k === upto - 1 ? ' class="cur"' : '') + '>';
    for (let i = 1; i <= n; i++) h += '<td class="v ' + (r.A[i] === undefined ? 'q' : '') + '">' + (r.A[i] === undefined ? '?' : r.A[i] ? 'T' : 'F') + '</td>';
    r.cs.forEach(c => h += c === 'T' ? '<td class="t">T</td>' : c === 'F' ? '<td class="f">F</td>' : '<td>' + clauseStr(c) + '</td>');
    h += '<td class="act ' + r.a.k + '">' + actText(r.a) + '</td></tr>';
  });
  h += '</table></div>';
  if (upto >= tr.rows.length) h += '<div class="res">' + (tr.res ? 'Satisfying environment: {' + envStr(tr.res, n) + '}' : 'Every branch hit a contradiction → <b>unsatisfiable</b>.') + '</div>';
  return h;
}
function randCNF(n, m, ks, any) {
  ks = ks || [2, 2, 3, 3, 2];
  for (;;) {
    const f = [];
    let guard = 0;
    while (f.length < m && guard++ < 200) {
      const k = pick(ks);
      const vs = shuffle([...Array(n)].map((_, i) => i + 1)).slice(0, k).sort((a, b) => a - b);
      const c = vs.map(v => Math.random() < .5 ? v : -v), key = c.join();
      if (!f.some(d => d.join() === key)) f.push(c);
    }
    if (f.length === m && (any || varsOf(f).length === n)) return f;
  }
}
function goodDPLL(n) {
  for (;;) {
    const f = randCNF(n, n + 2 + rnd(2), n === 3 ? [1, 2, 2, 3, 3] : [2, 2, 3, 3]);
    const tr = dpll(f), kinds = new Set(tr.rows.map(r => r.a.k));
    if (tr.rows.length >= 3 && tr.rows.length <= 8 && kinds.size >= 3) return { f, tr };
  }
}

// ---------- Tseitin ----------
const neg = s => s[0] === '¬' ? s.slice(1) : '¬' + s;
const cl = c => '(' + c.join(' ∨ ') + ')';
const OP = { and: ' ∧ ', or: ' ∨ ' };
function exprStr(n, top) {
  if (n.lit) return n.lit;
  if (n.not) return '¬' + (n.not.lit ? n.not.lit : '(' + exprStr(n.not, true) + ')');
  const s = n.kids.map(k => exprStr(k, false)).join(OP[n.op]);
  return top ? s : '(' + s + ')';
}
function tseitin(root) {
  const defs = []; let k = 0;
  function go(n) {
    if (n.lit) return n.lit;
    if (n.not) return neg(go(n.not));
    const ins = n.kids.map(go); const x = 'x' + (++k); n.aux = x; defs.push({ x, op: n.op, ins }); return x;
  }
  const top = go(root);
  return { defs, top };
}
function gate(x, op, ins) {
  return op === 'or' ? [[neg(x), ...ins], ...ins.map(i => [x, neg(i)])] : [[x, ...ins.map(neg)], ...ins.map(i => [neg(x), i])];
}
const defStr = d => d.x + ' ⇔ ' + d.ins.join(OP[d.op]);
function randTree() {
  const lit = used => { let v; do { v = pick(['a', 'b', 'c', 'd', 'e']); } while (used.has(v) && used.size < 5); used.add(v); return { lit: Math.random() < .35 ? '¬' + v : v }; };
  const used = new Set();
  function node(op, depth) {
    const kids = [], m = 2 + (Math.random() < .35 ? 1 : 0);
    for (let i = 0; i < m; i++) {
      if (depth > 0 && Math.random() < .55) { const sub = node(op === 'and' ? 'or' : 'and', depth - 1); kids.push(Math.random() < .3 ? { not: sub } : sub); }
      else kids.push(lit(used));
    }
    return { op, kids };
  }
  for (;;) { const t = node(pick(['and', 'or']), 2); const ts = tseitin(JSON.parse(JSON.stringify(t))); if (ts.defs.length >= 3 && ts.defs.length <= 4) return t; }
}
function treeSVG(root, showAux) {
  let leaf = 0; const nodes = [], edges = [];
  (function lay(n, d) {
    const kids = n.kids || (n.not ? [n.not] : []);
    let x;
    if (!kids.length) x = leaf++;
    else { const xs = kids.map(k => lay(k, d + 1)); x = (xs[0] + xs[xs.length - 1]) / 2; xs.forEach(cx => edges.push([x, d, cx, d + 1])); }
    nodes.push({ n, x, d }); n._x = x; return x;
  })(root, 0);
  const depth = Math.max(...nodes.map(o => o.d));
  const X = x => 34 + x * 62, Y = d => 28 + d * 62, W = X(leaf - 1) + 60, H = Y(depth) + 30;
  let s = '<svg class="tree" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:' + W * 1.3 + 'px">';
  edges.forEach(([x1, d1, x2, d2]) => s += '<line x1="' + X(x1) + '" y1="' + Y(d1) + '" x2="' + X(x2) + '" y2="' + Y(d2) + '" stroke="#bbb" stroke-width="2"/>');
  const auxIdx = x => +x.slice(1);
  nodes.forEach(({ n, x, d }) => {
    const isOp = !!n.op, lab = n.lit || (n.not ? '¬' : n.op === 'and' ? '∧' : '∨');
    const on = isOp && n.aux && auxIdx(n.aux) <= showAux;
    s += '<circle cx="' + X(x) + '" cy="' + Y(d) + '" r="17" fill="' + (on ? '#fdf1ef' : isOp ? '#eef3fb' : n.not ? '#f3f3f0' : '#fff') + '" stroke="' + (on ? '#c0392b' : isOp ? '#2563eb' : '#999') + '" stroke-width="2"/>';
    s += '<text x="' + X(x) + '" y="' + (Y(d) + 5) + '" text-anchor="middle" font-size="' + (isOp || n.not ? 17 : 14) + '" font-weight="600">' + lab + '</text>';
    if (on) s += '<text x="' + (X(x) + 21) + '" y="' + (Y(d) - 12) + '" font-size="13" font-weight="700" fill="#c0392b">' + n.aux + '</text>';
  });
  return s + '</svg>';
}

// ---------- conservative extension (vars a=1, b=2, x=3) ----------
const E1S = [
  ['(a ∧ b) ∨ ¬b', e => (e[1] && e[2]) || !e[2]], ['a ∨ b', e => e[1] || e[2]], ['¬a ∨ b', e => !e[1] || e[2]],
  ['a ∧ ¬b', e => e[1] && !e[2]], ['¬a ∨ ¬b', e => !e[1] || !e[2]], ['(a ∧ ¬b) ∨ (¬a ∧ b)', e => e[1] !== e[2]],
  ['a', e => e[1]], ['¬b', e => !e[2]], ['(¬a ∧ ¬b) ∨ (a ∧ b)', e => e[1] === e[2]], ['¬a ∧ b', e => !e[1] && e[2]]
];
const CN = ['a', 'b', 'x'];
const cubeStr = c => c.map(l => (l < 0 ? '¬' : '') + CN[Math.abs(l) - 1]).join(' ∧ ');
const cubeEval = (c, e) => c.every(l => e[Math.abs(l)] === (l > 0));
const dnfEval = (cs, e) => cs.some(c => cubeEval(c, e));
const dnfStr = cs => cs.map(c => c.length > 1 && cs.length > 1 ? '(' + cubeStr(c) + ')' : cubeStr(c)).join(' ∨ ');
function ceCheck(e1, cs2) {
  const ab = allEnvs(2), bad1 = [], bad2 = [];
  ab.forEach(e => { if (e1(e) && ![false, true].some(x => dnfEval(cs2, { ...e, 3: x }))) bad1.push(e); });
  allEnvs(3).forEach(e => { if (dnfEval(cs2, e) && !e1(e)) bad2.push(e); });
  return { c1: !bad1.length, c2: !bad2.length, bad1, bad2 };
}
function ceMap(e1, cs2) {
  return kmap([3], [1, 2], e => {
    const in1 = e1(e), in2 = dnfEval(cs2, e);
    return { t: in2 ? '1' : '', c: (in1 ? 'col' : '') + (in2 && !in1 ? ' bad' : '') };
  }, CN);
}
const abStr = e => (e[1] ? '1' : '0') + (e[2] ? '1' : '0');
function randCube(vars) { const vs = shuffle(vars).slice(0, 1 + rnd(2)).sort(); return vs.map(v => Math.random() < .5 ? v : -v); }
function ceLitProblem() {
  for (let g = 0; g < 500; g++) {
    const [s1, e1] = pick(E1S), c1 = [...randCube([1, 2]), -3];
    const cands = [1, -1, 2, -2], ok = cands.filter(l => { const r = ceCheck(e1, [c1, [l, 3]]); return r.c1 && r.c2; });
    if (ok.length === 1) return { s1, e1, c1, ok: ok[0], cands };
  }
}

// ---------- MCQ generators ----------
function mk(t, q, right, wrong, w) {
  const opts = [right];
  for (const x of wrong) { if (opts.length >= 4) break; if (!opts.includes(x)) opts.push(x); }
  if (opts.length < 4) return null;
  const o = shuffle(opts);
  return { t, q, o, a: o.indexOf(right), w };
}
const STATIC = [
  ['basics', 'A CNF is false exactly when…', 'some clause is false', ['every clause is false', 'some literal is false', 'every literal is false'], 'CNF = AND of clauses. One false clause kills it.'],
  ['basics', '¬(a ⇒ b) =', 'a ∧ ¬b', ['¬a ∨ b', '¬a ∧ b', 'a ∨ ¬b'], 'a ⇒ b is only false when a = T, b = F.'],
  ['basics', 'a ⇒ (b ⇒ c) is equivalent to…', '(a ∧ b) ⇒ c', ['(a ⇒ b) ⇒ c', 'a ∧ b ∧ c', '(a ∨ b) ⇒ c'], 'Both are ¬a ∨ ¬b ∨ c.'],
  ['basics', 'a ⇔ b as a CNF:', '(¬a ∨ b) ∧ (a ∨ ¬b)', ['(a ∨ b) ∧ (¬a ∨ ¬b)', '(a ∧ b) ∨ (¬a ∧ ¬b)', '(¬a ∨ b) ∨ (a ∨ ¬b)'], 'a ⇒ b and b ⇒ a. (a ∨ b)(¬a ∨ ¬b) is XOR; the ∧/∨ one is equivalent but DNF.'],
  ['basics', 'Exhaustively test f(int32 x, int32 y). How many tests?', '2⁶⁴', ['2³²', '64', '2·2³²'], '32 + 32 = 64 input bits → 2⁶⁴ combos.'],
  ['basics', '2⁶⁴ tests at 10⁹ tests/s takes about…', '585 years', ['5 hours', '18 days', '10⁹ years'], '2⁶⁴ ≈ 1.8·10¹⁹ → 1.8·10¹⁰ s ≈ 585 years.'],
  ['basics', 'Truth table of a 40-input function needs…', '2⁴⁰ bits ≈ 128 GiB', ['40 bits', '2⁴⁰ bytes ≈ 1 TiB', '40² bits'], 'One bit per row, 2⁴⁰ rows. 2⁴⁰ bits = 2³⁷ bytes.'],
  ['lattice', 'a ∧ b compared to a ⇔ b:', 'stronger', ['weaker', 'equal', 'incomparable'], 'a ∧ b: only TT. a ⇔ b: TT and FF. Subset → stronger.'],
  ['lattice', 'a ∨ b compared to ¬a ∨ b:', 'incomparable', ['stronger', 'weaker', 'equal'], 'a=T,b=F: first T, second F. a=F,b=F: first F, second T.'],
  ['lattice', '¬(a ⇒ b) compared to a:', 'stronger', ['weaker', 'equal', 'incomparable'], '¬(a ⇒ b) = a ∧ ¬b, a subset of a.'],
  ['lattice', 'a ⇒ b compared to b ⇒ a:', 'incomparable', ['stronger', 'weaker', 'equal'], 'a=T,b=F breaks only the first; a=F,b=T breaks only the second.'],
  ['lattice', 'q compared to p ⇒ q:', 'stronger', ['weaker', 'equal', 'incomparable'], 'q=T rows all satisfy p ⇒ q, and p ⇒ q also has p=F,q=F.'],
  ['lattice', 'An unsatisfiable e compared to a satisfiable e2:', 'stronger', ['weaker', 'equal', 'incomparable'], 'Empty set ⊂ anything non-empty.'],
  ['lattice', 'e1 is stronger than e2. Then ¬e1 vs ¬e2:', '¬e1 is weaker', ['¬e1 is stronger', 'equal', 'incomparable'], 'Complements flip the subset.'],
  ['lattice', 'K-map lattice, 2 vars: height?', '5', ['4', '6', '16'], '4 squares → rows with 0..4 ones = 5 rows.'],
  ['lattice', 'K-map lattice, 2 vars: width?', '6', ['4', '5', '16'], 'Biggest row: C(4,2) = 6.'],
  ['lattice', 'K-map lattice, 3 vars: width?', '70', ['8', '9', '256'], 'C(8,4) = 70.'],
  ['lattice', 'K-map lattice, 3 vars: cardinality?', '256', ['70', '9', '64'], '2^(2³) = 256.'],
  ['lattice', '3-var K-map with 3 ones. How many parents?', '5', ['3', '8', '2'], 'A parent adds one 1: 8 − 3 = 5 choices.'],
  ['kmap', '# sat envs of (a ∨ b) ∧ (c ∨ d), vars a–d?', '9', ['12', '6', '8'], 'Independent: 3 × 3.'],
  ['kmap', '# sat envs of a ∧ (¬a ∨ b), vars a, b, c?', '2', ['4', '6', '1'], 'It is a ∧ b; c is free → 2.'],
  ['kmap', '# of 0s of (a ∨ b ∨ c), vars a–d?', '2', ['1', '4', '8'], '0 only when a=b=c=F: 2^(4−3) = 2.'],
  ['kmap', 'Two 2-literal clauses (vars a–d), 0-cubes disjoint. # sat envs?', '8', ['12', '10', '4'], '16 − 4 − 4.'],
  ['kmap', 'Two 2-literal clauses (vars a–d), 0-cubes share 2 squares. # sat envs?', '10', ['8', '12', '6'], '16 − (4 + 4 − 2).'],
  ['cnf', '0-cube ¬a ∧ c becomes the clause…', '(a ∨ ¬c)', ['(¬a ∨ c)', '(a ∧ ¬c)', '(¬a ∧ c)'], 'Negate the cube: flip ∧→∨ and every literal.'],
  ['cnf', 'Vars a–d. K-map is 1 everywhere except the 4 squares with a=1, b=1. CNF?', '(¬a ∨ ¬b)', ['(a ∨ b)', '(¬a ∧ ¬b)', 'a ∧ b'], '0-cube a ∧ b → clause ¬a ∨ ¬b.'],
  ['cnf', 'Fewest 2-literal clauses for an UNSAT 3-var CNF?', '4', ['2', '3', '8'], 'Each zeroes 2 of 8 squares (Prob05 Q2).'],
  ['cnf', 'Fewest 3-literal clauses for an UNSAT 3-var CNF?', '8', ['4', '3', '6'], 'Each zeroes 1 of 8 squares.'],
  ['cnf', '3 clauses × 2 literals, vars a–d. Fewest sat envs?', '4', ['0', '1', '5'], '3 cubes of 4 zeros → at most 12 zeros.'],
  ['cnf', 'Need exactly 5 ones from 3 two-literal clauses (vars a–d). Total overlap of the 0-cubes?', '1', ['0', '2', '3'], '12 zero slots, 11 zeros needed → 1 double-count.'],
  ['tseitin', 'x ⇔ (a ∨ b ∨ c): how many clauses?', '4', ['3', '6', '8'], '1 long + 3 short.'],
  ['tseitin', 'Tseitin of (a ∧ b) ∨ (c ∧ d): how many clauses?', '10', ['9', '7', '12'], '3 + 3 + 3 + unit.'],
  ['tseitin', 'Tseitin of (a ∧ b) ∨ (c ∧ d): how many variables?', '7', ['4', '6', '8'], '4 originals + 3 aux.'],
  ['tseitin', 'e has 5 sat envs. Its Tseitin CNF has…', 'exactly 5', ['more than 5', 'fewer than 5', '2⁵'], 'Each ⇔ forces its aux, so each env extends exactly one way.'],
  ['tseitin', 'x ⇔ (a ∨ b): the long clause is…', '(¬x ∨ a ∨ b)', ['(x ∨ ¬a ∨ ¬b)', '(x ∨ a ∨ b)', '(¬x ∨ ¬a ∨ ¬b)'], 'x ⇒ (a ∨ b).'],
  ['tseitin', 'x ⇔ (a ∧ b): the long clause is…', '(x ∨ ¬a ∨ ¬b)', ['(¬x ∨ a ∨ b)', '(x ∨ a ∨ b)', '(¬x ∨ ¬a ∨ ¬b)'], '(a ∧ b) ⇒ x.'],
  ['tseitin', 'Tseitin output vs input:', 'conservative extension', ['equivalent', 'stronger', 'its negation'], 'New vars → not equivalent, but SAT iff input SAT.'],
  ['tseitin', 'Which is NOT a valid Tseitin step?', 'x1 ⇔ ¬(a ∨ ¬b)', ['x1 ⇔ (a ∨ ¬b)', 'x2 ⇔ (¬x1 ∨ c)', 'x3 ⇔ (x2 ∧ e)'], 'Outer ¬ is not a gate pattern. Define x1 ⇔ (a ∨ ¬b), use ¬x1 (Exam 2).'],
  ['dpll', '(a ∨ b)(¬a ∨ c)(b ∨ ¬c): pure literal?', 'b', ['a', 'c', '¬c'], 'a and c appear both ways; b only positive.'],
  ['dpll', '(a)(¬a ∨ b)(¬b ∨ c): DPLL gives…', 'a=b=c=T, no case split', ['UNSAT', 'a case split on b', 'a=T, b=–, c=–'], 'Unit a → unit b → unit c.'],
  ['dpll', 'Contradiction before any case split. Result?', 'UNSAT', ['backtrack', 'SAT', 'try a pure literal'], 'Nothing to backtrack to.'],
  ['dpll', 'DPLL returns {a=T, b=–, c=F}. How many sat envs does it cover?', '2', ['1', '3', '4'], '– = either value.'],
  ['dpll', 'Can a pure-literal step make a SAT formula UNSAT?', 'no', ['yes', 'only after a case split', 'only with unit clauses'], 'Setting it that way only satisfies clauses, never falsifies.'],
  ['dpll', 'Remaining: (c) ∧ (¬c). Next?', 'contradiction → backtrack', ['unit c, done', 'pure c', 'case split on c'], 'Satisfying one kills the other.'],
  ['dpll', 'Can a pure-literal step create a new unit clause?', 'no: it only deletes whole clauses', ['yes: it shortens clauses', 'only after a case split', 'yes, so run it before unit'], 'Pure sets a literal true, so every clause it touches becomes T and vanishes. Nothing gets shorter. (Aagaard on Ed #72: the Final t0 Q2 solution saying "pure first" was wrong.)'],
  ['dpll', 'Lecture DPLL order?', 'unit, pure, case split', ['pure, unit, case split', 'case split, unit, pure', 'unit, case split, pure'], 'Forced moves first, guess last.'],
  ['fsm', 'Translating source code into a state machine: does the program counter count?', 'yes: same variables on different lines are different states', ['no, never', 'only for loops', 'only if the question gives line numbers'], 'Ed #68: PC counts for code → state machine. But if the question says ignore other variables (Prob02 Q3) or just counts test cases (Asn02 Q4a), lines of code don\'t matter.'],
  ['ce', 'expr2 = expr1 ∧ (x ⇔ a). CE of expr1?', 'yes', ['no: cond 1 fails', 'no: cond 2 fails', 'no: both fail'], 'Each env extends (x = a), and expr2 ⇒ expr1.'],
  ['ce', 'expr2 = expr1 ∨ x (expr1 not a tautology). CE?', 'no: cond 2 fails', ['yes', 'no: cond 1 fails', 'no: both fail'], 'x=T with expr1 false satisfies expr2 only.'],
  ['ce', 'expr2 = expr1 ∧ x ∧ ¬x (expr1 SAT). CE?', 'no: cond 1 fails', ['yes', 'no: cond 2 fails', 'no: both fail'], 'Nothing extends; cond 2 holds vacuously.'],
  ['ce', 'expr1 = a ∨ b, one new var x. How many CEs over {a, b, x}?', '27', ['9', '8', '64'], '3 sat columns, each picks a non-empty subset of 2 rows: 3³.'],
  ['ce', 'expr1 = (a∧¬b)∨(¬a∧b) over {a,b,c,d}. How many CEs?', '225', ['15', '30', '256'], '2 sat columns × (2⁴ − 1) each: 15² (Final t0 Q3).'],
  ['ce', 'expr1 is UNSAT. How many CEs over its vars + x?', '1', ['0', '2', 'infinitely many'], 'Cond 2 forces expr2 UNSAT: one K-map, all 0.'],
  ['fsm', 'Mealy: 4 states, 2 input bits, 1 output bit. # Kripke states?', '32', ['8', '16', '64'], '4 × 2² × 2.'],
  ['fsm', 'Mealy: 3 states, 1 input, 1 output, start S0. # initial Kripke states?', '4', ['1', '2', '12'], 'Every (a, o) combo with S0: 2 × 2.'],
  ['fsm', 'Deterministic, complete Mealy, 1 input bit. Out-edges per Kripke state?', '2', ['1', '3', '4'], 'One per possible next input.'],
  ['fsm', 'No edge into S1 is labelled ¬a or –, and S1 isn’t the start. Is (a=F, S1) reachable?', 'no', ['yes', 'only via a self loop', 'depends on outputs'], 'Kripke state = label of the edge you arrived on.'],
  ['fsm', 'Kripke state (a=T, o=F, S2) means…', 'last step read a=T, output F, landed in S2', ['next input will be T', 'S2 always outputs F', 'a=T is needed to leave S2'], 'Edge info is pushed into the destination.'],
  ['fsm', 'S0 has edges –→S1 and a→S2. From {S0}, input a:', '{S1, S2}', ['{S2}', '{S1}', '{S0}'], 'Both match a.'],
  ['fsm', 'S1 –→S3, S2 ¬a→S2, S2 a→S4. From {S1, S2}, input ¬a:', '{S2, S3}', ['{S3}', '{S2}', '{S3, S4}'], 'S1 → S3 (any), S2 → S2 (¬a).'],
  ['fsm', 'A nondeterministic trace hits the empty set {}. Meaning?', 'no run can read that input sequence', ['back to the start state', 'every state is possible', 'the output is F'], 'Some state had no matching edge.'],
  ['fsm', 'A program has 40 bits of state. # Kripke states?', '2⁴⁰', ['40', '40²', '80'], 'Every bit combo is a state.'],
  ['satapp', 'To prove e is a tautology, give the solver…', '¬e, want UNSAT', ['e, want SAT', 'e, want UNSAT', '¬e, want SAT'], 'Taut(e) ⇔ UNSAT(¬e).'],
  ['satapp', 'Solver says SAT on ¬e. So e is…', 'not a tautology', ['a tautology', 'UNSAT', 'definitely SAT'], 'The returned env is a counterexample.'],
  ['satapp', 'To check e1 ≡ e2, give the solver…', '¬(e1 ⇔ e2), want UNSAT', ['e1 ∧ e2, want SAT', 'e1 ∨ e2, want UNSAT', 'e1 ⇔ e2, want SAT'], 'Equal iff they never differ.'],
  ['satapp', 'To check e1 ⇒ e2, give the solver…', 'e1 ∧ ¬e2, want UNSAT', ['e1 ∧ e2, want SAT', '¬e1 ∧ e2, want UNSAT', 'e1 ∨ ¬e2, want UNSAT'], 'A counterexample has e1 true, e2 false.'],
  ['satapp', '“e has at most one sat env” is checked by…', 'e ∧ e(renamed copy) ∧ some var differs, want UNSAT', ['DPLL once on e', '¬e is SAT', 'counting clauses'], 'Prob05 Q1 copy trick.'],
  ['satapp', 'Add one literal to one clause of a ∧ (b∨¬b) ∧ (c∨¬c) ∧ (d∨¬d). Max increase in sat count?', '8', ['1', '4', '16'], 'a → (a ∨ ¬a): 8 → 16 (Final t2 Q1).'],
];
function gStatic() { const s = pick(STATIC); return mk(s[0], s[1], s[2], s[3], s[4]); }
function gKmapCount() {
  const f = randCNF(4, 2 + rnd(2), [2, 2, 3], true), k = models(f, 4).length;
  return mk('kmap', '# sat envs? (vars a–d)<div class="expr">' + cnfStr(f) + '</div>', String(k), shuffle([k + 1, k - 1, k + 2, k - 2, 16 - k].filter(x => x >= 0 && x <= 16 && x !== k)).map(String),
    'Each clause blanks out its 0-cube. Count the 1s that survive:' + cnfMap(f, 4) + '<p class="note">Colored 0s show which clause killed that square.</p>');
}
function gClauseZeros() {
  const k = 1 + rnd(3), c = randCNF(4, 1, [k], true)[0], z = 1 << (4 - k);
  return mk('kmap', 'On a 4-variable K-map, how many squares make ' + clauseStr(c) + ' <b>false</b>?', String(z), ['1', '2', '4', '8', '12', '16'].filter(x => x !== String(z)).slice(0, 4).sort(() => Math.random() - .5),
    'False only when every literal is false: a cube of ' + k + ' literal' + (k > 1 ? 's' : '') + ', so 2^(4−' + k + ') = ' + z + ' squares.' + cnfMap([c], 4));
}
function gNegCube() {
  const c = randCNF(4, 1, [2, 3], true)[0];
  const cube = c.map(L).join(' ∧ '), right = clauseStr(c.map(l => -l));
  return mk('cnf', '0-cube <b>' + cube + '</b> becomes which clause?', right, [clauseStr(c), '(' + c.map(l => L(-l)).join(' ∧ ') + ')', clauseStr(c.map((l, i) => i ? -l : l)), clauseStr(c.map((l, i) => i ? l : -l))],
    'Negate the cube: ¬(' + cube + ') = ' + right + '. Flip ∧ to ∨ and flip every literal.');
}
function gBuild() {
  const gen = () => randCNF(4, 3, [2]);
  const f = gen(), k = models(f, 4).length, others = [], seen = new Set([k]);
  for (let g = 0; g < 200 && others.length < 3; g++) { const h = gen(), m = models(h, 4).length; if (!seen.has(m)) { seen.add(m); others.push(h); } }
  if (others.length < 3) return null;
  return mk('cnf', 'Which CNF over a, b, c, d has <b>exactly ' + k + '</b> satisfying environments?', cnfStr(f), others.map(cnfStr),
    [f, ...others].map(h => '<div class="mono">' + cnfStr(h) + ' → <b>' + models(h, 4).length + '</b></div>').join('') + cnfMap(f, 4));
}
function gEnvSat() {
  const f = randCNF(3, 4, [2, 3]), ms = models(f, 3);
  if (!ms.length || ms.length > 4) return null;
  const non = shuffle(allEnvs(3).filter(e => !evalCNF(f, e)));
  const right = envStr(pick(ms), 3);
  return mk('basics', 'Which env satisfies it?<div class="expr">' + cnfStr(f) + '</div>', right, non.slice(0, 3).map(e => envStr(e, 3)), cnfMap(f, 3));
}
function gTGate() {
  const pool = shuffle(['a', '¬a', 'b', '¬b', 'c', '¬c', 'd', 'x1', '¬x1', 'x2', '¬x2']);
  const ins = []; for (const p of pool) { if (ins.length >= 2 + rnd(2)) break; if (!ins.some(i => i.replace('¬', '') === p.replace('¬', ''))) ins.push(p); }
  const op = pick(['and', 'or']), x = 'x' + (3 + rnd(2)), other = op === 'and' ? 'or' : 'and';
  const right = gate(x, op, ins), str = cs => cs.map(cl).join(' ∧ ');
  const flipX = right.map((c, i) => i ? c : [neg(c[0]), ...c.slice(1)]);
  const noNeg = right.map((c, i) => i ? [c[0], neg(c[1])] : c);
  return mk('tseitin', 'Tseitin clauses for <div class="expr">' + x + ' ⇔ ' + ins.join(OP[op]) + '</div>', str(right), [str(gate(x, other, ins)), str(flipX), str(noNeg)],
    (op === 'or' ? 'OR: long clause (¬x ∨ inputs). Short clauses (x ∨ ¬input).' : 'AND: long clause (x ∨ ¬inputs). Short clauses (¬x ∨ input).') + ' Here ¬¬x1 = x1.');
}
function gTCount() {
  const t = randTree(), e = exprStr(t, true), ts = tseitin(t);
  const n = ts.defs.reduce((s, d) => s + d.ins.length + 1, 0) + 1;
  return mk('tseitin', '# Tseitin clauses (incl. unit)?<div class="expr">' + e + '</div>', String(n), [n - 1, n + 1, n + 2, n - 2, ts.defs.length * 3 + 1].filter(v => v !== n).map(String),
    treeSVG(t, 9) + ts.defs.map(d => '<div class="mono">' + defStr(d) + ' → ' + (d.ins.length + 1) + '</div>').join('') + '<div class="mono">unit clause (' + ts.top + ') → 1</div>');
}
function gTDefs() {
  const t = randTree(), e = exprStr(t, true), ts = tseitin(t), d = pick(ts.defs);
  const wrongs = [];
  const flip = d.ins.map(neg);
  wrongs.push(d.x + ' ⇔ ' + d.ins.join(OP[d.op === 'and' ? 'or' : 'and']));
  wrongs.push(d.x + ' ⇔ ' + flip.join(OP[d.op]));
  if (d.ins.length > 2) wrongs.push(d.x + ' ⇔ ' + d.ins.slice(0, -1).join(OP[d.op])); else wrongs.push(d.x + ' ⇔ ' + [d.ins[0], neg(d.ins[1])].join(OP[d.op]));
  return mk('tseitin', 'Gates labelled bottom-up from x1. <b>' + d.x + '</b> ⇔ ?<div class="expr">' + e + '</div>', defStr(d), wrongs,
    treeSVG(t, 9) + ts.defs.map(q => '<div class="mono">' + defStr(q) + '</div>').join(''));
}
function stateHTML(f, row) {
  const n = Math.max(...varsOf(f)), as = [];
  for (let i = 1; i <= n; i++) if (row.A[i] !== undefined) as.push(V[i - 1] + ' = ' + (row.A[i] ? 'T' : 'F'));
  const rem = row.cs.filter(c => c !== 'T').map(c => c === 'F' ? '<b class="bad">F</b>' : clauseStr(c));
  return '<div class="expr">' + cnfStr(f) + '</div><div class="state">Assigned: <b>' + (as.join(', ') || 'nothing yet') + '</b><br>Remaining: ' + rem.join(' ∧ ') + '</div>';
}
function gDNext() {
  const { f, tr } = goodDPLL(pick([3, 4])), rows = tr.rows.filter(r => r.a.k !== 'sat'), r = pick(rows), a = r.a;
  const open = r.cs.filter(c => c !== 'T' && c !== 'F'), lits = [...new Set(open.flat())];
  const isUnit = l => open.some(c => c.length === 1 && c[0] === l);
  const right = a.k === 'unit' ? 'unit: ' + L(a.lit) : a.k === 'pure' ? 'pure: ' + L(a.lit) : a.k === 'case' ? 'case split (nothing is forced)' : 'Contradiction → backtrack';
  const pool = [];
  lits.forEach(l => { if (!isUnit(l)) pool.push('unit: ' + L(l)); if (lits.includes(-l)) pool.push('pure: ' + L(l)); });
  if (a.k !== 'conflict') pool.push('Contradiction → backtrack');
  if (a.k === 'unit' || a.k === 'pure') pool.push('case split (nothing is forced)');
  const why = a.k === 'unit' ? '(' + L(a.lit) + ') is a unit clause, so ' + L(a.lit) + ' must be true.' : a.k === 'pure' ? V[Math.abs(a.lit) - 1] + ' only appears as ' + L(a.lit) + ' in the remaining clauses, so setting it that way only helps (and there are no unit clauses).' : a.k === 'case' ? 'No unit clauses and every variable appears both ways, so you must guess.' : a.both ? 'Both (' + L(a.both) + ') and (' + L(-a.both) + ') remain, so one of them must fail.' : 'A clause has become F.';
  return mk('dpll', 'Next DPLL step? (unit → pure → split)' + stateHTML(f, r), right, shuffle(pool), why);
}
function gDAssign() {
  const f = randCNF(3, 4 + rnd(2), [2, 3]), v = 1 + rnd(3), val = Math.random() < .5;
  const show = A => { const cs = cells(f, A).filter(c => c !== 'T'); return cs.length ? cs.map(c => c === 'F' ? '( )' : clauseStr(c)).join(' ∧ ') : 'T (all satisfied)'; };
  const right = show({ [v]: val }), opp = show({ [v]: !val });
  const dropAll = f.filter(c => !c.some(l => Math.abs(l) === v)); const dropStr = dropAll.length ? dropAll.map(clauseStr).join(' ∧ ') : 'T (all satisfied)';
  const keepSat = f.map(c => c.filter(l => Math.abs(l) !== v)).map(c => c.length ? clauseStr(c) : '( )').join(' ∧ ');
  return mk('dpll', 'Set <b>' + V[v - 1] + ' = ' + (val ? 'T' : 'F') + '</b>. What remains?<div class="expr">' + cnfStr(f) + '</div>', right, [opp, dropStr, keepSat],
    'Clauses containing ' + L(val ? v : -v) + ' become T and disappear. In the others, delete ' + L(val ? -v : v) + ' (it is false).');
}
function gDResult() {
  const n = 3, { f, tr } = goodDPLL(n), ms = models(f, n);
  if (ms.length > (1 << n) - 3) return null;
  const right = tr.res ? '{' + envStr(tr.res, n) + '}' : 'Unsatisfiable';
  const non = shuffle(allEnvs(n).filter(e => !evalCNF(f, e))).map(e => '{' + envStr(e, n) + '}');
  const wrong = tr.res ? ['Unsatisfiable', ...non] : non;
  return mk('dpll', 'DPLL result?<div class="expr">' + cnfStr(f) + '</div>', right, wrong, traceTable(f, tr, tr.rows.length));
}
function gCELit() {
  const p = ceLitProblem(); if (!p) return null;
  const opts = p.cands.map(l => cubeStr([l]));
  return mk('ce', 'Pick ☐ so expr2 is a CE of expr1.<div class="expr">expr1 = ' + p.s1 + '<br>expr2 = (' + cubeStr(p.c1) + ') ∨ (☐ ∧ x)</div>', cubeStr([p.ok]), opts.filter(o => o !== cubeStr([p.ok])),
    ceMap(p.e1, [p.c1, [p.ok, 3]]) + '<p class="note">Shaded columns = expr1. Every shaded column needs a 1, and no 1 may sit in an unshaded column.</p>' +
    p.cands.map(l => { const r = ceCheck(p.e1, [p.c1, [l, 3]]); return '<div class="mono">☐ = ' + cubeStr([l]) + ': cond 1 ' + (r.c1 ? '✓' : '✗') + ', cond 2 ' + (r.c2 ? '✓' : '✗') + '</div>'; }).join(''));
}
const CE_OPTS = ['Yes', 'No: condition 1 fails only', 'No: condition 2 fails only', 'No: both conditions fail'];
function gCECheck() {
  const [s1, e1] = pick(E1S), cs2 = [randCube([1, 2, 3]), randCube([1, 2, 3])];
  if (!cs2.some(c => c.some(l => Math.abs(l) === 3))) cs2[1].push(pick([3, -3]));
  const r = ceCheck(e1, cs2), idx = r.c1 && r.c2 ? 0 : !r.c1 && r.c2 ? 1 : r.c1 && !r.c2 ? 2 : 3;
  const lines = [];
  r.bad1.forEach(e => lines.push('Column ab = ' + abStr(e) + ' satisfies expr1 but has no 1 → condition 1 fails.'));
  if (r.bad2.length) lines.push('Red squares are 1s of expr2 outside expr1 → condition 2 fails.');
  if (!lines.length) lines.push('Every shaded column has a 1, and every 1 is shaded. Both hold.');
  return mk('ce', 'Is expr2 a CE of expr1?<div class="expr">expr1 = ' + s1 + '<br>expr2 = ' + dnfStr(cs2) + '</div>', CE_OPTS[idx], CE_OPTS.filter((_, i) => i !== idx),
    ceMap(e1, cs2) + lines.map(l => '<p class="note">' + l + '</p>').join(''));
}
const GENS = [[gStatic, 9], [gKmapCount, 2], [gClauseZeros, 1], [gNegCube, 1], [gEnvSat, 1], [gTGate, 2], [gTCount, 1], [gTDefs, 1], [gDNext, 2], [gDAssign, 1], [gDResult, 1], [gCELit, 2], [gCECheck, 2]];
function genQ(topic) {
  for (let g = 0; g < 400; g++) {
    const tot = GENS.reduce((s, x) => s + x[1], 0); let r = Math.random() * tot, fn = GENS[0][0];
    for (const [f, w] of GENS) { r -= w; if (r < 0) { fn = f; break; } }
    const q = fn();
    if (q && (!topic || topic === 'all' || q.t === topic)) return q;
  }
  return null;
}
const TOPICS = { basics: 'Basics', kmap: 'K-maps', cnf: 'CNF from K-map', tseitin: 'Tseitin', dpll: 'DPLL', ce: 'Cons. extension', lattice: 'Weaker/stronger & lattices', fsm: 'Mealy & Kripke', satapp: 'SAT uses' };
function parseCNF(s) {
  s = s.replace(/[∧&*^]/g, '&').replace(/[∨|+]/g, '|').replace(/[¬~!]/g, '-').replace(/\s+/g, '');
  if (!s) return null;
  const f = [];
  for (let part of s.split('&')) {
    part = part.replace(/[()]/g, ''); if (!part) return null;
    const c = [];
    for (const t of part.split('|')) { const m = /^(-*)([a-d])$/.exec(t); if (!m) return null; const v = 'abcd'.indexOf(m[2]) + 1; c.push(m[1].length % 2 ? -v : v); }
    f.push(c);
  }
  return f;
}
if (typeof module !== 'undefined') module.exports = { V, L, cnfStr, clauseStr, models, dpll, traceTable, tseitin, gate, exprStr, randTree, ceCheck, ceLitProblem, genQ, GENS, STATIC, parseCNF, E1S, randCNF, evalCNF, allEnvs, goodDPLL, treeSVG, kmap4, cnfMap, ceMap };
