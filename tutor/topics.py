"""topics.json: the learning path per course. Each topic points at its lecture notes (file + optional pages)."""
import json
from pathlib import Path
N252 = 'Lecture Notes/'
def L252(*ns):
    import glob, os
    out = []
    for n in ns:
        f = glob.glob(str(Path(__file__).resolve().parents[1] / 'ECE252' / N252 / f'L{n:02d}-*.pdf'))
        out.append({'file': N252 + os.path.basename(sorted(f)[0])})
    return out
def N203(*ns):
    import glob, os
    return [{'file': 'Lecture Notes/letter_sol/' + os.path.basename(glob.glob(str(Path(__file__).resolve().parents[1] / f'ECE203/Lecture Notes/letter_sol/{n:02d}_*.pdf'))[0])} for n in ns]
S224 = 'ECE224 - Complete Lecture Slides - Fall 2026.pdf'
def P224(a, b): return [{'file': S224, 'pages': [a, b]}]
C208 = 'Current Course/slides/'
T = {
'ECE252': [
 ('Before the midterm', [
  ('c', 'C toolkit, syscalls, files', 'Pointers, errno, open/read/write', L252(1, 2, 3)),
  ('proc', 'Processes & fork', 'fork, exec, wait, zombies', L252(4, 5)),
  ('ipc', 'IPC: signals, pipes, shared memory, queues', 'Which to use when', L252(6, 9)),
  ('sock', 'Sockets', 'getaddrinfo, connect, bind/listen/accept, send/recv', L252(7, 8)),
  ('thr', 'Threads', 'pthread_create/join/detach, cancellation, cleanup', L252(10, 11)),
  ('sem', 'Atomicity & semaphores', 'Races, critical sections, sem_wait/post', L252(12, 13))]),
 ('After the midterm', [
  ('pat', 'Synchronization patterns', 'Signal, rendezvous, mutex, multiplex, barrier', L252(14)),
  ('pc', 'Producer–consumer', 'Bounded buffer and the ordering trap', L252(15)),
  ('rw', 'Readers–writers', 'Lightswitch, starvation, rwlock', L252(16)),
  ('dl', 'Deadlock', 'Four conditions, philosophers, prevention', L252(17)),
  ('avoid', 'Deadlock avoidance', 'Safe states, Banker’s algorithm', L252(18)),
  ('detect', 'Detection & recovery', 'E/A/C/R, wait-for graphs, victims', L252(19)),
  ('classic', 'Advanced problems', 'Pizza makers, barbershop, H₂O', L252(20)),
  ('cv', 'Condition variables & atomics', 'while-wait, signal vs broadcast, CAS', L252(21)),
  ('tools', 'Valgrind & Helgrind', 'Reading memory and race reports', L252(22)),
  ('dist', 'Distributed agreement', 'Two generals, Byzantine generals', L252(23)),
  ('fs', 'File-system concurrency', 'Lock files, flock, fcntl, journalling', L252(24, 25)),
  ('sel', 'select & poll', 'One thread, many descriptors', L252(26)),
  ('curl', 'cURL multi', 'Many transfers, one thread', L252(27)),
  ('aio', 'AIO & libevent', 'Completion vs readiness', L252(28, 29))])],
'ECE208': [
 ('Before the midterm', [
  ('logic', 'Propositional logic & CNF', 'Laws, normal forms, Tseitin, conservative extension', [{'file': C208 + 'ch02-prelim/ch02-prelim-notes.pdf'}]),
  ('sat', 'SAT solving & DPLL', 'Unit propagation, pure literals, applications', [{'file': C208 + 'ch03-sat/ch03-sat-notes.pdf'}]),
  ('fsm', 'FSMs & Kripke structures', 'Mealy machines, paths, properties', [{'file': C208 + 'ch04-fsm/ch04-fsm-notes.pdf'}])]),
 ('After the midterm', [
  ('symb', 'Symbolic model checking', 'Next-state relations, images, reachability', [{'file': C208 + 'ch05-symb/ch05-symb-notes.pdf'}]),
  ('esbmc', 'ESBMC', 'assert, assume, unroll vs induction, counterexamples', [{'file': C208 + 'ch06-esbmc/ch06-esbmc-notes.pdf'}]),
  ('invcode', 'Loop invariants', 'The three verification obligations', [{'file': C208 + 'ch07-invar/ch07-invar-notes.pdf'}]),
  ('invreg', 'Invariant regions', 'Strongest, weakest, inductive', [{'file': C208 + 'ch07-invar/ch07-invar-notes.pdf'}]),
  ('req', 'Requirements in logic', 'Quantifiers over arrays, weak specs', [{'file': C208 + 'ch07-invar/ch07-invar-notes.pdf'}]),
  ('conc', 'Concurrency', 'New in chapter 8: interleavings and proofs', [{'file': C208 + 'ch08-conc/ch08a-conc-raw.pdf'}])])],
'ECE203': [
 ('Before the midterm', [
  ('count', 'Counting & axioms', 'Sample spaces, permutations, combinations', N203(2, 3, 4)),
  ('condp', 'Conditional probability & Bayes', 'Multiplication rule, total probability, independence', N203(5, 6, 7)),
  ('drv', 'Discrete random variables', 'pmf, E, Var, binomial, Poisson, geometric', N203(8, 9, 10, 11, 12, 13, 14)),
  ('crv', 'Continuous random variables', 'pdf, uniform, normal, exponential, transformations', N203(15, 16, 17, 18, 19, 20, 21))]),
 ('After the midterm', [
  ('joint', 'Joint distributions', 'Joint pdfs, marginals, regions', N203(22, 23, 24)),
  ('indep', 'Independence of RVs', 'Factoring, min and max', N203(25)),
  ('sum', 'Sums & convolution', 'Density of X + Y', N203(26)),
  ('cond', 'Conditional distributions & expectation', 'Tower rule, total variance, random sums', N203(27, 33, 34, 35)),
  ('bvn', 'Bivariate normal', 'Linear combinations, conditioning', N203(28, 37)),
  ('jac', 'Transformations', 'Jacobians and change of variables', N203(29)),
  ('cov', 'Covariance & correlation', 'Expectation of sums, indicators', N203(30, 31, 32)),
  ('mgf', 'Moment generating functions', 'Moments, sums, identifying distributions', N203(36)),
  ('limit', 'Limit theorems', 'Markov, Chebyshev, CLT', N203(38, 39))])],
'ECE207': [
 ('Before the midterm', [
  ('sig', 'Signals & system properties', 'Linearity, time invariance, causality, energy', [{'file': 'Lecture Notes/Chapter 1.pdf'}]),
  ('lti', 'LTI systems & convolution', 'Impulse response, convolution, ZIR and ZSR', [{'file': 'Lecture Notes/Chapter 2.pdf'}])]),
 ('After the midterm', [
  ('lap', 'Laplace transform', 'Pairs, properties, initial and final value', [{'file': 'Lecture Notes/Chapter 3.pdf'}]),
  ('pf', 'Partial fractions & ODEs', 'Inverting, ZIR + ZSR, H(s)', [{'file': 'Lecture Notes/Chapter 3.pdf'}]),
  ('circ', 's-domain circuits & stability', 'Impedances with initial conditions, BIBO vs asymptotic', [{'file': 'Lecture Notes/Chapter 3.pdf'}]),
  ('dt', 'Discrete-time systems', 'Difference equations, convolution sum', [{'file': 'Lecture Notes/Chapter 4.pdf'}]),
  ('z', 'The z-transform', 'ROC, inverse, system response', [{'file': 'Lecture Notes/Chapter 4.pdf'}]),
  ('fs', 'Fourier series', 'Harmonics through filters, Parseval', [{'file': 'Lecture Notes/Chapter 5.pdf'}]),
  ('ft', 'Fourier transform', 'Properties, filtering, energy', [{'file': 'Lecture Notes/Chapter 6.pdf'}])])],
'ECE224': [
 ('Before the midterm', [
  ('emb', 'Embedded systems & I/O', 'Devices, interfaces, the big picture', P224(13, 84)),
  ('syncm', 'Polling & interrupts', 'Synchronization timing, words per block', P224(85, 129)),
  ('org', 'Computer organization & memory maps', 'Buses, decoding, address bits', P224(130, 156)),
  ('drv', 'Output drivers', 'Tri-state, open collector, pull-ups', P224(157, 205)),
  ('par', 'Parallel interfacing', 'Handshakes, timing, metastability', P224(206, 254)),
  ('ecc', 'Error detection & Hamming codes', 'Parity, distance, syndromes', P224(255, 299))]),
 ('After the midterm', [
  ('usb', 'Serial basics & USB', 'Baud vs bit rate, USB packets', P224(300, 315)),
  ('enc', 'Line encodings', 'NRZ, NRZI, Manchester', P224(316, 335)),
  ('sync', 'Synchronous serial', 'Shared clocks, block sync, bit stuffing', P224(336, 352)),
  ('async', 'Asynchronous serial', 'Frames, BISYNC, HDLC, RS-232', P224(353, 430)),
  ('dac', 'DACs & conversion errors', 'LSB, R-2R, DNL, INL, monotonicity', P224(431, 468)),
  ('adc', 'ADC types', 'Ramp, SAR, flash, dual slope', P224(469, 497)),
  ('aper', 'Aperture & sample-and-hold', 'How fast can the input change?', P224(498, 510)),
  ('bus', 'Bus timing', 'Synchronous, interlocked, semi-synchronous, wait states', P224(511, 529)),
  ('arb', 'Bus arbitration', 'Daisy chains, 2/3/4-wire, priority', P224(530, 585)),
  ('dma', 'DMA', 'Modes, addressing, cost', P224(586, 607))])],
}
out = {}
for c, groups in T.items():
    out[c] = [{'id': i, 'title': t, 'sub': s, 'group': g, 'sources': src} for g, items in groups for (i, t, s, src) in items]
(Path(__file__).parent / 'topics.json').write_text(json.dumps(out, indent=1, ensure_ascii=False))
root = Path(__file__).resolve().parents[1]
for c, ts in out.items():
    missing = [s['file'] for t in ts for s in t['sources'] if not (root / c / s['file']).exists()]
    print(c, len(ts), 'topics', 'missing:', missing)
