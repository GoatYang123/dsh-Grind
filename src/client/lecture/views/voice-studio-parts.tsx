/** 声音工坊里重复出现的小块：引擎状态条、训练进度、音色卡片、阿里云外链。 */
import type { KeyboardEvent, ReactNode } from 'react'
import { useRef } from 'react'

import { TRAINING_STAGES } from '../../../model/lecture/voice-studio.js'
import type { LocalVoiceView, StudioState } from '../../../model/lecture/voice-studio.js'
import { Icon } from '../../ui/icons.js'
import { useText } from '../text.js'

const RAW_ENGINE_CODES = new Set(['python-not-found', 'model-not-found', 'model-incomplete', 'qwen-tts-missing', 'cuda-unavailable', 'network', 'local-disabled'])

const formatSeconds = (seconds: number): string => (seconds >= 10 ? String(Math.round(seconds)) : seconds.toFixed(1))

const percentOf = (similarity: number | undefined): string | undefined => {
  if (similarity === undefined || !Number.isFinite(similarity)) return undefined
  return String(Math.round(similarity * 1000) / 10)
}

export type VoiceStudioTab = 'local' | 'cloud'

/** 模态页头：品牌标题、关闭按钮和两个标签页。 */
export function StudioHeader({ tab, onTab, readyCount, onClose }: {
  readonly tab: VoiceStudioTab
  readonly onTab: (tab: VoiceStudioTab) => void
  readonly readyCount: number
  readonly onClose: () => void
}): ReactNode {
  const s = useText().voiceStudio
  const localRef = useRef<HTMLButtonElement | null>(null)
  const cloudRef = useRef<HTMLButtonElement | null>(null)
  const onKey = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next: VoiceStudioTab = tab === 'local' ? 'cloud' : 'local'
    onTab(next)
    ;(next === 'local' ? localRef : cloudRef).current?.focus()
  }
  const tabClass = (value: VoiceStudioTab): string => `dt2-vs-tab${tab === value ? ' dt2-vs-tab-on' : ''}`
  return (
    <header className="dt2-vs-head">
      <div className="dt2-vs-brand">
        <span className="dt2-vs-brand-icon" aria-hidden="true"><Icon name="spark" size={22} /></span>
        <div className="dt2-vs-brand-text">
          <h2 id="dt2-vs-title">{s.title}</h2>
          <p>{s.subtitle}</p>
        </div>
      </div>
      <button type="button" className="dt2-vs-close" aria-label={s.close} title={s.close} onClick={onClose}><Icon name="close" size={18} /></button>
      <div className="dt2-vs-tabs" role="tablist" aria-label={s.title}>
        <button ref={localRef} type="button" id="dt2-vs-tab-local" role="tab" aria-selected={tab === 'local'} aria-controls="dt2-vs-panel" tabIndex={tab === 'local' ? 0 : -1} className={tabClass('local')} data-dt2-vs-tab="local" onClick={() => onTab('local')} onKeyDown={onKey}>
          <Icon name="mic" size={16} />{s.tabs.local}
          {readyCount > 0 ? <span className="dt2-vs-tab-count">{readyCount}</span> : null}
        </button>
        <button ref={cloudRef} type="button" id="dt2-vs-tab-cloud" role="tab" aria-selected={tab === 'cloud'} aria-controls="dt2-vs-panel" tabIndex={tab === 'cloud' ? 0 : -1} className={tabClass('cloud')} data-dt2-vs-tab="cloud" onClick={() => onTab('cloud')} onKeyDown={onKey}>
          <Icon name="globe" size={16} />{s.tabs.cloud}
        </button>
      </div>
    </header>
  )
}

