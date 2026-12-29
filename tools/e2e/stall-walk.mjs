/**
 * 模型写了一个字就没动静的走查：真实宿主、真实浏览器、假模型，两分钟左右。先这样起宿主
 *   DTUTOR_MOCK_PROVIDER=deepseek-mock DTUTOR_MOCK_STALL=1 DTUTOR_E2E_ROOT=/tmp/<目录> bash tools/e2e/run-m1.sh --mock
 * 再运行 DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/stall-walk.mjs
 * 开一门课，第一次请求装死。看一分钟后会不会自己重连、把题出出来，而不是等满宿主的 5 分钟。
 */
import { until } from './lib/cdp.mjs'
import { check, click, fill, finish, page, records, shot, signal, toHome, waitFor } from './lib/walk.mjs'

const ask = (path) => page.eval(async (to) => (await fetch(`/diagnostic-tutor/${to}`)).json(), path)
let broken
try {
  await toHome()
  await fill('textarea[name="topic"]', '数理统计：抽样分布')
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const from = Date.now()
  await until(async () => (await ask(`course/state?sessionId=${id}`)).view.asking, '摸底题', signal, 150_000)
  const took = Math.round((Date.now() - from) / 1000)
  const all = await records()
  check('第一次装死了', all.filter(({ stalled }) => stalled).length === 1)
  check('一分钟出头就重连，题出来了', took > 50 && took < 90, `${took} 秒`)
  check('只重连了一次', all.filter(({ toolNames }) => toolNames.includes('course_ask')).length <= 3, `${all.length} 次请求`)
  await shot('stall-1')
} catch (error) { broken = error }
await finish(broken)
