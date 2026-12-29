/** 怎么上这一课：出声、静音只看字幕、不听自己读。开讲前和讲课时用的是同一排开关。 */
import type { ReactNode } from 'react'

import { Icon } from '../../ui/icons.js'
import { useText } from '../text.js'

export type Listening = 'sound' | 'mute' | 'read'
const WAYS = [['sound', 'sound'], ['mute', 'mute'], ['read', 'book']] as const

export function ListenPick({ value, onPick }: { readonly value: Listening; readonly onPick: (way: Listening) => void }): ReactNode {
  const copy = useText()
  return (
    <div className="dt2-seg" role="group" aria-label={copy.sound} data-of="3" data-at={WAYS.findIndex(([way]) => way === value)}>
      {WAYS.map(([way, icon]) => <button key={way} type="button" className="dt2-seg-item" aria-pressed={way === value} data-dt2-listen={way} onClick={() => { if (way !== value) onPick(way) }}><Icon name={icon} size={16} />{copy.listens[way]}</button>)}
    </div>
  )
}
