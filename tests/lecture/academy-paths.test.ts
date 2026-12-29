import {expect,it} from 'vitest'
import {demosFor} from '../../src/host/lecture/demos.js'
import {measurements, modelLine} from '../../src/host/lecture/physics.js'
import {checkTex} from '../../src/host/lecture/tools.js'
import {matches,selectModels} from '../../src/model/lecture/physics/choose.js'
import {modelOf} from '../../src/model/lecture/physics/registry.js'
import {checkSteps} from '../../src/model/lecture/check.js'
import {checkNumbers} from '../../src/model/lecture/check-numbers.js'
import {TeachArgsSchema} from '../../src/model/lecture/schema.js'
import type {LectureView} from '../../src/model/lecture/types.js'
import {QuizArgsSchema} from '../../src/model/course/schema.js'
import {circuitProblems} from '../../src/model/circuit/quiz.js'
import {readoutProblems} from '../../src/model/circuit/readout.js'
import {wrongQuiz} from '../../src/model/lecture/worked.js'
import {academy,courses} from '../../tools/lessons/academy/index.js'
import {exerciseFor,problemSet} from '../../tools/lessons/academy/quiz.js'
import {challenges} from '../../tools/lessons/academy/tasks.js'
import {tasks} from '../../tools/lessons/silicon/tasks.js'
import {dcTopics} from '../../tools/lessons/circuit/lessons.js'

const course=academy.pathways()
const view=(topic:string):LectureView=>({lecture:{v:1,topic,locale:'zh',sessionId:'offline',createdAt:''},segments:[]})
const examples:Record<string,string[]>={
  netfold:['等效电阻','混联电路化简','电阻被导线短路会怎样','equivalent resistance'],
  nodewalk:['节点电压法','基尔霍夫电压定律','KVL','nodal analysis'],
  sourceport:['戴维南定理','叠加定理','Thévenin equivalent'],
  cescope:['共射放大器','共射极放大器波形','common-emitter amplifier'],
  sectioncut:['移动剖切面','剖视图','沉孔的剖面线','section view'],
  strikepivot:['打击中心','支点冲量','center of percussion'],
  topoqueue:['拓扑排序','Kahn 算法','topological sort'],
  kmptable:['KMP 前缀表怎么求','KMP 的 next 数组','KMP prefix function'],
  lighthom:['HOM 干涉','双光子干涉','Hong–Ou–Mandel interference'],
  lightrabi:['拉比振荡','Rabi oscillation','受驱两能级跃迁'],
  rectcap:['桥式整流','全波整流滤波','桥式整流的纹波','bridge rectifier'],
  biotloop:['圆电流的轴上磁场','圆形线圈的磁场','毕奥萨伐尔定律','Biot–Savart law'],
  amperepath:['安培环路定律','偏心安培环路','Ampère’s law'],
  lightheat:['能量涨落和热容','二能级系统的热容','Schottky anomaly'],
  kmap:['三变量卡诺图','卡诺图化简','k-map','Karnaugh maps'],
  bagdp:['0-1 背包问题','背包动态规划','01背包','完全背包','0/1 knapsack','Knapsack DP'],
  lightsolid:['爱因斯坦固体','两块固体分配能量','微正则系综中的振子','Einstein solids'],
  gatehazard:['组合逻辑毛刺','门电路的静态1冒险','竞争冒险','Static-1 hazard'],
  explodedfit:['装配图','机械爆炸图','机械装配关系','轴向游隙','装配尺寸链','exploded view'],
  shiftchain:['移位寄存器','移位寄存器的第二级怎么变','串入并出','三级触发器串联','shift register'],
  crossdrift:['交叉电磁场','正交电磁场','E×B 漂移','速度选择器','velocity selector'],
  lenzbrake:['电磁制动','导体棒在导轨上滑动','感应制动','动生电动势','Lenz’s law and magnetic braking','magnetic braking'],
  ripplecount:['异步计数器','同步计数器','三位二进制计数器','计数器为什么进位','ripple counter','synchronous counter'],
  heatpaths:['理想气体做功','气体做功与路径','p-V 图下面的面积','功和热量为什么与路径有关','path dependence of work'],
  firstangle:['工程制图','机械制图','三视图','从左看，底孔的虚线怎么画？','第一角法怎么放俯视图','first-angle projection'],
  recoilwedge:['可动斜面','斜面能自由滑动时滑块下滑','没有摩擦时可动斜面怎么动','楔块为什么会后退','recoiling wedge'],
  spoolpull:['拉线轴','线轴悖论','spool paradox'],
  ufundo:['可回滚并查集','并查集怎么撤销合并','rollback DSU'],
  segsum:['线段树','线段树单点修改和区间求和','segment tree'],
  trieword:['字典树','前缀树','Trie'],
  lightcount:['光子数统计','相干态的光子数分布','photon counting'],
  lightnoise:['压缩态','正交分量压缩','quadrature squeezing'],
  lightpairs:['光子聚束和反聚束','二阶关联函数','photon antibunching'],
}

