# 电路、制图、大学物理、算法、量子光学与热统 33 个实验

0.4.1 加的。图上的位置和读数都按下面的公式算，写在「假设」里的情况以外就不适用，导师会换成别的画法。

## 电路

### 混联电路的等效电阻

```math
R_L=R_3+R_4\;(S\ \mathrm{open}),\qquad R_L=R_3\;(S\ \mathrm{closed})
```

```math
R_{AB}=R_1+\frac{R_2R_L}{R_2+R_L},\qquad I=\frac{U}{R_{AB}}
```

假设：理想直流电源、导线和开关，B 为参考地。等效电阻只指电源外部的无源网络。每一步都是同一稳态的等效变换。

资料：OpenStax University Physics Vol. 2 ch. 10.2，MIT 6.002 lecture 2

### 节点电压法与回路电压

```math
I_1+I_2=I_3,\quad\frac{E_1-V_X}{R_1}+\frac{E_2-V_X}{R_2}=\frac{V_X}{R_3}
```

```math
E_1-I_1R_1-V_X=0,\quad E_2-I_2R_2-V_X=0
```

假设：理想直流电源，线性电阻，底边整条导线为参考地。I₁、I₂ 流入 X 为正，I₃ 从 X 流出为正。

资料：MIT 6.002 lectures 1–2, KCL, KVL and the node method

### 戴维南等效与叠加定理

```math
U_{th}=\frac{E_1R_2+E_2R_1}{R_1+R_2},\quad R_{th}=\frac{R_1R_2}{R_1+R_2}
```

```math
U_L=U_{th}\frac{R_L}{R_{th}+R_L}=U_{L1}+U_{L2}
```

```math
P_L=\frac{(U_{L1}+U_{L2})^2}{R_L}
```

假设：线性电阻、独立理想直流电压源。UAB 取 A 减 B，负载电流以 A 到 B 为正。开关断开时表读端口电压。

资料：MIT 6.002 lecture 3，All About Circuits, DC network analysis, superposition

### 共射放大器的动态工作点

```math
I_B=\max(0,I_{B0}+\hat I\sin(2\pi ft))
```

```math
I_C=\min\left(\beta I_B,\frac{V_{CC}-0.2\,\mathrm V}{R_C}\right),\quad V_{CE}=V_{CC}-I_C R_C
```

假设：理想基极电流驱动，负值截为零。NPN 发射极接地，β 恒定，饱和 VCE 取 0.2 V。忽略储存时间、结电容和示波器负载。

资料：University of Colorado Boulder PHYS 3330, Lab 8，MIT 6.101, L03, bipolar junction transistor

### 桥式整流与电容滤波

```math
u_b=\max(0,|u_s|-2V_D),\quad i_b=u_b/R+C\,du_b/dt\quad(\mathrm{on})
```

```math
u_o=u_{\rm off}e^{-\Delta t/(RC)}\quad(\mathrm{off},\,C>0)
```

```math
\Delta U_{pp}=U_{\max}-U_{\min},\quad i_b=i_R+i_C
```

假设：理想正弦电压源、每管正向压降固定，其余损耗忽略。按周期稳态计算，电容为零表示移除。

资料：UPRM INEL 4201 lectures 10–11, rectifier filter，Purdue PHYS 536 Lab 5，switched RC model with periodic charge balance

### 三变量卡诺图

```math
XY+X\overline{Y}=X
```

```math
2^k\ \mathrm{cells}\ \Longrightarrow\ 3-k\ \mathrm{literals}
```

假设：三个变量的完全指定函数，不含无关项。按两级与或式先最少积项，再最少变量出现次数。并列时展示一种。

资料：MIT 6.004, lecture 4, Karnaugh maps and minimal sum-of-products

### 门电路的静态 1 冒险

```math
F=AB+\bar A C=AB+\bar A C+BC
```

```math
w=\max(0,t_{\mathrm{rise}}-t_{\mathrm{fall}})\quad(\mathrm{BC\ disconnected})
```

假设：仅 A 在 1 ns 翻转一次，之前已稳定。N 延迟包括反相器。或门按纯传输延迟处理，不滤除窄脉冲。不模拟器件的模拟过渡。

资料：UMBC CMPE 212 Lab 7, static hazards，MIT 6.004, combinational logic

