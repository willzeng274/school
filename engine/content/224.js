(function(){
function wave(bits,labels,title){var W=40,x0=60,hi=30,lo=80,n=bits.length,w=x0+n*W+20;var s='<svg viewBox="0 0 '+w+' 130" width="'+w+'" height="130"><text x="4" y="58" font-size="12" fill="#666">'+(title||'')+'</text>';var d='M'+(x0-30)+' '+hi;var prev=1;bits.forEach(function(b,i){var y=b?hi:lo,x=x0+i*W;if(b!==prev)d+=' L'+x+' '+(prev?hi:lo)+' L'+x+' '+y;d+=' L'+(x+W)+' '+y;prev=b;s+='<line x1="'+x+'" y1="20" x2="'+x+'" y2="92" stroke="#ddd"/><text x="'+(x+W/2)+'" y="110" font-size="11" text-anchor="middle" fill="#444">'+(labels?labels[i]:b)+'</text>'});d+=' L'+(x0+n*W+15)+' '+(prev?hi:lo);return s+'<path d="'+d+'" fill="none" stroke="#2f5fd0" stroke-width="2.5"/></svg>'}
var chain='<svg viewBox="0 0 470 170" width="470" height="170"><defs><marker id="a4" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="#333"/></marker></defs><rect x="10" y="40" width="70" height="50" rx="8" fill="#fdf3e3" stroke="#c98a1a"/><text x="45" y="70" font-size="14" text-anchor="middle">CA</text>'+[0,1,2].map(function(i){var x=130+i*115;return '<rect x="'+x+'" y="40" width="80" height="50" rx="8" fill="#e8eefb" stroke="#2f5fd0"/><text x="'+(x+40)+'" y="70" font-size="13" text-anchor="middle">Dev '+i+'</text><line x1="'+(x-35)+'" y1="55" x2="'+(x-2)+'" y2="55" stroke="#2a8a4a" stroke-width="2" marker-end="url(#a4)"/><line x1="'+(x+40)+'" y1="90" x2="'+(x+40)+'" y2="130" stroke="#c03030" stroke-width="2"/>'}).join('')+'<line x1="80" y1="130" x2="440" y2="130" stroke="#c03030" stroke-width="2"/><line x1="45" y1="90" x2="45" y2="130" stroke="#c03030" stroke-width="2" marker-start="url(#a4)"/><text x="200" y="150" font-size="12" fill="#c03030">BusRequest (wired-OR, shared)</text><text x="90" y="34" font-size="12" fill="#2a8a4a">BusGrant passes Dev 0 → 1 → 2</text></svg>';
var dma='<svg viewBox="0 0 470 170" width="470" height="170"><rect x="10" y="10" width="450" height="22" rx="4" fill="#eee"/><text x="235" y="26" font-size="12" text-anchor="middle">system bus</text>'+[['CPU',20,'#e8eefb'],['Memory',130,'#eef8f1'],['DMAC',240,'#fdf3e3'],['Device',350,'#f3e8fb']].map(function(b){return '<rect x="'+b[1]+'" y="70" width="100" height="56" rx="8" fill="'+b[2]+'" stroke="#888"/><text x="'+(b[1]+50)+'" y="102" font-size="14" text-anchor="middle">'+b[0]+'</text><line x1="'+(b[1]+50)+'" y1="32" x2="'+(b[1]+50)+'" y2="70" stroke="#888" stroke-width="2"/>'}).join('')+'<text x="290" y="145" font-size="11" text-anchor="middle">MAR · BCR · CSR</text><path d="M340 98 L350 98" stroke="#c03030" stroke-width="2"/><text x="345" y="160" font-size="11" fill="#c03030" text-anchor="middle">DMAREQ / DMAACK</text></svg>';

window.POST={course:'ECE 224',key:'ece224-post',scope:'Serial interfacing → analog → buses → arbitration → DMA',units:[
{id:'enc',title:'Baud & line encodings',sub:'NRZ, NRZI, Manchester, symbol rate',
steps:[
h`<h3>Bits vs symbols</h3>
<p><b>Baud</b> = symbols per second. <b>Bit rate</b> = bits per second. One symbol can carry several bits.</p>
<div class="rule">bit rate = baud × (bits per symbol). With \(M\) symbol levels, bits per symbol = \(\log_2 M\).</div>
<p>64-QAM has 64 symbols → 6 bits each → baud = bit rate / 6. Plain two-level signalling: baud = bit rate.</p>`,
h`<h3>Encodings</h3>`+tbl([['Code','Rule','Why'],['NRZ on-off','1 = high, 0 = low','simplest; long runs lose sync, DC offset'],['NRZ bipolar','1 = +V, 0 = −V','no zero level, still runs'],['NRZI','change level for one bit value','USB: <b>0 = transition</b>, 1 = stay'],['Manchester','transition in <b>middle of every bit</b>','receiver recovers clock; double the bandwidth']])+
fig(wave([1,0,1,1,0,0,1],null,'NRZ'))+h`<div class="warn">NRZI still fails on long runs of the "no transition" bit, which is why USB bit-stuffs after six 1s.</div>`],
qs:[
{q:h`9600 bit/s over a 16-level modulation. Baud?`,o:['2400','9600','600','38400'],a:0,w:h`16 levels → 4 bits/symbol. 9600/4 = 2400 baud.`},
{q:h`Which encoding guarantees a transition every bit?`,o:['Manchester','NRZ on-off','NRZI','NRZ bipolar'],a:0,w:h`Manchester puts an edge in the middle of each bit, so the receiver can always recover the clock.`},
{q:h`In USB NRZI, what does a 0 do?`,o:['Toggles the line','Leaves the line unchanged','Drives SE0','Sends a stuff bit'],a:0,w:h`USB NRZI: 0 = transition, 1 = no change. Long 1-runs therefore need stuffing.`},
{q:h`Manchester's main cost?`,o:['About twice the signalling bandwidth','No clock recovery','DC offset on long runs','Needs a parity bit'],a:0,w:h`Up to two transitions per bit doubles the frequency content compared with NRZ.`},
{q:h`Bit rate 60 Mbit/s with 64-QAM. Baud?`,o:['10 Mbaud','60 Mbaud','6 Mbaud','3.75 Mbaud'],a:0,w:h`64 = 2^6 → 6 bits/symbol. 60/6 = 10 Mbaud.`},
{q:h`Why is NRZ on-off bad over a long cable with no clock?`,o:['Long runs of the same bit give no edges to resync on','It needs three voltage levels','It cannot send a 0','It always doubles bandwidth'],a:0,w:h`Without edges the receiver's clock drifts and it miscounts bits.`},
{q:h`NRZI (USB rule) input 1 1 1 0, line starts high. Final level?`,o:['Low','High','SE0','Undefined'],a:0,w:h`1s keep it high; the single 0 toggles it low.`}]},

{id:'async',title:'Async serial (UART)',sub:'Frame, 16× sampling, overhead, errors',
steps:[
h`<h3>The frame</h3><p>Idle line = 1. A frame is <b>start (0)</b>, 7–8 data bits LSB first, optional <b>parity</b>, then ≥1 <b>stop (1)</b>.</p>`+fig(wave([1,0,1,0,1,1,0,0,1,0,1,1],['idle','S','d0','d1','d2','d3','d4','d5','d6','d7','P','stop'],''))+
h`<p>The receiver syncs on the falling edge of the start bit, so each frame re-synchronizes the clocks.</p>`,
h`<h3>16× sampling and clock tolerance</h3>
<p>RX clock = 16× bit rate. After the start edge, wait 8 ticks to land mid-bit, then sample every 16 ticks.</p>
<div class="rule">Allowed drift is half a bit over the frame. Over ~10 bits: 0.5/10 = <b>5%</b> clock mismatch.</div>`,
h`<h3>Overhead and errors</h3>`+tbl([['Case','Overhead'],['8 data, 1 start, 1 stop','2/10 = 20% (best)'],['7 data, parity, 1 start, 2 stop','4/11 = 36.4% (worst)']])+tbl([['Error','Meaning'],['Framing','stop bit read as 0'],['Overrun','new char arrived before old one was read'],['Parity','parity bit wrong'],['Start-bit (false start)','line back to 1 at mid-start sample, so it was noise']])],
qs:[
{q:h`What value is the idle line and the start bit?`,o:['Idle 1, start 0','Idle 0, start 1','Both 1','Both 0'],a:0,w:h`Idle is mark (1). The 1→0 edge of the start bit marks the frame start.`},
{q:h`RX samples at 16× the bit rate. After detecting the start edge, how many ticks until the first sample?`,o:['8','16','4','24'],a:0,w:h`8 ticks lands in the middle of the start bit; after that sample every 16.`},
{q:h`Stop bit sampled as 0. Which error?`,o:['Framing','Overrun','Parity','Start-bit'],a:0,w:h`The frame structure is broken: stop must be 1.`},
{q:h`Overhead of 8 data bits, no parity, 1 start, 1 stop?`,o:['20%','10%','25%','36.4%'],a:0,w:h`2 non-data bits out of 10 total.`},
{q:h`7 data, 1 parity, 1 start, 2 stop. Overhead?`,o:['4/11 ≈ 36.4%','3/10 = 30%','4/7','2/9'],a:0,w:h`Non-data: start + parity + 2 stop = 4 of 11 bits.`},
{q:h`Why can async serial tolerate a ~5% clock mismatch?`,o:['Each frame resyncs on the start edge; drift only needs to stay under ½ bit over ~10 bits','The receiver adjusts its clock with PLL','Parity corrects drift','Stop bits re-time the receiver mid-frame'],a:0,w:h`Error accumulates across the frame only; 0.5 bit / 10 bits = 5%.`},
{q:h`A character arrives before the CPU read the previous one. Error?`,o:['Overrun','Framing','Parity','False start'],a:0,w:h`The receive buffer got overwritten.`},
{q:h`Mid-start sample reads 1. What does the UART do?`,o:['Treat it as noise and go back to waiting','Flag a framing error','Read 8 bits anyway','Flag parity'],a:0,w:h`A real start bit is still 0 at its middle; a glitch is rejected.`}]},

{id:'sync',title:'Synchronous serial',sub:'Bisync, HDLC, bit stuffing, ARQ',
steps:[
h`<h3>Why synchronous</h3><p>Send big blocks with no per-character start/stop, so overhead is low. The clock is recovered from the data or sent alongside.</p>`+tbl([['Protocol','Oriented','Framing'],['Bisync','byte (characters)','SYN chars, STX … ETX/ETB (ETB = 0x17), DLE escapes'],['HDLC','bit','flag <b>01111110</b> at both ends']]),
h`<h3>HDLC bit stuffing</h3><div class="rule">Transmitter: after <b>five 1s</b> in data, insert a 0. Receiver: after five 1s, if the next bit is 0 drop it; if 1, it's a flag.</div>
<p>Data 01111110 → sent 011111010. The flag can then never appear in the data.</p>`,
h`<h3>ARQ (automatic repeat request)</h3>`+tbl([['Scheme','On error'],['Stop-and-wait / NACK','resend the one frame'],['Go-back-N','resend the bad frame and <b>everything after it</b>'],['Selective reject (SREJ)','resend only the bad frame; RX buffers out-of-order']])],
qs:[
{q:h`HDLC sends data 11111111. What goes on the wire (no flags)?`,o:['111110111','11111111','1111101111','111111011'],a:0,w:h`After the fifth 1 insert 0: 11111 0 111.`},
{q:h`HDLC flag?`,o:['01111110','11111111','00000001','10101010'],a:0,w:h`Six 1s between 0s; stuffing keeps six 1s out of data.`},
{q:h`Bisync is…`,o:['Byte/character oriented','Bit oriented','Asynchronous','Manchester-only'],a:0,w:h`It frames with control characters (SYN, STX, ETB, ETX).`},
{q:h`Frames 1–6 sent; 3 bad. Go-back-N resends…`,o:['3,4,5,6','3 only','1–6','4,5,6'],a:0,w:h`Go-back-N discards everything after the error and resends from 3.`},
{q:h`Same case with selective reject?`,o:['3 only','3,4,5,6','1–6','none'],a:0,w:h`SREJ resends just the bad frame; receiver must buffer 4–6.`},
{q:h`Main advantage of synchronous over async serial?`,o:['Much lower overhead for large blocks','No clock needed at all','Simpler hardware','Tolerates any drift without resync'],a:0,w:h`No start/stop per byte; framing cost is per block.`},
{q:h`Receiver sees a 0 followed by six 1s. What is it?`,o:['Part of a flag (or abort), not data','A stuffed 0','A parity bit','A data byte 0x7E'],a:0,w:h`Six 1s can't occur in stuffed data, so it's a flag.`}]},

{id:'usb',title:'USB',sub:'Signalling, packets, transfers',
steps:[
h`<h3>Physical layer</h3><ul><li>Differential pair D+/D−, 90 Ω, noise cancels.</li><li>NRZI, bit stuff after <b>six 1s</b>.</li><li>Packet starts with SYNC 00000001, ends with EOP = SE0 (both lines low).</li><li>Tiered star: host → hubs → devices. Host polls everything.</li></ul>`,
h`<h3>Packets</h3>`+tbl([['Type','Examples','Note'],['Token','SOF, IN, OUT, SETUP','SOF every 1 ms (frame)'],['Data','DATA0/DATA1','payload ≤ 1024 B'],['Handshake','ACK, NAK, STALL','NAK = not ready, STALL = error/halted']])+h`<div class="rule">PID = 4 bits + their complement (8 bits) so corruption is detectable.</div>`,
h`<h3>Transfer types</h3>`+tbl([['Type','Guarantee','Use'],['Control','reliable, setup','enumeration/config'],['Interrupt','bounded latency, polled','keyboard, mouse'],['Bulk','reliable, leftover bandwidth','storage, printer'],['Isochronous','fixed bandwidth, <b>no retry</b>','audio/video']])],
qs:[
{q:h`Webcam stream that must keep a fixed rate and can tolerate lost data. Transfer type?`,o:['Isochronous','Bulk','Control','Interrupt'],a:0,w:h`Isochronous reserves bandwidth and never retries.`},
{q:h`USB flash drive copy?`,o:['Bulk','Isochronous','Interrupt','Control'],a:0,w:h`Must be reliable but timing doesn't matter → bulk.`},
{q:h`Mouse?`,o:['Interrupt','Bulk','Isochronous','Control'],a:0,w:h`Small data with bounded latency; host polls it periodically.`},
{q:h`Device isn't ready for data yet. It replies…`,o:['NAK','STALL','ACK','SOF'],a:0,w:h`NAK = try again later. STALL = halted/unsupported.`},
{q:h`How does USB mark end of packet?`,o:['SE0 (both lines low)','Flag 01111110','Stop bit','SYNC'],a:0,w:h`Single-ended zero is EOP.`},
{q:h`Why is the PID sent with its complement?`,o:['Detect PID corruption','Clock recovery','Bit stuffing','Address the hub'],a:0,w:h`If the two halves aren't complements, the PID is corrupted.`},
{q:h`USB bit stuffing inserts a 0 after how many consecutive 1s?`,o:['6','5','8','4'],a:0,w:h`USB: six. HDLC: five. Easy to swap — don't.`},
{q:h`How often is SOF sent (full speed)?`,o:['Every 1 ms','Every packet','Every 10 ms','Only at enumeration'],a:0,w:h`SOF starts each 1 ms frame.`}]},

{id:'dac',title:'DACs & conversion errors',sub:'LSB, R-2R, offset/gain, DNL/INL',
steps:[
h`<h3>Resolution</h3><div class="rule">\(\text{LSB} = \dfrac{\text{range}}{2^n}\) (some slides use \(2^n-1\); follow the question).</div>
<p>3-bit, 0–3.5 V full scale code 7: LSB = 0.5 V. Dynamic range = \(20\log_{10}(2^n-1)\) dB.</p>`,
h`<h3>DAC types</h3>`+tbl([['Type','Idea','Downside'],['Binary-weighted','resistors R, 2R, 4R … summed','huge resistor ratio, hard to match'],['R-2R ladder','only R and 2R values','more resistors, easy to match']]),
h`<h3>Errors</h3>`+tbl([['Error','Effect','Fix'],['Offset','whole line shifted (additive)','fix <b>first</b>'],['Gain','slope wrong (multiplicative)','after offset'],['DNL','\(\max|V(x{+}1)-V(x)-\text{LSB}|\)','step-size error'],['INL','\(\max|V(x)-V_{ideal}(x)|\)','worst deviation from line']])+h`<div class="warn">A DAC can only be non-monotonic if DNL &gt; 1 LSB (a step goes negative).</div>`],
qs:[
{q:h`10-bit DAC, 0–10.24 V. LSB (range/2^n)?`,o:['10 mV','1 mV','10.24 mV','20 mV'],a:0,w:h`10.24/1024 = 0.01 V.`},
{q:h`Why fix offset before gain?`,o:['Gain is measured as slope from zero; an offset corrupts that measurement','Offset is larger','Gain can never be fixed','Order doesn’t matter'],a:0,w:h`Remove the additive shift first, then the multiplicative error is clean.`},
{q:h`Why is R-2R preferred over binary-weighted?`,o:['Only two resistor values, easy to match','Fewer resistors','Faster settling always','No op-amp needed'],a:0,w:h`Binary-weighted needs ratios like 1:2048, impossible to match precisely.`},
{q:h`Ideal LSB 1 V. Measured steps: 1.0, 0.6, 1.3, 1.1. DNL?`,o:['0.4 LSB','0.3 LSB','1.3 LSB','0.1 LSB'],a:0,w:h`Deviations 0, −0.4, +0.3, +0.1 → max magnitude 0.4.`},
{q:h`Which condition is necessary for non-monotonicity?`,o:['|DNL| > 1 LSB','INL > 1 LSB','Offset > 1 LSB','Gain error > 1%'],a:0,w:h`A step of (1 + DNL) LSB is negative only when DNL &lt; −1 LSB, so the DNL must exceed 1 LSB in size (Bishop: a monotonicity error can only occur when the DNL is greater than 1 LSB). INL, offset and gain error don't reverse a step.`},
{q:h`Every output is 0.2 V too high. Error type?`,o:['Offset','Gain','DNL','INL only'],a:0,w:h`Constant additive shift.`},
{q:h`Dynamic range of an 8-bit converter, about?`,o:['48 dB','8 dB','24 dB','96 dB'],a:0,w:h`20·log10(255) ≈ 48 dB (≈6 dB per bit).`}]},

{id:'adc',title:'ADC types',sub:'Ramp, SAR, flash, dual-slope',
steps:[
h`<h3>Speed vs hardware</h3>`+tbl([['ADC','Conversion time','Hardware'],['Ramp (counter)','up to \(2^n\) clocks','DAC + comparator + counter'],['SAR','\(n\) clocks (binary search)','DAC + comparator + SAR register'],['Flash','1 step','\(2^n-1\) comparators'],['Single-slope','ramp vs input','integrator'],['Dual-slope','slow','integrator, very accurate']]),
h`<h3>SAR binary search</h3><p>Try MSB = 1; if DAC output &gt; input, clear it. Repeat for each bit. 3-bit, 0–8 V, input 5.3 V: try 4 (keep 1), 6 (too big → 0), 5 (keep 1) → 101.</p>`,
h`<h3>Dual-slope</h3><p>Integrate input for fixed time T, then integrate −Vref until back to zero taking time τ.</p><div class="rule">\(V_{in} = \dfrac{\tau}{T} V_{ref}\) — independent of R, C, and clock frequency. Integration also averages out noise.</div>`],
qs:[
{q:h`12-bit SAR ADC. Clock steps per conversion?`,o:['12','4096','4095','1'],a:0,w:h`One bit decided per step.`},
{q:h`8-bit flash ADC. Comparators?`,o:['255','256','8','16'],a:0,w:h`2^n − 1 thresholds.`},
{q:h`Worst-case ramp ADC conversion time, 10 bits?`,o:['1024 clocks','10 clocks','1 clock','2048 clocks'],a:0,w:h`Counter may run all 2^n values.`},
{q:h`Why is dual-slope accurate?`,o:['Result depends only on a time ratio and Vref, not R, C or clock','It uses 2^n comparators','It’s the fastest','It has no integrator'],a:0,w:h`R, C and f cancel in τ/T.`},
{q:h`3-bit SAR, 0–8 V, input 2.7 V. Result?`,o:['010','011','001','100'],a:0,w:h`4? too big→0. 2? keep→1. 3? too big→0. Code 010.`},
{q:h`Fastest ADC?`,o:['Flash','SAR','Dual-slope','Ramp'],a:0,w:h`Single comparison step, at the cost of exponential hardware.`},
{q:h`Dual-slope: T = 20 ms, τ = 5 ms, Vref = 8 V. Vin?`,o:['2 V','32 V','4 V','0.5 V'],a:0,w:h`(5/20)·8 = 2 V.`}]},

{id:'aper',title:'Aperture & sample-and-hold',sub:'How fast can the input change?',
steps:[
h`<h3>Aperture time</h3><p>The input must not move more than a fraction of an LSB (slides: <b>¼ LSB</b>) while the ADC converts.</p>
<div class="rule">Max slope of \(V_p\sin(2\pi f t)\) is \(2\pi f V_p\). Require \(2\pi f V_p \cdot t_a \le \Delta V\).</div>
<p>12-bit, 10 V: LSB ≈ 2.44 mV, ¼ LSB ≈ 0.6 mV. With \(t_a=10\,\mu s\), \(V_p=5\): \(f \le \frac{0.6\text{m}}{2\pi\cdot 5\cdot 10\mu} \approx 2\) Hz. Terrible.</p>`,
h`<h3>Sample-and-hold</h3><p>A switch + capacitor grabs the input in a very short aperture, then holds it steady while the slow ADC converts. Now only the S&amp;H aperture (ns) matters, so f can go up by orders of magnitude.</p>`],
qs:[
{q:h`Why is a 10 µs ADC alone limited to about 2 Hz in the slide example?`,o:['The sine moves more than ¼ LSB during the 10 µs','Nyquist limit','The DAC is too slow','Quantization noise'],a:0,w:h`Max slope × aperture must be ≤ 0.6 mV.`},
{q:h`Purpose of sample-and-hold?`,o:['Freeze the input during conversion with a tiny aperture','Increase resolution','Filter aliasing','Generate Vref'],a:0,w:h`Short aperture capture, then steady input for the converter.`},
{q:h`If aperture time drops 1000×, the max input frequency…`,o:['rises 1000×','drops 1000×','is unchanged','rises √1000×'],a:0,w:h`f ∝ 1/t_a.`},
{q:h`Max slope of \(V_p\sin(2\pi f t)\)?`,o:[h`\(2\pi f V_p\)`,h`\(f V_p\)`,h`\(V_p/(2\pi f)\)`,h`\(2\pi V_p\)`],a:0,w:h`Derivative at the zero crossing.`},
{q:h`Doubling Vp (same ADC) changes max f by…`,o:['×½','×2','×4','none'],a:0,w:h`Slope ∝ f·Vp; keep product fixed.`}]},

{id:'bus',title:'Bus timing',sub:'Sync, async interlocked, semi-sync',
steps:[
h`<h3>Async handshakes</h3>`+tbl([['Scheme','Read time'],['Fully interlocked','\(4t_P+2t_{skew}+t_{select}+t_{access}+t_{setup}\)'],['Partially interlocked','\(2t_P+t_{skew}+t_{select}+t_{access}+t_{delay}\)']])+h`<p>Fully interlocked: every edge waits for the other side's response (MSYN↑ SSYN↑ MSYN↓ SSYN↓), so 4 propagations. Partial drops the return-to-zero wait.</p>`,
h`<h3>Comparison (slide, access = 10)</h3>`+tbl([['Bus','Time'],['Fully interlocked','63'],['Synchronous','133.5 (clock sized for slowest device)'],['Partial','47 / 57 / 67']])+h`<div class="rule">Synchronous = simple, but every transfer pays worst-case. Async adapts to each device. Semi-synchronous = clock + <b>READY/WAIT</b> line so slow devices add cycles.</div><p>A <b>watchdog</b> timer aborts if a slave never answers (otherwise async waits forever).</p>`],
qs:[
{q:h`Why does a fully interlocked read cost 4 tP?`,o:['Four handshake edges each must propagate','Four address bits','Four bus masters','Setup is ×4'],a:0,w:h`MSYN↑, SSYN↑, MSYN↓, SSYN↓.`},
{q:h`Why is the synchronous bus slow in the example?`,o:['Clock period must cover the slowest device every time','More wires','No skew allowance','It interlocks'],a:0,w:h`Worst case paid on every cycle.`},
{q:h`Semi-synchronous adds which signal?`,o:['READY / WAIT','MSYN only','BusGrant','SE0'],a:0,w:h`Slow slaves hold off READY to stretch the cycle.`},
{q:h`Async slave dies mid-transfer. What prevents a hang?`,o:['Watchdog timeout','Parity','Arbitration','Bit stuffing'],a:0,w:h`Interlocked handshake would wait forever.`},
{q:h`Partially interlocked vs fully: what's removed?`,o:['Waiting for the return-to-zero handshake','Address decode','Data setup','Skew entirely'],a:0,w:h`Fewer propagation terms: 2tP + one skew.`},
{q:h`Main advantage of async bus?`,o:['Each device runs at its own speed','Fewer signals','No handshake logic','Deterministic timing'],a:0,w:h`Fast devices aren't held to the slowest.`}]},

{id:'arb',title:'Bus arbitration',sub:'2-wire daisy chain on the final · 3-wire, 4-wire, parallel optional',
steps:[
h`<h3>Centralized daisy chain (2-wire)</h3>`+fig(chain)+h`<ul><li>Any device pulls BusRequest. CA asserts BusGrant into Dev 0.</li><li>A requesting device <b>keeps</b> the grant; others pass it on.</li><li>Priority = closest to CA. A broken device blocks everything below it. Far devices can starve.</li></ul>`,
h`<h3>3-wire (adds BusBusy)</h3><div class="rule">\(BG_0 = \overline{BusBusy}\cdot BusRequest\). Arbitration happens <b>while</b> the current master still uses the bus, so the next master is decided early.</div><p>Side effect: a lower-priority device that requested before a higher one can win that round.</p>`,
h`<h3>Distributed parallel</h3><p>Each device has a priority code driven on shared DMA[3..0] open-collector lines. Devices compare bit by bit from MSB and back off when they see a higher code. Highest code wins, no central arbiter. Pre-emption: a higher-priority request can make the current master release early.</p>`],
qs:[
{q:h`Daisy chain: Dev 1 and Dev 3 request at once. Winner?`,o:['Dev 1','Dev 3','Both','Random'],a:0,w:h`Grant reaches Dev 1 first and stops there.`},
{q:h`Dev 1 fails (doesn't pass grant). Effect?`,o:['Devs below 1 can never get the bus','Only Dev 1 loses','Bus runs faster','Nothing'],a:0,w:h`The grant chain is broken past it.`},
{off:1,q:h`What does the 3rd wire (BusBusy) let the arbiter do?`,o:['Pick the next master while the current one is still transferring','Detect parity errors','Clock the bus','Pre-empt automatically'],a:0,w:h`Overlap arbitration with transfer.`},
{q:h`Weakness of daisy chain fairness?`,o:['Far devices can starve','Needs n grant lines','Needs a clock','Can’t do priority'],a:0,w:h`Fixed priority by position.`},
{off:1,q:h`Parallel arbitration codes 0101 and 0110 compete. Winner?`,o:['0110','0101','tie','depends on position'],a:0,w:h`At bit 2, 0110 has 1 and 0101 has 0, so 0101 backs off.`},
{off:1,q:h`Distributed arbitration's advantage?`,o:['No single arbiter to fail','Fewer wires always','Simpler logic','No priority needed'],a:0,w:h`No central point of failure.`},
{off:1,q:h`In 3-wire, why can a lower-priority device win?`,o:['It requested earlier and was granted before the higher one asked','Priority is reversed','BusBusy inverts the chain','Random backoff'],a:0,w:h`The decision is made early, during the previous transfer.`}]},

{id:'dma',title:'DMA',sub:'Modes, addressing, cost',
steps:[
h`<h3>Why DMA</h3><p>Polling a 256-byte block costs ~256×(2+p) CPU instructions. Interrupts still cost a handler per word. DMA lets a controller move the block; the CPU only sets it up and handles one IRQ.</p>`+fig(dma)+tbl([['Register','Holds'],['MAR','memory address (increments)'],['BCR','byte/word count (decrements)'],['CSR','control/status: direction, mode, done, IRQ enable']]),
h`<h3>Modes</h3>`+tbl([['Mode','Per bus mastership','Effect on CPU'],['Cycle stealing','1 word','CPU slowed a little, all the time'],['Transparent','only when CPU isn’t using bus','zero slowdown, unpredictable rate'],['Burst','whole block (or chunk)','CPU locked out; 1024 words = 64 bursts × 16']]),
h`<h3>Addressing</h3>`+tbl([['Type','Cycles/word','How'],['Implicit (fly-by)','1','DMAACK selects device while MAR addresses memory'],['Dual addressing','2','read from source into DMAC, write to destination']])+h`<p>Steps: system init → block init (MAR, BCR, CSR) → transfers → BCR = 0 → IRQ (block sync).</p>`+tbl([['Method','CPU cycles','Bus cycles'],['Polling','400,000,080','400,000,080'],['Interrupt','25,080','25,080'],['DMA dual','85','4,085'],['DMA implicit','85','3,085']])],
qs:[
{q:h`Which register tells DMA when the block is finished?`,o:['BCR reaches 0','MAR overflows','CSR resets','IRQ line rises first'],a:0,w:h`Count register hits zero → done → IRQ.`},
{q:h`Mode with zero CPU slowdown?`,o:['Transparent','Burst','Cycle stealing','Dual addressing'],a:0,w:h`Only uses bus cycles the CPU isn't using.`},
{q:h`Mode that best suits a fast device with a big block where the CPU can wait?`,o:['Burst','Transparent','Cycle stealing','Polling'],a:0,w:h`Whole block per mastership, minimal arbitration overhead.`},
{q:h`Implicit vs dual addressing bus cycles per word?`,o:['1 vs 2','2 vs 1','1 vs 1','2 vs 4'],a:0,w:h`Dual: read into DMAC then write out.`},
{q:h`Dual-address DMA moves 2,000 words. Setup + interrupt cost 85 CPU cycles. Why does it still use 4,085 bus cycles?`,o:['The CPU only does setup + IRQ, but the bus still carries every word twice (read, then write)','The CPU copies 2,000 words','DMA polls the CPU','The bus runs at half speed'],a:0,w:h`Dual addressing reads each word into the DMA controller and then writes it out: 2 × 2,000 = 4,000 bus cycles, plus the 85 for setup and the interrupt. DMA frees the CPU, not the bus.`},
{q:h`1024 words in burst mode, 16 words per burst. Masterships?`,o:['64','16','1024','1'],a:0,w:h`1024/16.`},
{q:h`What does the CPU write during block init?`,o:['MAR, BCR, CSR','Only data','The device FIFO','Nothing'],a:0,w:h`Start address, count, then control (start).`},
{q:h`Cycle stealing transfers how much per bus grant?`,o:['1 word','Whole block','16 words','Nothing until idle'],a:0,w:h`Grab one cycle, give the bus back.`}]}
]};
})();