it('课名和学生原话都能进入正式导师的可用实验行，不能只在试玩页找到',()=>{
  const missing=[]
  for(const [id,phrases] of Object.entries(examples)){
    const spec=modelOf(id)!
    for(const topic of new Set([spec.title,spec.en,...phrases])){
      const selected=matches(topic)
      const ready=demosFor(view(topic),undefined,undefined).includes(modelLine(id))
      if(selected[0]!==id||selected.length>3||!ready)missing.push({topic,id,selected,ready})
    }
  }
  expect(missing).toEqual([])
})

it('宽泛的词只按当前学科消歧，专业标题本身不给没有内容的提问配模型',()=>{
  for(const [phrase,courseName,id] of [
    ['从左边看','工程制图','firstangle'],['回滚','并查集','ufundo'],
    ['过零延时','光子关联','lightpairs'],['负电流','节点电压法','nodewalk'],
  ] as const)expect(selectModels([phrase],[courseName])[0],phrase).toBe(id)
  const other=['第三角法三视图','三视图画动漫人物','主视图的 CSS 布局','国际象棋开局陷阱','数据压缩算法','git 回滚','软件工程的节点分析','反向滚动页面','自由落体','讲讲工作压力','四变量卡诺图','服装配图','动态冒险','游戏人物爆炸图','LFSR 线性反馈移位寄存器','四位移位寄存器','异步十进制计数器','四位同步二进制计数器','带电粒子在非匀强正交电磁场中','分数背包问题','多重背包问题','全波整流用中心抽头','三相桥式整流','三极管共基极放大','术语翻译，Karnaugh map 翻译成中文']
  const collisions=other.flatMap(q=>matches(q).filter(k=>k in examples).map(k=>[q,k]))
  expect(collisions).toEqual([])
  expect(selectModels(['为什么会这样'],['工程制图'])).toEqual([])
})

it('目录各入口都指向本课原题，下一步和返回仍用正式讲稿',()=>{
  expect(courses.map(c=>c.id)).toEqual(['A','B','C','D','E'])
  const ids=Object.keys(course.topics)
  const keys=courses.flatMap(t=>t.units).flatMap(u=>u.rows).map(r=>r[0])
  expect(ids).toEqual(keys)
  expect(Object.keys(examples)).toHaveLength(33)
  expect(Object.keys(examples).filter(id=>!ids.includes(id))).toEqual([])
  for(const t of courses){
    const group=t.units.flatMap(u=>u.rows).map(r=>r[0])
    expect(academy.destination(t.id)).toBe(group[0])
    for(const [i,k] of group.entries()){
      expect(academy.progress(k).next?.[0],k).toBe(group[i+1])
      if(k==='quiz'||k==='review')continue
      expect(challenges[k]??tasks[k],k).toBeTruthy()
      for(const zh of [true,false]){
        const seg=course.lesson(k,zh)
        const first=seg.steps.find(s=>s.do?.type==='physics'||s.do?.type==='schematic')?.do
        if(Object.hasOwn(dcTopics,k))expect(first?.type,k).toBe('schematic')
        else expect(first,k).toMatchObject({type:'physics',model:k})
        if(!(k in examples))continue
        expect(seg.title.length,k).toBeLessThanOrEqual(60)
        const {steps}=TeachArgsSchema.parse({kind:seg.kind,title:seg.title,steps:seg.steps})
        expect(checkSteps({kind:'lesson',steps,onBoard:new Map(),checkTex}),k).toEqual([])
        expect(checkNumbers([],steps),k).toEqual([])
        const m=measurements(steps)
        expect(m.length,k).toBeGreaterThan(1)
        expect(m.join('\n')).not.toMatch(/NaN|undefined|Infinity/)
      }
    }
  }
})

it('读图练习中英文答案都与实验核对，题图可以由正式工具保存',()=>{
  for(const [key] of courses[0]!.units.flatMap(u=>u.rows)){
    if(key==='quiz'||key==='review')continue
    const at=Number(exerciseFor(key)?.slice(2))-1
    const q=problemSet[at]!
    expect(q?.show,key).toBe(key)
    expect(q.lab?.model??(q.circuit&&key),key).toBe(key)
  }
  for(const i of [0,1] as const)for(const q of problemSet){
    const question={question:q.ask[i],options:q.options.map(p=>p[i]),answer:q.options[q.right]![i],why:q.why[i],
      ...(q.circuit&&{circuit:q.circuit}),...(q.lab&&{lab:q.lab})}
    expect(QuizArgsSchema.safeParse({lesson:'l1',questions:[question,question]}).success,q.show).toBe(true)
    expect(q.lab?readoutProblems(question):circuitProblems(question),q.show).toEqual([])
    expect(wrongQuiz([question]),q.show).toEqual([])
    expect(course.topics[q.show],q.show).toBeTruthy()
  }
})
