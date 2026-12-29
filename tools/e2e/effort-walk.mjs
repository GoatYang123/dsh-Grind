/**
 * 排课备课和平时回答各用一档推理等级的走查：真实宿主、真实浏览器、假模型，一分钟左右。假模型要分几档，先这样起宿主
 *   DTUTOR_MOCK_EFFORTS='{low: low, high: high}' DTUTOR_E2E_ROOT=/tmp/<目录> bash tools/e2e/run-m1.sh --mock
 * 再运行 DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/effort-walk.mjs
 * 在主页选「排课备课用高、平时回答用低」，开课、举手、写答案，看每一次发给模型的是哪一档。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const step = async (...acts) => { for (const act of acts) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); return } }
/** 选框里照字挑一项，等存好。 */
const choose = async (name, text) => {
  await until(() => page.eval((sel) => document.querySelector(sel)?.disabled === false, `[data-dt2-input="${name}"]`), name, signal, 15_000)
  await page.eval((sel, want) => { const el = document.querySelector(sel); el.value = [...el.options].find((one) => one.text === want).value; el.dispatchEvent(new Event('change', { bubbles: true })) }, `[data-dt2-input="${name}"]`, text)
  await until(async () => (await $('.dt2-model [role="status"]')) === '已经换好了。', '存好了', signal, 10_000)
}

let broken
try {
  await toHome()
  await click('[data-dt2-action="model"]')
  await waitFor('[data-dt2-input="model"]', '模型选框')
  check('跟着 DSH 时，说清要先选模型', (await $('.dt2-model')).includes('先在上面单独选一个模型'))
  await choose('model', 'Mock Tutor')
  const names = await page.eval(() => [...document.querySelector('[data-dt2-input="effort"]').options].map(({ text }) => text))
  await choose('effort', names.find((name) => /high/i.test(name)))
  await choose('answer-effort', names.find((name) => /low/i.test(name)))
  await shot('e1-model'); await media('dark'); await size(420); await sleep(400)
  await shot('e1-model-slim-dark')
  check('手机宽度不横向滚动', (await overflow()).length === 0); await size(1360); await media('light')
  await click('[data-dt2-action="close-model"]')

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
  await waitFor('.dt2-hero-sound', '这一节备好了', 30_000)
  await click('.dt2-hero-sound [data-dt2-listen="mute"]')
  await click('[data-dt2-wb-act="play"]')
  await until(async () => (await ask(`lecture/state?sessionId=${id}--l1`)).tutorRunning, '导师在写后面那一段', signal, 10_000)
  await click('[data-dt2-wb-act="interrupt"]')
  await waitFor('[data-dt2-wb-effort]', '举手面板里的推理等级')
  check('举手时写明平时回答用哪一档', /^平时回答（low）$/i.test(await page.eval(() => document.querySelector('[data-dt2-wb-effort]').selectedOptions[0].text)))
  await shot('e2-hand')
  await fill('[data-dt2-wb-question] textarea, [data-dt2-wb-question] input', '为什么要除以根号 n？')
  await sleep(200)
  await page.eval(() => [...document.querySelectorAll('[data-dt2-wb-question] button')].find((el) => /^(发送|问|送出)/.test((el.innerText || el.title || el.ariaLabel || '').trim()))?.click())
  const parts = async (kind) => (await board()).segments.filter((one) => one.kind === kind)
  await until(async () => (await parts('answer')).length === 2, '两半回答', signal, 40_000)
  await until(async () => (await parts('lesson')).length === 2, '答完接着备课', signal, 60_000)
  for (let i = 0; i < 60 && !(await $('[data-dt2-wb-ask="open"]')); i += 1) { await sleep(300); await step('resume', 'just-listen', 'next-part', 'skip', 'play') }
  await ask('lecture/reply', { sessionId: `${id}--l1`, segmentId: (await board()).segments.at(-1).id, text: '会更稳，因为高低抵消得更多' })
  await until(async () => (await state()).lessons[0].quiz, '小测', signal, 40_000)
  await sleep(1000)

  const calls = (await records()).filter(({ action }) => action?.kind === 'tool')
  const kindOf = ({ action }) => { const args = action.args ?? action.arguments ?? action.input ?? {}; const { kind } = typeof args === 'string' ? JSON.parse(args) : args; return `${action.name}${action.name === 'whiteboard_teach' ? `:${kind}` : ''}` }
  const all = calls.map((one) => ({ what: kindOf(one), effort: one.reasoningEffort }))
  console.log(all.map(({ what, effort }) => `${what}=${effort}`).join('  '))
  const answers = all.filter(({ what }) => what === 'whiteboard_teach:answer')
  check('回答都用低的', answers.length >= 3 && answers.every(({ effort }) => effort === 'low'), `${answers.length} 次`)
  const rest = all.filter(({ what }) => what !== 'whiteboard_teach:answer')
  check('摸底、排课、备课、出小测都用高的', rest.length >= 4 && rest.every(({ effort }) => effort === 'high'), `${rest.length} 次`)
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
