/**
 * 声音工坊：本地 Qwen3-TTS 音色的导入、训练、试听与切换；阿里云百炼音色复刻的官方入口。
 * 对话框通过 portal 挂到 body，白板快捷键和设置面板的「点击外面关闭」都不会误伤它。
 */
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { localVoiceChoice } from '../../../model/lecture/voice-studio.js'
import type { LocalVoiceView, StudioState, VoiceImportRequest } from '../../../model/lecture/voice-studio.js'
import { Icon } from '../../ui/icons.js'
import { setBoardPrefs, useBoardPrefs } from '../prefs.js'
import {
  deleteStudioVoice,
  importStudioVoice,
  loadStudio,
  refreshStudio,
  retrainStudioVoice,
  sampleStudioVoice,
  StudioApiError,
} from '../studio-api.js'
import { useText } from '../text.js'
import { CloudPanel } from './voice-studio-cloud.js'
import { ImportForm } from './voice-studio-form.js'
import { EngineStrip, TrainingCard, VoiceCard } from './voice-studio-parts.js'

type Tab = 'local' | 'cloud'
type Busy = string | null

export function VoiceStudioPanel({ onClose, initialTab = 'local' }: { readonly onClose: () => void; readonly initialTab?: Tab }): ReactNode {
  const copy = useText()
  const s = copy.voiceStudio
  const { voice: currentVoice } = useBoardPrefs()
  const [tab, setTab] = useState<Tab>(initialTab)
  const [state, setState] = useState<StudioState | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState<Busy>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const alive = useRef(false)
  const loadSeq = useRef(0)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)
  const watching = useRef<string | null>(null)
  const localTabRef = useRef<HTMLButtonElement | null>(null)
  const cloudTabRef = useRef<HTMLButtonElement | null>(null)

  const describeError = (error: unknown): string => {
    if (error && typeof error === 'object') {
      const code = error instanceof StudioApiError ? error.code : typeof (error as { code?: unknown }).code === 'string' ? (error as { code: string }).code : ''
      const message = error instanceof Error ? error.message : ''
      if (code === 'interrupted') return s.training.interrupt
      const mapped = (s.errors as Record<string, string>)[code]
      if (mapped) return mapped
      if (message) return message
    }
    return s.errors.unknown
  }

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

  const load = useCallback(async (refresh: boolean): Promise<StudioState | null> => {
    const seq = (loadSeq.current += 1)
    try {
      const next = refresh ? await refreshStudio() : await loadStudio(false)
      if (seq !== loadSeq.current || !alive.current) return next
      setState(next)
      setLoadError(null)
      return next
    } catch (error) {
      if (seq === loadSeq.current && alive.current) setLoadError(error instanceof StudioApiError ? error.code : 'network')
      return null
    }
  }, [])

  useEffect(() => {
    alive.current = true
    void load(false)
    return () => {
      alive.current = false
      stopAudio()
    }
  }, [load, stopAudio])

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopImmediatePropagation()
      stopAudio()
      onClose()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [onClose, stopAudio])

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = overflow
      previous?.focus?.({ preventScroll: true })
    }
  }, [])

  const activeJobId = state?.job?.voiceId ?? null
  useEffect(() => {
    if (!activeJobId) return undefined
    const timer = setInterval(() => { void load(false) }, 1200)
    return () => clearInterval(timer)
  }, [activeJobId, load])

  useEffect(() => {
    if (state?.job) {
      watching.current = state.job.voiceId
      return
    }
    const justFinished = watching.current
    if (!justFinished) return
    watching.current = null
    const done = state?.voices.find((voice) => voice.id === justFinished)
    if (done?.status === 'ready') {
      setNotice(s.voices.created)
      setProblem(null)
    }
  }, [state, s.voices.created])

  const close = (): void => {
    stopAudio()
    onClose()
  }

  const doRefresh = async (): Promise<void> => {
    if (busy) return
    setBusy('refresh')
    setProblem(null)
    try {
      const next = await refreshStudio().then((value) => {
        if (alive.current) {
          setState(value)
          setLoadError(null)
        }
        return value
      }).catch((error: unknown) => {
        if (alive.current) setLoadError(error instanceof StudioApiError ? error.code : 'network')
        return null
      })
      if (!next && alive.current) setProblem(s.errors.unknown)
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const submitImport = async (input: VoiceImportRequest): Promise<string | null> => {
    setBusy('import')
    setProblem(null)
    setNotice(null)
    try {
      await importStudioVoice(input)
      if (alive.current) await load(false)
      return null
    } catch (error) {
      return describeError(error)
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const hear = async (voice: LocalVoiceView): Promise<void> => {
    if (playingId === voice.id) {
      stopPlayback()
      return
    }
    if (busy) return
    stopPlayback()
    setProblem(null)
    setBusy(`sample:${voice.id}`)
    try {
      const blob = await sampleStudioVoice(voice.id)
      if (!alive.current) return
      const url = URL.createObjectURL(blob)
      audioUrlRef.current = url
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => { stopPlayback() }
      audio.onerror = () => {
        stopPlayback()
        if (alive.current) setProblem(s.voices.playFailed)
      }
      await audio.play()
      if (alive.current) setPlayingId(voice.id)
    } catch (error) {
      stopPlayback()
      if (alive.current) setProblem(describeError(error))
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const useVoice = (voice: LocalVoiceView): void => {
    setBoardPrefs({ voice: localVoiceChoice(voice.id) })
    setProblem(null)
    setNotice(s.voices.setVoice(voice.name))
  }

  const askDelete = (voice: LocalVoiceView): void => {
    if (playingId === voice.id) stopPlayback()
    setConfirmDelete(voice.id)
    setProblem(null)
  }

  const removeVoice = async (voice: LocalVoiceView): Promise<void> => {
    if (busy) return
    setBusy(`delete:${voice.id}`)
    setProblem(null)
    try {
      await deleteStudioVoice(voice.id)
      if (alive.current) {
        if (currentVoice === localVoiceChoice(voice.id)) setBoardPrefs({ voice: '' })
        if (playingId === voice.id) stopPlayback()
        setConfirmDelete(null)
        await load(false)
      }
    } catch (error) {
      if (alive.current) setProblem(describeError(error))
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const retrain = async (voice: LocalVoiceView): Promise<void> => {
    if (busy) return
    setBusy(`retrain:${voice.id}`)
    setProblem(null)
    setNotice(null)
    setConfirmDelete(null)
    try {
      await retrainStudioVoice(voice.id)
      if (alive.current) await load(false)
    } catch (error) {
      if (alive.current) setProblem(describeError(error))
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const moveTab = (next: Tab): void => {
    setTab(next)
    ;(next === 'local' ? localTabRef : cloudTabRef).current?.focus()
  }

  const onTabKey = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    moveTab(tab === 'local' ? 'cloud' : 'local')
  }

  const engine = state?.engine
  const engineReady = engine?.state === 'ready'
  const job = state?.job ?? null
  const voices = (state?.voices ?? []).filter((voice) => voice.status !== 'training').sort((a, b) => Number(a.status === 'failed') - Number(b.status === 'failed'))
  const readyCount = (state?.voices ?? []).filter((voice) => voice.status === 'ready').length
  const refreshing = busy === 'refresh'
  const importing = busy === 'import'
  const disabled = busy !== null
  const tabClass = (value: Tab): string => `dt2-vs-tab${tab === value ? ' dt2-vs-tab-on' : ''}`

  return (
    <div className="dt2-vs-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}>
      <div ref={dialogRef} className="dt2-vs" role="dialog" aria-modal="true" aria-labelledby="dt2-vs-title" tabIndex={-1} data-dt2-voice-studio="" onKeyDown={(event) => { event.stopPropagation() }}>
        <header className="dt2-vs-head">
          <div className="dt2-vs-brand">
            <span className="dt2-vs-brand-icon" aria-hidden="true"><Icon name="spark" size={22} /></span>
            <div className="dt2-vs-brand-text">
              <h2 id="dt2-vs-title">{s.title}</h2>
              <p>{s.subtitle}</p>
            </div>
          </div>
          <button type="button" className="dt2-vs-close" aria-label={s.close} title={s.close} onClick={close}><Icon name="close" size={18} /></button>
          <div className="dt2-vs-tabs" role="tablist" aria-label={s.title}>
            <button ref={localTabRef} type="button" id="dt2-vs-tab-local" role="tab" aria-selected={tab === 'local'} aria-controls="dt2-vs-panel" tabIndex={tab === 'local' ? 0 : -1} className={tabClass('local')} data-dt2-vs-tab="local" onClick={() => setTab('local')} onKeyDown={onTabKey}>
              <Icon name="mic" size={16} />{s.tabs.local}
              {readyCount > 0 ? <span className="dt2-vs-tab-count">{readyCount}</span> : null}
            </button>
            <button ref={cloudTabRef} type="button" id="dt2-vs-tab-cloud" role="tab" aria-selected={tab === 'cloud'} aria-controls="dt2-vs-panel" tabIndex={tab === 'cloud' ? 0 : -1} className={tabClass('cloud')} data-dt2-vs-tab="cloud" onClick={() => setTab('cloud')} onKeyDown={onTabKey}>
              <Icon name="globe" size={16} />{s.tabs.cloud}
            </button>
          </div>
        </header>

        <div className="dt2-vs-body" id="dt2-vs-panel" role="tabpanel" aria-labelledby={tab === 'local' ? 'dt2-vs-tab-local' : 'dt2-vs-tab-cloud'}>
          {tab === 'local' ? (
            <div className="dt2-vs-local">
              <EngineStrip state={state} errorCode={loadError} refreshing={refreshing} onRefresh={() => { void doRefresh() }} />
              {!state && !loadError ? <div className="dt2-vs-loading" role="status"><span className="dt2-vs-spinner" aria-hidden="true" />{s.loading}</div> : null}
              {!state && loadError ? (
                <div className="dt2-vs-loadfail" role="alert">
                  <span>{describeError(new StudioApiError(loadError, ''))}</span>
                  <button type="button" className="dt2-btn" onClick={() => { void load(false) }}><Icon name="refresh" size={15} />{s.retry}</button>
                </div>
              ) : null}
              {state && job ? <TrainingCard state={state} /> : null}
              {notice ? <p className="dt2-vs-notice" role="status" data-dt2-vs-notice=""><Icon name="check" size={16} /><span>{notice}</span></p> : null}
              {problem ? <p className="dt2-vs-problem" role="alert"><Icon name="alert" size={16} /><span>{problem}</span></p> : null}
              {state ? (
                <div className="dt2-vs-grid">
                  <ImportForm disabled={disabled} importing={importing} engineReady={engineReady} jobActive={job !== null} describeError={describeError} onSubmit={submitImport} />
                  <section className="dt2-vs-card dt2-vs-library" aria-label={s.voices.title}>
                    <div className="dt2-vs-library-head">
                      <div><h3>{s.voices.title}</h3><p>{s.voices.count(readyCount)}</p></div>
                      <span className="dt2-vs-library-mark" aria-hidden="true"><Icon name="sound" size={18} /></span>
                    </div>
                    {voices.length === 0 ? (
                      <div className="dt2-vs-empty">
                        <span className="dt2-vs-empty-art" aria-hidden="true"><Icon name="mic" size={28} /></span>
                        <strong>{s.voices.emptyTitle}</strong>
                        <p>{s.voices.emptyHint}</p>
                        <div className="dt2-vs-empty-tips">
                          <b>{s.voices.emptyTipsTitle}</b>
                          <ul>
                            {s.voices.emptyTips.map((tip) => <li key={tip}><Icon name="check" size={13} /><span>{tip}</span></li>)}
                          </ul>
                        </div>
                      </div>
                    ) : (
                      <div className="dt2-vs-voices">
                        {voices.map((voice) => {
                          const current = currentVoice === localVoiceChoice(voice.id)
                          return (
                            <VoiceCard
                              key={voice.id}
                              voice={voice}
                              current={current}
                              playing={playingId === voice.id}
                              sampling={busy === `sample:${voice.id}`}
                              deleting={busy === `delete:${voice.id}`}
                              retraining={busy === `retrain:${voice.id}`}
                              confirming={confirmDelete === voice.id}
                              disabled={disabled}
                              onHear={() => { void hear(voice) }}
                              onUse={() => useVoice(voice)}
                              onAskDelete={() => askDelete(voice)}
                              onCancelDelete={() => setConfirmDelete(null)}
                              onDelete={() => { void removeVoice(voice) }}
                              onRetrain={() => { void retrain(voice) }}
                              describeError={describeError}
                            />
                          )
                        })}
                      </div>
                    )}
                  </section>
                </div>
              ) : null}
            </div>
          ) : (
            <CloudPanel onLocal={() => setTab('local')} />
          )}
        </div>

        <footer className="dt2-vs-foot">
          <span>{tab === 'local' ? s.footerLocal : s.footerCloud}</span>
          <button type="button" className="dt2-btn dt2-vs-done" onClick={close}>{s.close}</button>
        </footer>
      </div>
    </div>
  )
}

/** 挂在 body 上的模态框；打开前由 `VoicePick` 控制是否渲染。 */
export function VoiceStudioModal({ onClose, initialTab = 'local' }: { readonly onClose: () => void; readonly initialTab?: Tab }): ReactNode {
  return createPortal(<VoiceStudioPanel onClose={onClose} initialTab={initialTab} />, document.body)
}
