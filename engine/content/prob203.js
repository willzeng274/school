(function(){
var N='Lecture notes (letter_sol) #';
window.PROB={units:{
joint:{read:[[N+'22–24 · joint pmf/pdf, marginals, probabilities over regions']],
notes:['Always <b>sketch the support</b> first. Every limit of integration comes from that picture.','Normalize: \\(\\iint f = 1\\) gives the constant.','Marginal: integrate out the other variable <i>over the support at that x</i>.','\\(P[(X,Y)\\in A]\\): integrate f over A ∩ support. Use the complement when it is smaller.'],
probs:[
{tag:'Constant + region',lvl:'exam-level',q:h`\(f_{XY}(x,y)=c(x+y)\) for \(0 \lt x \lt 1,\ 0 \lt y \lt 2\). (a) Find \(c\). (b) Find \(P[X \lt Y]\). (c) Find \(f_X(x)\).`,
s:h`(a) \(\int_0^1\!\int_0^2 (x+y)\,dy\,dx=\int_0^1 (2x+2)\,dx=3\), so \(c=\tfrac13\).<br>(b) The complement is smaller: \(P[Y \lt X]=\int_0^1\!\int_0^x \tfrac{x+y}{3}\,dy\,dx=\int_0^1 \tfrac{1.5x^2}{3}dx=\tfrac16\), so \(P[X \lt Y]=\tfrac56\).<br>(c) \(f_X(x)=\int_0^2\tfrac{x+y}{3}dy=\tfrac{2x+2}{3}\) for \(0 \lt x \lt 1\).`},
{tag:'Triangle support',lvl:'core',q:h`\((X,Y)\) is uniform on the triangle \(x\ge0,\ y\ge0,\ x+y\le2\). Find \(c\), \(f_X(x)\), and \(P[X+Y\le z]\) for \(0\le z\le 2\).`,
s:h`Area \(=2\), so \(c=\tfrac12\). \(f_X(x)=\int_0^{2-x}\tfrac12dy=\tfrac{2-x}{2}\) on \([0,2]\).<br>\(\{X+Y\le z\}\) is a smaller triangle of area \(z^2/2\), so \(P=\tfrac12\cdot\tfrac{z^2}{2}=\tfrac{z^2}{4}\).`}],
course:'PS6 Q2 · Notes #22–24 examples · HW (non-graded) on joint distributions',
oe:[[h`How do you find a marginal pdf from a joint pdf, and where do the limits come from?`,h`Integrate out the other variable: \(f_X(x)=\int f_{XY}(x,y)\,dy\), with the y-limits read off the support <i>at that fixed x</i>.`],
[h`What is your first move on any joint-pdf question?`,h`Sketch the support region. Constants, marginals and probabilities all come from integrating over it.`]]},
indep:{read:[[N+'25 · independence of jointly distributed RVs']],
notes:['Independent ⇔ the joint factors <b>and</b> the support is a product set (a rectangle). A triangle support means dependent, immediately.','min/max of independent RVs: \\(P[\\max\\le z]=F_X(z)F_Y(z)\\), \\(P[\\min \\gt w]=(1-F_X(w))(1-F_Y(w))\\).','Exponentials: min of independent Exp(λ₁), Exp(λ₂) is Exp(λ₁+λ₂), and \\(P[X \\lt Y]=\\tfrac{\\lambda_1}{\\lambda_1+\\lambda_2}\\).'],
probs:[
{tag:'min / max',lvl:'exam-level',q:h`\(X,Y\) iid \(U(0,1)\). Find the pdf of \(Z=\max(X,Y)\), the pdf of \(W=\min(X,Y)\), \(E[W]\) and \(E[Z]\).`,
s:h`\(F_Z(z)=z^2\), so \(f_Z=2z\) and \(E[Z]=\tfrac23\).<br>\(P[W \gt w]=(1-w)^2\), so \(f_W=2(1-w)\) and \(E[W]=\tfrac13\). Check: \(E[W]+E[Z]=E[X+Y]=1\). ✓`},
{tag:'Exponential race',lvl:'core',q:h`Two bulbs have independent lifetimes \(X\sim\text{Exp}(2)\) and \(Y\sim\text{Exp}(3)\) (per year). Find the distribution of the time until the first failure, and the probability that bulb X fails first.`,
s:h`\(P[\min \gt t]=e^{-2t}e^{-3t}=e^{-5t}\), so \(\min\sim\text{Exp}(5)\), with mean 0.2 years.<br>\(P[X \lt Y]=\int_0^\infty 2e^{-2x}e^{-3x}dx=\tfrac{2}{5}\).`},
{tag:'Explain',lvl:'core',q:h`\(f_{XY}=8xy\) on \(0 \lt y \lt x \lt 1\). It looks like it factors as \(8x\cdot y\). Are \(X\) and \(Y\) independent?`,
s:h`<b>No.</b> The support \(0 \lt y \lt x \lt 1\) is a triangle, so knowing \(X=0.1\) forces \(Y \lt 0.1\). The indicator \(\mathbf 1\{y \lt x\}\) is part of the formula and doesn't factor.`}],
course:'PS6 Q2(c,d), PS6 Q3 (min), PS7 Q2',
oe:[[h`Give the two-part test for independence of continuous \(X,Y\).`,h`The joint pdf factors as \(g(x)h(y)\) <b>and</b> the support is a rectangle (a product set).`],
[h`CDF of \(\max(X,Y)\) and survival function of \(\min(X,Y)\) for independent X, Y?`,h`\(F_{\max}(z)=F_X(z)F_Y(z)\). \(P[\min \gt w]=(1-F_X(w))(1-F_Y(w))\).`]]},
sum:{read:[[N+'26 · sums of independent RVs, convolution']],
notes:['\\(f_{X+Y}(z)=\\int f_X(x)f_Y(z-x)\\,dx\\). The limits come from where <i>both</i> factors are nonzero, so split z into cases.','Known sums: Poisson + Poisson = Poisson. Normal + normal = normal. Exp(λ) + Exp(λ) = Gamma(2, λ). Binomial(n,p) + Binomial(m,p) = Binomial(n+m,p).','Given \\(X+Y=n\\) for Poissons, X is Binomial(n, λ₁/(λ₁+λ₂)).'],
probs:[
{tag:'Convolution',lvl:'exam-level',q:h`\(X,Y\) iid \(U(0,1)\). Find the pdf of \(Z=X+Y\) and \(P[Z\le1.5]\).`,
s:h`\(f_Z(z)=\int_{\max(0,z-1)}^{\min(1,z)}1\,dx\), which is \(z\) on \([0,1]\) and \(2-z\) on \([1,2]\) (a triangle).<br>\(P[Z\le1.5]=1-\tfrac12(0.5)^2=\tfrac78\).`},
{tag:'Poisson split',lvl:'core',q:h`Calls from two sources: \(X\sim\text{Poisson}(2)\), \(Y\sim\text{Poisson}(3)\), independent. Given that 4 calls arrived in total, what is the probability exactly 1 came from source X?`,
s:h`\(X\mid X+Y=4\sim\text{Bin}(4,\tfrac25)\), so \(P=\binom41(0.4)(0.6)^3=0.3456\).`},
{tag:'Gamma',lvl:'core',q:h`\(X,Y\) iid \(\text{Exp}(\lambda)\). Use convolution to find the pdf of \(X+Y\).`,
s:h`\(f(z)=\int_0^z\lambda e^{-\lambda x}\lambda e^{-\lambda(z-x)}dx=\lambda^2 z e^{-\lambda z}\) for \(z \gt 0\), which is Gamma(2, λ).`}],
course:'Notes #26 examples · HW sums',
oe:[[h`Write the convolution formula and say where its limits come from.`,h`\(f_{X+Y}(z)=\int f_X(x)f_Y(z-x)dx\). Integrate over the x-values where both \(f_X(x) \gt 0\) and \(f_Y(z-x) \gt 0\), which usually means cases on z.`],
[h`Name three families that stay in the family when you add independent members.`,h`Poisson (rates add), normal (means and variances add), binomial with the same p (n's add). Also Exp(λ) sums give Gamma.`]]},
cond:{read:[[N+'27, 33–35 · conditional distributions, conditional expectation and variance']],
notes:['\\(f_{Y|X}(y|x)=f_{XY}(x,y)/f_X(x)\\) on the support <i>at that x</i>.','Tower rule: \\(E[Y]=E[E[Y|X]]\\). Law of total variance: \\(\\mathrm{Var}[Y]=E[\\mathrm{Var}(Y|X)]+\\mathrm{Var}(E[Y|X])\\).','Random sums \\(S=\\sum_{i=1}^N X_i\\): \\(E[S]=E[N]E[X]\\), \\(\\mathrm{Var}[S]=E[N]\\mathrm{Var}[X]+\\mathrm{Var}[N]E[X]^2\\).','Products over a random count: condition on N, then use the PGF/MGF of N.'],
probs:[
{tag:'Conditional pdf',lvl:'core',q:h`\(f_{XY}=2\) on \(0 \lt y \lt x \lt 1\). Find \(f_{Y|X}(y|x)\), \(E[Y|X=x]\), and then \(E[Y]\) by conditioning.`,
s:h`\(f_X(x)=2x\). \(f_{Y|X}=\tfrac{2}{2x}=\tfrac1x\) on \(0 \lt y \lt x\), which is uniform on \((0,x)\). \(E[Y|X]=\tfrac X2\), so \(E[Y]=\tfrac12E[X]=\tfrac12\cdot\tfrac23=\tfrac13\).`},
{tag:'Total variance',lvl:'exam-level',q:h`\(Y\sim U(0,2)\), and given \(Y=y\), \(X\sim\text{Poisson}(y)\). Find \(E[X]\) and \(\mathrm{Var}[X]\).`,
s:h`\(E[X|Y]=Y\) and \(\mathrm{Var}(X|Y)=Y\).<br>\(E[X]=E[Y]=1\). \(\mathrm{Var}[X]=E[Y]+\mathrm{Var}[Y]=1+\tfrac{4}{12}=\tfrac43\).`},
{tag:'Random product',lvl:'exam-level',q:h`You start with 1 dollar. \(N\sim\text{Poisson}(\lambda)\) events happen. At each event, independently, your money is multiplied by 1.5 with probability ½, or stays the same. Find the expected final amount.`,
s:h`Each event multiplies by F, with \(E[F]=\tfrac12(1.5)+\tfrac12(1)=1.25\). Given N = n, the factors are independent, so \(E[Y|N=n]=1.25^n\).<br>\(E[Y]=E[1.25^N]=\sum e^{-\lambda}\tfrac{\lambda^n}{n!}1.25^n=e^{\lambda(1.25-1)}=e^{0.25\lambda}\).`},
{tag:'Random sum',lvl:'core',q:h`\(N\sim\text{Poisson}(10)\) customers each spend an independent amount with mean 20 dollars and SD 5 dollars. Find the mean and variance of the total.`,
s:h`\(E[S]=10\cdot20=200\). \(\mathrm{Var}[S]=E[N]\mathrm{Var}[X]+\mathrm{Var}[N]E[X]^2=10\cdot25+10\cdot400=4250\).`}],
course:'PS8 Q1 · PS9 Q2, Q3, Q4 · Notes #33–35',
oe:[[h`State the law of total variance and say which piece is "noise within groups" and which is "variation between groups".`,h`\(\mathrm{Var}[Y]=E[\mathrm{Var}(Y|X)]+\mathrm{Var}(E[Y|X])\). The first term is the average spread within each X. The second is how much the conditional mean moves with X.`],
[h`Mean and variance of a random sum \(\sum_{i=1}^N X_i\)?`,h`\(E=E[N]E[X]\). \(\mathrm{Var}=E[N]\mathrm{Var}[X]+\mathrm{Var}[N](E[X])^2\).`]]},
bvn:{read:[[N+'28, 37 · bivariate and multivariate normal']],
notes:['Linear combinations of jointly Gaussian RVs are Gaussian: find the mean and variance, then standardize.','\\(\\mathrm{Var}[aX+bY]=a^2\\sigma_X^2+b^2\\sigma_Y^2+2ab\\rho\\sigma_X\\sigma_Y\\).','Conditional: \\(X|Y=y\\sim N\\big(\\mu_X+\\rho\\tfrac{\\sigma_X}{\\sigma_Y}(y-\\mu_Y),\\ \\sigma_X^2(1-\\rho^2)\\big)\\).','For <b>jointly</b> Gaussian RVs, uncorrelated ⇔ independent.'],
probs:[
{tag:'Three probabilities',lvl:'exam-level',q:h`\(X\sim N(1,4)\), \(Y\sim N(-1,9)\), jointly Gaussian, \(\rho=0.5\). Find (a) \(P[X+Y \gt 3]\), (b) \(P[X \gt 2\mid Y=2]\), (c) the \(\alpha\) that makes \(X+\alpha Y\) and \(X-Y\) independent.`,
s:h`Cov \(=0.5\cdot2\cdot3=3\).<br>(a) \(X+Y\sim N(0,\ 4+9+6=19)\), so \(P=1-\Phi(3/\sqrt{19})\approx1-\Phi(0.69)\approx0.25\).<br>(b) Mean \(=1+0.5\cdot\tfrac23\cdot(2-(-1))=2\). Var \(=4(1-0.25)=3\). So \(P=0.5\).<br>(c) \(\mathrm{Cov}(X+\alpha Y,X-Y)=4-3+3\alpha-9\alpha=1-6\alpha=0\), so \(\alpha=\tfrac16\). They are jointly Gaussian, so zero covariance means independent.`},
{tag:'Explain',lvl:'core',q:h`Give an example of two normal RVs with correlation 0 that are <b>not</b> independent. What property fails?`,
s:h`\(X\sim N(0,1)\), \(S=\pm1\) with equal probability independent of X, and \(Y=SX\). Then Y is N(0,1) and Cov(X,Y) = E[S]E[X²] = 0, but \(|Y|=|X|\), so they are dependent. The pair is not <b>jointly</b> Gaussian, so "uncorrelated ⇒ independent" doesn't apply.`}],
course:'PS7 Q3 · PS8 Q2 · Notes #28 examples',
oe:[[h`Write the conditional mean and variance of X given Y = y for a bivariate normal.`,h`Mean \(\mu_X+\rho\frac{\sigma_X}{\sigma_Y}(y-\mu_Y)\). Variance \(\sigma_X^2(1-\rho^2)\), which doesn't depend on y.`],
[h`Variance of \(aX+bY\) with correlation ρ?`,h`\(a^2\sigma_X^2+b^2\sigma_Y^2+2ab\rho\sigma_X\sigma_Y\).`]]},
jac:{read:[[N+'29 (and #21 for one variable) · transformations, Jacobian']],
notes:['One variable: \\(f_Y(y)=\\sum_{\\text{roots}}f_X(x)/|g\'(x)|\\). Watch for regions with two roots vs one.','Two variables: solve for x, y in terms of u, v, then \\(f_{UV}=f_{XY}(x(u,v),y(u,v))\\,|J|\\), with \\(J=\\det\\partial(x,y)/\\partial(u,v)\\).','Map the support to the new variables carefully.','If the result factors over a rectangle, U and V are independent.'],
probs:[
{tag:'Two roots',lvl:'exam-level',q:h`\(X\sim U(-1,2)\), \(Y=X^2\). Find \(f_Y(y)\).`,
s:h`For \(0 \lt y \lt 1\) there are two roots \(\pm\sqrt y\): \(f_Y=2\cdot\tfrac13\cdot\tfrac{1}{2\sqrt y}=\tfrac{1}{3\sqrt y}\).<br>For \(1 \lt y \lt 4\) only \(+\sqrt y\) is in range: \(f_Y=\tfrac{1}{6\sqrt y}\).<br>Check: \(\tfrac23+\tfrac13=1\). ✓`},
{tag:'Jacobian',lvl:'exam-level',q:h`\(X,Y\) iid Exp(1). Let \(U=X+Y\), \(V=X/(X+Y)\). Find \(f_{UV}\). Are U and V independent?`,
s:h`Inverse: \(x=uv,\ y=u(1-v)\). \(J=\det\begin{pmatrix}v&u\\1-v&-u\end{pmatrix}=-u\), so \(|J|=u\).<br>\(f_{UV}=e^{-u}\cdot u\) for \(u \gt 0,\ 0 \lt v \lt 1\). This factors over a rectangle, so they are <b>independent</b>: U is Gamma(2,1) and V is U(0,1).`},
{tag:'Polar',lvl:'core',q:h`\(X,Y\) iid N(0,1). Find the pdf of \(R=\sqrt{X^2+Y^2}\).`,
s:h`Go to polar coordinates: \(f_{R\Theta}=\tfrac{1}{2\pi}e^{-r^2/2}\cdot r\). Integrating out θ over \([0,2\pi)\) gives \(f_R=re^{-r^2/2}\) for \(r \gt 0\) (Rayleigh).`}],
course:'PS6 Q1 · PS7 Q1(b) · PS8 Q3',
oe:[[h`Steps for a two-variable transformation?`,h`1) Solve for x, y in terms of u, v. 2) Compute \(|J|=|\det\partial(x,y)/\partial(u,v)|\). 3) \(f_{UV}=f_{XY}(x(u,v),y(u,v))|J|\). 4) Map the support.`],
[h`Why can \(Y=X^2\) need two different formulas on different y-ranges?`,h`Each y can have two preimages (±√y) or one, depending on whether both lie in the support of X. Sum over all roots that exist.`]]},
cov:{read:[[N+'30–32 · expectation of sums, covariance, correlation']],
notes:['Covariance is bilinear: expand \\(\\mathrm{Cov}(aX+bY,cX+dY)\\) like a product.','\\(\\mathrm{Var}[\\sum X_i]=\\sum\\mathrm{Var}+2\\sum_{i \\lt j}\\mathrm{Cov}\\).','Indicator trick: count = sum of indicators, so E = sum of probabilities. Pairs of indicators give the variance.','\\(\\rho=\\mathrm{Cov}/(\\sigma_X\\sigma_Y)\\in[-1,1]\\). Independent ⇒ uncorrelated, but not the reverse.'],
probs:[
{tag:'Expand',lvl:'core',q:h`\(\mathrm{Var}X=4\), \(\mathrm{Var}Y=9\), \(\mathrm{Cov}(X,Y)=-2\). Find \(\mathrm{Cov}(2X-Y,\ X+3Y)\) and \(\mathrm{Var}(2X-Y)\).`,
s:h`Cov \(=2\cdot4+6(-2)-(-2)-3\cdot9=8-12+2-27=-29\).<br>Var \(=4\cdot4+9-2\cdot2\cdot(-2)=33\).`},
{tag:'Indicators',lvl:'exam-level',q:h`10 people throw their hats in a pile and each takes one at random. Let M be the number who get their own hat. Find \(E[M]\) and \(\mathrm{Var}[M]\).`,
s:h`\(M=\sum I_i\) with \(P[I_i=1]=\tfrac1{10}\), so \(E[M]=1\).<br>\(E[I_iI_j]=\tfrac1{10}\cdot\tfrac19\), so \(\mathrm{Cov}(I_i,I_j)=\tfrac1{90}-\tfrac1{100}=\tfrac{1}{900}\).<br>\(\mathrm{Var}=10\cdot\tfrac{9}{100}+90\cdot\tfrac1{900}=0.9+0.1=1\).`},
{tag:'Equicorrelated',lvl:'core',q:h`Each \(X_i\) has variance \(\sigma^2\) and \(\mathrm{Cov}(X_i,X_j)=\rho\sigma^2\) for \(i\ne j\). Find \(\mathrm{Var}[X_1+\dots+X_n]\). What happens when ρ = 0?`,
s:h`\(n\sigma^2+n(n-1)\rho\sigma^2\). With ρ = 0 it's \(n\sigma^2\), so the variances simply add.`}],
course:'PS8 Q5 · PS9 Q1',
oe:[[h`Expand \(\mathrm{Cov}(aX+bY,\ cX+dY)\).`,h`\(ac\,\mathrm{Var}X+bd\,\mathrm{Var}Y+(ad+bc)\mathrm{Cov}(X,Y)\).`],
[h`When do you reach for indicator variables?`,h`When you count how many of n things happen. E[count] = sum of the individual probabilities, even when they are dependent.`]]},
mgf:{read:[[N+'36 · moment generating functions (and the mgf_table)']],
notes:['\\(M_X(t)=E[e^{tX}]\\). The n-th moment is \\(M^{(n)}(0)\\).','Independent sum: \\(M_{X+Y}=M_XM_Y\\). Recognize the product in the table to name the distribution.','Random sum: \\(M_S(t)=M_N(\\ln M_X(t))\\).','The MGF determines the distribution uniquely.'],
probs:[
{tag:'Moments',lvl:'core',q:h`\(M_X(t)=(1-2t)^{-3}\). Find \(E[X]\) and \(\mathrm{Var}[X]\).`,
s:h`\(M'=6(1-2t)^{-4}\), so \(E[X]=6\). \(M''=48(1-2t)^{-5}\), so \(E[X^2]=48\). \(\mathrm{Var}=48-36=12\).`},
{tag:'Random sum MGF',lvl:'exam-level',q:h`\(N\sim\text{Geometric}(p)\) on \(\{1,2,\dots\}\), independent of iid \(X_i\sim\text{Exp}(\lambda)\). Find the distribution of \(S=\sum_{i=1}^N X_i\).`,
s:h`\(M_N(s)=\dfrac{pe^s}{1-(1-p)e^s}\). Substitute \(e^s=M_X(t)=\dfrac{\lambda}{\lambda-t}\):<br>\(M_S=\dfrac{p\lambda/(\lambda-t)}{1-(1-p)\lambda/(\lambda-t)}=\dfrac{p\lambda}{p\lambda-t}\), so \(S\sim\text{Exp}(p\lambda)\).`},
{tag:'Identify',lvl:'warm-up',q:h`\(M_X(t)=e^{2(e^t-1)}\) and \(M_Y(t)=e^{3(e^t-1)}\), independent. What is the distribution of X + Y?`,
s:h`\(M_XM_Y=e^{5(e^t-1)}\), so X + Y is Poisson(5).`}],
course:'PS9 Q5 · mgf_table.pdf',
oe:[[h`How do you get \(E[X^2]\) from an MGF?`,h`Take the second derivative and evaluate it at t = 0.`],
[h`MGF of a random sum \(\sum_{i=1}^N X_i\)?`,h`\(M_S(t)=E[M_X(t)^N]=M_N(\ln M_X(t))\).`]]},
limit:{read:[[N+'38–39 · Markov, Chebyshev, WLLN, CLT (and phi_table)']],
notes:['Markov: \\(P[X\\ge a]\\le E[X]/a\\) for X ≥ 0. Chebyshev: \\(P[|X-\\mu|\\ge k]\\le\\sigma^2/k^2\\).','Sample mean of iid: variance \\(\\sigma^2/n\\). For Bernoulli, \\(\\mathrm{Var}\\le1/4\\), which gives an n-guarantee from Chebyshev.','CLT: \\(\\sum X_i\\approx N(n\\mu,n\\sigma^2)\\). Use a continuity correction for integer sums.','Express answers as \\(\\Phi(\\cdot)\\), then read the table.'],
probs:[
{tag:'CLT',lvl:'exam-level',q:h`A fair die is rolled 100 times. Approximate \(P[\text{sum}\ge380]\).`,
s:h`\(\mu=3.5\), \(\sigma^2=\tfrac{35}{12}\). Sum: mean 350, var \(291.7\), SD \(17.08\).<br>Continuity: \(P[S\ge379.5]\approx1-\Phi(29.5/17.08)=1-\Phi(1.73)\approx0.042\).`},
{tag:'Chebyshev n',lvl:'exam-level',q:h`You estimate a coin's p by the fraction of heads in n flips. How large must n be to guarantee \(P[|\hat p-p|\ge0.05]\le0.1\) for <i>any</i> p?`,
s:h`\(\mathrm{Var}[\hat p]=p(1-p)/n\le\tfrac1{4n}\). Chebyshev gives \(\tfrac{1}{4n(0.05)^2}\le0.1\), so \(n\ge1000\).`},
{tag:'Markov',lvl:'warm-up',q:h`Download times are nonnegative with mean 5 s. Bound \(P[T\ge20]\). Why can't you do better without more information?`,
s:h`\(P\le5/20=0.25\). Markov uses only the mean, and some distribution with mean 5 actually reaches this bound (mass at 0 and at 20).`}],
course:'Notes #38–39 · phi_table.pdf',
oe:[[h`State Markov and Chebyshev, with their conditions.`,h`Markov: X ≥ 0, \(P[X\ge a]\le E[X]/a\). Chebyshev: finite variance, \(P[|X-\mu|\ge k]\le\sigma^2/k^2\).`],
[h`What does the CLT say about \(\sum_{i=1}^n X_i\), and when do you add 0.5?`,h`It's approximately \(N(n\mu,n\sigma^2)\) for large n. Add or subtract 0.5 (continuity correction) when the sum is integer-valued.`]]}
}};
})();

