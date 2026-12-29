/**
 * 在白板上写写画画的走查：真的用鼠标画、涂、擦、打字、拖白板；换字号、变窄以后笔记还对得上；重开宿主以后还在。
 *   `jot-walk.mjs`        排一门课，听第一节，边听边写；
 *   `jot-walk.mjs again`  重开宿主以后再看一眼。宿主要用 `DTUTOR_MOCK_REOPEN=1` 起，中间 `touch <隔离目录>/reopen`。
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, mouse, overflow, page, records, root, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const note = join(root, 'jot-course')
const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const step = async (...acts) => { for (const act of acts) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); return true } return false }
const dark = async (on) => { await media(on ? 'dark' : 'light'); await page.eval((want) => { if (want) document.body.setAttribute('data-ds-dark-theme', ''); else document.body.removeAttribute('data-ds-dark-theme') }, on); await sleep(250) }
const tool = (name) => click(`[data-dt2-jot="${name}"]`)
const box = (selector) => page.eval((sel) => { const el = typeof sel === 'string' ? document.querySelector(sel) : null; if (!el) return null; const { left, top, width, height } = el.getBoundingClientRect(); return { x: left, y: top, w: width, h: height } }, selector)
/** 便签上从第几个字到第几个字，占着哪块地方。 */
const words = (from, to) => page.eval((a, b) => {
  const all = [...document.querySelectorAll('.dt2-wb-note .dt2-wb-line-body [data-u]')].filter((el) => Number(el.dataset.u) >= a && Number(el.dataset.u) <= b).map((el) => el.getBoundingClientRect()).filter(({ width }) => width > 0)
  const [x, y] = [Math.min(...all.map((r) => r.left)), Math.min(...all.map((r) => r.top))]
  return { x, y, w: Math.max(...all.map((r) => r.right)) - x, h: Math.max(...all.map((r) => r.bottom)) - y }
}, from, to)
const drag = async (dots) => {
  await mouse('mousePressed', ...dots[0])
  for (const dot of dots.slice(1)) await mouse('mouseMoved', ...dot)
  await mouse('mouseReleased', ...dots.at(-1))
  await sleep(120)
}
const line = (from, to, n = 14, wave = 0) => Array.from({ length: n + 1 }, (_, i) => [from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n + wave * Math.sin(i * 1.4)])
const at = () => page.eval(() => { const el = document.querySelector('.dt2-wb-board'); return { left: Math.round(el.scrollLeft), top: Math.round(el.scrollTop) } })
const far = (a, b) => Math.round(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)))

