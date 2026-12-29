/** 盲答只挂载白板的预测首帧。揭晓时切至同一组条件的读数时刻，可回拖或改数，退出时销毁试验状态。 */
import { Experiment } from '../lecture/physics/lab.js'
import type { LabFigure } from '../../model/circuit/plan.js'
import { quizModels } from '../../model/circuit/plan.js'
import type { PhysicsAction } from '../../model/lecture/types.js'
import { checkModel, modelOf, settings, stopTime, studies } from '../../model/lecture/physics/registry.js'
import { scaleOf } from '../../model/lecture/physics/prediction.js'
import { useLocale } from '../text.js'

export function ExperimentQuestion({lab, answered}: {lab: LabFigure; answered: boolean}) {
  const zh = useLocale() === 'zh'
  const {model, params} = lab
  const action: PhysicsAction = {type: 'physics', id: 'question', model, params, guess: 'read'}
  const spec = modelOf(model), forecast = studies[model]?.forecast
  const unavailable = <p role="alert">{zh ? '这份题图暂时打不开，请按原题条件核对。' : 'This diagram is unavailable. Check the original settings.'}</p>
  if (!quizModels.includes(model) || !spec || !forecast || checkModel(action).length) return unavailable
  const p = settings(spec, action), axis = scaleOf(model, p)
  const clock = answered ? stopTime(action, p, spec) : 0
  if (!axis || !Number.isFinite(clock)) return unavailable
  const label = zh ? forecast.label : forecast.en
  return <Experiment key={JSON.stringify([lab, answered])} name={model} spec={spec} initial={p} zh={zh}
    clock={clock} onPause={()=>{}} restoreLabel={zh ? '回到原题' : 'Restore question'}
    frozen={!answered} comparison={answered ? undefined : {
      marker: {label, axis, choice: true, phase: 'choose', timed: false, describe: String}, panel: null,
    }}/>
}
