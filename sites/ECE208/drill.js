// Tap-to-build drill: Tseitin, CNF/DNF from K-map, construct-a-CNF.
const N4 = ['a', 'b', 'c', 'd'];
const bse = l => l.replace('¬', '');
const isN = l => l[0] === '¬';
function allE(names) { const r = []; for (let m = 0; m < 1 << names.length; m++) { const e = {}; names.forEach((v, i) => e[v] = !!(m >> (names.length - 1 - i) & 1)); r.push(e); } return r; }
const litT = (l, e) => !!e[bse(l)] !== isN(l);
const evalG = (gs, e, dnf) => dnf ? gs.some(g => g.every(l => litT(l, e))) : gs.every(g => g.some(l => litT(l, e)));
const nVars = gs => [...new Set(gs.flat().map(bse))];
function sameFn(g1, d1, g2, d2) { const ns = [...new Set(nVars(g1).concat(nVars(g2)))]; return allE(ns).every(e => evalG(g1, e, d1) === evalG(g2, e, d2)); }
const nSat = (gs, dnf) => allE(N4).filter(e => evalG(gs, e, dnf)).length;
const fmt = (gs, dnf) => gs.length ? gs.map(g => (g.length > 1 || gs.length > 1 ? '(' : '') + g.join(dnf ? ' ∧ ' : ' ∨ ') + (g.length > 1 || gs.length > 1 ? ')' : '')).join(dnf ? ' ∨ ' : ' ∧ ') : (dnf ? 'F' : 'T');
// cubes over a-d: value 0/1/2(don't care)
const ALLC = (() => { const r = []; for (let m = 0; m < 81; m++) { const c = []; let x = m; for (let i = 0; i < 4; i++) { c.push(x % 3); x = Math.floor(x / 3); } r.push(c); } return r; })();
const inC = (c, e) => c.every((v, i) => v === 2 || (v === 1) === e[N4[i]]);
function comb(a, k, ok, s, acc) { s = s || 0; acc = acc || []; if (acc.length === k) return ok(acc) ? acc.slice() : null; for (let i = s; i < a.length; i++) { acc.push(a[i]); const r = comb(a, k, ok, i + 1, acc); acc.pop(); if (r) return r; } return null; }
function minCover(tgt) {
  const E = allE(N4), T = E.filter(tgt); if (!T.length) return [];
  const imp = ALLC.filter(c => E.every(e => !inC(c, e) || tgt(e)));
  const sub = (c, d) => c.every((v, i) => d[i] === 2 || d[i] === v);
  const pr = imp.filter(c => !imp.some(d => d !== c && sub(c, d) && !sub(d, c)));
  for (let k = 1; k <= pr.length; k++) { const r = comb(pr, k, s => T.every(e => s.some(c => inC(c, e)))); if (r) return r; }
}
const cubeClause = c => c.map((v, i) => v === 2 ? null : v === 1 ? '¬' + N4[i] : N4[i]).filter(Boolean);
const cubeTerm = c => c.map((v, i) => v === 2 ? null : v === 1 ? N4[i] : '¬' + N4[i]).filter(Boolean);
function mapOf(fn) { return kmap4(e => fn({ a: e[1], b: e[2], c: e[3], d: e[4] })); }
const plainMap = f => mapOf(e => f(e) ? { t: '1', c: 'one' } : { t: '0', c: 'z0' });
function diffMap(gs, dnf, f) { return mapOf(e => { const u = evalG(gs, e, dnf); return { t: u ? '1' : '0', c: u === f(e) ? (u ? 'one' : 'z0') : 'bad' }; }); }
const RV = (ok, msg) => ({ ok, msg });

