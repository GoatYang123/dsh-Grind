import { makePaths, type Track } from '../labs/routes.js'
import { lesson, topics } from '../labs/cases.js'
import { circuitLesson, dcTopics } from '../circuit/lessons.js'

export const courses:Track[]=[
  {id:'A',name:['电路','Circuits'],units:[
    {title:['怎样读接线','Connections'],rows:[
      ['branch','断开一条支路','Open a branch'],
      ['crossing','相交和相接','Crossings vs junctions'],
      ['meters','电表接在哪里','Placing meters'],
      ['lamps','两盏灯的亮度','Lamp brightness'],
    ]},
    {title:['怎样列式','Circuit analysis'],rows:[
      ['netfold','等效电阻','Network reduction'],
      ['kirchhoff','节点的电流','Kirchhoff’s current law'],
      ['nodewalk','节点电压与回路','Nodal and loop equations'],
      ['bridge','电桥平衡','Balancing a bridge'],
      ['sourceport','叠加与戴维南','Superposition and Thévenin'],
    ]},
    {title:['信号怎样改变','Analog electronics'],rows:[
      ['rcswitch','RC 暂态','RC transient'],
      ['acphasor','相量与交流','AC and phasors'],
      ['diodeload','二极管工作点','Diode load line'],
      ['rectcap','整流与滤波','Bridge rectifier'],
      ['bjtload','三极管工作区','BJT operating regions'],
      ['cescope','共射极放大','Common-emitter amplifier'],
      ['opamp','运放与限幅','Op-amp clipping'],
    ]},
    {title:['先看逻辑，再看时间','Digital electronics'],rows:[
      ['cmosgate','CMOS 反相器','CMOS inverter'],
      ['logiccmos','与非门和或非门','NAND and NOR'],
      ['kmap','卡诺图化简','Karnaugh maps'],
      ['gatehazard','门延迟与毛刺','Static hazards'],
      ['latchclock','D 触发器','D flip-flop'],
      ['shiftchain','移位寄存器','Shift registers'],
      ['ripplecount','两种计数器','Counter timing'],
      ['clockslack','建立与保持裕量','Timing margins'],
    ]},
    {title:['换一道题','Practice'],rows:[
      ['quiz','电路读图小测','Circuit quiz'],
      ['review','原题与错题','Review answers'],
    ]},
  ]},
  {id:'B',name:['制图','Drawing'],units:[
    {title:['从实体到图纸','Solid to drawing'],rows:[
      ['firstangle','第一角法三视图','First-angle views'],
      ['sectioncut','移动剖切面','Moving a section plane'],
      ['explodedfit','装配与爆炸图','Exploded assembly'],
    ]},
    {title:['尺寸和约束','Dimensions and constraints'],rows:[
      ['holeoffset','孔位尺寸','Hole coordinates'],
      ['boredepth','盲孔与通孔','Hole depth'],
      ['sketchlock','草图约束','Sketch constraints'],
    ]},
  ]},
  {id:'C',name:['大学物理','Physics'],units:[
    {title:['力和运动','Forces and motion'],rows:[
      ['recoilwedge','可动斜面与反冲','Recoiling wedge'],
      ['spoolpull','拉线轴','The spool paradox'],
      ['strikepivot','打击中心','Center of percussion'],
    ]},
    {title:['磁场从哪里来','Fields and induction'],rows:[
      ['biotloop','圆电流的磁场','Field of a loop'],
      ['amperepath','安培环路定律','Ampère’s law'],
      ['crossdrift','正交电磁场中的漂移','Crossed fields'],
      ['lenzbrake','感应制动','Magnetic braking'],
    ]},
    {title:['过程和状态','Thermodynamics'],rows:[
      ['heatpaths','不同路径的功和热','Work and heat'],
      ['carnot','卡诺循环','Carnot cycle'],
    ]},
  ]},
  {id:'D',name:['算法','Algorithms'],units:[
    {title:['维护一组关系','Mutable structures'],rows:[
      ['disjoint','并查集路径压缩','Path compression'],
      ['ufundo','可回滚并查集','Rollback union–find'],
      ['segsum','线段树区间和','Segment tree sums'],
      ['trieword','字典树的词尾','Word endings in a trie'],
      ['topoqueue','拓扑排序','Topological sort'],
    ]},
    {title:['怎样复用前面的结果','Reusing previous results'],rows:[
      ['kmptable','KMP 前缀表','KMP prefix table'],
      ['kmp','KMP 模式匹配','KMP search'],
      ['bagdp','背包动态规划','Knapsack DP'],
    ]},
  ]},
  {id:'E',name:['量子与热统','Quantum'],units:[
    {title:['怎样认出一束光','Quantum optics'],rows:[
      ['lightcount','光子数分布','Photon counting'],
      ['lightnoise','正交分量压缩','Quadrature squeezing'],
      ['lightpairs','二阶关联','Intensity correlations'],
      ['lighthom','双光子干涉','Hong–Ou–Mandel dip'],
    ]},
    {title:['量子态怎样变化','State evolution'],rows:[
      ['bloch','自由进动与退相干','Free precession'],
      ['lightrabi','拉比振荡','Rabi oscillations'],
    ]},
    {title:['从微观到热容','Statistical mechanics'],rows:[
      ['partitionz','配分函数','Partition function'],
      ['lightheat','能量涨落与热容','Energy and heat capacity'],
      ['lightsolid','两块固体交换能量','Einstein solids'],
    ]},
  ]},
]

// 所有路由仍走真实 lecture 动作，不往讲稿里插入模型以外的示范。
export const academy=makePaths(courses,id=>Object.hasOwn(topics,id)||Object.hasOwn(dcTopics,id)||id==='quiz'||id==='review',
  (id,zh)=>{
    if(Object.hasOwn(dcTopics,id))return circuitLesson(id,zh)
    const segment=lesson(id,zh)
    const a=segment.steps[0]?.do
    if(a?.type==='write')a.text=(zh?'原题 · ':'Original · ')+a.text
    return segment
  })