async function write() {
  await fill('textarea[name="topic"]', 'CPU 怎么从内存里读一个数')
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  await writeFile(note, id)
  for (let i = 0; i < 60 && !(await $('[data-dt2-action="confirm-plan"]:not(:disabled)')); i += 1) {
    await sleep(350)
    if (await $('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]')) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); continue }
    if (await $('[data-dt2-book-choice="2"]')) { await click('[data-dt2-book-choice="2"]'); continue }
    if (await $('[data-dt2-batch="tutor"] .dt2-choice:not(:disabled)')) { await click('[data-dt2-batch="tutor"] .dt2-choice:not(:disabled)'); await sleep(150); if (await $('[data-dt2-action="picked"]')) await click('[data-dt2-action="picked"]') }
  }
  await click('[data-dt2-action="confirm-plan"]')
  await click('[data-dt2-open^="l1:"]')
  await waitFor('.dt2-hero-sound', '这一节备好了', 40_000)
  await click('.dt2-hero-sound [data-dt2-listen="mute"]')
  const before = (await records()).length
  await click('[data-dt2-wb-act="play"]')
  await sleep(500)
  const lap = await page.eval(() => { const el = document.querySelector('.dt2-wb-board'); const [a, b] = [el.getBoundingClientRect(), document.querySelector('.dt2-wb-sheet').getBoundingClientRect()]; return [Math.round(b.left - a.left), Math.round(b.width - el.clientWidth)] })
  check('打开时板书摆在正中间，跟以前一样宽', lap.join() === '0,0', lap.join())
  for (let i = 0; i < 40 && !(await $('.dt2-wb-note [data-u="16"].dt2-wb-on')); i += 1) { await sleep(250); await step('just-listen', 'skip') }
  await step('pause')
  await sleep(700)
  await shot('j1-before')

  // 拿笔
  await click('[data-dt2-wb-act="jot"]')
  await waitFor('[data-dt2-jotbar]', '工具条')
  await sleep(300)
  await shot('j2-bar')
  // 荧光笔划过几个字，涂的就是那几个字
  await tool('mark')
  const target = await words(8, 16)
  await drag(line([target.x + 1, target.y + target.h * 0.55], [target.x + target.w - 2, target.y + target.h * 0.45], 12, 2))
  const lit = await box('.dt2-jot-lit')
  check('荧光笔划过字，涂得整整齐齐，正好是那几个字', lit !== null && Math.abs(lit.x - target.x) < 14 && Math.abs(lit.w - target.w) < 26 && Math.abs(lit.y - target.y) < 6, JSON.stringify({ lit, target }))
  // 画笔：在图上圈一个方框，再从它拉一条线到右边空白
  await tool('pen')
  await click('[data-dt2-jot-color="red"]')
  const node = await box('[data-spot="ncpu"]')
  await drag(Array.from({ length: 30 }, (_, i) => { const a = -2 + (i / 29) * 6.4; return [node.x + node.w / 2 + Math.cos(a) * (node.w / 2 + 12), node.y + node.h / 2 + Math.sin(a) * (node.h / 2 + 10)] }))
  check('在图上画了一圈', (await page.eval(() => document.querySelectorAll('.dt2-jots .dt2-jot-stroke[data-kind="pen"]').length)) === 1)
  const ring = await box('.dt2-jots .dt2-jot-stroke[data-kind="pen"]')
  check('画的圈就在手画的地方', far({ x: ring.x + ring.w / 2, y: ring.y + ring.h / 2 }, { x: node.x + node.w / 2, y: node.y + node.h / 2 }) < 5, JSON.stringify({ ring, node }))
  await shot('j3-drawn')

  // 拖白板：露出右边的空白
  await tool('hand')
  const pane = await box('.dt2-wb-board')
  const was = await at()
  await drag(line([pane.x + pane.w * 0.7, pane.y + 60], [pane.x + pane.w * 0.7 - 340, pane.y + 60], 10))
  const now = await at()
  check('按住拖，白板跟着走，露出右边的空白', now.left - was.left > 300 && Math.abs(now.top - was.top) < 6, JSON.stringify({ was, now }))
  // 空白处打一段字
  await tool('text')
  const free = { x: pane.x + pane.w - 330, y: pane.y + 150 }
  await drag([[free.x, free.y]])
  await waitFor('[data-jot-edit]', '打字的框')
  await page.send('Input.insertText', { text: '先发地址，再回数据\n$t_{\\text{往返}} \\approx 100$ 拍' })
  await sleep(200)
  await shot('j4-typing')
  check('画在图上的圈不算边上的笔记，没有小标', !(await $('[data-dt2-jot-edge]')))
  await drag([[pane.x + pane.w - 60, pane.y + pane.h * 0.62]])
  check('点别处就写好了，不会又冒出一个框', !(await $('[data-jot-edit]')) && ((await $('.dt2-jot-text')) ?? '').includes('先发地址'), (await $('.dt2-jot-text')) ?? '')
  check('打的公式画成公式', await page.eval(() => Boolean(document.querySelector('.dt2-jot-text math'))))
  // 空白处手写两笔，像一个字
  await tool('pen')
  await click('[data-dt2-jot-color="blue"]')
  await drag(line([free.x + 10, free.y + 110], [free.x + 70, free.y + 108], 10, 1))
  await drag(line([free.x + 40, free.y + 90], [free.x + 38, free.y + 150], 10, 1))
  await sleep(700)
  await shot('j5-margin')
  await dark(true); await shot('j5-margin-dark'); await dark(false)
  const kept = async () => (await ask(`lecture/jots?sessionId=${id}--l1`)).jots
  await until(async () => (await kept()).length === 5, '存下来了', signal, 6000)
  check('五样都存下来了，导师那边没有多一次请求', (await records()).length === before || (await records()).slice(before).every((one) => !JSON.stringify(one).includes('先发地址，再回数据')), (await kept()).map(({ kind }) => kind).join())
  const two = (await kept()).filter(({ kind }) => kind === 'pen').slice(-2)
  check('挨着写的两笔跟着同一处走', two[0].at === two[1].at && two[0].on === two[1].on && two[0].side === two[1].side, JSON.stringify(two.map(({ at: spot, on, side }) => [spot, on, side])))

  // 撤销和橡皮
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 4 }); await sleep(150)
  check('按撤销键退回一笔', (await page.eval(() => document.querySelectorAll('.dt2-jots .dt2-jot-stroke[data-kind="pen"]').length)) === 2)
  await tool('erase')
  await drag(line([free.x + 40, free.y + 80], [free.x + 40, free.y + 130], 8))
  check('橡皮划过去，整笔擦掉', (await page.eval(() => document.querySelectorAll('.dt2-jots .dt2-jot-stroke[data-kind="pen"]').length)) === 1)
  await tool('undo'); await sleep(150)
  check('擦错了能撤销', (await page.eval(() => document.querySelectorAll('.dt2-jots .dt2-jot-stroke[data-kind="pen"]').length)) === 2)

  // 换字号、变窄：笔记还对得上
  await click('[data-dt2-wb-act="tune"]'); await click('[data-dt2-size="large"]'); await sleep(500); await click('[data-dt2-wb-act="tune"]')
  await page.eval(() => document.querySelector('.dt2-wb-board').scrollTo({ left: 520 })); await sleep(400)
  const fit = async (name) => {
    const [mark, text] = [await box('.dt2-jot-lit'), await words(8, 16)]
    const [circle, cpu] = [await box('.dt2-jots .dt2-jot-stroke[data-kind="pen"]'), await box('[data-spot="ncpu"]')]
    check(`${name}：重点还涂在那几个字上，圈还围着那个方框`, Math.abs(mark.y - text.y) < 6 && Math.abs(mark.x - text.x) < 20 && far({ x: circle.x + circle.w / 2, y: circle.y + circle.h / 2 }, { x: cpu.x + cpu.w / 2, y: cpu.y + cpu.h / 2 }) < 9, JSON.stringify({ mark, text, circle, cpu }))
  }
  await fit('字号调大')
  await shot('j6-large')
  await size(720); await sleep(700); await fit('窗口变窄'); await shot('j7-narrow')
  check('窄窗口工具条放得下', (await box('.dt2-jotbar')).x >= 0 && (await page.eval(() => { const el = document.querySelector('.dt2-jotbar').getBoundingClientRect(); const pane2 = document.querySelector('.dt2-wb-board').getBoundingClientRect(); return el.right <= pane2.right + 1 && el.left >= pane2.left - 1 })))
  await size(480); await sleep(500); await shot('j7-phone')
  await size(1360); await click('[data-dt2-wb-act="tune"]'); await click('[data-dt2-size="medium"]'); await sleep(300); await click('[data-dt2-wb-act="tune"]')

  // 收起工具：接着听，板书会自己回到中间
  await tool('close')
  check('收起以后笔记还在，手不会再画上去', !(await $('[data-dt2-jotbar]')) && (await page.eval(() => document.querySelectorAll('.dt2-jots .dt2-jot-stroke').length)) === 2)
  await page.eval(() => document.querySelector('.dt2-wb-board').scrollTo({ left: 1000 })); await sleep(300)
  await step('play'); await sleep(300); await step('skip'); await sleep(1500)
  check('往下讲，白板自己回到中间', Math.abs((await at()).left - 520) < 3, JSON.stringify(await at()))
  // 平常也能按住空白处拖
  const blank = await page.eval(() => { const el = document.querySelector('.dt2-wb-board').getBoundingClientRect(); for (let y = el.top + 40; y < el.bottom - 120; y += 12) for (let x = el.left + 6; x < el.right - 10; x += 9) if (!document.elementFromPoint(x, y)?.closest('.dt2-wb-item, .dt2-wb-group-head, button')) return [x, y]; return null })
  const start = await at()
  await drag(line(blank, [blank[0] + 200, blank[1]], 10))
  check('没拿工具时，按住空白处也能拖', start.left - (await at()).left > 170, JSON.stringify([start, await at()]))
  await shot('j8-left')
  check('没有多出来的滚动条', (await overflow()).filter((one) => !one.includes('dt2-wb-sheet')).length === 0, JSON.stringify(await overflow()))
}

