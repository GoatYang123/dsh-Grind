/** 声音工坊的导入表单：拖入或选择音频、校验大小与格式、读成 base64 后交给外层的导入流程。 */
import type { DragEvent, FormEvent, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import { defaultVoiceName, VOICE_LIMITS } from '../../../model/lecture/voice-studio.js'
import type { VoiceImportRequest } from '../../../model/lecture/voice-studio.js'
import { Icon } from '../../ui/icons.js'
import { fileToBase64 } from '../studio-api.js'
import { useText } from '../text.js'

const AUDIO_EXT = /\.(mp3|wav|m4a|flac|ogg)$/i

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export interface ImportFormProps {
  readonly disabled: boolean
  readonly importing: boolean
  readonly engineReady: boolean
  readonly jobActive: boolean
  readonly describeError: (error: unknown) => string
  /** 返回 `null` 表示已开始训练；返回字符串表示这次提交失败，显示在表单里。 */
  readonly onSubmit: (input: VoiceImportRequest) => Promise<string | null>
}

export function ImportForm({ disabled, importing, engineReady, jobActive, describeError, onSubmit }: ImportFormProps): ReactNode {
  const s = useText().voiceStudio
  const [file, setFile] = useState<File | null>(null)
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [transcript, setTranscript] = useState('')
  const [languageHint, setLanguageHint] = useState<'auto' | 'zh' | 'en'>('auto')
  const inputRef = useRef<HTMLInputElement | null>(null)
  const fileUrlRef = useRef<string | null>(null)
  const lastSuggested = useRef('')
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      if (fileUrlRef.current) {
        URL.revokeObjectURL(fileUrlRef.current)
        fileUrlRef.current = null
      }
    }
  }, [])

  const pickFile = (next: File | null): void => {
    if (fileUrlRef.current) {
      URL.revokeObjectURL(fileUrlRef.current)
      fileUrlRef.current = null
    }
    setFileUrl(null)
    setFileError(null)
    if (!next) {
      setFile(null)
      return
    }
    if (!AUDIO_EXT.test(next.name)) {
      setFile(null)
      setFileError(s.import.errType)
      return
    }
    if (next.size <= 0) {
      setFile(null)
      setFileError(s.import.errEmpty)
      return
    }
    if (next.size > VOICE_LIMITS.maxAudioBytes) {
      setFile(null)
      setFileError(s.import.errTooLarge)
      return
    }
    const url = URL.createObjectURL(next)
    fileUrlRef.current = url
    setFileUrl(url)
    setFile(next)
    const suggested = defaultVoiceName(next.name)
    setName((previous) => (!previous.trim() || previous === lastSuggested.current ? suggested : previous))
    lastSuggested.current = suggested
    if (file) setTranscript('')
  }

  const reset = (): void => {
    if (fileUrlRef.current) {
      URL.revokeObjectURL(fileUrlRef.current)
      fileUrlRef.current = null
    }
    setFileUrl(null)
    setFile(null)
    setFileError(null)
    setDragging(false)
    setName('')
    setDescription('')
    setTranscript('')
    setLanguageHint('auto')
    lastSuggested.current = ''
    if (inputRef.current) inputRef.current.value = ''
  }

  const onDrop = (event: DragEvent<HTMLLabelElement>): void => {
    event.preventDefault()
    setDragging(false)
    if (!disabled) pickFile(event.dataTransfer?.files?.[0] ?? null)
  }

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (disabled || importing) return
    if (!file) {
      setFileError(s.import.errEmpty)
      return
    }
    const finalName = name.trim()
    if (!finalName) {
      setFileError(s.import.errName)
      return
    }
    const trimmedTranscript = transcript.trim()
    if ([...trimmedTranscript].length > VOICE_LIMITS.maxTranscriptChars) {
      setFileError(s.import.errTranscript)
      return
    }
    if (!engineReady) {
      setFileError(s.errors['engine-unavailable'])
      return
    }
    setFileError(null)
    try {
      const audioBase64 = await fileToBase64(file)
      if (!alive.current) return
      const input: VoiceImportRequest = {
        name: finalName,
        filename: file.name,
        audioBase64,
        languageHint,
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(trimmedTranscript ? { transcript: trimmedTranscript } : {}),
      }
      const problem = await onSubmit(input)
      if (!alive.current) return
      if (problem) setFileError(problem)
      else reset()
    } catch (error) {
      if (alive.current) setFileError(describeError(error))
    }
  }

  const unavailable = !engineReady || jobActive
  return (
    <form className="dt2-vs-card dt2-vs-import" onSubmit={(event) => { void submit(event) }}>
      <div className="dt2-vs-card-title">
        <span className="dt2-vs-step-icon"><Icon name="up" size={17} /></span>
        <div><h3>{s.import.title}</h3><p>{s.import.hint}</p></div>
      </div>
      <label
        className={`dt2-vs-drop${dragging ? ' dt2-vs-drop-on' : ''}${file ? ' dt2-vs-drop-has' : ''}`}
        onDragOver={(event) => { event.preventDefault(); if (!disabled) setDragging(true) }}
        onDragEnter={(event) => { event.preventDefault(); if (!disabled) setDragging(true) }}
        onDragLeave={(event) => { event.preventDefault(); setDragging(false) }}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          type="file"
          className="dt2-vs-fileinput"
          aria-label={s.import.choose}
          accept=".mp3,.wav,.m4a,.flac,.ogg,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/flac,audio/ogg"
          disabled={disabled}
          onChange={(event) => { pickFile(event.target.files?.[0] ?? null) }}
        />
        <span className="dt2-vs-drop-icon"><Icon name={file ? 'check' : 'up'} size={20} /></span>
        <span className="dt2-vs-drop-text">
          <strong>{dragging ? s.import.dropActive : file ? s.import.replace : s.import.drop}</strong>
          <small>{file ? file.name : 'MP3 / WAV / M4A / FLAC / OGG'}</small>
        </span>
      </label>
      {fileError ? <p className="dt2-vs-form-error" role="alert"><Icon name="alert" size={15} /><span>{fileError}</span></p> : null}
      {file ? (
        <div className="dt2-vs-picked">
          <span className="dt2-vs-picked-icon"><Icon name="file" size={18} /></span>
          <div className="dt2-vs-picked-main"><strong>{file.name}</strong><small>{formatSize(file.size)}</small></div>
          <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={s.import.removeFile} onClick={() => pickFile(null)} disabled={disabled}><Icon name="close" size={15} /></button>
        </div>
      ) : null}
      {fileUrl ? <audio className="dt2-vs-audio" controls src={fileUrl} aria-label={s.import.audioPreview} preload="metadata" /> : null}
      <div className="dt2-vs-fields">
        <label className="dt2-vs-field">
          <span>{s.import.name}</span>
          <input className="dt2-input" value={name} maxLength={VOICE_LIMITS.maxNameChars} placeholder={s.import.namePlaceholder} onChange={(event) => { setName(event.target.value); setFileError(null) }} disabled={importing} />
        </label>
        <label className="dt2-vs-field">
          <span>{s.import.language}</span>
          <select className="dt2-input" value={languageHint} onChange={(event) => setLanguageHint(event.target.value as 'auto' | 'zh' | 'en')} disabled={importing}>
            <option value="auto">{s.import.langs.auto}</option>
            <option value="zh">{s.import.langs.zh}</option>
            <option value="en">{s.import.langs.en}</option>
          </select>
        </label>
        <label className="dt2-vs-field dt2-vs-field-wide">
          <span>{s.import.description}</span>
          <input className="dt2-input" value={description} maxLength={VOICE_LIMITS.maxDescriptionChars} placeholder={s.import.descriptionPlaceholder} onChange={(event) => setDescription(event.target.value)} disabled={importing} />
        </label>
        <label className="dt2-vs-field dt2-vs-field-wide">
          <span>{s.import.transcript}</span>
          <textarea className="dt2-input dt2-vs-textarea" rows={2} value={transcript} maxLength={VOICE_LIMITS.maxTranscriptChars} placeholder={s.import.transcriptPlaceholder} onChange={(event) => setTranscript(event.target.value)} disabled={importing} />
          <small>{s.import.transcriptHint}</small>
        </label>
      </div>
      <p className="dt2-vs-privacy"><Icon name="check" size={14} /><span>{s.import.privacy}</span></p>
      <button type="submit" className="dt2-btn dt2-btn-accent dt2-vs-submit" disabled={disabled || importing || unavailable || !file}>
        <Icon name={importing ? 'refresh' : 'spark'} size={16} />
        {importing ? s.import.submitting : s.import.submit}
      </button>
      {!engineReady ? <small className="dt2-vs-submit-hint">{s.errors['engine-unavailable']}</small> : jobActive ? <small className="dt2-vs-submit-hint">{s.training.preparing}</small> : null}
    </form>
  )
}
