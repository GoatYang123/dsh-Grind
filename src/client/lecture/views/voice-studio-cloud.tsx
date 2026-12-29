/** 声音工坊的阿里云页：管理本机云端网关提供的音色（试听 / 设为声音 / 启动网关），并放阿里云官方入口。 */
import type { ReactNode } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { bailianChoice } from '../../../model/lecture/timing.js'
import { ALIYUN_LINKS } from '../../../model/lecture/voice-studio.js'
import { Icon } from '../../ui/icons.js'
import { useLocale } from '../../text.js'
import { cloudImportText } from '../cloud-import-text.js'
import { setBoardPrefs, useBoardPrefs } from '../prefs.js'
import { gatewayState, removeCloudVoice, startCloudGateway, StudioApiError } from '../studio-api.js'
import type { CloudGatewayState, CloudGatewayVoice } from '../studio-api.js'
import { useText } from '../text.js'
import { CloudImportWizard } from './voice-studio-cloud-import.js'
import { ExternalLink } from './voice-studio-parts.js'

const shortId = (id: string): string => (id.length > 28 ? `${id.slice(0, 18)}…${id.slice(-8)}` : id)

export function CloudPanel({ onLocal }: { readonly onLocal: () => void }): ReactNode {
  const copy = useText()
  const s = copy.voiceStudio
  const locale = useLocale()
  const w = cloudImportText[locale] ?? cloudImportText.zh
  const { voice: currentVoice } = useBoardPrefs()
  const [gateway, setGateway] = useState<CloudGatewayState | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const alive = useRef(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)

  const stopAudio = useCallback((): void => {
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
  }, [])

  const stopPlayback = useCallback((): void => {
    stopAudio()
    setPlayingId(null)
  }, [stopAudio])

  useEffect(() => {
    alive.current = true
    void gatewayState().then((next) => { if (alive.current) setGateway(next) })
    return () => {
      alive.current = false
      stopAudio()
    }
  }, [stopAudio])

  const loadGateway = async (mode: 'refresh' | 'start'): Promise<void> => {
    if (busy) return
    setBusy(mode)
    setProblem(null)
    setNotice(null)
    try {
      const next = mode === 'start' ? await startCloudGateway() : await gatewayState()
      if (!alive.current) return
      setGateway(next)
      if (mode === 'start' && !next.online) setProblem(s.cloud.startFailed)
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const labelOf = (voice: { id: string; name: string }): string => `${voice.name || voice.id} · ${s.cloud.modeCloud}`

  const hear = async (voice: CloudGatewayVoice): Promise<void> => {
    if (playingId === voice.id) {
      stopPlayback()
      return
    }
    if (busy || !voice.ready) return
    stopPlayback()
    setProblem(null)
    setNotice(null)
    setBusy(`sample:${voice.id}`)
    try {
      const response = await fetch('/diagnostic-tutor/voice/speak', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: copy.tryLine, voice: bailianChoice(voice.id) }),
        ...(typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? { signal: AbortSignal.timeout(120_000) } : {}),
      })
      if (!response.ok) throw new Error('failed')
      const blob = await response.blob()
      if (!alive.current) return
      const url = URL.createObjectURL(blob)
      audioUrlRef.current = url
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => { stopPlayback() }
      audio.onerror = () => {
        stopPlayback()
        if (alive.current) setProblem(s.cloud.playFailed)
      }
      await audio.play()
      if (alive.current) setPlayingId(voice.id)
    } catch {
      stopPlayback()
      if (alive.current) setProblem(s.cloud.playFailed)
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const useVoice = (voice: CloudGatewayVoice): void => {
    setBoardPrefs({ voice: bailianChoice(voice.id) })
    setProblem(null)
    setNotice(s.cloud.setVoice(labelOf(voice)))
  }

  const removeVoice = async (voice: CloudGatewayVoice): Promise<void> => {
    if (busy) return
    if (playingId === voice.id) stopPlayback()
    setBusy(`delete:${voice.id}`)
    setProblem(null)
    setNotice(null)
    try {
      await removeCloudVoice(voice.id)
      if (!alive.current) return
      if (currentVoice === bailianChoice(voice.id)) setBoardPrefs({ voice: '' })
      setConfirmDelete(null)
      const next = await gatewayState()
      if (alive.current) setGateway(next)
    } catch (error) {
      if (alive.current) setProblem(error instanceof StudioApiError && error.message ? error.message : w.removeFailed)
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const cloudActions = [
    { main: ALIYUN_LINKS.login, mainLabel: s.cloud.steps[0]?.action ?? '', kind: 'login', secondary: undefined as string | undefined, secondaryLabel: undefined as string | undefined },
    { main: ALIYUN_LINKS.cloning, mainLabel: s.cloud.steps[1]?.action ?? '', kind: 'clone', secondary: ALIYUN_LINKS.console, secondaryLabel: s.cloud.steps[1]?.secondary },
    { main: ALIYUN_LINKS.recharge, mainLabel: s.cloud.steps[2]?.action ?? '', kind: 'pay', secondary: ALIYUN_LINKS.billing, secondaryLabel: s.cloud.steps[2]?.secondary },
  ]
  const online = gateway?.online === true
  const voices = gateway?.voices ?? []

  return (
    <div className="dt2-vs-cloud">
      <section className="dt2-vs-cloud-hero">
        <span className="dt2-vs-cloud-badge"><Icon name="card" size={14} />{s.cloud.badge}</span>
        <h3>{s.cloud.title}</h3>
        <p>{s.cloud.subtitle}</p>
      </section>

      <section className="dt2-vs-manage" aria-label={s.cloud.manageTitle} data-dt2-cloud-manage="">
        <div className="dt2-vs-manage-head">
          <div><h4>{s.cloud.manageTitle}</h4><p>{s.cloud.manageHint}</p></div>
          {!wizardOpen ? (
            <div className="dt2-vs-manage-actions">
              <button type="button" className="dt2-btn dt2-vs-import-open" onClick={() => { setWizardOpen(true); setNotice(null); setProblem(null) }} data-dt2-cloud-import-open="">
                <Icon name="plus" size={15} />{w.open}
              </button>
              <button type="button" className="dt2-btn dt2-btn-quiet dt2-vs-gw-refresh" onClick={() => { void loadGateway('refresh') }} disabled={busy !== null} data-dt2-cloud-refresh="">
                <Icon name="refresh" size={15} />{busy === 'refresh' ? s.cloud.refreshing : s.cloud.refresh}
              </button>
            </div>
          ) : null}
        </div>
        {wizardOpen ? (
          <CloudImportWizard
            gateway={gateway}
            onClose={() => setWizardOpen(false)}
            onImported={async () => {
              const next = await gatewayState()
              if (alive.current) setGateway(next)
            }}
          />
        ) : (
          <>
        <div className="dt2-vs-gw" data-online={gateway === null ? 'checking' : online ? '1' : '0'} role="status">
          <span className="dt2-vs-gw-dot" aria-hidden="true">{gateway === null ? null : <Icon name={online ? 'check' : 'alert'} size={13} />}</span>
          <div className="dt2-vs-gw-main">
            <strong>{gateway === null ? s.cloud.refreshing : online ? s.cloud.gatewayOnline : s.cloud.gatewayOffline}</strong>
            {online
              ? <small>{s.cloud.gatewayModel}：{[gateway.provider, gateway.model].filter(Boolean).join(' · ') || 'Bailian'}</small>
              : <small>127.0.0.1:59765</small>}
          </div>
          {gateway !== null && !online ? (
            <button type="button" className="dt2-btn dt2-btn-accent dt2-vs-gw-start" onClick={() => { void loadGateway('start') }} disabled={busy !== null} data-dt2-cloud-start="">
              <Icon name={busy === 'start' ? 'refresh' : 'play'} size={15} />{busy === 'start' ? s.cloud.startingGateway : s.cloud.startGateway}
            </button>
          ) : null}
        </div>
        {notice ? <p className="dt2-vs-notice" role="status"><Icon name="check" size={16} /><span>{notice}</span></p> : null}
        {problem ? <p className="dt2-vs-problem" role="alert"><Icon name="alert" size={16} /><span>{problem}</span></p> : null}
        {gateway !== null && online && voices.length === 0 ? <p className="dt2-vs-manage-empty">{s.cloud.emptyVoices}</p> : null}
        {voices.length > 0 ? (
          <div className="dt2-vs-cloud-voices">
            {voices.map((voice) => {
              const current = currentVoice === bailianChoice(voice.id)
              const playing = playingId === voice.id
              const sampling = busy === `sample:${voice.id}`
              const voiceModel = voice.model || gateway?.model
              const cloudVoiceId = voice.cloudVoiceId || gateway?.cloudVoiceId
              return (
                <article key={voice.id} className="dt2-vs-cvoice" data-current={current ? '1' : undefined} data-dt2-cloud-voice={voice.id}>
                  <div className="dt2-vs-voice-top">
                    <span className="dt2-vs-avatar" data-cloud="1"><Icon name="globe" size={18} /></span>
                    <div className="dt2-vs-voice-name">
                      <strong>{labelOf(voice)}</strong>
                      <div className="dt2-vs-tags">
                        {current ? <span className="dt2-vs-tag" data-tone="blue">{s.cloud.inUse}</span> : null}
                        <span className="dt2-vs-tag" data-tone="blue">{s.cloud.payg}</span>
                        {voice.source === 'imported' ? <span className="dt2-vs-tag" data-tone="amber">{w.importedTag}</span> : null}
                        <span className="dt2-vs-tag">{voice.ready ? s.cloud.voiceReady : s.cloud.voiceNotReady}</span>
                      </div>
                    </div>
                  </div>
                  <dl className="dt2-vs-cloud-meta">
                    {voiceModel ? <div><dt>{s.cloud.gatewayModel}</dt><dd>{voiceModel}</dd></div> : null}
                    {cloudVoiceId ? <div><dt>{s.cloud.voiceIdLabel}</dt><dd title={cloudVoiceId}>{shortId(cloudVoiceId)}</dd></div> : null}
                  </dl>
                  <div className="dt2-vs-cloud-row-actions">
                    <button type="button" className="dt2-btn dt2-vs-hear" aria-pressed={playing} onClick={() => { void hear(voice) }} disabled={busy !== null || !voice.ready} data-dt2-cloud-hear={voice.id}>
                      <Icon name={playing ? 'pause' : 'play'} size={15} />{sampling ? s.cloud.trying : playing ? s.cloud.stop : s.cloud.try}
                    </button>
                    <button type="button" className={`dt2-btn dt2-vs-use${current ? ' dt2-vs-use-on' : ''}`} onClick={() => useVoice(voice)} disabled={current || !voice.ready || (voice.source === 'gateway' && !online)} data-dt2-cloud-use={voice.id}>
                      <Icon name={current ? 'check' : 'globe'} size={15} />{current ? s.cloud.inUse : s.cloud.use}
                    </button>
                    <span className="dt2-vs-spacer" />
                    {voice.source === 'imported' ? (
                      confirmDelete === voice.id ? (
                        <>
                          <button type="button" className="dt2-btn dt2-btn-danger dt2-vs-confirm" onClick={() => { void removeVoice(voice) }} disabled={busy !== null}>{w.confirmRemove}</button>
                          <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={w.cancel ?? 'cancel'} onClick={() => setConfirmDelete(null)}><Icon name="close" size={14} /></button>
                        </>
                      ) : (
                        <button type="button" className="dt2-btn dt2-btn-quiet dt2-vs-del" aria-label={`${w.remove} ${voice.name}`} onClick={() => setConfirmDelete(voice.id)} disabled={busy !== null}>
                          <Icon name="trash" size={15} /><span>{w.remove}</span>
                        </button>
                      )
                    ) : (
                      <ExternalLink href={ALIYUN_LINKS.cloning} tone="quiet">{s.cloud.consoleAction}</ExternalLink>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        ) : null}
        <p className="dt2-vs-manage-foot"><Icon name="alert" size={13} /><span>{s.cloud.consoleHint}</span></p>
          </>
        )}
      </section>

      <p className="dt2-vs-callout"><Icon name="alert" size={16} /><span>{s.cloud.independence}</span></p>
      <ol className="dt2-vs-cloud-steps">
        {s.cloud.steps.map((step, index) => {
          const links = cloudActions[index]
          if (!links) return null
          return (
            <li key={step.no} className="dt2-vs-cloud-step" data-kind={links.kind}>
              <span className="dt2-vs-cloud-no">{step.no}</span>
              <div className="dt2-vs-cloud-step-main">
                <h4>{step.title}</h4>
                <p>{step.text}</p>
                <div className="dt2-vs-cloud-actions">
                  <ExternalLink href={links.main} tone="main">
                    {links.kind === 'pay' ? <Icon name="card" size={15} /> : null}
                    {links.mainLabel}
                  </ExternalLink>
                  {links.secondary && links.secondaryLabel ? <ExternalLink href={links.secondary}>{links.secondaryLabel}</ExternalLink> : null}
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <div className="dt2-vs-cloud-notes">
        <p><Icon name="sound" size={14} /><span>{s.cloud.gatewayNote}</span></p>
        <p><Icon name="check" size={14} /><span>{s.cloud.safe}</span></p>
        <p><Icon name="check" size={14} /><span>{s.cloud.billing}</span></p>
        <p className="dt2-vs-cloud-local"><Icon name="sound" size={14} /><span>{s.cloud.localNote}</span><button type="button" className="dt2-btn-link" onClick={onLocal}>{s.tabs.local}</button></p>
      </div>
      <div className="dt2-vs-cloud-links">
        <ExternalLink href={ALIYUN_LINKS.docs} tone="plain" label={s.cloud.docs}>{s.cloud.openDocs}</ExternalLink>
        <ExternalLink href={ALIYUN_LINKS.billingDocs} tone="plain" label={s.cloud.rates}>{s.cloud.rates}</ExternalLink>
        <ExternalLink href={ALIYUN_LINKS.qwenGithub} tone="plain">{s.cloud.qwenDocs}</ExternalLink>
      </div>
    </div>
  )
}
