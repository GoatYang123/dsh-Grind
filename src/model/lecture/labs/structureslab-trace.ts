import type { Text } from './lab-kit.js'
import type { Page } from './step-film.js'

// 指令名和快照一起存。画面只查固定行表，不解析、不执行展示的伪代码。
export type Program=Record<string,readonly [code:string,zh:string,en:string]>
export type Action<P extends Program>=Page & {op:Extract<keyof P,string>;detail:Text}
export const literal=(s:string):Text=>[s,s]
export type Stop=Page['mark']