### 移位寄存器的时序

```math
(Q_1,Q_2,Q_3)^+=(D_{\rm in},Q_1^-,Q_2^-)
```

```math
N=4Q_1+2Q_2+Q_3
```

假设：共用时钟，无偏斜，建立与保持均满足。输入在下降沿换位，时钟到 Q 为同一固定延迟。忽略级间连线延迟。

资料：MIT 6.004, lecture 5, D registers, sampling and propagation delay

### 异步与同步计数器

```math
N=4Q_2+2Q_1+Q_0,\quad N^+=(N+1)\bmod 8
```

```math
T_0=1,\quad T_1=Q_0,\quad T_2=Q_1Q_0\quad(\mathrm{sync})
```

假设：三位模 8 加一。各级时钟到 Q 延迟相等。同步 T 输入在沿前已稳定，忽略时钟偏斜和布线延迟。时间图在翻转瞬间取新值。

资料：NJIT ECE 294 Lab 4, Counters，William & Mary PHYS 351, chapter 5

## 工程制图

### 第一角法三视图

```math
(x,y,z)\mapsto (x,z),\ (x,y),\ (D-y,z)
```

```math
D=60\,\mathrm{mm}
```

假设：主视沿 +y，俯视沿 −z，左视沿 +x。底座前缘为 y = 0。三张图同一比例。转动只改变观察位置，导线和颜色用于追踪特征。

资料：General Draughting sec. 3.6, Principles of visualisation，EngineeringTechnology.org, First-Angle Projection.

### 移动剖切面

```math
w=2\sqrt{\max(0,r^2-d^2)}
```

```math
A=24(72-w)+12(w_{22}-w_R)
```

假设：单位 mm。底座 72 × 56 × 24，凸台 ⌀44 高 12，沉孔止于底座顶面。竖直平面由前往后平移，移去观察者一侧。开口宽指剖切面内的水平弦长，未切到或相切计零。

资料：Y. S. Suh, Engineering Graphics secs. 9.1–9.3，EngineeringTechnology.org, Section Views.

### 装配图与爆炸图

```math
c=L-(a+b)
```

```math
g=\max(0,c),\quad h=\max(0,-c)
```

假设：单位 mm。刚性同轴件，座板固定，定距环贴轴头。测量时推轴到首次接触并保持，忽略摩擦、公差和变形。⌀16 轴配 ⌀18 孔，⌀10 导向端配 ⌀11 座孔。拆装为轴向移位示意，省略紧固。

资料：Y. S. Suh, Engineering Graphics secs. 9.3, 16.2–16.3，Rigid axial stack, nominal dimensions.

## 大学物理

### 可动斜面与反冲

```math
x=X+s\cos\theta,\quad M\ddot X=-N\sin\theta\quad(\rm free)
```

```math
N=\frac{Mm g\cos\theta}{M+m\sin^2\theta},\quad X=-\frac{ms\cos\theta}{M+m}\quad(\rm free)
```

```math
X=0,\quad N=mg\cos\theta\quad(\rm latched)
```

假设：斜面与地面光滑，楔块只平移。滑块按质点处理。末帧取刚到坡脚、尚未碰地的一瞬。

资料：UC San Diego Physics 1A, lecture 8C, frictionless movable wedge (slide 26).

### 线轴的反向滚动

```math
ma=F\cos\theta+f,\quad I\alpha=Fr+fR
```

```math
N=mg-F\sin\theta,\quad |f_s|\le\mu N
```

```math
a=-R\alpha=\frac{F(\cos\theta-r/R)}{m+I/R^2}\quad(\rm rolling)
```

假设：水平地面，静止起拉，拉力与方向恒定。轴芯和线的质量忽略，线不在芯上滑动。I = mR²/2，R = 0.2 m，g = 10 m/s²。静、动摩擦因数相同。逆时针为正。

资料：University of Iowa 1K10.30, Walk the Spool，Purdue Physics 1J-13, friction and rolling.

### 打击中心与支点冲量

```math
I_O=(m/3+M)L^2,\quad d=\frac{m/2+M}{m+M}L
```

```math
I_O\omega=Jh,\quad J_O=(m+M)d\omega-J
```

```math
h_* = \frac{I_O}{(m+M)d}
```