/* media */
(function(){var U=window.PROB&&window.PROB.units;if(!U)return;
if(U.joint){U.joint.pdfs=[["Notes #22", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/22_joint_dist_rv1.pdf", 1], ["Notes #23", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/23_joint_dist_rv2.pdf", 1], ["Notes #24", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/24_joint_dist_rv3.pdf", 1]];U.joint.videos=[["J70dP_AECzQ", "Stat 110 \u00b7 L19 Joint, conditional, marginal distributions"]];}
if(U.indep){U.indep.pdfs=[["Notes #25", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/25_joint_dist_rv4.pdf", 1]];U.indep.videos=[["J70dP_AECzQ", "Stat 110 \u00b7 L19 Joint distributions & independence"], ["2LR5JYbhyjg", "Stat 110 \u00b7 L25 Order statistics (min/max)"]];}
if(U.sum){U.sum.pdfs=[["Notes #26", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/26_joint_dist_rv5.pdf", 1]];U.sum.videos=[["yXwPUAIvFyg", "Stat 110 \u00b7 L22 Transformations and convolutions"]];}
if(U.cond){U.cond.pdfs=[["Notes #27", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/27_joint_dist_rv6.pdf", 1], ["Notes #33", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/33_prop_expt4.pdf", 1], ["Notes #34", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/34_prop_expt5.pdf", 1], ["Notes #35", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/35_prop_expt6.pdf", 1]];U.cond.videos=[["PgawcWisb0I", "Stat 110 \u00b7 L26 Conditional expectation"], ["gjBvCiRt8QA", "Stat 110 \u00b7 L27 Conditional expectation given an RV"]];}
if(U.bvn){U.bvn.pdfs=[["Notes #28", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/28_joint_dist_rv7.pdf", 1], ["Notes #37", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/37_prop_expt8.pdf", 1]];U.bvn.videos=[["MF-XSJOsGqw", "Stat 110 \u00b7 L30 Multivariate normal"]];}
if(U.jac){U.jac.pdfs=[["Notes #29", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/29_joint_dist_rv8.pdf", 1]];U.jac.videos=[["yXwPUAIvFyg", "Stat 110 \u00b7 L22 Transformations and convolutions"]];}
if(U.cov){U.cov.pdfs=[["Notes #30", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/30_prop_expt1.pdf", 1], ["Notes #31", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/31_prop_expt2.pdf", 1], ["Notes #32", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/32_prop_expt3.pdf", 1]];U.cov.videos=[["IujCYxtpszU", "Stat 110 \u00b7 L21 Covariance and correlation"], ["LX2q356N2rU", "Stat 110 \u00b7 L9 Indicator RVs and linearity"]];}
if(U.mgf){U.mgf.pdfs=[["Notes #36", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/36_prop_expt7.pdf", 1]];U.mgf.videos=[["N8O6zd6vTZ8", "Stat 110 \u00b7 L17 Moment generating functions"], ["tVDdx6xUOcs", "Stat 110 \u00b7 L18 MGFs continued"]];}
if(U.limit){U.limit.pdfs=[["Notes #38", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/38_limit_thms1.pdf", 1], ["Notes #39", "http://127.0.0.1:8763/ECE203/Lecture%20Notes/long_sol/39_limit_thms2.pdf", 1]];U.limit.videos=[["UtXK_EQ3Pow", "Stat 110 \u00b7 L28 Inequalities (Markov, Chebyshev)"], ["OprNqnHsVIA", "Stat 110 \u00b7 L29 LLN and CLT"]];}
})();
