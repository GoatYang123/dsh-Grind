/** 自己读的时候，新摆出来的那一段从头露出来，往下就由他自己翻。 */
import type { MutableRefObject, RefObject } from 'react'
import { useEffect, useRef } from 'react'

import { homeOf } from '../jot/pan.js'

/** 段的标题、步子前面留多高。 */
const TITLE_ROOM = 72
const STEP_ROOM = 24

/** `since`：从哪一步摆起的（`段 id:第几步`）。宽度变了重新排过，他没动过屏幕才再对齐一次。 */
export function useReadFrom({ scroller, since, width, touched, placed }: {
  readonly scroller: RefObject<HTMLElement | null>; readonly since: string | undefined; readonly width: number; readonly touched: MutableRefObject<boolean>; readonly placed: (at: string) => HTMLElement | undefined
}): void {
  const last = useRef<string | undefined>(undefined)
  useEffect(() => {
    const el = scroller.current
    if (!el || !since || (last.current === since && touched.current)) return
    // 话可能在板书上面，也可能在图下面，看哪个在前
    const top = [`${since}/said`, since].flatMap((at) => placed(at)?.getBoundingClientRect().top ?? []).sort((a, b) => a - b)[0]
    if (top === undefined) return
    const jump = last.current === undefined || last.current === since || matchMedia('(prefers-reduced-motion: reduce)').matches
    last.current = since
    touched.current = false
    el.scrollTo({ top: el.scrollTop + top - el.getBoundingClientRect().top - (since.endsWith(':0') ? TITLE_ROOM : STEP_ROOM), left: homeOf(el), behavior: jump ? 'auto' : 'smooth' })
  }, [since, width])
}
