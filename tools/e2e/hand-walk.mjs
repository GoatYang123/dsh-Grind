/**
 * 举手先回答的走查：真实宿主、真实浏览器、会慢慢写字的假模型，两分钟左右。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/hand-walk.mjs
 * 看五件事：等第一段时有题可想；导师正写后面那一段（要 45 秒）时举手，几秒就有回答；分两次来的回答连着讲；答完自己回去备课，
 * 备课卡上说好要让他看见的实验摆得出来；最后那道自己写的题答完、回应过，才出小测。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const step = async (...acts) => { for (const act of acts) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); return true } return false }
const both = async (name, look = () => {}) => { await shot(name); await media('dark'); await size(700); await sleep(300); await look(); await shot(`${name}-dark`); const wide = await overflow(); await size(1360); await media('light'); await sleep(200); return wide }

let broken
try {
  await toHome()
  await fill('textarea[name="topic"]', '数理统计：抽样分布（先举手）')
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const state = async () => (await ask(`course/state?sessionId=${id}`)).view
  const board = async () => (await ask(`lecture/state?sessionId=${id}--l1`)).view
  await until(async () => (await state()).asking, '摸底题', signal, 30_000)
  await ask('course/basics', { sessionId: id, answers: [{ question: '你现在的基础是？', answer: '大三，学过概率论' }, { question: '用处', answer: null }] })
  await waitFor('[data-dt2-batch="tutor"]', '导师的题', 20_000)
  await until(() => page.eval(() => { const el = [...document.querySelectorAll('.dt2-choice')].find((one) => one.innerText.includes('看懂调查报告')); el?.click(); return Boolean(el) }), '选项', signal, 10_000)
  await sleep(400)
  if (await $('[data-dt2-action="picked"]')) await click('[data-dt2-action="picked"]')
  if (await until(() => $('[data-dt2-book-choice="2"]'), '书', signal, 6000).catch(() => null)) await click('[data-dt2-book-choice="2"]')
  await waitFor('[data-dt2-course="draft"]', '课排好了', 30_000)
  await until(async () => !(await ask(`course/state?sessionId=${id}`)).tutorRunning, '导师说完了', signal, 15_000)
  await click('[data-dt2-action="confirm-plan"]')

  await click('[data-dt2-open^="l1:"]')
  await waitFor('[data-dt2-wb-brief]', '等第一段时的画面', 6000)
  check('等第一段时，摆着这一节的问题和会讲的几点', (await $('[data-dt2-wb-brief]')).includes('怎么知道平均数差多少') && (await $('[data-dt2-wb-brief]')).includes('抽样分布'))
  check('等待画面不横向滚动', (await both('h1-brief')).length === 0)
  await waitFor('.dt2-hero-sound', '这一节备好了', 20_000)
  await click('.dt2-hero-sound [data-dt2-listen="mute"]')
  await click('[data-dt2-wb-act="play"]')
  await until(async () => (await ask(`lecture/state?sessionId=${id}--l1`)).tutorRunning, '导师在写后面那一段', signal, 10_000)
  await sleep(4000)

  const from = Date.now()
  await click('[data-dt2-wb-act="interrupt"]')
  await waitFor('[data-dt2-wb-question]', '举手面板')
  await fill('[data-dt2-wb-question] textarea, [data-dt2-wb-question] input', '为什么要除以根号 n？')
  await sleep(200)
  await page.eval(() => [...document.querySelectorAll('[data-dt2-wb-question] button')].find((el) => /^(发送|问|送出)/.test((el.innerText || el.title || el.ariaLabel || '').trim()))?.click())
  await until(async () => (await board()).lecture.raised === true || (await board()).segments.some(({ kind }) => kind === 'answer'), '举手记下了', signal, 5000)
  await sleep(800)
  await shot('h2-waiting')
  await until(async () => (await board()).segments.some(({ kind }) => kind === 'answer'), '回答来了', signal, 30_000)
  const took = (Date.now() - from) / 1000
  check('导师正写要 45 秒的一段，举手几秒就有回答', took < 12, `${took.toFixed(1)} 秒`)
  check('停下的那一段没有上板', (await board()).segments.filter(({ kind }) => kind === 'lesson').length === 1)
  await sleep(1500)
  await shot('h3-answer')
  await until(async () => (await board()).segments.filter(({ kind }) => kind === 'answer').length === 2, '下半截来了', signal, 30_000)
  check('回答分两次来，前一半说好还有', (await board()).segments.filter(({ kind }) => kind === 'answer').map(({ more }) => Boolean(more)).join() === 'true,false')
  await until(async () => (await $('.dt2-wb-board')).includes('算给你看'), '下半截自己接着讲', signal, 40_000)
  check('下半截接着讲，不用他点', true)
  await until(async () => (await board()).segments.filter(({ kind }) => kind === 'lesson').length === 2, '答完接着备课', signal, 40_000)
  check('答完自己回去备课', true)
  check('备课卡上点名的实验，参数到了导师手里，摆上了板', (await board()).segments.at(-1).steps.some(({ do: action }) => action?.type === 'physics' && action.model === 'sampling'))

  for (let i = 0; i < 60 && !(await $('[data-dt2-wb-ask="open"]')); i += 1) { await sleep(300); await step('resume', 'just-listen', 'next-part', 'skip', 'play') }
  await waitFor('[data-dt2-wb-ask="open"]', '最后那道自己写的题')
  const look = () => page.eval(() => document.querySelector('.dt2-lab')?.scrollIntoView({ block: 'center' }))
  await look()
  check('实验那一段不横向滚动', (await both('h4-lab', look)).length === 0)
  await sleep(1500)
  check('他还没写，不先出小测', !(await state()).lessons[0].quiz)
  const segmentId = (await board()).segments.at(-1).id
  await ask('lecture/reply', { sessionId: `${id}--l1`, segmentId, text: '会更稳，因为高低抵消得更多' })
  await until(async () => (await board()).segments.at(-1).title === '变成一半', '回应', signal, 20_000)
  await until(async () => (await state()).lessons[0].quiz, '小测', signal, 30_000)
  check('写完、回应过，小测就出好了', true)
  await shot('h5-after')
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
  console.log(`假模型一共被叫 ${(await records()).length} 次`)
} catch (error) {
  broken = error
  // 停在哪一步，多半是假导师做了别的事
  for (const { at, action, courseState } of (await records()).slice(-4)) console.log(at, JSON.stringify(action).slice(0, 160), (courseState ?? '').split('\n').filter((line) => /^(Next|Open lesson)/.test(line)).join(' / ').slice(-300))
}
await finish(broken)
