import {lesson,topics as registered} from '../labs/cases.js'
import {makePaths,type Track} from '../labs/routes.js'
import {carriers} from './carriers.js'

export const tracks:Track[]=[
  {id:'motors',name:['电机','Motors'],units:[
    {title:['线圈怎样转起来','Coils and fields'],rows:[
      ['commutator','直流机换向','Brush commutation'],
      ['threephase','三相电压与相序','Phase order'],
      ['rotatingfield','旋转磁场','Rotating field'],
    ]},
    {title:['磁场和转子谁更快','Field vs rotor'],rows:[
      ['slipmotor','异步机的转差','Motor slip'],
      ['inductionrun','带载启动与失速','Starting under load'],
      ['syncrotor','同步机与负载角','Synchronous torque'],
    ]},
    {title:['电流怎样控制转矩','Controlling torque'],rows:[
      ['stepdrive','步进电机','Stepper motor'],
      ['sixstep','BLDC 六步换相','BLDC commutation'],
      ['vectorfoc','磁场定向控制 FOC','Field orientation'],
    ]},
  ]},
  {id:'chips',name:['半导体','Chips'],units:[
    {title:['电流从哪里来','Charge carriers'],rows:[
      ['bandflow','能带与导电','Energy bands'],
      ['doping','掺杂与费米能级','Doping'],
      ['pnfield','PN 结耗尽区','Depletion region'],
      ['junction','空穴与结电流','Junction current'],
      ['diodeload','二极管的工作点','Diode load line'],
    ]},
    {title:['怎样做开关和逻辑','Transistors and logic'],rows:[
      ['mostube','沟道与夹断','Channel pinch-off'],
      ['bjtload','BJT 的工作区','BJT operating regions'],
      ['cmosgate','CMOS 反相器','CMOS inverter'],
      ['logiccmos','与非门和或非门','NAND and NOR'],
    ]},
    {title:['怎样做出一条连接','Making a connection'],rows:[
      ['lithography','光刻与刻蚀','Lithography'],
      ['chipvia','芯片金属层与过孔','Metal layers and vias'],
      ['wirelag','互连延迟','Wire delay'],
    ]},
    {title:['数据能否准时到达','Meeting timing'],rows:[
      ['latchclock','D 触发器','D flip-flop'],
      ['clockslack','建立与保持裕量','Timing margins'],
    ]},
  ]},
]

export const {pathways,progress,destination,Tracks,Index,Continue} =
  makePaths(tracks,k=>Object.hasOwn(registered,k),(id,zh)=>{
    const intro=Object.hasOwn(carriers,id)?carriers[id]:undefined
    const segment=lesson(id,zh,intro?carriers:undefined)
    if(intro)segment.title=intro.title[zh?0:1]
    const a=segment.steps[0]?.do
    if(a?.type==='write')a.text=(zh?'原题 · ':'Original · ')+a.text
    return segment
  })
