(function(){
function pz(pts){var s='<svg viewBox="0 0 300 220" width="300" height="220"><rect x="20" y="10" width="130" height="200" fill="#eef8f1"/><rect x="150" y="10" width="130" height="200" fill="#fdeeee"/><line x1="20" y1="110" x2="280" y2="110" stroke="#888"/><line x1="150" y1="10" x2="150" y2="210" stroke="#888"/><text x="26" y="26" font-size="12" fill="#2a8a4a">stable (Re &lt; 0)</text><text x="186" y="26" font-size="12" fill="#c03030">unstable</text><text x="262" y="126" font-size="12">Re</text><text x="156" y="22" font-size="12">Im</text>';
pts.forEach(function(p){var x=150+p[0]*30,y=110-p[1]*30;s+='<path d="M'+(x-6)+' '+(y-6)+'L'+(x+6)+' '+(y+6)+'M'+(x+6)+' '+(y-6)+'L'+(x-6)+' '+(y+6)+'" stroke="'+(p[2]||'#222')+'" stroke-width="2.5"/>'+(p[3]?'<text x="'+(x+8)+'" y="'+(y-8)+'" font-size="11">'+p[3]+'</text>':'')});return s+'</svg>'}
var fb='<svg viewBox="0 0 420 150" width="420" height="150"><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="#333"/></marker></defs><text x="8" y="54" font-size="14">X</text><line x1="24" y1="50" x2="88" y2="50" stroke="#333" marker-end="url(#ar)"/><circle cx="100" cy="50" r="12" fill="#fff" stroke="#333"/><text x="80" y="40" font-size="12">+</text><text x="104" y="76" font-size="14">−</text><line x1="112" y1="50" x2="170" y2="50" stroke="#333" marker-end="url(#ar)"/><rect x="172" y="30" width="80" height="40" rx="6" fill="#e8eefb" stroke="#2f5fd0"/><text x="204" y="55" font-size="15">G</text><line x1="252" y1="50" x2="380" y2="50" stroke="#333" marker-end="url(#ar)"/><text x="386" y="54" font-size="14">Y</text><line x1="320" y1="50" x2="320" y2="120" stroke="#333"/><line x1="320" y1="120" x2="252" y2="120" stroke="#333" marker-end="url(#ar)"/><rect x="172" y="100" width="80" height="40" rx="6" fill="#fff4e0" stroke="#c98a1a"/><text x="204" y="125" font-size="15">H</text><line x1="172" y1="120" x2="100" y2="120" stroke="#333"/><line x1="100" y1="120" x2="100" y2="64" stroke="#333" marker-end="url(#ar)"/></svg>';
var elem='<svg viewBox="0 0 470 150" width="470" height="150"><g font-size="13"><text x="20" y="20" font-weight="600">L with i(0⁻)</text><path d="M30 40 v15 c10 0 10 10 0 10 c10 0 10 10 0 10 c10 0 10 10 0 10 v15" fill="none" stroke="#222" stroke-width="2"/><circle cx="30" cy="125" r="11" fill="#fff" stroke="#222"/><text x="22" y="129" font-size="11">+−</text><text x="46" y="80">sL</text><text x="46" y="129">L·i(0⁻)</text><text x="180" y="20" font-weight="600">C with v(0⁻)</text><line x1="190" y1="40" x2="190" y2="66" stroke="#222" stroke-width="2"/><line x1="176" y1="66" x2="204" y2="66" stroke="#222" stroke-width="2.5"/><line x1="176" y1="74" x2="204" y2="74" stroke="#222" stroke-width="2.5"/><line x1="190" y1="74" x2="190" y2="114" stroke="#222" stroke-width="2"/><circle cx="190" cy="125" r="11" fill="#fff" stroke="#222"/><text x="182" y="129" font-size="11">+−</text><text x="210" y="74">1/(sC)</text><text x="210" y="129">v(0⁻)/s</text><text x="340" y="20" font-weight="600">R</text><path d="M350 40 l8 6 l-16 8 l16 8 l-16 8 l16 8 l-16 8 l8 6 v40" fill="none" stroke="#222" stroke-width="2"/><text x="370" y="80">R</text></g></svg>';
window.POST={course:'ECE 207',key:'ece207-post',scope:'Chapter 3 · Laplace transform, H(s), s-domain circuits, stability',units:[
{id:'lap',title:'Laplace & properties',sub:'The transform table and the rules',
steps:[
h`<h3>What it is</h3>\[X(s)=\int_{0^-}^{\infty}x(t)e^{-st}\,dt\]<p>It turns derivatives into multiplication by s, so ODEs become algebra. Starting at \(0^-\) means an impulse at t = 0 is included and the initial conditions are the values just <b>before</b> the input hits.</p>`+tbl([['x(t) (times u(t))','X(s)'],[h`\(\delta(t)\)`,h`\(1\)`],[h`\(u(t)\)`,h`\(1/s\)`],[h`\(t\)`,h`\(1/s^2\)`],[h`\(e^{-at}\)`,h`\(1/(s+a)\)`],[h`\(te^{-at}\)`,h`\(1/(s+a)^2\)`],[h`\(\cos\omega t\)`,h`\(s/(s^2+\omega^2)\)`],[h`\(\sin\omega t\)`,h`\(\omega/(s^2+\omega^2)\)`]]),
h`<h3>Properties</h3>`+tbl([['time','s-domain'],[h`\(\dot x\)`,h`\(sX-x(0^-)\)`],[h`\(\ddot y\)`,h`\(s^2Y-sy(0^-)-\dot y(0^-)\)`],[h`\(\int_0^t x\)`,h`\(X/s\)`],[h`\(e^{-at}x(t)\)`,h`\(X(s+a)\) (shift in s)`],[h`\(x(t-t_0)u(t-t_0)\)`,h`\(e^{-st_0}X(s)\)`],[h`\(x*h\)`,h`\(XH\)`]])+h`<p>Example: \(e^{-t}\cos2t\to\dfrac{s+1}{(s+1)^2+4}\). Replace every s in the cos transform with s + 1.</p>`,
h`<h3>Initial and final value</h3><div class="rule">\(x(0^+)=\lim_{s\to\infty}sX(s)\) (X strictly proper).<br>\(x(\infty)=\lim_{s\to0}sX(s)\), valid only if all poles of sX are in the left half plane.</div><p>\(X=\dfrac5{s(s+2)}\): \(x(\infty)=5/2\).</p><div class="warn">FVT on \(1/(s-1)\) gives 0, but the signal blows up. Check the poles first.</div>`],
qs:[
{q:h`\(\mathcal L\{\cos3t\,u(t)\}\)?`,o:[h`\(\dfrac{s}{s^2+9}\)`,h`\(\dfrac{3}{s^2+9}\)`,h`\(\dfrac{s}{s^2+3}\)`,h`\(\dfrac{1}{s+3}\)`],a:0,w:h`cos goes to s over \(s^2+\omega^2\).`},
{q:h`\(\mathcal L\{e^{-t}\sin2t\}\)?`,o:[h`\(\dfrac{2}{(s+1)^2+4}\)`,h`\(\dfrac{s+1}{(s+1)^2+4}\)`,h`\(\dfrac{2}{(s-1)^2+4}\)`,h`\(\dfrac{2}{s^2+4}\)`],a:0,w:h`Take \(2/(s^2+4)\) and replace s with s + 1.`},
{q:h`\(\mathcal L\{\dot y\}\)?`,o:[h`\(sY-y(0^-)\)`,h`\(sY\)`,h`\(sY+y(0^-)\)`,h`\(Y/s\)`],a:0,w:h`The initial condition comes in with a minus sign.`},
{q:h`\(\mathcal L\{\ddot y\}\)?`,o:[h`\(s^2Y-sy(0^-)-\dot y(0^-)\)`,h`\(s^2Y-y(0^-)-\dot y(0^-)\)`,h`\(s^2Y-s\dot y(0^-)-y(0^-)\)`,h`\(s^2Y\)`],a:0,w:h`The s multiplies y(0⁻), not y′(0⁻).`},
{q:h`\(\mathcal L\{x(t-2)u(t-2)\}\)?`,o:[h`\(e^{-2s}X(s)\)`,h`\(X(s-2)\)`,h`\(e^{2s}X(s)\)`,h`\(X(s+2)\)`],a:0,w:h`A delay in time multiplies by an exponential in s.`},
{q:h`\(\mathcal L\{te^{-3t}\}\)?`,o:[h`\(\dfrac1{(s+3)^2}\)`,h`\(\dfrac1{s^2+3}\)`,h`\(\dfrac{1}{s+3}\)`,h`\(\dfrac{3}{(s+3)^2}\)`],a:0,w:h`Take \(1/s^2\) and shift s to s + 3.`},
{q:h`\(X=\dfrac5{s(s+2)}\). \(x(\infty)\)?`,o:[h`\(5/2\)`,h`\(0\)`,h`\(5\)`,h`\(\infty\)`],a:0,w:h`sX = 5/(s+2), evaluated at 0. The pole at −2 is fine.`},
{q:h`\(X=\dfrac{2s+1}{s^2+3s+2}\). \(x(0^+)\)?`,o:[h`\(2\)`,h`\(1/2\)`,h`\(0\)`,h`\(1\)`],a:0,w:h`\(sX\to2s^2/s^2=2\) as s goes to infinity.`},
{q:h`Convolution in time becomes what in s?`,o:[h`Multiplication`,h`Convolution`,h`Addition`,h`Division`],a:0,w:h`That is why ZSR = H(s)X(s).`},
{q:h`Can you use the FVT on \(X=\dfrac1{s-1}\)?`,o:[h`No, the pole is in the right half plane`,h`Yes, the answer is 0`,h`Yes, the answer is −1`,h`Only for t > 1`],a:0,w:h`\(e^t\) has no final value.`}]},
{id:'pf',title:'Inverse (partial fractions)',sub:'Back to time',
steps:[
h`<h3>Distinct real poles: cover-up</h3><p>\(\dfrac{s+3}{(s+1)(s+2)}=\dfrac A{s+1}+\dfrac B{s+2}\)</p><div class="rule">To find A, cover (s + 1) and plug in s = −1: \(A=\dfrac{-1+3}{-1+2}=2\). For B, cover (s + 2) and plug in s = −2: \(B=\dfrac{1}{-1}=-1\).</div><p>Result: \((2e^{-t}-e^{-2t})u(t)\).</p>`,
h`<h3>Repeated poles</h3><p>\(\dfrac1{s^2(s+1)}=\dfrac A{s^2}+\dfrac Bs+\dfrac C{s+1}\). Cover-up gives A = 1 and C = 1. Then match the \(s^2\) coefficient: B + C = 0, so B = −1.</p><p>Result: \(t-1+e^{-t}\). Each power of a repeated pole gets its own term.</p>`,
h`<h3>Complex poles and the rest</h3><p>Complete the square: \(\dfrac1{s^2+2s+5}=\dfrac1{(s+1)^2+4}=\tfrac12\cdot\dfrac2{(s+1)^2+4}\to\tfrac12e^{-t}\sin2t\).</p><p><b>Improper</b> (deg num ≥ deg den): long divide first. \(\dfrac{s+3}{s+1}=1+\dfrac2{s+1}\to\delta(t)+2e^{-t}\).</p><p><b>Delay</b>: \(\dfrac{e^{-2s}}{s+1}\to e^{-(t-2)}u(t-2)\). Invert without the exponential, then shift.</p>`],
qs:[
{q:h`\(\mathcal L^{-1}\dfrac1{(s+1)(s+2)}\)?`,o:[h`\(e^{-t}-e^{-2t}\)`,h`\(e^{-t}+e^{-2t}\)`,h`\(e^{-2t}-e^{-t}\)`,h`\(te^{-t}\)`],a:0,w:h`A = 1, B = −1.`},
{q:h`\(\dfrac{s+3}{(s+1)(s+2)}\): A for \(\tfrac{A}{s+1}\)?`,o:[h`\(2\)`,h`\(1\)`,h`\(-1\)`,h`\(3\)`],a:0,w:h`(−1 + 3)/(−1 + 2).`},
{q:h`\(\mathcal L^{-1}\dfrac1{s(s+1)}\)?`,o:[h`\(1-e^{-t}\)`,h`\(e^{-t}\)`,h`\(1+e^{-t}\)`,h`\(te^{-t}\)`],a:0,w:h`1/s − 1/(s+1).`},
{q:h`\(\mathcal L^{-1}\dfrac{s+3}{s+1}\)?`,o:[h`\(\delta(t)+2e^{-t}\)`,h`\(2e^{-t}\)`,h`\(e^{-t}+3\)`,h`\(\delta(t)+3e^{-t}\)`],a:0,w:h`Long divide: 1 + 2/(s+1).`},
{q:h`\(\mathcal L^{-1}\dfrac1{(s+1)^2+4}\)?`,o:[h`\(\tfrac12e^{-t}\sin2t\)`,h`\(e^{-t}\sin2t\)`,h`\(e^{-t}\cos2t\)`,h`\(\tfrac12e^{t}\sin2t\)`],a:0,w:h`sin needs ω = 2 on top, so divide by 2.`},
{q:h`\(\mathcal L^{-1}\dfrac{e^{-3s}}{s}\)?`,o:[h`\(u(t-3)\)`,h`\(e^{-3t}\)`,h`\(u(t+3)\)`,h`\(\delta(t-3)\)`],a:0,w:h`Unit step delayed by 3.`},
{q:h`\(\dfrac1{s^2(s+1)}\): the coefficient on 1/s?`,o:[h`\(-1\)`,h`\(1\)`,h`\(0\)`,h`\(2\)`],a:0,w:h`B + C = 0 with C = 1.`},
{q:h`Before partial fractions on \(\dfrac{s^2}{s^2+3s+2}\), you must?`,o:[h`Long divide`,h`Complete the square`,h`Use the FVT`,h`Nothing`],a:0,w:h`Equal degrees make it improper, so a constant (an impulse in time) comes out.`},
{q:h`\(\mathcal L^{-1}\dfrac{s+2}{(s+2)^2+9}\)?`,o:[h`\(e^{-2t}\cos3t\)`,h`\(e^{-2t}\sin3t\)`,h`\(e^{2t}\cos3t\)`,h`\(\cos3t\)`],a:0,w:h`s + 2 on top matches the shifted cos form exactly.`}]},
{id:'ode',title:'ODEs: ZIR, ZSR, H(s)',sub:'Solve a whole ODE in one go',
steps:[
h`<h3>Recipe</h3><ol><li>Transform both sides, keeping the initial conditions.</li><li>Collect: \(Q(s)Y=P(s)X+\text{(IC terms)}\).</li><li>\(Y=\underbrace{\tfrac{\text{IC terms}}{Q(s)}}_{\text{ZIR}}+\underbrace{\tfrac{P(s)}{Q(s)}X}_{\text{ZSR}}\)</li><li>Partial fractions, then invert.</li></ol><div class="rule">\(Q(D)y=P(D)x\ \Rightarrow\ H(s)=\dfrac{P(s)}{Q(s)}\). ZSR = HX. Impulse response h(t) = \(\mathcal L^{-1}H\).</div>`,
h`<h3>Example (ZIR)</h3><p>\(\ddot y+3\dot y+2y=0\), \(y(0^-)=1\), \(\dot y(0^-)=0\).</p>\[(s^2Y-s)+3(sY-1)+2Y=0\Rightarrow Y=\frac{s+3}{(s+1)(s+2)}\]<p>So \(y=2e^{-t}-e^{-2t}\). Check: y(0) = 1 and \(\dot y(0)=-2+2=0\). ✓</p>`,
h`<h3>Step response</h3><p>\(H=\dfrac1{s+2}\) with x = u(t): \(Y=\dfrac1{s(s+2)}=\tfrac12\left(\tfrac1s-\tfrac1{s+2}\right)\to\tfrac12(1-e^{-2t})\).</p><p>The final value is H(0) = 1/2, the <b>DC gain</b>.</p><div class="warn">H(s) assumes zero initial conditions. The initial conditions belong only to the ZIR.</div>`],
qs:[
{q:h`\((D+2)y=x\), \(y(0^-)=3\), x = 0. y(t)?`,o:[h`\(3e^{-2t}\)`,h`\(e^{-2t}\)`,h`\(3e^{2t}\)`,h`\(\tfrac32e^{-2t}\)`],a:0,w:h`(s + 2)Y − 3 = 0.`},
{q:h`\((D^2+3D+2)y=(D+3)x\). H(s)?`,o:[h`\(\dfrac{s+3}{s^2+3s+2}\)`,h`\(\dfrac{s^2+3s+2}{s+3}\)`,h`\(\dfrac1{s^2+3s+2}\)`,h`\(s+3\)`],a:0,w:h`P over Q.`},
{q:h`H = 1/(s+2), unit step input. y(∞)?`,o:[h`\(1/2\)`,h`\(1\)`,h`\(2\)`,h`\(0\)`],a:0,w:h`DC gain H(0).`},
{q:h`The impulse response h(t) is?`,o:[h`\(\mathcal L^{-1}\{H(s)\}\)`,h`\(\mathcal L^{-1}\{H/s\}\)`,h`\(H(0)\)`,h`The ZIR`],a:0,w:h`An impulse has X = 1, so Y = H.`},
{q:h`H(s) is defined with initial conditions?`,o:[h`Zero`,h`Any`,h`Equal to y(0⁺)`,h`Equal to 1`],a:0,w:h`The transfer function describes the zero-state response.`},
{q:h`\(\ddot y+3\dot y+2y=0\), y(0⁻) = 1, y′(0⁻) = 0. Y(s)?`,o:[h`\(\dfrac{s+3}{(s+1)(s+2)}\)`,h`\(\dfrac{s}{(s+1)(s+2)}\)`,h`\(\dfrac{1}{(s+1)(s+2)}\)`,h`\(\dfrac{s+1}{(s+1)(s+2)}\)`],a:0,w:h`The IC terms are s·1 + 3·1.`},
{q:h`Total response = ?`,o:[h`ZIR + ZSR`,h`ZIR × ZSR`,h`ZSR only`,h`h(t) * ZIR`],a:0,w:h`Linearity.`},
{q:h`H = 1/(s+1), x = \(e^{-2t}u\). ZSR?`,o:[h`\(e^{-t}-e^{-2t}\)`,h`\(e^{-2t}-e^{-t}\)`,h`\(te^{-t}\)`,h`\(e^{-3t}\)`],a:0,w:h`\(Y=\dfrac1{(s+1)(s+2)}\).`}]},
{id:'circ',title:'s-domain circuits',sub:'Impedances and IC sources',
steps:[
h`<h3>Element models</h3>`+fig(elem)+tbl([['element','impedance','initial condition source (series)'],['R','R','none'],['L','sL',h`voltage \(L\,i(0^-)\)`],['C',h`\(1/(sC)\)`,h`voltage \(v(0^-)/s\)`]])+h`<p>Then treat everything like resistors: series adds, parallel uses product over sum, dividers, KVL, KCL.</p>`,
h`<h3>RC low-pass</h3><p>Series R and C with output across C:</p>\[H=\frac{1/(sC)}{R+1/(sC)}=\frac1{1+sRC}\]<p>With R = C = 1 and a step input: \(V_c=\dfrac1{s(s+1)}\to1-e^{-t}\).</p><p>RL series, current: \(I=\dfrac{V}{R+sL}\).</p>`,
h`<h3>Mesh plus Cramer</h3><p>Two loops give a 2×2 system in \(I_1,I_2\):</p>\[\begin{pmatrix}a&b\\c&d\end{pmatrix}\begin{pmatrix}I_1\\I_2\end{pmatrix}=\begin{pmatrix}V_1\\V_2\end{pmatrix},\quad I_2=\frac{aV_2-cV_1}{ad-bc}\]<div class="warn">Initial-condition sources get KVL signs like any other source, so draw their polarity before writing the equation.</div>`],
qs:[
{q:h`Impedance of an inductor in s?`,o:[h`\(sL\)`,h`\(1/(sL)\)`,h`\(L\)`,h`\(L/s\)`],a:0,w:h`v = L di/dt becomes sL·I.`},
{q:h`Capacitor with v(0⁻) = 4 V. Series source?`,o:[h`\(4/s\)`,h`\(4\)`,h`\(4s\)`,h`\(4C\)`],a:0,w:h`A constant voltage becomes v(0⁻)/s.`},
{q:h`L = 2 H with i(0⁻) = 3 A. Series source value?`,o:[h`\(6\)`,h`\(3/s\)`,h`\(6/s\)`,h`\(2/3\)`],a:0,w:h`L·i(0⁻), an impulse-like term with no 1/s.`},
{q:h`RC with output across C. H(s)?`,o:[h`\(\dfrac1{1+sRC}\)`,h`\(\dfrac{sRC}{1+sRC}\)`,h`\(1+sRC\)`,h`\(\dfrac{R}{1+sRC}\)`],a:0,w:h`Voltage divider.`},
{q:h`RC with output across R. Behaviour?`,o:[h`High-pass, \(\dfrac{sRC}{1+sRC}\)`,h`Low-pass`,h`All-pass`,h`Integrator`],a:0,w:h`At DC the capacitor blocks, so the output is 0.`},
{q:h`R = C = 1 with a unit step input. \(v_C(t)\)?`,o:[h`\(1-e^{-t}\)`,h`\(e^{-t}\)`,h`\(t\)`,h`\(1+e^{-t}\)`],a:0,w:h`\(1/(s(s+1))\).`},
{q:h`C = 0.5 F. Impedance?`,o:[h`\(2/s\)`,h`\(0.5s\)`,h`\(1/(2s)\)`,h`\(2s\)`],a:0,w:h`1/(0.5s).`},
{q:h`2 Ω in parallel with an inductor of 1 H. Impedance?`,o:[h`\(\dfrac{2s}{s+2}\)`,h`\(2+s\)`,h`\(\dfrac{s+2}{2s}\)`,h`\(\dfrac{2}{s+2}\)`],a:0,w:h`Product over sum.`}]},
{id:'stab',title:'Stability',sub:'Read it off the poles',
steps:[
h`<h3>Where the poles are</h3>`+fig(pz([[-1,0,'#2a8a4a'],[-2,0,'#2a8a4a'],[-1,2,'#2a8a4a','−1±2j'],[-1,-2,'#2a8a4a'],[1,0,'#c03030','+1'],[0,1.5,'#c98a1a','±1.5j'],[0,-1.5,'#c98a1a']]))+tbl([['roots of Q','verdict'],['all Re < 0','asymptotically stable'],['simple roots on the jω axis, the rest Re < 0','marginally stable'],['any Re > 0, or repeated on the jω axis','unstable']]),
h`<h3>BIBO vs asymptotic</h3><div class="rule"><b>Asymptotic</b>: characteristic roots (all roots of Q, before cancelling) have Re < 0.<br><b>BIBO</b>: poles of H after cancelling have Re < 0 <b>and</b> deg P ≤ deg Q.</div><p>Asymptotically stable (with deg P ≤ deg Q) ⇒ BIBO stable. The converse fails when an unstable root cancels:</p>\[H=\frac{s-1}{(s-1)(s+2)}=\frac1{s+2}\]<p>This H is BIBO stable, but the internal mode \(e^t\) still exists, so the system is not asymptotically stable.</p>`,
h`<h3>Why deg P ≤ deg Q</h3><p>H = s is a differentiator. Feed it \(\sin(t^2)\), which is bounded, and the output \(2t\cos(t^2)\) is unbounded.</p><p>Marginal case: a pole at 0 (integrator) is not BIBO, because a bounded step gives a ramp. Poles at ±jω are not BIBO either, because input at that ω resonates.</p>`],
qs:[
{q:h`Q(s) = (s+1)(s+3). Stability?`,o:[h`Asymptotically stable`,h`Marginal`,h`Unstable`,h`Can't tell`],a:0,w:h`Roots at −1 and −3.`},
{q:h`\(Q=s^2+4\). Stability?`,o:[h`Marginally stable`,h`Stable`,h`Unstable`,h`BIBO stable`],a:0,w:h`Simple roots at ±2j.`},
{q:h`\(Q=(s^2+4)^2\)?`,o:[h`Unstable`,h`Marginally stable`,h`Stable`,h`BIBO only`],a:0,w:h`Repeated roots on the jω axis give t·sin terms, which grow.`},
{q:h`\(H=\dfrac{s-1}{(s-1)(s+2)}\). BIBO? Asymptotic?`,o:[h`BIBO yes, asymptotic no`,h`Both yes`,h`Both no`,h`BIBO no, asymptotic yes`],a:0,w:h`The root at +1 cancels in H but is still a characteristic root.`},
{q:h`\(Q=s^2+2s+5\)?`,o:[h`Stable`,h`Unstable`,h`Marginal`,h`Needs initial conditions`],a:0,w:h`Roots −1 ± 2j have Re < 0.`},
{q:h`H = 1/s. BIBO stable?`,o:[h`No`,h`Yes`,h`Only for t > 0`,h`Yes if the input is periodic`],a:0,w:h`A step input gives an unbounded ramp.`},
{q:h`\(H=\dfrac{s^2}{s+1}\). BIBO?`,o:[h`No, deg P > deg Q`,h`Yes, the pole is at −1`,h`Marginal`,h`Yes if s > 0`],a:0,w:h`It contains a differentiator term.`},
{q:h`Q has a root at +0.1 and every other root has Re < 0?`,o:[h`Unstable`,h`Stable`,h`Marginal`,h`Stable because it is close to 0`],a:0,w:h`A single right-half-plane root is enough.`},
{q:h`Asymptotic stability depends on?`,o:[h`All roots of Q(s)`,h`Poles of H after cancellation`,h`Zeros of P`,h`The input`],a:0,w:h`It is an internal property of the system.`}]},
{id:'blk',title:'Block diagrams',sub:'Series, parallel, feedback',
steps:[
h`<h3>Three rules</h3>`+tbl([['connection','overall'],['series',h`\(G_1G_2\)`],['parallel',h`\(G_1+G_2\)`],['negative feedback',h`\(\dfrac{G}{1+GH}\)`],['positive feedback',h`\(\dfrac{G}{1-GH}\)`]])+fig(fb)+h`<p>Derivation: \(E=X-HY\) and \(Y=GE\), so \(Y(1+GH)=GX\).</p>`,
h`<h3>Examples</h3><p>An integrator 1/s with unity feedback gives \(\dfrac{1/s}{1+1/s}=\dfrac1{s+1}\).</p><p>\(G=\dfrac K{s+1}\) with unity feedback gives \(\dfrac{K}{s+1+K}\). The pole is at −(1 + K), so the system is stable for K > −1.</p><div class="rule">To build \(Q(D)y=P(D)x\) from blocks: chain integrators (1/s each) and feed the outputs back with the Q coefficients.</div>`],
qs:[
{q:h`G = 1/s, H = 1, negative feedback?`,o:[h`\(\dfrac1{s+1}\)`,h`\(\dfrac1{s-1}\)`,h`\(\dfrac{s}{s+1}\)`,h`\(\dfrac1s\)`],a:0,w:h`G/(1 + G).`},
{q:h`Series blocks \(\tfrac1{s+1}\) and \(\tfrac1{s+2}\)?`,o:[h`\(\dfrac1{(s+1)(s+2)}\)`,h`\(\dfrac{2s+3}{(s+1)(s+2)}\)`,h`\(\dfrac1{2s+3}\)`,h`\(\dfrac{1}{s+3}\)`],a:0,w:h`Multiply.`},
{q:h`The same two blocks in parallel?`,o:[h`\(\dfrac{2s+3}{(s+1)(s+2)}\)`,h`\(\dfrac1{(s+1)(s+2)}\)`,h`\(\dfrac{2}{s+3}\)`,h`\(\dfrac{s+3}{(s+1)(s+2)}\)`],a:0,w:h`Add the fractions.`},
{q:h`G = K/(s+1), unity negative feedback. Closed-loop pole?`,o:[h`\(-(1+K)\)`,h`\(-1\)`,h`\(-K\)`,h`\(K-1\)`],a:0,w:h`Denominator s + 1 + K.`},
{q:h`Positive feedback formula?`,o:[h`\(\dfrac G{1-GH}\)`,h`\(\dfrac G{1+GH}\)`,h`\(G+H\)`,h`\(GH\)`],a:0,w:h`The sign in the loop flips.`},
{q:h`G = 2/s with feedback H = 3 (negative)?`,o:[h`\(\dfrac2{s+6}\)`,h`\(\dfrac2{s+3}\)`,h`\(\dfrac{6}{s+6}\)`,h`\(\dfrac{2}{s+2}\)`],a:0,w:h`\(\dfrac{2/s}{1+6/s}\).`},
{q:h`The basic block for building ODEs?`,o:[h`Integrator 1/s`,h`Differentiator s`,h`Delay`,h`Squarer`],a:0,w:h`Integrators are physically realizable and well behaved.`}]},
{id:'freq',title:'Frequency response',sub:'Sinusoid in, sinusoid out',
steps:[
h`<h3>The rule</h3><div class="rule">For a stable H: \(x=A\cos(\omega t+\theta)\Rightarrow y_{ss}=A|H(j\omega)|\cos(\omega t+\theta+\angle H(j\omega))\).</div><p>Same frequency. The magnitude is scaled by |H| and the phase is shifted by ∠H. Just plug s = jω.</p>`,
h`<h3>Example</h3><p>\((D+1)y=x\), x = cos t. \(H(j1)=\dfrac1{1+j}\), so \(|H|=\dfrac1{\sqrt2}\) and \(\angle H=-45^\circ\).</p>\[y_{ss}=\tfrac1{\sqrt2}\cos(t-\pi/4)\]<p>\(3\cos(2t+30^\circ)\) through \(\dfrac2{s+2}\): \(|H(j2)|=\dfrac2{\sqrt8}=\dfrac1{\sqrt2}\) and the angle is −45°, giving \(\tfrac3{\sqrt2}\cos(2t-15^\circ)\).</p>`,
h`<h3>Reading H</h3>`+tbl([['H','ω → 0','ω → ∞','type'],[h`\(\dfrac{a}{s+a}\)`,'1','0','low-pass'],[h`\(\dfrac{s}{s+a}\)`,'0','1','high-pass']])+h`<p>H(0) is the DC gain. For \(|a+jb|\) use \(\sqrt{a^2+b^2}\), and for the angle use atan(b/a). For a fraction, subtract the denominator angle.</p><div class="warn">This only holds for the steady state of a <b>stable</b> system. The transients die out first.</div>`],
qs:[
{q:h`H = 1/(s+1), x = cos t. Amplitude of y?`,o:[h`\(1/\sqrt2\)`,h`\(1/2\)`,h`\(1\)`,h`\(\sqrt2\)`],a:0,w:h`|1/(1 + j)|.`},
{q:h`Same system. Phase of y?`,o:[h`\(-45^\circ\)`,h`\(45^\circ\)`,h`\(-90^\circ\)`,h`\(0^\circ\)`],a:0,w:h`−atan(1).`},
{q:h`H = 2/(s+2), x = 3cos(2t + 30°). y_ss?`,o:[h`\(\tfrac3{\sqrt2}\cos(2t-15^\circ)\)`,h`\(3\cos(2t-15^\circ)\)`,h`\(\tfrac3{\sqrt2}\cos(2t+75^\circ)\)`,h`\(\tfrac32\cos(2t-15^\circ)\)`],a:0,w:h`|H| = 1/√2 and ∠H = −45°.`},
{q:h`\(H=\dfrac s{s+1}\). Gain at ω = 0?`,o:[h`\(0\)`,h`\(1\)`,h`\(1/\sqrt2\)`,h`\(\infty\)`],a:0,w:h`High-pass.`},
{q:h`Output frequency for input cos 5t?`,o:[h`\(5\)`,h`Depends on H`,h`\(5|H|\)`,h`\(0\)`],a:0,w:h`LTI systems never change the frequency.`},
{q:h`H = 4/(s+2), constant input 3. y_ss?`,o:[h`\(6\)`,h`\(12\)`,h`\(3\)`,h`\(4\)`],a:0,w:h`DC gain H(0) = 2.`},
{q:h`When does the frequency-response formula apply?`,o:[h`Stable system, steady state`,h`Any system, any time`,h`Only at t = 0`,h`Only for unstable systems`],a:0,w:h`The transients must decay.`},
{q:h`\(|H(j\omega)|\) for \(H=\dfrac1{s+3}\) at ω = 4?`,o:[h`\(1/5\)`,h`\(1/7\)`,h`\(1/4\)`,h`\(1/25\)`],a:0,w:h`|3 + 4j| = 5.`}]}
]};
})();