function tGate() {
  const n = 2 + rnd(2), ins = shuffle(N4.slice()).slice(0, n).sort().map(v => Math.random() < .35 ? '¬' + v : v);
  const op = pick(['and', 'or']), x = 'x' + (1 + rnd(3)), right = gate(x, op, ins);
  return { mode: 'tgate', dnf: false, keys: ins.map(bse).concat([x]),
    q: 'Tseitin clauses for<div class="expr">' + x + ' ⇔ ' + ins.join(OP[op]) + '</div>',
    ans: fmt(right) + '<p class="note">' + (op === 'or' ? 'OR: long clause (¬x ∨ every input), then (x ∨ ¬input) for each input.' : 'AND: long clause (x ∨ every input negated), then (¬x ∨ input) for each input.') + ' ' + (n + 1) + ' clauses.</p>',
    check: gs => sameFn(gs, false, right, false) ? RV(true, gs.length === n + 1 ? 'Correct.' : 'Equivalent, but the standard form has ' + (n + 1) + ' clauses.') : RV(false, 'Not equivalent to x ⇔ (…). Check the signs on x.') };
}
// [prompt, answer groups, isDNF, truth fn, note]; p/q/r/X get renamed per question
const RULES = [
  ['p ⇒ q', [['¬p', 'q']], 0, g => !g('p') || g('q'), 'Only false when p=T, q=F.'],
  ['¬(p ⇒ q)', [['p'], ['¬q']], 0, g => g('p') && !g('q'), 'The one row where ⇒ fails.'],
  ['p ⇔ q', [['¬p', 'q'], ['p', '¬q']], 0, g => g('p') === g('q'), 'p ⇒ q and q ⇒ p.'],
  ['p ⇔ q', [['p', 'q'], ['¬p', '¬q']], 1, g => g('p') === g('q'), 'Both true or both false.'],
  ['p ⊕ q', [['p', 'q'], ['¬p', '¬q']], 0, g => g('p') !== g('q'), 'At least one true, and not both.'],
  ['p ⊕ q', [['p', '¬q'], ['¬p', 'q']], 1, g => g('p') !== g('q'), 'Exactly one true.'],
  ['¬(p ⇔ q)', [['p', 'q'], ['¬p', '¬q']], 0, g => g('p') !== g('q'), '¬⇔ is ⊕.'],
  ['¬(p ∧ q)', [['¬p', '¬q']], 0, g => !(g('p') && g('q')), 'De Morgan: flip ∧↔∨, negate each.'],
  ['¬(p ∨ q)', [['¬p'], ['¬q']], 0, g => !(g('p') || g('q')), 'De Morgan: two unit clauses.'],
  ['p ∨ (q ∧ r)', [['p', 'q'], ['p', 'r']], 0, g => g('p') || (g('q') && g('r')), 'Distribute ∨ over ∧.'],
  ['p ∧ (q ∨ r)', [['p', 'q'], ['p', 'r']], 1, g => g('p') && (g('q') || g('r')), 'Distribute ∧ over ∨.'],
  ['(p ∧ q) ∨ (p ∧ r)', [['p'], ['q', 'r']], 0, g => (g('p') && g('q')) || (g('p') && g('r')), 'Factor out p: p ∧ (q ∨ r).'],
  ['(p ∨ q) ∧ (p ∨ r)', [['p'], ['q', 'r']], 1, g => (g('p') || g('q')) && (g('p') || g('r')), 'Factor out p: p ∨ (q ∧ r).'],
  ['p ∨ (p ∧ q)', [['p']], 0, g => g('p') || (g('p') && g('q')), 'Absorption: just p.'],
  ['p ∧ (p ∨ q)', [['p']], 0, g => g('p') && (g('p') || g('q')), 'Absorption: just p.'],
  ['p ∨ (¬p ∧ q)', [['p', 'q']], 0, g => g('p') || (!g('p') && g('q')), 'Distribute: (p ∨ ¬p) ∧ (p ∨ q) = p ∨ q.'],
  ['p ⇒ (q ⇒ r)', [['¬p', '¬q', 'r']], 0, g => !g('p') || !g('q') || g('r'), 'Same as (p ∧ q) ⇒ r.'],
  ['(p ∧ q) ⇒ r', [['¬p', '¬q', 'r']], 0, g => !(g('p') && g('q')) || g('r'), '¬(p ∧ q) ∨ r.'],
  ['(p ∨ q) ⇒ r', [['¬p', 'r'], ['¬q', 'r']], 0, g => !(g('p') || g('q')) || g('r'), '(¬p ∧ ¬q) ∨ r, then distribute.'],
  ['p ⇒ (q ∧ r)', [['¬p', 'q'], ['¬p', 'r']], 0, g => !g('p') || (g('q') && g('r')), '¬p ∨ (q ∧ r), then distribute.'],
  ['p ⇒ (q ∨ r)', [['¬p', 'q', 'r']], 0, g => !g('p') || g('q') || g('r'), 'One clause.'],
  ['X ⇔ ¬p', [['¬X', '¬p'], ['X', 'p']], 0, g => g('X') === !g('p'), 'X and p always differ.'],
  ['X ⇔ (p ⊕ q)', [['¬X', 'p', 'q'], ['¬X', '¬p', '¬q'], ['X', '¬p', 'q'], ['X', 'p', '¬q']], 0, g => g('X') === (g('p') !== g('q')), 'XOR gate: 4 clauses, one per row that must be blocked.'],
];
function tRule() {
  const [pr, ref, dnf, fn, note] = pick(RULES);
  const ls = shuffle(N4.slice()).slice(0, 3).sort(), M = { p: ls[0], q: ls[1], r: ls[2], X: 'x1' };
  const sub = s => s.replace(/[pqrX]/g, ch => M[ch]);
  const R = ref.map(g => g.map(sub));
  const keys = ['p', 'q', 'r', 'X'].filter(ch => pr.includes(ch)).map(ch => M[ch]);
  return { mode: 'rules', dnf: !!dnf, keys, ref: R, fn: e => fn(ch => !!e[M[ch]]),
    q: 'Rewrite as <b>' + (dnf ? 'DNF' : 'CNF') + '</b>:<div class="expr">' + sub(pr) + '</div>',
    ans: fmt(R, !!dnf) + '<p class="note">' + sub(note) + '</p>',
    check: gs => !sameFn(gs, !!dnf, R, !!dnf) ? RV(false, 'Not equivalent.') : gs.length > R.length ? RV(false, 'Equivalent, but it fits in ' + R.length + '.') : RV(true, 'Correct.') };
}
function kmTask(dnf) {
  for (;;) {
    let gs;
    if (dnf) { gs = []; const m = 2 + rnd(2); while (gs.length < m) { const k = 1 + rnd(3); gs.push(shuffle(N4.slice()).slice(0, k).sort().map(v => Math.random() < .5 ? v : '¬' + v)); } }
    else gs = randCNF(4, 2 + rnd(2), [1, 2, 2, 3, 3], true).map(c => c.map(L));
    const f = e => evalG(gs, e, dnf), s = nSat(gs, dnf);
    if (s < 3 || s > 13) continue;
    const best = minCover(dnf ? f : e => !f(e)).map(dnf ? cubeTerm : cubeClause);
    if (best.length > 2) continue;
    return { mode: dnf ? 'dnf' : 'cnf', dnf, keys: N4,
      q: (dnf ? 'Write a <b>DNF</b> (OR of cubes) with the fewest cubes. Cover the <b>1s</b>.' : 'Write a <b>CNF</b> with the fewest clauses. Cover the <b>0s</b>, then negate each cube.') + plainMap(f),
      ans: fmt(best, dnf) + '<p class="note">Minimum: ' + best.length + (dnf ? ' cubes.' : ' clauses.') + '</p>',
      check: u => !sameFn(u, dnf, gs, dnf) ? RV(false, 'Wrong squares (red):' + diffMap(u, dnf, f)) : u.length > best.length ? RV(false, 'Equivalent, but the minimum is ' + best.length + '. Use bigger rectangles.') : RV(true, 'Correct and minimal (' + best.length + ').') };
  }
}
function tBuild() {
  const v = rnd(5);
  if (v === 0) {
    const k = pick([1, 2, 2]), need = 1 << k, ex = allE(N4.slice(0, k)).map(e => N4.slice(0, k).map(x => e[x] ? '¬' + x : x));
    return { mode: 'build', dnf: false, keys: N4, q: 'Make an <b>unsatisfiable</b> CNF over a–d using only <b>' + k + '-literal</b> clauses, with the <b>fewest</b> clauses.',
      ans: fmt(ex) + '<p class="note">Each ' + k + '-literal clause zeroes 2<sup>' + (4 - k) + '</sup> = ' + (16 >> k) + ' squares, so you need 16 / ' + (16 >> k) + ' = ' + need + ' with no overlap.</p>',
      check: gs => gs.some(g => g.length !== k) ? RV(false, 'Every clause must have exactly ' + k + ' literals.') : nSat(gs) ? RV(false, nSat(gs) + ' squares are still 1:' + diffMap(gs, false, () => false)) : gs.length > need ? RV(false, 'UNSAT, but ' + need + ' clauses is enough.') : RV(true, 'Correct: ' + need + ' clauses.') };
  }
  const k = pick([2, 2, 1]), fixed = v !== 4;
  for (;;) {
    const m = fixed ? 2 + rnd(2) : 1 + rnd(3);
    const gs = randCNF(4, m, [k], true).map(c => c.map(L)), s = nSat(gs);
    if (s === 0 || s === 16) continue;
    return { mode: 'build', dnf: false, keys: N4,
      q: 'Build a CNF over a–d with ' + (fixed ? '<b>exactly ' + m + '</b> clauses' : '<b>any number</b> of clauses') + ', each with exactly <b>' + k + '</b> literal' + (k > 1 ? 's' : '') + ', that has exactly <b>' + s + '</b> satisfying environments.',
      ans: 'One answer: ' + fmt(gs) + plainMap(e => evalG(gs, e)) + '<p class="note">Each ' + k + '-literal clause zeroes ' + (16 >> k) + ' squares. You need ' + (16 - s) + ' zeros, so plan the overlaps.</p>',
      check: u => u.some(g => g.length !== k) ? RV(false, 'Every clause must have exactly ' + k + ' literals.') : fixed && u.length !== m ? RV(false, 'Need exactly ' + m + ' clauses (you have ' + u.length + ').') : nSat(u) !== s ? RV(false, 'Yours has ' + nSat(u) + ', need ' + s + ':' + plainMap(e => evalG(u, e))) : RV(true, 'Correct: ' + s + ' satisfying environments.' + plainMap(e => evalG(u, e))) };
  }
}
const DMODES = { rules: ['Rewrite', tRule], tgate: ['Tseitin gate', tGate], cnf: ['K-map→CNF', () => kmTask(false)], dnf: ['K-map→DNF', () => kmTask(true)], build: ['# sat envs', tBuild] };
function genDrill(m) { return DMODES[m === 'mix' ? pick(['rules', 'rules', 'rules', 'tgate', 'tgate', 'cnf', 'dnf', 'build']) : m][1](); }
