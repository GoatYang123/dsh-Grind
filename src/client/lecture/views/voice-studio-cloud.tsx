/** 声音工坊的阿里云页：只展示官方入口，不收集账号、密码、余额或 API Key。 */
import type { ReactNode } from 'react'

import { ALIYUN_LINKS } from '../../../model/lecture/voice-studio.js'
import { Icon } from '../../ui/icons.js'
import { useText } from '../text.js'
import { ExternalLink } from './voice-studio-parts.js'

export function CloudPanel({ onLocal }: { readonly onLocal: () => void }): ReactNode {
  const s = useText().voiceStudio
  const cloudActions = [
    { main: ALIYUN_LINKS.login, mainLabel: s.cloud.steps[0]?.action ?? '', kind: 'login', secondary: undefined as string | undefined, secondaryLabel: undefined as string | undefined },
    { main: ALIYUN_LINKS.cloning, mainLabel: s.cloud.steps[1]?.action ?? '', kind: 'clone', secondary: ALIYUN_LINKS.console, secondaryLabel: s.cloud.steps[1]?.secondary },
    { main: ALIYUN_LINKS.recharge, mainLabel: s.cloud.steps[2]?.action ?? '', kind: 'pay', secondary: ALIYUN_LINKS.billing, secondaryLabel: s.cloud.steps[2]?.secondary },
  ]
  return (
    <div className="dt2-vs-cloud">
      <section className="dt2-vs-cloud-hero">
        <span className="dt2-vs-cloud-badge"><Icon name="card" size={14} />{s.cloud.badge}</span>
        <h3>{s.cloud.title}</h3>
        <p>{s.cloud.subtitle}</p>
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