假设：水平光滑桌面，匀质刚性细杆，末端配重为质点。支点固定且无摩擦。敲击很短，初始静止，冲量垂直于杆。向右、逆时针为正。

资料：Duke Physics 181 Final Solutions, p. 5, center of percussion，UCSB demonstration 28.38.

### 圆电流的磁场

```math
\mathrm d\mathbf B=\frac{\mu_0 I}{4\pi}\frac{\mathrm d\boldsymbol\ell\times\mathbf r}{r^3}
```

```math
\rho=0:\quad B_z=\frac{\mu_0 I R^2}{2(R^2+z^2)^{3/2}}\quad (2\pi)
```

假设：真空中的单匝细导线，恒定电流。取 μ₀ ≈ 4π × 10⁻⁷ T·m/A。进度表示已纳入求和的线段，与通电时间无关。离轴用分段数值积分。

资料：OpenStax University Physics Vol. 2, sections 12.1 and 12.4, Biot–Savart law and the magnetic field of a current loop.

### 偏心安培环路

```math
B_\varphi(r)=\frac{\mu_0 I}{2\pi}\frac{r}{\max(r^2,a^2)}
```

```math
\frac{1}{\mu_0}\oint\mathbf B\cdot\mathrm d\boldsymbol\ell=I_{\rm enc}=I\frac{A_{\rm enc}}{\pi a^2}
```

假设：真空中无限长圆柱导线，直流均匀分布，μ₀ ≈ 4π × 10⁻⁷ T·m/A。始终逆时针积分，向纸外的电流为正。进度是路径角。

资料：OpenStax University Physics Vol. 2, section 12.5, Ampère’s law and a cylindrical conductor.

### 正交电磁场漂移

```math
\mathbf F=q(\mathbf E+\mathbf v\times\mathbf B)
```

```math
\mathbf u=\frac{\mathbf E\times\mathbf B}{B^2},\quad u_x=E_y/B_z
```

```math
\Omega=\frac{qB_z}{m},\quad v_x=u_x+(v_{0x}-u_x)\cos(\Omega t)
```

假设：均匀恒定的正交电磁场，非相对论，无碰撞。理想粒子 |q| = 1.6 × 10⁻¹⁹ C，基准质量 1.6 × 10⁻²⁷ kg。初始 vy = 0，Bz 非零。

资料：MIT 22.611J Introduction to Plasma Physics I, chapter 2, equation 2.17 and figure 2.3. NASA SVS 4265, E × B drift.

### 楞次定律与磁制动

```math
\mathcal E=-B\ell v,\qquad F_x=I\ell B
```

```math
\text{closed:}\quad I=\mathcal E/R,\quad v=v_0e^{-B^2\ell^2t/(mR)}
```

```math
Q_{\rm J}=\tfrac12m(v_0^2-v^2)
```

假设：匀强恒定外磁场，导棒与导轨电阻、摩擦、自感均忽略。无外力牵引。向纸外为正，逆时针电流为正。开关和场向分别在释放前设定。

资料：OpenStax University Physics Vol. 2, sections 13.2 and 13.3, Lenz’s law and motional emf.

### 气体做功与路径

```math
W=\int p\,\mathrm dV,\quad 1\ \mathrm{kPa}\cdot\mathrm L=1\ \mathrm J
```

```math
\Delta U=\tfrac32\Delta(pV),\quad Q=\Delta U+W
```

假设：1 mol 单原子理想气体，R = 8.314 J/(mol·K)。准静态，只做体积功，气体做功和净吸热为正。进度表示路径参数。幂律在 ln p、ln V 上插值。

资料：OpenStax University Physics Vol. 2, sections 3.2 to 3.4, boundary work, the first law and thermodynamic processes.

## 算法和数据结构

### 可回滚并查集

假设：按大小合并，同大时右根接左根。只读查找，不做路径压缩。每次成功合并记录子根、父根和父根旧大小。回滚按后进先出恢复这两处。

资料：VisuAlgo，Union-Find Disjoint Sets，USACO Guide, Offline Deletion, DSU With Rollback

### 线段树区间和

```math
T_p=T_{2p}+T_{2p+1}
```

```math
S=\sum_{j=L}^{R} A_j
```

假设：固定 8 个叶子，编号 1 到 8。端点 A、B 之间取闭区间，允许重合和互换。单点赋值后从下到上重算祖先。查询先左后右，整段取值后立刻返回。