/** 本地克隆关闭时的说明和开启按钮。 */
export function LocalOffCard({ enabling, onEnable }: { readonly enabling: boolean; readonly onEnable: () => void }): ReactNode {
  const s = useText().voiceStudio
  return (
    <div className="dt2-vs-off" data-dt2-vs-off="">
      <span className="dt2-vs-off-icon" aria-hidden="true"><Icon name="mute" size={22} /></span>
      <div>
        <strong>{s.engine.disabled}</strong>
        <p>{s.engine.disabledHint}</p>
      </div>
      <button type="button" className="dt2-btn dt2-btn-accent" onClick={onEnable} disabled={enabling}>
        <Icon name={enabling ? 'refresh' : 'play'} size={15} />
        {enabling ? s.engine.enabling : s.engine.enable}
      </button>
    </div>
  )
}

/** 阿里云官网页面的入口；新标签页打开，带上 noopener/noreferrer。 */
export function ExternalLink({ href, children, tone = 'quiet', label }: { readonly href: string; readonly children: ReactNode; readonly tone?: 'main' | 'quiet' | 'plain'; readonly label?: string }): ReactNode {
  const className = tone === 'plain' ? 'dt2-vs-plainlink' : `dt2-vs-ext dt2-vs-ext-${tone}`
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
      {children}
      <Icon name="external" size={13} />
    </a>
  )
}

export function EngineStrip({ state, errorCode, refreshing, onRefresh, onEnable, enabling = false, onDisable, disabling = false, canDisable = true }: {
  readonly state: StudioState | null
  readonly errorCode: string | null
  readonly refreshing: boolean
  readonly onRefresh: () => void
  readonly onEnable?: (() => void) | undefined
  readonly enabling?: boolean | undefined
  readonly onDisable?: (() => void) | undefined
  readonly disabling?: boolean | undefined
  readonly canDisable?: boolean | undefined
}): ReactNode {
  const s = useText().voiceStudio
  const error = state?.engine.error
  const engine = state?.engine
  const status = !state ? (errorCode ? 'error' : 'loading') : engine?.state ?? 'checking'
  const title = status === 'loading' || status === 'checking'
    ? (errorCode ? s.engine.error : s.engine.checking)
    : status === 'ready' ? s.engine.ready : status === 'disabled' ? s.engine.disabled : status === 'error' ? s.engine.error : s.engine.missing
  const hint = status === 'ready'
    ? undefined
    : status === 'disabled' ? s.engine.disabledHint : status === 'error' ? s.engine.errorHint : status === 'missing' ? s.engine.missingHint : undefined
  const size = engine?.modelSizeGb !== undefined ? engine.modelSizeGb.toFixed(1) : '4.3'
  const detail = engine?.state === 'ready'
    ? [s.engine.modelLine(size), engine.device, engine.qwenTtsVersion ? `qwen-tts ${engine.qwenTtsVersion}` : ''].filter(Boolean).join(' · ')
    : undefined
  const secondary = detail
    ? [engine?.whisperPresent ? s.engine.whisperOn : s.engine.whisperOff, engine?.vramMb !== undefined ? s.engine.vram(engine.vramMb >= 1024 ? `${(engine.vramMb / 1024).toFixed(0)} GB` : `${Math.round(engine.vramMb)} MB`) : '']
      .filter(Boolean).join(' · ')
    : undefined
  const rawError = error && !RAW_ENGINE_CODES.has(error) ? error : undefined
  return (
    <div className="dt2-vs-engine" data-state={status} role="status">
      <span className="dt2-vs-engine-dot" aria-hidden="true">{status === 'ready' ? <Icon name="check" size={13} /> : status === 'disabled' ? <Icon name="mute" size={13} /> : status === 'error' || status === 'missing' ? <Icon name="alert" size={13} /> : null}</span>
      <div className="dt2-vs-engine-main">
        <strong>{title}</strong>
        {detail ? <span className="dt2-vs-engine-detail">{detail}</span> : null}
        {secondary ? <span className="dt2-vs-engine-detail">{secondary}</span> : null}
        {hint ? <p className="dt2-vs-engine-hint">{hint}</p> : null}
        {rawError ? <p className="dt2-vs-engine-raw">{rawError}</p> : null}
        {state ? <span className="dt2-vs-engine-path" title={state.dataDir}>{s.engine.dataDir}：{state.dataDir}</span> : null}
      </div>
      {status === 'disabled' ? (
        <button type="button" className="dt2-btn dt2-btn-accent dt2-vs-refresh" onClick={onEnable} disabled={enabling || !onEnable}>
          <Icon name={enabling ? 'refresh' : 'play'} size={15} />
          {enabling ? s.engine.enabling : s.engine.enable}
        </button>
      ) : (
        <div className="dt2-vs-engine-actions">
          {status === 'ready' && onDisable ? (
            <button type="button" className="dt2-btn dt2-btn-quiet dt2-vs-refresh" onClick={onDisable} disabled={disabling || refreshing || !canDisable}>
              <Icon name="mute" size={15} />
              {disabling ? s.engine.disabling : s.engine.disable}
            </button>
          ) : null}
          <button type="button" className="dt2-btn dt2-btn-quiet dt2-vs-refresh" onClick={onRefresh} disabled={refreshing || disabling}>
            <Icon name="refresh" size={15} />
            {refreshing ? s.engine.refreshing : s.engine.refresh}
          </button>
        </div>
      )}
    </div>
  )
}