async function again() {
  const id = await readFile(note, 'utf8')
  await click(`[data-dt2-action="resume"], [data-dt2-study="${id}"], .dt2-shelf button`)
  await sleep(1500)
  if (!(await $('.dt2-wb-board'))) { await click('[data-dt2-open^="l1:"]'); await sleep(800) }
  await waitFor('.dt2-hero-sound, .dt2-wb-board', '回到这一节', 20_000)
  if (await $('.dt2-hero-sound')) await click('[data-dt2-wb-act="play"]')
  await sleep(1200); await step('pause'); await sleep(400)
  const found = await page.eval(() => ({ lit: document.querySelectorAll('.dt2-jot-lit').length, pen: document.querySelectorAll('.dt2-jots .dt2-jot-stroke').length, text: document.querySelector('.dt2-jot-text')?.textContent ?? '' }))
  check('重开以后，写过的都还在', found.lit === 1 && found.pen === 2 && found.text.includes('先发地址'), JSON.stringify(found))
  await shot('j9-again')
  const aside = await page.eval(() => document.querySelector('[data-dt2-jot-edge="right"]')?.getBoundingClientRect().top ?? 0)
  check('写在右边空白里的看不见时，边上有个小标', aside > 0)
  await click('[data-dt2-jot-edge="right"]'); await sleep(900)
  const [text, pane] = [await box('.dt2-jot-text'), await box('.dt2-wb-board')]
  check('点一下就挪过去，写的字露出来，小标收起来', text.x + text.w < pane.x + pane.w && !(await $('[data-dt2-jot-edge="right"]')), JSON.stringify({ text, pane }))
  await shot('j10-aside')
  await keep()
}

