/**
 * 答错以后的走查：真实宿主、真实浏览器、假模型，两分钟左右。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/often-walk.mjs
 * 看五件事：没学过的人不被术语考，每题有出口；课上选错了标得清楚；同一处又选错，导师当场专门补；小测的解析和选项对得上；课程页说清错过几次。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const step = async (...acts) => { for (const act of acts) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); return true } return false }
const all = (selector, read = 'text') => page.eval((sel, how) => [...document.querySelectorAll(sel)].map((el) => (how === 'text' ? el.innerText.trim() : el.getAttribute(how))), selector, read)
const pick = async (selector, text) => { await until(async () => (await all(selector)).some((one) => one.includes(text)), `选项「${text}」`, signal, 20_000); await page.eval((sel, want) => [...document.querySelectorAll(sel)].find((el) => el.innerText.includes(want)).click(), selector, text) }
const show = (selector) => page.eval((sel) => [...document.querySelectorAll(sel)].at(-1)?.scrollIntoView({ block: 'center' }), selector)
const both = async (name, selector) => { await show(selector); await shot(name); await media('dark'); await size(700); await sleep(300); await show(selector); await shot(`${name}-dark`); const wide = await overflow(); await size(1360); await media('light'); return wide }

let broken
try {
  await toHome()
  await fill('textarea[name="topic"]', '经济学里的取舍（反复错）')
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const state = async () => (await ask(`course/state?sessionId=${id}`)).view
  await until(async () => (await state()).asking, '摸底题', signal, 30_000)
  await ask('course/basics', { sessionId: id, answers: [{ question: '你现在的基础是？', answer: '大三，学过概率论，经济学没学过' }, { question: '用处', answer: null }] })
  await waitFor('[data-dt2-batch="tutor"]', '导师的题', 20_000)
  const asked = (await state()).asking.questions
  check('自己写「没学过」的人，不被问「机会成本、边际成本会不会」', asked.length === 2 && !JSON.stringify(asked).includes('机会成本'), asked.map(({ question }) => question).join(' / '))
  check('问底子的那题有「这些都还没学过」', (await all('.dt2-choice')).some((one) => one.includes('这些都还没学过')))
  check('导师的题不横向滚动', (await both('o1-way-out', '.dt2-grill-options')).length === 0)
  await pick('.dt2-choice', '这些都还没学过')
  await pick('.dt2-choice', '自己花钱的时候想清楚')
  await sleep(200)
  if (await $('[data-dt2-action="picked"]')) await click('[data-dt2-action="picked"]')
  if (await until(() => $('[data-dt2-book-choice="2"]'), '书', signal, 6000).catch(() => null)) await click('[data-dt2-book-choice="2"]')
  await waitFor('[data-dt2-course="draft"]', '课排好了', 30_000)
  check('刚排完课，不说「导师正在改路线」', !(await $('[data-dt2-course="draft"]')).includes('正在改路线'))
  await shot('o2-draft')
  await until(async () => !(await ask(`course/state?sessionId=${id}`)).tutorRunning, '导师说完了', signal, 15_000)
  await click('[data-dt2-action="confirm-plan"]')

  await click('[data-dt2-open^="l1:"]')
  await waitFor('.dt2-hero-sound', '这一节备好了', 40_000)
  check('现成的回应算错了 200+80=300，退回改对了才上板', JSON.stringify(await ask(`lecture/state?sessionId=${id}--l1`)).includes('200+80=280'))
  await click('.dt2-hero-sound [data-dt2-listen="mute"]')
  await click('[data-dt2-wb-act="play"]')
  const toAsk = async () => { for (let i = 0; i < 40 && !(await $('[data-dt2-wb-ask="open"]')); i += 1) { await sleep(300); await step('just-listen', 'resume', 'next-part', 'skip', 'play') } }
  await toAsk()
  await pick('[data-dt2-wb-ask="open"] .dt2-choice', '280 元')
  await waitFor('.dt2-wb-verdict', '标出对错')
  check('选错：错的打叉，对的标出来，写明正确答案', JSON.stringify(await all('.dt2-wb-ask .dt2-choice', 'data-mark')) === '["wrong","right","rest"]' && (await $('.dt2-wb-verdict')).includes('200 元'), await $('.dt2-wb-verdict'))
  check('头一次错，照说备好的那句，开口先说不对', (await ask(`lecture/state?sessionId=${id}--l1`)).view.segments.some(({ instant, steps }) => instant && steps[0].say.startsWith('不对。')))
  check('选错以后不横向滚动', (await both('o3-wrong', '.dt2-wb-ask')).length === 0)
  await toAsk()
  const before = (await records()).length
  await pick('[data-dt2-wb-ask="open"] .dt2-choice', '270 元')
  await until(async () => (await all('.dt2-wb-board')).join().includes('哪一样？'), '当场专门补', signal, 30_000).catch(async () => { for (let i = 0; i < 20; i += 1) { await step('skip', 'resume'); await sleep(300) } })
  const lecture = (await ask(`lecture/state?sessionId=${id}--l1`)).view
  check('同一处又选错：叫了导师，补的这一段记着是第几个知识点', (await records()).length > before && lecture.segments.some(({ mends }) => mends === 'l1:1'), JSON.stringify(lecture.segments.map(({ id: no, kind, mends }) => [no, kind, mends])))
  for (let i = 0; i < 20 && !(await all('.dt2-wb-board')).join().includes('哪一样？'); i += 1) { await step('skip', 'resume'); await sleep(300) }
  check('专门补的那段不横向滚动', (await both('o4-mend', '.dt2-wb-versus')).length === 0)
  for (let i = 0; i < 60 && !(await $('[data-dt2-wb-end]')); i += 1) { await sleep(300); await step('resume', 'next-part', 'skip', 'play') }
  await waitFor('[data-dt2-wb-end]', '这一节讲完')
  check('下课的清单里有这两处选错的', (await state()).lessons[0].pauses.filter(({ kind }) => kind === 'pick').length === 2)
  await shot('o5-end')

  await until(async () => (await state()).lessons[0].quiz, '小测出好了', signal, 30_000)
  await click('[data-dt2-crumb="route"]')
  await waitFor('.dt2-points', '课程页')
  check('补过以后，课程页写着错过 2 次、补讲过，不再催', (await $('.dt2-points')).includes('一共错过 2 次，补讲过') && !(await $('[data-dt2-mend]')), await $('.dt2-points > li small'))
  await click('[data-dt2-open="l1:quiz"]')
  await waitFor('[data-dt2-quiz-item="0"]', '小测')
  check('解析用字母指选项的题，没有打乱', JSON.stringify((await state()).lessons[0].quiz.items[0].options) === '["7 万","4 万","5 万"]')
  await pick('.dt2-quiz-card .dt2-choice', '7 万')
  await waitFor('.dt2-verdict', '解析')
  await both('o6-quiz-why', '.dt2-verdict')
  await click('[data-dt2-action="next-question"]')
  await pick('.dt2-quiz-card .dt2-choice', '周末只够看一场电影')
  await waitFor('.dt2-verdict', '解析')
  await click('[data-dt2-action="next-question"]')
  await waitFor('.dt2-often', '小测结果')
  check('小测结果说清同一处错过 3 次，能点「专门补一补」', (await $('.dt2-often')).includes('错过 3 次') && Boolean(await $('.dt2-often [data-dt2-mend="1"]')), (await $('.dt2-often')).replace(/\n/g, ' '))
  check('小测结果不横向滚动', (await both('o7-often', '.dt2-often')).length === 0)
  await click('[data-dt2-crumb="route"]')
  await sleep(400)
  // 第一节上完了，课程页摊开的是第二节；点回第一节
  if (!(await $('[data-dt2-mend="1"]'))) await click('[data-dt2-lesson="l1"]')
  await waitFor('[data-dt2-mend="1"]', '课程页的按钮')
  check('课程页不横向滚动', (await both('o8-route', '[data-dt2-mend]')).length === 0)
  const mark = async () => (await state()).lessons[0].marks[0]
  await click('[data-dt2-mend="1"]')
  await until(async () => (await mark()).again?.mended === true, '点了以后专门补了一段', signal, 30_000)
  check('点了「专门补一补」：导师又补一段，记下补过了', (await mark()).slips.length === 3 && (await mark()).again.mended)

  await click('[data-dt2-crumb="route"]')
  await click('[data-dt2-open^="l2:"], [data-dt2-lesson="l2"]')
  if (!(await until(() => $('.dt2-hero-sound'), '第二节', signal, 4000).catch(() => null))) await click('[data-dt2-open^="l2:"]')
  await waitFor('.dt2-hero-sound', '第二节备好了', 30_000)
  check('上一节关了声音，这一节还是关着的', (await all('.dt2-hero-sound [data-dt2-listen="mute"]', 'aria-pressed'))[0] === 'true')
  await shot('o9-sound')
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