export function TrainingCard({ state }: { readonly state: StudioState }): ReactNode {
  const s = useText().voiceStudio
  const job = state.job
  if (!job) return null
  const voice = state.voices.find((one) => one.id === job.voiceId)
  const active = Math.max(0, TRAINING_STAGES.indexOf(job.stage))
  return (
    <section className="dt2-vs-training" aria-live="polite" data-dt2-vs-training="">
      <div className="dt2-vs-training-top">
        <span className="dt2-vs-training-icon"><Icon name="spark" size={18} /></span>
        <div>
          <strong>{s.training.title(voice?.name ?? '')}</strong>
          <p>{s.training.hint}</p>
        </div>
        <b className="dt2-vs-percent">{job.percent}%</b>
      </div>
      <div className="dt2-vs-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={job.percent} aria-label={s.training.title(voice?.name ?? '')}>
        <i style={{ width: `${Math.max(3, job.percent)}%` }} />
      </div>
      <div className="dt2-vs-jobline">
        <span>{job.message}</span>
        <small>{s.training.stages[job.stage]}</small>
      </div>
      <ol className="dt2-vs-stages">
        {TRAINING_STAGES.map((stage, index) => (
          <li key={stage} data-state={index < active ? 'done' : index === active ? 'now' : 'todo'}>
            <span className="dt2-vs-stage-dot">{index < active ? <Icon name="check" size={12} /> : index + 1}</span>
            <small>{s.training.stages[stage]}</small>
          </li>
        ))}
      </ol>
    </section>
  )
}

export interface VoiceCardProps {
  readonly voice: LocalVoiceView
  readonly current: boolean
  readonly playing: boolean
  readonly sampling: boolean
  readonly deleting: boolean
  readonly retraining: boolean
  readonly confirming: boolean
  readonly disabled: boolean
  readonly onHear: () => void
  readonly onUse: () => void
  readonly onAskDelete: () => void
  readonly onCancelDelete: () => void
  readonly onDelete: () => void
  readonly onRetrain: () => void
  readonly describeError: (error: unknown) => string
}