/** 听到讲完，再写一句，存下来，真的打开那个文件看看，再印成 PDF。 */
async function keep() {
  for (let i = 0; i < 160 && !(await $('[data-dt2-wb-end]')); i += 1) if (!(await step('just-listen', 'skip-ask', 'skip', 'next-part', 'play'))) await sleep(300)
  await waitFor('[data-dt2-wb-end]', '讲完了', 20_000)
  await sleep(800)
  await click('[data-dt2-wb-act="jot"]'); await waitFor('[data-dt2-jotbar]', '讲完以后还能写')
  await tool('text')
  const spare = await page.eval(() => { const el = [...document.querySelectorAll('.dt2-wb-item')].at(-1); el.scrollIntoView({ block: 'center' }); const { left, bottom } = el.getBoundingClientRect(); return [left + 30, bottom + 8] })
  await sleep(300); await drag([spare]); await waitFor('[data-jot-edit]', '讲完以后打字')
  await page.send('Input.insertText', { text: '讲完再补一句' })
  // 不等它自己存，马上点
  await page.eval(() => document.querySelector('[data-jot-edit]').blur())
  await page.eval(() => document.querySelector('[data-dt2-wb-act="keep-notes"]').scrollIntoView({ block: 'center' })); await sleep(300)
  await shot('k1-end')
  await page.eval(() => { const real = window.fetch; window.fetch = (to, init) => { if (String(to).endsWith('/share/notes')) window.asked = init.body; return real(to, init) } })
  await click('[data-dt2-wb-act="keep-notes"]')
  await waitFor('[data-dt2-share="made"]', '存好了', 30_000)
  await shot('k2-kept')
  // 照按钮刚才送出去的再要一份，免得去翻下载文件夹。图会停在眼前，所以从它挨着的那样板书量
  const placed = () => page.eval(() => [...document.querySelectorAll('.dt2-jots [data-jot]')].map((el) => { const [a, b] = [el, el.closest('.dt2-wb-item')].map((one) => one.getBoundingClientRect()); return { id: el.dataset.jot, x: Math.round(a.left - b.left), y: Math.round(a.top - b.top) } }))
  const live = await placed()
  const file = await page.eval(async () => (await fetch('/diagnostic-tutor/share/notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: window.asked })).text())
  const saved = join(root, 'shots', 'notes.html')
  await writeFile(saved, file)
  await page.send('Page.navigate', { url: `file://${saved}` })
  await waitFor('.dt2-mynotes .dt2-jot-text', '打开存下来的文件'); await sleep(900)
  const look = await page.eval(() => {
    const whole = document.querySelector('.dt2-mynotes').getBoundingClientRect()
    const jots = [...document.querySelectorAll('.dt2-jots [data-jot]')].map((el) => { const { left, right } = el.getBoundingClientRect(); return { inside: left >= whole.left && right <= whole.right } })
    return { jots, wide: document.documentElement.scrollWidth, room: innerWidth, text: document.body.innerText, buttons: [...document.querySelectorAll('button')].filter((el) => el.getClientRects().length).map((el) => el.innerText.trim() || el.title) }
  })
  check('打开就是整块白板，写过的一样不少，都露在纸里', look.jots.length === live.length && look.jots.every(({ inside }) => inside) && look.text.includes('讲完再补一句') && look.text.includes('先发地址'), JSON.stringify({ jots: look.jots.length, wide: look.wide, room: look.room, buttons: look.buttons }))
  const now = await placed()
  const off = live.map((was) => { const { x, y } = now.find((one) => one.id === was.id) ?? { x: 999, y: 999 }; return [x - was.x, y - was.y] })
  check('写的都还在原来的地方', off.every(([x, y]) => Math.abs(x) <= 3 && Math.abs(y) <= 3), JSON.stringify(off))
  const foot = await page.eval(() => document.querySelector('.dt2-shared-foot').getBoundingClientRect().top - document.querySelector('.dt2-wb-sheetcard').getBoundingClientRect().bottom)
  check('页脚在最底下，不压着板书', foot >= 0, String(Math.round(foot)))
  await shot('k3-file')
  await media('dark'); await sleep(300); await shot('k4-file-dark')
  // 深色里也按浅色印
  const { data } = await page.send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true })
  await writeFile(join(root, 'shots', 'notes.pdf'), Buffer.from(data, 'base64'))
  check('打印以后，屏幕上还是深色', await page.eval(() => document.body.hasAttribute('data-ds-dark-theme')))
  await media('light')
}

let broken
try {
  await toHome()
  await (process.argv[2] === 'again' ? again() : write())
  check('页面没有报错', (await page.eval(() => window.errs ?? [])).length === 0, JSON.stringify(await page.eval(() => window.errs ?? [])))
} catch (error) { broken = error }
await finish(broken)
