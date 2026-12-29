import type { Circuit, LabFigure } from '../../../src/model/circuit/plan.js'
import type { Pair } from '../labs/cases.js'
import { branch, bridge, bulbs, crossed, meters } from './plans.js'

export interface Problem {
  show:string
  circuit?:Circuit
  lab?:LabFigure
  ask:Pair
  options:Pair[]
  right:number
  why:Pair
}
const same=(...labels:string[]):Pair[]=>labels.map(s=>[s,s])
/** 初始接线逐题给出。另存的只有选择序号，每次从题面重新展开图。 */
export function quiz():Problem[]{return [
  {
    show:'branch',circuit:branch(),
    ask:['开关 S 闭合。流过 6 Ω 电阻 R3 的电流是多少？','Switch S is closed. How much current runs through the 6 Ω resistor R3?'],
    options:same('1.5 A','0.5 A','0.75 A','1 A'),right:1,
    why:['1.5 A 是干路电流，到 A 点就分了流。R3 两端只有 3 V，所以流过的是 0.5 A。','The 1.5 A splits at A. R3 gets only 3 V, so it carries 0.5 A.'],
  },{
    show:'branch',circuit:branch(false),
    ask:['如图，S 已断开。现在流过 R3 的电流是多少？','S is open. How much current flows through R3 now?'],
    options:same('0 A','0.5 A','0.75 A','1 A'),right:2,
    why:['断开 S 后，电源送出的电流从 1.5 A 减到 0.75 A。它不用再分流，全部经过 R3。','Opening S cuts the supply current from 1.5 A to 0.75 A. All of it now goes through R3.'],
  },{
    show:'crossing',circuit:crossed(),
    ask:['看接点和跨线。流过 R1 的电流是多少？','Follow the junctions and the crossing. How much current is in R1?'],
    options:same('0.5 A','0 A','1 A','1.5 A'),right:0,
    why:['小拱桥下的两根线没有接通。R1 接在 B 和 A 之间，和 R3 并联。R1 得到 3 V，电流是 0.5 A。','The hump marks a crossing without contact. R1 spans B and A in parallel with R3. Its 3 V drop gives 0.5 A.'],
  },{
    show:'meters',circuit:meters(true),
    ask:['两只表都按理想电表算。按图里的正负端，V1 读多少？','Both meters are ideal. Using the polarity shown, what does V1 read?'],
    options:same('4 V','2 V','−2 V','−4 V'),right:3,
    why:['V1 的正端在下方，接 0 V。负端接 4 V，所以表读 −4 V。','The positive probe is at the bottom, at 0 V. The negative probe is at 4 V, giving −4 V.'],
  },{
    show:'bridge',circuit:bridge(),
    ask:['A、B 之间接着 R5。它里面有多大电流？','R5 joins A and B. What current flows through it?'],
    options:same('0.2 A','0 A','0.8 A','1.2 A'),right:1,
    why:['两侧的分压比例相同，A、B 都是 4 V。横着的 R5 上没有电压差，左右两支却都有电流。','Both dividers have the same ratio. A and B are both at 4 V. The vertical legs carry current, but R5 has no voltage drop.'],
  },{
    show:'lamps',circuit:bulbs(),
    ask:['把两盏灯看成定值电阻。开关 S 闭合时，L2 的功率是多少？','Model the lamps as fixed resistors. With S closed, how much power does L2 dissipate?'],
    options:same('3 W','9 W','6 W','1 W'),right:2,
    why:['L2 跨在电源两端，电压是 6 V。流过它的是 1 A，功率是 6 W。','L2 spans the full 6 V supply. Its current is 1 A, giving 6 W of power.'],
  },{
    show:'meters',
    ask:['电流的国际单位是什么？','What is the SI unit of electric current?'],
    options:[['安培','Ampere'],['伏特','Volt'],['瓦特','Watt']],right:0,
    why:['电流用安培，符号是 A。电压用伏特，功率用瓦特。','Current is measured in amperes (A), voltage in volts, and power in watts.'],
  },
]}