资料：CP-Algorithms，Segment Tree，Sum queries and point updates

### 字典树的词尾

假设：字典树只存互异大写单词。删除时仅剪掉既无孩子、又非词尾的节点，根始终保留。查不到节点时完整词为否，计数为 0。计数包含前缀本身。

资料：Sedgewick and Wayne，Algorithms, 4th ed. §5.2，TrieST, delete and keysWithPrefix

### 拓扑排序

```math
d(v)=\#\{u:(u,v)\in E_{\rm remaining}\}
```

假设：Kahn 算法用先进先出的队列。起始的两个零入度点可换序，出边按终点字母顺序处理。停下后另查剩余图中能沿有向边回到自身的点来标环。

资料：Sedgewick and Wayne，Algorithms, 4th ed. §4.2，TopologicalX, queue-based ordering

### KMP 前缀表

```math
0\leq\pi[i]\leq i
```

```math
j>0,\ P[i]\ne P[j]\quad\Rightarrow\quad j\gets\pi[j-1]
```

假设：只构造模式串的前缀函数，不搜索原文。下标从 0 起，π 存长度，真前缀不能是整段。↺ 表示保持 i，重新比较。只统计字符比较。

资料：CP-Algorithms，Prefix function, Knuth–Morris–Pratt，Second optimization and final algorithm

### 背包动态规划

```math
d[c]\gets\max\bigl(d[c],d[c-w]+v\bigr)\qquad(c\ge w)
```

假设：一维背包，重量和容量取非负整数，三个物品的重量固定且为正。允许留空，同值保留原方案。旧行仅供观察。每种至多一件时容量降序，完全背包时升序。

资料：CP-Algorithms，Knapsack Problem，0-1 Knapsack and Complete Knapsack

## 量子光学与热统

### 光子数统计

```math
P_{\rm coh}(n)=e^{-\mu}\frac{\mu^n}{n!},\quad P_{\rm Fock}(n)=\delta_{n,\mu}
```

```math
q=\frac{\mu}{1+\mu},\quad P_{\rm th}(n)=(1-q)q^n
```

```math
P_{\rm sq}(2j)=\frac{\binom{2j}{j}(q/4)^j}{\sqrt{1+\mu}},\quad P_{\rm sq}(2j+1)=0
```

```math
F=\frac{\operatorname{Var}(n)}{\mu},\quad g^{(2)}(0)=1+\frac{F-1}{\mu}\quad(\mu>0)
```

假设：单模独立制备，探测效率 100%，无暗计数。只有数态要求 μ 为整数。压缩真空无位移。尾列只合并显示。均值为零时法诺因子和归一化关联无定义。种子固定时重放同一串抽样。

资料：Harvard Physics 285b, ch. 9, eqs. 9.4–9.7，MIT 6.453 (2016), lecture 6，W&M Physics 690, Squeezed vacuum – photon statistics, slide 6.

### 正交分量压缩

```math
X=\frac{a+a^\dagger}{2},\quad Y=\frac{a-a^\dagger}{2i},\quad G=e^{2r}
```

```math
X_\theta=X\cos\theta+Y\sin\theta
```

```math
4\sigma_\theta^2=1-\eta+\eta(G^{-1}\cos^2\theta+G\sin^2\theta)
```

```math
V_X V_Y\ge\frac{1}{16},\quad V_X=\sigma_0^2,\quad V_Y=\sigma_{\pi/2}^2
```

假设：强本振、理想平衡零拍，X 与 Y 是同一模式的两个正交分量。入射态为纯压缩真空。损耗用真空端口分束器模拟。每份新制备的态只测一个分量。用已知均值零计算样本均方根。

资料：MIT 6.453 (Fall 2016), lecture 6, pp. 1–6，Universität Hamburg, Tohermes, ch. 2, Figs. 2.6–2.7 (loss and vacuum coupling).

### 光子聚束与反聚束

```math
g^{(2)}(\tau)=1+a\rho^2 e^{-|\tau|/\tau_c},\quad a=-1,0,+1
```

```math
\bar g^{(2)}=\frac{1}{\Delta}\int_{\tau-\Delta/2}^{\tau+\Delta/2}g^{(2)}(u)\,du
```

