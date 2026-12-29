/** 选谁来讲：电脑自带的声音免费，声音工坊的本机克隆和 DeepSeek 的云端声音按需要选。选之前先试听一句。 */
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import type { StudioState } from '../../../model/lecture/voice-studio.js'
import { localVoiceChoice, localVoiceId } from '../../../model/lecture/voice-studio.js'
import type { Locale } from '../../../model/lecture/types.js'
import { BAILIAN_VOICES, CLOUD_VOICES } from '../../../model/lecture/timing.js'
import { Icon } from '../../ui/icons.js'
import { cloudReady } from '../cloud-voice.js'
import { setBoardPrefs, useBoardPrefs } from '../prefs.js'
import { gatewayState, loadStudio } from '../studio-api.js'
import type { CloudGatewayVoice } from '../studio-api.js'
import { useText } from '../text.js'
import { chosenVoice, listVoices } from '../voice.js'
import { VoiceStudioModal } from './voice-studio.js'

/** `ownOnly`：只列电脑自带的，存成文件的课用。 */
export function VoicePick({ locale, ownOnly = false }: { readonly locale: Locale; readonly ownOnly?: boolean }): ReactNode {
  const copy = useText()
  const { voice } = useBoardPrefs()
  const [own, setOwn] = useState<readonly { readonly name: string; readonly good: boolean }[]>([])
  const [ready, setReady] = useState<boolean | null>(null)
  const [gatewayOnline, setGatewayOnline] = useState<boolean | null>(null)
  const [cloudVoices, setCloudVoices] = useState<readonly CloudGatewayVoice[]>([])
  const [trying, setTrying] = useState(false)
  const [trouble, setTrouble] = useState<string | null>(null)
  const [studio, setStudio] = useState<StudioState | null>(null)
  const [studioOpen, setStudioOpen] = useState(false)
  const [reload, setReload] = useState(0)
  const stop = useRef<() => void>(() => {})
  useEffect(() => {
    let live = true
    void listVoices(locale).then((list) => { if (live) setOwn(list) })
    if (!ownOnly) {
      void cloudReady().then((is) => { if (live) setReady(is) })
      void gatewayState().then((gateway) => {
        if (!live) return
        setGatewayOnline(gateway.online)
        setCloudVoices(gateway.voices)
      })
      void loadStudio(false).then((next) => { if (live) setStudio(next) }, () => undefined)
    }
    return () => { live = false; stop.current() }
  }, [locale, ownOnly, reload])
  const localDisabled = studio?.engine?.state === 'disabled'
  const localVoices = ownOnly || localDisabled ? [] : (studio?.voices ?? []).filter((one) => one.status === 'ready')
  const chosenLocal = localVoiceId(voice)
  const localMissing = !ownOnly && studio !== null && chosenLocal !== undefined && !localVoices.some((one) => one.id === chosenLocal)
  useEffect(() => {
    if (!localMissing) return
    // 正在用的本地音色被删掉或暂时不可用了：退回自动挑选，别让下拉框停在一个不存在的选项上。
    setBoardPrefs({ voice: '' })
    setTrouble(localDisabled ? copy.localDisabled : copy.voiceStudio.localMissing)
  }, [localMissing, localDisabled, copy.localDisabled, copy.voiceStudio.localMissing])
  const cloud = voice.startsWith('deepseek:')
  const bailian = voice.startsWith('bailian:')
  const listedCloud = cloudVoices.length > 0 ? cloudVoices : BAILIAN_VOICES.map((id) => ({ id, name: id, ready: true }))
  const cloudLabel = (one: { id: string; name: string }): string => (one.id === 'sweetheart' ? copy.bailianNames.sweetheart : `${one.name} · ${copy.cloudCloneSuffix}`)
  const local = chosenLocal !== undefined && localVoices.some((one) => one.id === chosenLocal)
  const quiet = (): void => { stop.current(); stop.current = () => {}; setTrying(false) }
  const hear = async (): Promise<void> => {
    if (trying) return quiet()
    setTrouble(null)
    setTrying(true)
    const speaker = await chosenVoice(locale, voice, (problem) => setTrouble(copy.cloudTrouble[problem]))
    if (!speaker) { setTrying(false); setTrouble(copy.noVoice); return }
    stop.current = speaker.speak(copy.tryLine, { rate: 1, onStart: () => {}, onProgress: () => {}, onEnd: () => setTrying(false), onFail: () => { setTrying(false); setTrouble(copy.noVoice) } })
  }
  return (
    <>
      <div className="dt2-wb-pop-row" data-dt2-voices="">
        <span>{copy.speaker}</span>
        <div className="dt2-wb-voice">
          <select className="dt2-input" aria-label={copy.speaker} value={voice} onChange={({ target: { value } }) => { quiet(); setTrouble(null); setBoardPrefs({ voice: value }) }}>
            <optgroup label={copy.ownVoices}>
              <option value="">{copy.autoVoice}</option>
              {own.map(({ name, good }) => <option key={name} value={`system:${name}`}>{name}{good ? ` · ${copy.goodVoice}` : ''}</option>)}
            </optgroup>
            {!ownOnly && (
              <optgroup label={copy.voiceStudio.localGroup}>
                {localVoices.length === 0
                  ? <option value="" disabled>{localDisabled ? copy.voiceStudio.engine.disabledOption : copy.voiceStudio.localEmpty}</option>
                  : localVoices.map((one) => <option key={one.id} value={localVoiceChoice(one.id)}>{one.name}</option>)}
              </optgroup>
            )}
            {!ownOnly && (
              <optgroup label={copy.bailianVoices}>
                {listedCloud.map((one) => <option key={one.id} value={`bailian:${one.id}`}>{cloudLabel(one)}</option>)}
              </optgroup>
            )}
            {!ownOnly && <optgroup label={ready === false ? copy.cloudLocked : copy.cloudVoices}>
              {CLOUD_VOICES.map((id) => <option key={id} value={`deepseek:${id}`} disabled={ready === false}>{copy.cloudNames[id]}</option>)}
            </optgroup>}
          </select>
          <button type="button" className="dt2-btn dt2-btn-icon" data-dt2-wb-act="try-voice" aria-pressed={trying} aria-label={trying ? copy.stopTrying : copy.tryVoice} title={trying ? copy.stopTrying : copy.tryVoice} onClick={() => { void hear() }}><Icon name={trying ? 'pause' : 'play'} size={16} /></button>
        </div>
        {trouble ? <small role="alert">{trouble}</small> : <small>{ready === false && cloud ? copy.cloudTrouble['no-account'] : cloud ? copy.cloudHint : bailian ? (gatewayOnline === false ? copy.bailianOffline : copy.bailianHint) : local ? copy.localHint : copy.ownHint}</small>}
        {!ownOnly && (
          <div className="dt2-vs-entry">
            <button type="button" className="dt2-vs-open" data-dt2-wb-act="voice-studio" onClick={() => setStudioOpen(true)}>
              <span className="dt2-vs-open-icon" aria-hidden="true"><Icon name="spark" size={15} /></span>
              <span className="dt2-vs-open-text"><strong>{copy.voiceStudio.open}</strong><small>{copy.voiceStudio.openSub}</small></span>
              <Icon name="forward" size={15} />
            </button>
          </div>
        )}
      </div>
      {studioOpen && <VoiceStudioModal onClose={() => { setStudioOpen(false); setReload((tick) => tick + 1) }} />}
    </>
  )
}
