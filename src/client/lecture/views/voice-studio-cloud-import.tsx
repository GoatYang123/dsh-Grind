/** 一键导入云端音色的三步向导：连接百炼 → 填音色信息 → 试听验证并保存。 */
import type { FormEvent, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import { CLOUD_IMPORT_LIMITS } from '../../../model/lecture/cloud-voice.js'
import { bailianChoice } from '../../../model/lecture/timing.js'
import { ALIYUN_LINKS } from '../../../model/lecture/voice-studio.js'
import { Icon } from '../../ui/icons.js'
import { useLocale } from '../../text.js'
import { cloudImportText } from '../cloud-import-text.js'
import { setBoardPrefs } from '../prefs.js'
import { importCloudVoice, StudioApiError } from '../studio-api.js'
import type { CloudGatewayState } from '../studio-api.js'
import { ExternalLink } from './voice-studio-parts.js'

type Step = 1 | 2 | 3 | 4

const VOICE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{5,159}$/
const MODEL_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/
const BASE_RE = /^https:\/\/([a-z0-9-]+\.)*aliyuncs\.com(\/|$)/i

export interface CloudImportWizardProps {
  readonly gateway: CloudGatewayState | null
  readonly onClose: () => void
  readonly onImported: () => Promise<void>
}

export function CloudImportWizard({ gateway, onClose, onImported }: CloudImportWizardProps): ReactNode {
  const locale = useLocale()
  const w = cloudImportText[locale] ?? cloudImportText.zh
  const [step, setStep] = useState<Step>(1)
  const [apiKey, setApiKey] = useState('')
  const [apiBase, setApiBase] = useState(gateway?.credentials?.apiBase ?? '')
  const [name, setName] = useState('')
  const [cloudVoiceId, setCloudVoiceId] = useState('')
  const [model, setModel] = useState<string>(CLOUD_IMPORT_LIMITS.defaultModel)
  const [makeCurrent, setMakeCurrent] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ name: string; voiceId: string; audioBase64: string } | null>(null)
  const [playing, setPlaying] = useState(false)
  const alive = useRef(true)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)
  const reuseKey = gateway?.credentials?.available === true

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      const audio = audioRef.current
      if (audio) { audio.onended = null; audio.onerror = null; audio.pause() }
      audioRef.current = null
      if (audioUrlRef.current) { URL.revokeObjectURL(audioUrlRef.current); audioUrlRef.current = null }
    }
  }, [])

  useEffect(() => {
    if (!apiBase && gateway?.credentials?.apiBase) setApiBase(gateway.credentials.apiBase)
  }, [apiBase, gateway?.credentials?.apiBase])

  const stopAudio = (): void => {
    const audio = audioRef.current
    if (audio) {
      audio.onended = null
      audio.onerror = null
      audio.pause()
    }
    audioRef.current = null
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
    }
    setPlaying(false)
  }

  const next = (): void => {
    setError(null)
    if (step === 1) {
      if (!apiKey.trim() && !reuseKey) { setError(w.keyRequired); return }
      if (apiBase.trim() && !BASE_RE.test(apiBase.trim())) { setError(w.baseInvalid); return }
      setStep(2)
      return
    }
    if (step === 2) {
      if (!name.trim()) { setError(w.nameRequired); return }
      if (!VOICE_ID_RE.test(cloudVoiceId.trim())) { setError(cloudVoiceId.trim() ? w.voiceInvalid : w.voiceRequired); return }
      if (!MODEL_RE.test(model.trim())) { setError(w.modelRequired); return }
      setStep(3)
    }
  }

  const back = (): void => {
    setError(null)
    if (step === 2) setStep(1)
    else if (step === 3) setStep(2)
  }

  const submit = async (event?: FormEvent): Promise<void> => {
    event?.preventDefault()
    if (busy || step !== 3) return
    setBusy(true)
    setError(null)
    try {
      const imported = await importCloudVoice({
        name: name.trim(),
        cloudVoiceId: cloudVoiceId.trim(),
        model: model.trim() || CLOUD_IMPORT_LIMITS.defaultModel,
        ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        ...(apiBase.trim() ? { apiBase: apiBase.trim() } : {}),
      })
      if (!alive.current) return
      if (makeCurrent) setBoardPrefs({ voice: bailianChoice(imported.voice.id) })
      setResult({ name: imported.voice.name, voiceId: imported.voice.cloudVoiceId, audioBase64: imported.audioBase64 })
      await onImported()
      if (alive.current) setStep(4)
    } catch (err) {
      if (!alive.current) return
      setError(err instanceof StudioApiError ? (err.message || err.code) : w.importFailed)
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  const playSample = async (): Promise<void> => {
    if (playing) { stopAudio(); return }
    if (!result?.audioBase64) return
    try {
      const binary = atob(result.audioBase64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
      const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
      audioUrlRef.current = url
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => { if (alive.current) stopAudio() }
      audio.onerror = () => { if (alive.current) stopAudio() }
      await audio.play()
      if (alive.current) setPlaying(true)
    } catch {
      if (alive.current) setError(w.importFailed)
    }
  }

  const done = (): void => {
    stopAudio()
    onClose()
  }

  const steps: { id: Step; label: string }[] = [
    { id: 1, label: w.stepConnect }, { id: 2, label: w.stepInfo }, { id: 3, label: w.stepConfirm }, { id: 4, label: w.stepDone },
  ]
  const baseShown = apiBase.trim() || gateway?.credentials?.apiBase || w.fieldDefaultBase

  return (
    <section className="dt2-vs-wizard" data-dt2-cloud-wizard="" aria-label={w.title}>
      <div className="dt2-vs-wizard-head">
        <span className="dt2-vs-wizard-icon" aria-hidden="true"><Icon name="spark" size={18} /></span>
        <div>
          <h4>{w.title}</h4>
          <p>{w.subtitle}</p>
        </div>
        <button type="button" className="dt2-vs-wizard-close" aria-label={w.cancel} title={w.cancel} onClick={done} disabled={busy}><Icon name="close" size={16} /></button>
      </div>
      <ol className="dt2-vs-wiz-steps">
        {steps.map((item) => (
          <li key={item.id} data-state={item.id < step || step === 4 ? 'done' : item.id === step ? 'now' : 'todo'}>
            <span className="dt2-vs-wiz-dot">{item.id < step || step === 4 ? <Icon name="check" size={12} /> : item.id}</span>
            <small>{item.label}</small>
          </li>
        ))}
      </ol>

      {step === 1 ? (
        <div className="dt2-vs-wizard-body">
          {reuseKey
            ? <p className="dt2-vs-wiz-note" data-tone="green"><Icon name="check" size={15} /><span>{w.keyReuse}</span></p>
            : <p className="dt2-vs-wiz-note" data-tone="amber"><Icon name="alert" size={15} /><span>{w.keyNeeded}</span></p>}
          <div className="dt2-vs-fields dt2-vs-wiz-fields">
            <label className="dt2-vs-field dt2-vs-field-wide">
              <span>{w.keyLabel}</span>
              <input className="dt2-input" type="password" autoComplete="new-password" spellCheck={false} value={apiKey} placeholder={w.keyPlaceholder} onChange={(event) => { setApiKey(event.target.value); setError(null) }} disabled={busy} />
            </label>
            <label className="dt2-vs-field dt2-vs-field-wide">
              <span>{w.baseLabel}</span>
              <input className="dt2-input" value={apiBase} placeholder={w.basePlaceholder} spellCheck={false} onChange={(event) => { setApiBase(event.target.value); setError(null) }} disabled={busy} />
            </label>
          </div>
          <p className="dt2-vs-wiz-help"><Icon name="check" size={13} /><span>{w.keyNote}</span></p>
          <p className="dt2-vs-wiz-help"><Icon name="alert" size={13} /><span>{apiBase.trim() ? w.baseHint : gateway?.credentials?.apiBase ? w.basePrefill : w.baseHint}</span></p>
          {error ? <p className="dt2-vs-form-error" role="alert"><Icon name="alert" size={15} /><span>{error}</span></p> : null}
          <div className="dt2-vs-wiz-actions">
            <button type="button" className="dt2-btn dt2-btn-quiet" onClick={done} disabled={busy}>{w.cancel}</button>
            <span className="dt2-vs-spacer" />
            <button type="button" className="dt2-btn dt2-btn-accent" onClick={next} data-dt2-import-next="">{w.next}<Icon name="forward" size={15} /></button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="dt2-vs-wizard-body">
          <div className="dt2-vs-fields dt2-vs-wiz-fields">
            <label className="dt2-vs-field dt2-vs-field-wide">
              <span>{w.nameLabel}</span>
              <input className="dt2-input" value={name} maxLength={CLOUD_IMPORT_LIMITS.maxNameChars} placeholder={w.namePlaceholder} onChange={(event) => { setName(event.target.value); setError(null) }} disabled={busy} />
            </label>
            <label className="dt2-vs-field dt2-vs-field-wide">
              <span>{w.voiceIdLabel}</span>
              <input className="dt2-input dt2-vs-mono" value={cloudVoiceId} maxLength={CLOUD_IMPORT_LIMITS.maxVoiceIdChars} placeholder={w.voiceIdPlaceholder} spellCheck={false} onChange={(event) => { setCloudVoiceId(event.target.value); setError(null) }} disabled={busy} />
            </label>
            <label className="dt2-vs-field dt2-vs-field-wide">
              <span>{w.modelLabel}</span>
              <input className="dt2-input dt2-vs-mono" value={model} maxLength={64} placeholder={w.modelPlaceholder} spellCheck={false} onChange={(event) => { setModel(event.target.value); setError(null) }} disabled={busy} />
            </label>
          </div>
          <div className="dt2-vs-wiz-guide">
            <Icon name="globe" size={17} />
            <div>
              <p>{w.infoGuide}</p>
              <ExternalLink href={ALIYUN_LINKS.cloning}>{w.openConsole}</ExternalLink>
            </div>
          </div>
          {error ? <p className="dt2-vs-form-error" role="alert"><Icon name="alert" size={15} /><span>{error}</span></p> : null}
          <div className="dt2-vs-wiz-actions">
            <button type="button" className="dt2-btn dt2-btn-quiet" onClick={back} disabled={busy}><Icon name="back" size={15} />{w.prev}</button>
            <span className="dt2-vs-spacer" />
            <button type="button" className="dt2-btn dt2-btn-accent" onClick={next} data-dt2-import-next="">{w.next}<Icon name="forward" size={15} /></button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <form className="dt2-vs-wizard-body" onSubmit={(event) => { void submit(event) }}>
          <dl className="dt2-vs-wiz-summary">
            <div><dt>{w.fieldKey}</dt><dd>{apiKey.trim() ? w.fieldKeyNew : w.fieldKeyReuse}</dd></div>
            <div><dt>{w.fieldBase}</dt><dd>{baseShown}</dd></div>
            <div><dt>{w.fieldName}</dt><dd>{name.trim()}</dd></div>
            <div><dt>{w.fieldVoice}</dt><dd>{cloudVoiceId.trim()}</dd></div>
            <div><dt>{w.fieldModel}</dt><dd>{model.trim()}</dd></div>
          </dl>
          <label className="dt2-vs-wiz-check">
            <input type="checkbox" checked={makeCurrent} onChange={(event) => setMakeCurrent(event.target.checked)} disabled={busy} />
            <span>{w.setAfterImport}</span>
          </label>
          <p className="dt2-vs-wiz-help"><Icon name="alert" size={13} /><span>{w.confirmHint}</span></p>
          {error ? <p className="dt2-vs-form-error" role="alert"><Icon name="alert" size={15} /><span>{error}</span></p> : null}
          <div className="dt2-vs-wiz-actions">
            <button type="button" className="dt2-btn dt2-btn-quiet" onClick={back} disabled={busy}><Icon name="back" size={15} />{w.prev}</button>
            <span className="dt2-vs-spacer" />
            <button type="submit" className="dt2-btn dt2-btn-accent" disabled={busy} data-dt2-import-submit="">
              <Icon name={busy ? 'refresh' : 'spark'} size={16} />{busy ? w.importing : w.importSubmit}
            </button>
          </div>
        </form>
      ) : null}

      {step === 4 && result ? (
        <div className="dt2-vs-wizard-body">
          <div className="dt2-vs-wiz-success">
            <span className="dt2-vs-wiz-success-icon" aria-hidden="true"><Icon name="check" size={22} /></span>
            <div>
              <strong>{w.successTitle}</strong>
              <p>{w.successHint}</p>
              <p className="dt2-vs-wiz-success-voice"><b>{result.name}</b><code>{result.voiceId}</code></p>
            </div>
          </div>
          {error ? <p className="dt2-vs-form-error" role="alert"><Icon name="alert" size={15} /><span>{error}</span></p> : null}
          <div className="dt2-vs-wiz-actions">
            <button type="button" className="dt2-btn dt2-vs-hear" onClick={() => { void playSample() }} data-dt2-import-play="">
              <Icon name={playing ? 'pause' : 'play'} size={15} />{playing ? w.stopSample : w.playSample}
            </button>
            <span className="dt2-vs-spacer" />
            <button type="button" className="dt2-btn dt2-btn-accent" onClick={done} data-dt2-import-done="">{w.finish}</button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