```math
\bar g^{(2)}(0)=1+a\rho^2\frac{1-e^{-z}}{z},\quad z=\frac{\Delta}{2\tau_c}>0
```

假设：稳态 HBT。单个非相干泵浦二能级发射体或单偏振洛伦兹谱热光。τc 为强度关联相对基线的衰减时间。各路混入相同比例的独立泊松背景。矩形时间窗，无额外抖动。固定单路总计数率，每块每 ns 的偶然符合期望 1/8。稀疏符合近似独立泊松计数。

资料：M. Chekhova, MPI, Lecture 5.3, p. 6 (Siegert relation)，O. Mollet et al., arXiv:1205.2072v2, p. 5, single-emitter limit.

### 双光子干涉

```math
T=1-R,\qquad M=e^{-\tau^2/(4\sigma^2)}\cos^2\theta
```

```math
P_{11}=R^2+T^2-2RTM,\quad P_{20}=P_{02}=RT(1+M)
```

```math
\mathcal V=\frac{2RT\cos^2\theta}{R^2+T^2}
```

假设：每次重新制备两个独立纯态单光子。除时间、偏振外模式完全匹配。高斯变换极限脉冲，σ 是时间强度标准差。无损、偏振无关的分束器。理想数分辨探测，探测窗覆盖整对波包。

资料：A. M. Brańczyk, arXiv:1711.00080, secs. 2–4, eqs. 30, 35，Nature Nanotechnology 12 (2017), doi:10.1038/nnano.2017.218, p. 2.

### 受驱两能级跃迁

```math
H=\frac{h}{2}\begin{pmatrix}\delta& f\\ f&-\delta\end{pmatrix},\quad F=\sqrt{f^2+\delta^2}
```

```math
c_e=-i\frac{f}{F}\sin(\pi Fu),\quad c_g=\cos(\pi Fu)+i\frac{\delta}{F}\sin(\pi Fu)
```

```math
P_e=|c_e|^2=\frac{f^2}{F^2}\sin^2(\pi Fu)\quad(F>0)
```

```math
F=0\Longrightarrow (c_e,c_g)=(0,1)
```

假设：初态为基态。近共振、旋波近似、恒定耦合方脉冲，无耗散。失谐为跃迁频率减驱动频率。旋转系中取基底 (e, g)。所有重复测量都先重新制备并施加完整脉冲。

资料：UC Berkeley, Two and Three Level Systems, pp. 1–2, eqs. 5–7. Here f and δ are cyclic frequencies in MHz.

### 能量涨落与热容

```math
\theta=\frac{k_B T}{\Delta},\quad q=e^{-1/\theta},\quad p=\frac{q}{1+q},\quad Z=(1+q)^N
```

```math
E=K\Delta,\qquad P(K=k)=\binom{N}{k}\frac{q^k}{Z}
```

```math
\frac{C}{N k_B}=\frac{\mathrm{Var}(E)}{N k_B^2 T^2}=\frac{p(1-p)}{\theta^2}\quad(T>0)
```

假设：固定能隙和体积，与热浴达到正则平衡。每个单元两个非简并能级。θ=0 表示正温极限。按独立平衡样本重抽所有单元，实测方差按样本个数作分母。

资料：UCSD Physics 140A, Fall 2024, sec. 4.9.5, eqs. 4.265–4.269，Ole Miss Physics 727 (2025), L09, canonical energy fluctuations.

### 两块固体分能量

```math
q_A+q_B=Q,\quad \Omega(N,q)=\binom{N+q-1}{q}
```

```math
P(q_A)=\frac{\Omega(N_A,q_A)\Omega(N_B,Q-q_A)}{\Omega(N_A+N_B,Q)}
```

```math
\langle q_A\rangle=\frac{Q N_A}{N_A+N_B},\quad S(q_A)=k_B\ln(\Omega_A\Omega_B)
```

假设：两块弱耦合的爱因斯坦固体组成孤立系统，所有振子频率相同，略去零点能。每种占据数向量等可能。独立抽取平衡微观态，不模拟传热速率。选定示例不计入抽样。

资料：Duke Physics 363, 15 Feb 2011, p. 8, coupled Einstein solids，UNM PHYS 301, Spring 2026, PC1, Q2, oscillator multiplicity.