export function VoiceCard({ voice, current, playing, sampling, deleting, retraining, confirming, disabled, onHear, onUse, onAskDelete, onCancelDelete, onDelete, onRetrain, describeError }: VoiceCardProps): ReactNode {
  const s = useText().voiceStudio
  const failed = voice.status === 'failed'
  const similarity = percentOf(voice.similarity)
  const language = voice.language === 'en' ? 'EN' : voice.language === 'zh' ? 'ZH' : undefined
  return (
    <article className="dt2-vs-voice" data-status={voice.status} data-current={current ? '1' : undefined} data-dt2-vs-voice={voice.id}>
      <div className="dt2-vs-voice-top">
        <span className="dt2-vs-avatar" data-failed={failed ? '1' : undefined}><Icon name={failed ? 'alert' : 'sound'} size={18} /></span>
        <div className="dt2-vs-voice-name">
          <strong>{voice.name}</strong>
          <div className="dt2-vs-tags">
            {current ? <span className="dt2-vs-tag" data-tone="blue">{s.voices.inUse}</span> : null}
            {failed ? <span className="dt2-vs-tag" data-tone="coral">{s.voices.failedBadge}</span> : null}
            {voice.mode ? <span className="dt2-vs-tag">{voice.mode === 'icl' ? s.voices.modeIcl : s.voices.modeXvector}</span> : null}
            {voice.source === 'legacy' ? <span className="dt2-vs-tag" data-tone="amber">{s.voices.legacy}</span> : null}
            {language ? <span className="dt2-vs-tag">{language}</span> : null}
          </div>
        </div>
      </div>
      {voice.description ? <p className="dt2-vs-voice-desc">{voice.description}</p> : null}
      {failed ? (
        <div className="dt2-vs-voice-error">
          <strong>{s.training.failed}</strong>
          <p>{describeError(voice.error)}</p>
          {voice.error?.message && (s.errors as Record<string, string>)[voice.error.code] ? <small>{voice.error.message}</small> : null}
        </div>
      ) : (
        <>
          <div className="dt2-vs-voice-meta">
            {voice.durationSec !== undefined ? <span>{s.voices.seconds(formatSeconds(voice.durationSec))}</span> : null}
            {similarity !== undefined ? <span>{s.voices.similarity(similarity)}</span> : null}
          </div>
          {voice.transcript
            ? <p className="dt2-vs-quote" title={voice.transcript}>{voice.transcript}</p>
            : <p className="dt2-vs-quote dt2-vs-quote-empty">{s.voices.noTranscript}</p>}
        </>
      )}
      <div className="dt2-vs-voice-foot">
        {failed ? (
          <button type="button" className="dt2-btn dt2-vs-use" onClick={onRetrain} disabled={disabled || retraining}>
            <Icon name="refresh" size={15} />{s.training.retry}
          </button>
        ) : (
          <>
            <button type="button" className="dt2-btn dt2-vs-hear" aria-pressed={playing} onClick={onHear} disabled={disabled || sampling} data-dt2-vs-hear={voice.id}>
              <Icon name={playing ? 'pause' : 'play'} size={15} />{sampling ? s.voices.trying : playing ? s.voices.stop : s.voices.try}
            </button>
            <button type="button" className={`dt2-btn dt2-vs-use${current ? ' dt2-vs-use-on' : ''}`} onClick={onUse} disabled={current} data-dt2-vs-use={voice.id}>
              <Icon name={current ? 'check' : 'sound'} size={15} />{current ? s.voices.inUse : s.voices.use}
            </button>
          </>
        )}
        <span className="dt2-vs-spacer" />
        {confirming ? (
          <>
            <button type="button" className="dt2-btn dt2-btn-danger dt2-vs-confirm" onClick={onDelete} disabled={disabled || deleting}>
              {deleting ? '…' : s.voices.confirmRemove}
            </button>
            <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={s.voices.cancel} onClick={onCancelDelete}><Icon name="close" size={14} /></button>
          </>
        ) : (
          <button type="button" className="dt2-btn dt2-btn-quiet dt2-vs-del" aria-label={`${s.voices.remove} ${voice.name}`} onClick={onAskDelete} disabled={disabled}>
            <Icon name="trash" size={15} /><span>{s.voices.remove}</span>
          </button>
        )}
      </div>
    </article>
  )
}
