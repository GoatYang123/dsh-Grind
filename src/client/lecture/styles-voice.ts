/** 声音工坊的样式：挂在 body 上的模态框、音色列表、导入表单、阿里云入口，以及白板设置里的入口按钮。 */
export const VOICE_STUDIO_STYLES = `
.dt2-vs-backdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 12px 20px; background: rgba(12, 20, 36, 0.46); -webkit-backdrop-filter: blur(9px) saturate(1.05); backdrop-filter: blur(9px) saturate(1.05); animation: dt2-vs-fade 180ms ease-out both; }
body[data-ds-dark-theme] .dt2-vs-backdrop { background: rgba(2, 5, 10, 0.66); }
@keyframes dt2-vs-fade { from { opacity: 0; } to { opacity: 1; } }
.dt2-vs { position: relative; display: flex; flex-direction: column; width: min(960px, calc(100vw - 32px)); min-width: 0; max-height: min(900px, calc(100vh - 24px)); overflow: hidden; border-radius: 28px; outline: none; background: var(--dt2-board); box-shadow: 0 0 0 0.5px var(--dt2-line), 0 40px 90px -28px rgba(14, 30, 66, 0.55), 0 10px 28px -10px rgba(14, 30, 66, 0.22); animation: dt2-vs-rise 280ms var(--dt2-out) both; }
@keyframes dt2-vs-rise { from { opacity: 0; transform: translateY(14px) scale(0.975); } to { opacity: 1; transform: none; } }
.dt2-vs-head { position: relative; flex: none; padding: 22px 26px 0; background-color: var(--dt2-raised); background-image: radial-gradient(var(--dt2-dot) 1px, transparent 1.2px), linear-gradient(132deg, color-mix(in srgb, var(--dt2-accent) 12%, var(--dt2-raised)) 0%, var(--dt2-raised) 46%, color-mix(in srgb, var(--dt2-amber) 10%, var(--dt2-raised)) 100%); background-size: 18px 18px, auto; border-bottom: 1px solid var(--dt2-line-soft); }
.dt2-vs-brand { display: flex; align-items: flex-start; gap: 13px; padding-right: 46px; }
.dt2-vs-brand-icon { flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 15px; background: var(--dt2-fill); color: var(--dt2-on-fill); box-shadow: 0 10px 22px -10px color-mix(in srgb, var(--dt2-fill) 75%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.22); }
.dt2-vs-brand-text { min-width: 0; }
.dt2-vs-brand-text h2 { margin: 0; font-size: 22px; font-weight: 650; line-height: 1.25; letter-spacing: -0.01em; }
.dt2-vs-brand-text p { margin: 5px 0 0; max-width: 64ch; color: var(--dt2-muted); font-size: 13px; line-height: 1.55; text-wrap: pretty; }
.dt2-vs-close { position: absolute; right: 20px; top: 20px; display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border: 0; border-radius: 50%; background: var(--dt2-raised); color: var(--dt2-muted); box-shadow: 0 0 0 0.5px var(--dt2-line), 0 2px 6px rgba(31, 53, 110, 0.06); cursor: pointer; transition: background-color 160ms, color 160ms, transform 160ms var(--dt2-out); }
.dt2-vs-close:hover { background: var(--dt2-press); color: var(--dt2-text); }
.dt2-vs-close:active { transform: scale(0.94); }
.dt2-vs-tabs { display: inline-flex; gap: 4px; margin-top: 17px; padding: 4px; border-radius: 14px; background: color-mix(in srgb, var(--dt2-text) 6%, transparent); }
.dt2-vs-tab { display: inline-flex; align-items: center; gap: 7px; padding: 7px 15px; border: 0; border-radius: 10px; background: transparent; color: var(--dt2-muted); font: inherit; font-size: 13px; font-weight: 550; line-height: 1.35; cursor: pointer; transition: background-color 180ms, color 180ms, box-shadow 180ms; }
.dt2-vs-tab:hover { color: var(--dt2-text); }
.dt2-vs-tab-on { background: var(--dt2-raised); color: var(--dt2-text); font-weight: 600; box-shadow: 0 0 0 0.5px var(--dt2-line), 0 2px 6px rgba(31, 53, 110, 0.1); }
.dt2-vs-tab-on svg { color: var(--dt2-accent); }
.dt2-vs-tab-count { min-width: 19px; padding: 0 6px; border-radius: 99px; background: var(--dt2-tint-2); color: var(--dt2-accent-ink); font-size: 11px; font-weight: 650; line-height: 1.7; text-align: center; font-variant-numeric: tabular-nums; }
.dt2-vs-body { flex: 1 1 auto; min-width: 0; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; padding: 16px 24px 20px; background: var(--dt2-board); scrollbar-width: thin; }
.dt2-vs-foot { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 11px 24px; border-top: 1px solid var(--dt2-line-soft); background: var(--dt2-raised); color: var(--dt2-muted); font-size: 12px; line-height: 1.5; }
.dt2-vs-foot > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dt2-vs-done { flex: none; min-height: 32px; padding: 0 13px; border-radius: 10px; font-size: 12.5px; }

/* 引擎状态 */
.dt2-vs-engine { display: flex; align-items: flex-start; gap: 11px; padding: 12px 14px; border-radius: 16px; background: var(--dt2-raised); box-shadow: inset 0 0 0 0.5px var(--dt2-line); }
.dt2-vs-engine[data-state="ready"] { background: color-mix(in srgb, var(--dt2-green) 7%, var(--dt2-raised)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-green) 22%, transparent); }
.dt2-vs-engine[data-state="missing"] { background: var(--dt2-amber-tint); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-amber) 25%, transparent); }
.dt2-vs-engine[data-state="error"] { background: var(--dt2-coral-tint); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-coral) 28%, transparent); }
.dt2-vs-engine[data-state="disabled"] { background: var(--dt2-raised); box-shadow: inset 0 0 0 1px var(--dt2-line); }
.dt2-vs-engine-dot { flex: none; display: grid; place-items: center; width: 24px; height: 24px; margin-top: 1px; border-radius: 50%; background: var(--dt2-press); color: var(--dt2-muted); }
.dt2-vs-engine[data-state="ready"] .dt2-vs-engine-dot { background: var(--dt2-green); color: var(--dt2-raised); }
.dt2-vs-engine[data-state="missing"] .dt2-vs-engine-dot { background: var(--dt2-amber); color: var(--dt2-raised); }
.dt2-vs-engine[data-state="error"] .dt2-vs-engine-dot { background: var(--dt2-coral); color: var(--dt2-raised); }
.dt2-vs-engine[data-state="disabled"] .dt2-vs-engine-dot { background: var(--dt2-press); color: var(--dt2-muted); }
.dt2-vs-engine[data-state="loading"] .dt2-vs-engine-dot::after, .dt2-vs-engine[data-state="checking"] .dt2-vs-engine-dot::after { content: ''; width: 11px; height: 11px; border: 2px solid var(--dt2-faint); border-top-color: transparent; border-radius: 50%; animation: dt2-vs-spin 0.9s linear infinite; }
.dt2-vs-engine-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.dt2-vs-engine-main strong { font-size: 13px; font-weight: 600; line-height: 1.45; }
.dt2-vs-engine-detail { color: var(--dt2-muted); font-size: 11.5px; line-height: 1.5; overflow-wrap: anywhere; }
.dt2-vs-engine-hint { margin: 2px 0 0; max-width: 70ch; color: var(--dt2-muted); font-size: 12px; line-height: 1.55; }
.dt2-vs-engine-raw { margin: 2px 0 0; color: var(--dt2-coral-ink); font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }
.dt2-vs-engine-path { margin-top: 2px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dt2-faint); font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 10.5px; line-height: 1.5; }
.dt2-vs-refresh { flex: none; align-self: center; min-height: 30px; padding: 0 10px; gap: 5px; border-radius: 9px; font-size: 12px; }
.dt2-vs-engine-actions { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 5px; align-self: center; }
.dt2-vs-engine-actions .dt2-vs-refresh { align-self: auto; min-height: 28px; padding: 0 8px; }
.dt2-vs-off { display: flex; align-items: center; gap: 13px; margin-top: 14px; padding: 18px; border-radius: 20px; background: var(--dt2-raised); box-shadow: 0 0 0 0.5px var(--dt2-line), 0 2px 10px rgba(31, 53, 110, 0.045); }
.dt2-vs-off-icon { flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px; background: var(--dt2-hover); color: var(--dt2-muted); }
.dt2-vs-off > div { flex: 1; min-width: 0; }
.dt2-vs-off strong { display: block; font-size: 14px; font-weight: 600; line-height: 1.4; }
.dt2-vs-off p { margin: 3px 0 0; color: var(--dt2-muted); font-size: 12px; line-height: 1.6; }
.dt2-vs-off .dt2-btn { flex: none; }
.dt2-vs-loading { display: flex; align-items: center; justify-content: center; gap: 9px; padding: 44px 16px; color: var(--dt2-muted); font-size: 13px; }
.dt2-vs-spinner { width: 15px; height: 15px; border: 2px solid var(--dt2-press); border-top-color: var(--dt2-accent); border-radius: 50%; animation: dt2-vs-spin 0.8s linear infinite; }
@keyframes dt2-vs-spin { to { transform: rotate(360deg); } }
.dt2-vs-loadfail { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; padding: 11px 13px; border-radius: 14px; background: var(--dt2-coral-tint); color: var(--dt2-coral-ink); font-size: 12.5px; line-height: 1.5; }

/* 提示条 */
.dt2-vs-notice, .dt2-vs-problem { display: flex; align-items: flex-start; gap: 7px; margin: 11px 0 0; padding: 9px 12px; border-radius: 12px; font-size: 12.5px; line-height: 1.55; }
.dt2-vs-notice { background: color-mix(in srgb, var(--dt2-green) 10%, var(--dt2-raised)); color: var(--dt2-green-ink); }
.dt2-vs-problem { background: var(--dt2-coral-tint); color: var(--dt2-coral-ink); }
.dt2-vs-notice svg, .dt2-vs-problem svg { flex: none; margin-top: 2px; }

/* 训练进度 */
.dt2-vs-training { margin-top: 11px; padding: 15px 16px 13px; border-radius: 19px; background: linear-gradient(132deg, color-mix(in srgb, var(--dt2-accent) 10%, var(--dt2-raised)), var(--dt2-raised) 52%, color-mix(in srgb, var(--dt2-amber) 11%, var(--dt2-raised))); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-accent) 20%, transparent), 0 8px 24px -18px rgba(31, 53, 110, 0.35); }
.dt2-vs-training-top { display: flex; align-items: flex-start; gap: 11px; }
.dt2-vs-training-icon { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 11px; background: var(--dt2-fill); color: var(--dt2-on-fill); }
.dt2-vs-training-top > div { flex: 1; min-width: 0; }
.dt2-vs-training-top strong { display: block; font-size: 14px; font-weight: 600; line-height: 1.45; }
.dt2-vs-training-top p { margin: 2px 0 0; color: var(--dt2-muted); font-size: 12px; line-height: 1.55; }
.dt2-vs-percent { flex: none; color: var(--dt2-accent-ink); font-size: 20px; font-weight: 650; line-height: 1.2; font-variant-numeric: tabular-nums; }
.dt2-vs-bar { height: 7px; margin-top: 12px; overflow: hidden; border-radius: 99px; background: color-mix(in srgb, var(--dt2-text) 9%, transparent); }
.dt2-vs-bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--dt2-fill), color-mix(in srgb, var(--dt2-amber) 72%, var(--dt2-fill))); transition: width 500ms var(--dt2-out); }
.dt2-vs-jobline { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-top: 7px; color: var(--dt2-muted); font-size: 12px; line-height: 1.5; }
.dt2-vs-jobline span { min-width: 0; overflow-wrap: anywhere; }
.dt2-vs-jobline small { flex: none; color: var(--dt2-accent-ink); font-size: 11.5px; font-weight: 600; }
.dt2-vs-stages { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; margin: 11px 0 0; padding: 0; list-style: none; }
.dt2-vs-stages li { display: flex; flex-direction: column; align-items: center; gap: 4px; color: var(--dt2-faint); font-size: 11px; line-height: 1.3; text-align: center; }
.dt2-vs-stage-dot { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--dt2-hover); color: var(--dt2-muted); font-size: 10.5px; font-weight: 650; font-variant-numeric: tabular-nums; }
.dt2-vs-stages li[data-state="done"] .dt2-vs-stage-dot { background: color-mix(in srgb, var(--dt2-green) 16%, transparent); color: var(--dt2-green-ink); }
.dt2-vs-stages li[data-state="now"] { color: var(--dt2-text); font-weight: 600; }
.dt2-vs-stages li[data-state="now"] .dt2-vs-stage-dot { background: var(--dt2-fill); color: var(--dt2-on-fill); box-shadow: 0 0 0 4px var(--dt2-tint-2); }

/* 左侧导入、右侧音色库 */
.dt2-vs-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; align-items: start; margin-top: 14px; }
.dt2-vs-card { display: flex; flex-direction: column; gap: 11px; min-width: 0; padding: 15px; border-radius: 20px; background: var(--dt2-raised); box-shadow: 0 0 0 0.5px var(--dt2-line), 0 2px 10px rgba(31, 53, 110, 0.045); }
.dt2-vs-card-title { display: flex; align-items: flex-start; gap: 10px; }
.dt2-vs-step-icon { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: var(--dt2-tint-2); color: var(--dt2-accent-ink); }
.dt2-vs-card-title h3, .dt2-vs-library-head h3 { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.4; }
.dt2-vs-card-title p { margin: 3px 0 0; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.55; }
.dt2-vs-drop { position: relative; display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 14px; border: 1.5px dashed color-mix(in srgb, var(--dt2-accent) 38%, var(--dt2-line)); background: color-mix(in srgb, var(--dt2-accent) 4%, var(--dt2-raised)); cursor: pointer; transition: border-color 160ms, background-color 160ms, transform 160ms var(--dt2-out); }
.dt2-vs-drop:hover { border-color: var(--dt2-accent); background: var(--dt2-tint); }
.dt2-vs-drop:focus-within { outline: 2px solid var(--dt2-accent); outline-offset: 2px; }
.dt2-vs-drop-on { border-color: var(--dt2-accent); background: var(--dt2-tint-2); transform: scale(1.012); }
.dt2-vs-drop-has { border-style: solid; border-color: color-mix(in srgb, var(--dt2-green) 46%, transparent); background: color-mix(in srgb, var(--dt2-green) 6%, var(--dt2-raised)); }
.dt2-vs-drop-has .dt2-vs-drop-icon { background: color-mix(in srgb, var(--dt2-green) 16%, transparent); color: var(--dt2-green-ink); }
.dt2-vs-fileinput { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; border: 0; opacity: 0; }
.dt2-vs-drop-icon { flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 12px; background: var(--dt2-tint-2); color: var(--dt2-accent-ink); }
.dt2-vs-drop-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dt2-vs-drop-text strong { font-size: 12.5px; font-weight: 600; line-height: 1.45; }
.dt2-vs-drop-text small { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dt2-muted); font-size: 11px; line-height: 1.45; }
.dt2-vs-form-error { display: flex; align-items: flex-start; gap: 6px; margin: 0; padding: 8px 10px; border-radius: 11px; background: var(--dt2-coral-tint); color: var(--dt2-coral-ink); font-size: 12px; line-height: 1.5; }
.dt2-vs-form-error svg { flex: none; margin-top: 2px; }
.dt2-vs-picked { display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 9px; border-radius: 12px; background: var(--dt2-hover); }
.dt2-vs-picked-icon { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: var(--dt2-raised); color: var(--dt2-accent-ink); box-shadow: 0 0 0 0.5px var(--dt2-line); }
.dt2-vs-picked-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.dt2-vs-picked-main strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 600; line-height: 1.45; }
.dt2-vs-picked-main small { color: var(--dt2-muted); font-size: 10.5px; line-height: 1.4; }
.dt2-vs-audio { width: 100%; height: 34px; accent-color: var(--dt2-fill); }
.dt2-vs-fields { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr); gap: 9px; }
.dt2-vs-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; color: var(--dt2-muted); font-size: 11.5px; font-weight: 550; line-height: 1.4; }
.dt2-vs-field-wide { grid-column: 1 / -1; }
.dt2-vs-field .dt2-input { min-height: 35px; padding: 6px 9px; border-radius: 10px; font-size: 12.5px; }
.dt2-vs-field .dt2-input:disabled { opacity: 0.6; }
.dt2-vs-field small { color: var(--dt2-faint); font-size: 11px; font-weight: 400; line-height: 1.5; }
.dt2-vs-textarea { min-height: 58px; resize: vertical; line-height: 1.5; }
.dt2-vs-privacy { display: flex; align-items: flex-start; gap: 7px; margin: 0; padding: 8px 10px; border-radius: 11px; background: color-mix(in srgb, var(--dt2-accent) 6%, var(--dt2-raised)); color: var(--dt2-muted); font-size: 11px; line-height: 1.55; }
.dt2-vs-privacy svg { flex: none; margin-top: 2px; color: var(--dt2-green-ink); }
.dt2-vs-submit { width: 100%; min-height: 40px; border-radius: 12px; font-size: 13.5px; }
.dt2-vs-submit-hint { margin: -3px 2px 0; color: var(--dt2-amber-ink); font-size: 11.5px; line-height: 1.5; }

.dt2-vs-library-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.dt2-vs-library-head p { margin: 2px 0 0; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.45; }
.dt2-vs-library-mark { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: var(--dt2-amber-tint); color: var(--dt2-amber-ink); }
.dt2-vs-empty { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 28px 14px 24px; border-radius: 16px; background: var(--dt2-hover); text-align: center; }
.dt2-vs-empty-art { display: grid; place-items: center; width: 56px; height: 56px; margin-bottom: 2px; border-radius: 50%; background: var(--dt2-raised); color: var(--dt2-accent); box-shadow: var(--dt2-lift-1); }
.dt2-vs-empty strong { font-size: 13.5px; font-weight: 600; }
.dt2-vs-empty p { margin: 0; max-width: 30ch; color: var(--dt2-muted); font-size: 12px; line-height: 1.6; text-wrap: pretty; }
.dt2-vs-empty-tips { width: 100%; margin-top: 8px; padding: 11px 12px 9px; border-radius: 13px; background: var(--dt2-raised); box-shadow: 0 0 0 0.5px var(--dt2-line); text-align: left; }
.dt2-vs-empty-tips b { display: block; margin-bottom: 5px; color: var(--dt2-text); font-size: 11.5px; font-weight: 600; line-height: 1.5; }
.dt2-vs-empty-tips ul { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; }
.dt2-vs-empty-tips li { display: flex; align-items: flex-start; gap: 6px; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.5; }
.dt2-vs-empty-tips svg { flex: none; margin-top: 2px; color: var(--dt2-green-ink); }
.dt2-vs-voices { display: flex; flex-direction: column; gap: 9px; }
.dt2-vs-voice { display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 16px; background: var(--dt2-hover); transition: background-color 180ms, box-shadow 180ms; }
.dt2-vs-voice[data-current="1"] { background: color-mix(in srgb, var(--dt2-accent) 7%, var(--dt2-raised)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--dt2-accent) 46%, transparent); }
.dt2-vs-voice[data-status="failed"] { background: color-mix(in srgb, var(--dt2-coral) 5%, var(--dt2-raised)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-coral) 18%, transparent); }
.dt2-vs-voice-top { display: flex; align-items: center; gap: 9px; }
.dt2-vs-avatar { flex: none; display: grid; place-items: center; width: 35px; height: 35px; border-radius: 12px; background: var(--dt2-raised); color: var(--dt2-accent-ink); box-shadow: var(--dt2-lift-1); }
.dt2-vs-avatar[data-failed="1"] { background: var(--dt2-coral-tint); color: var(--dt2-coral-ink); box-shadow: none; }
.dt2-vs-voice-name { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.dt2-vs-voice-name strong { font-size: 13.5px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
.dt2-vs-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.dt2-vs-tag { display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 6px; background: color-mix(in srgb, var(--dt2-text) 6%, transparent); color: var(--dt2-muted); font-size: 10.5px; font-weight: 550; line-height: 1.65; white-space: nowrap; }
.dt2-vs-tag[data-tone="blue"] { background: var(--dt2-tint-2); color: var(--dt2-accent-ink); }
.dt2-vs-tag[data-tone="amber"] { background: var(--dt2-amber-tint); color: var(--dt2-amber-ink); }
.dt2-vs-tag[data-tone="coral"] { background: var(--dt2-coral-tint); color: var(--dt2-coral-ink); }
.dt2-vs-voice-desc { margin: -2px 0 0; color: var(--dt2-muted); font-size: 12px; line-height: 1.5; }
.dt2-vs-voice-meta { display: flex; flex-wrap: wrap; gap: 3px 10px; margin: 0; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.5; font-variant-numeric: tabular-nums; }
.dt2-vs-voice-meta span + span::before { content: '·'; margin-right: 10px; color: var(--dt2-faint); }
.dt2-vs-quote { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin: 0; padding: 7px 9px; border-radius: 4px 11px 11px 11px; background: var(--dt2-raised); color: var(--dt2-text); font-size: 11.5px; line-height: 1.55; overflow-wrap: anywhere; }
.dt2-vs-quote-empty { display: block; padding: 0; background: transparent; color: var(--dt2-faint); }
.dt2-vs-voice-error { display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border-radius: 11px; background: var(--dt2-coral-tint); color: var(--dt2-coral-ink); }
.dt2-vs-voice-error strong { font-size: 12px; font-weight: 600; line-height: 1.45; }
.dt2-vs-voice-error p { margin: 0; font-size: 12px; line-height: 1.5; }
.dt2-vs-voice-error small { font-size: 10.5px; line-height: 1.45; overflow-wrap: anywhere; opacity: 0.82; }
.dt2-vs-voice-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
.dt2-vs-voice-foot .dt2-btn { min-height: 30px; padding: 0 9px; gap: 4px; border-radius: 9px; font-size: 12px; }
.dt2-vs-spacer { flex: 1; }
.dt2-vs-hear { background: var(--dt2-raised); color: var(--dt2-text); box-shadow: 0 0 0 0.5px var(--dt2-line); }
.dt2-vs-hear:hover:not(:disabled) { background: var(--dt2-tint-2); }
.dt2-vs-use { background: var(--dt2-tint-2); color: var(--dt2-accent-ink); font-weight: 600; }
.dt2-vs-use:hover:not(:disabled) { background: var(--dt2-tint-line); }
.dt2-vs-use.dt2-vs-use-on { background: transparent; color: var(--dt2-green-ink); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-green) 35%, transparent); opacity: 1; }
.dt2-vs-del { color: var(--dt2-muted); }
.dt2-vs-del:hover:not(:disabled) { background: var(--dt2-coral-tint); color: var(--dt2-coral-ink); }
.dt2-vs-confirm { min-height: 30px; padding: 0 9px; border-radius: 9px; font-size: 12px; }

/* 白板设置里的入口 */
.dt2-vs-entry { margin-top: 1px; padding-top: 11px; border-top: 1px solid var(--dt2-line-soft); }
.dt2-vs-open { display: flex; align-items: center; gap: 9px; width: 100%; padding: 9px 10px; border: 0; border-radius: 13px; background: linear-gradient(135deg, color-mix(in srgb, var(--dt2-accent) 11%, transparent), color-mix(in srgb, var(--dt2-amber) 9%, transparent)); color: var(--dt2-text); font: inherit; text-align: left; cursor: pointer; transition: box-shadow 180ms, background-color 160ms, transform 160ms var(--dt2-out); }
.dt2-vs-open:hover { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-accent) 32%, transparent); }
.dt2-vs-open:active { transform: scale(0.985); }
.dt2-vs-open-icon { flex: none; display: grid; place-items: center; width: 29px; height: 29px; border-radius: 10px; background: var(--dt2-fill); color: var(--dt2-on-fill); }
.dt2-vs-open-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.dt2-vs-open-text strong { font-size: 12.5px; font-weight: 600; line-height: 1.35; }
.dt2-vs-open-text small { color: var(--dt2-muted); font-size: 11px; line-height: 1.4; }
.dt2-vs-open > svg { flex: none; color: var(--dt2-muted); }

/* 阿里云音色复刻 */
.dt2-vs-cloud { display: flex; flex-direction: column; gap: 13px; }
.dt2-vs-manage { display: flex; flex-direction: column; gap: 10px; padding: 15px; border-radius: 20px; background: var(--dt2-raised); box-shadow: 0 0 0 0.5px var(--dt2-line), 0 2px 10px rgba(31, 53, 110, 0.045); }
.dt2-vs-manage-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.dt2-vs-manage-head h4 { margin: 0; font-size: 14.5px; font-weight: 600; line-height: 1.4; }
.dt2-vs-manage-head p { margin: 3px 0 0; max-width: 66ch; color: var(--dt2-muted); font-size: 12px; line-height: 1.6; }
.dt2-vs-manage-actions { flex: none; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
.dt2-vs-import-open { min-height: 32px; padding: 0 11px; gap: 5px; border-radius: 10px; background: var(--dt2-tint-2); color: var(--dt2-accent-ink); font-size: 12px; font-weight: 600; }
.dt2-vs-import-open:hover { background: var(--dt2-tint-line); }
.dt2-vs-wizard { display: flex; flex-direction: column; gap: 11px; padding: 13px; border-radius: 16px; background: var(--dt2-board); box-shadow: inset 0 0 0 0.5px var(--dt2-line); }
.dt2-vs-wizard-head { display: flex; align-items: flex-start; gap: 10px; }
.dt2-vs-wizard-icon { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: var(--dt2-fill); color: var(--dt2-on-fill); }
.dt2-vs-wizard-head > div { flex: 1; min-width: 0; }
.dt2-vs-wizard-head h4 { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.4; }
.dt2-vs-wizard-head p { margin: 2px 0 0; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.55; }
.dt2-vs-wizard-close { flex: none; display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: var(--dt2-hover); color: var(--dt2-muted); cursor: pointer; }
.dt2-vs-wizard-close:hover { background: var(--dt2-press); color: var(--dt2-text); }
.dt2-vs-wiz-steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin: 0; padding: 0; list-style: none; }
.dt2-vs-wiz-steps li { display: flex; align-items: center; gap: 5px; min-width: 0; color: var(--dt2-faint); font-size: 11px; line-height: 1.3; }
.dt2-vs-wiz-dot { flex: none; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: var(--dt2-hover); color: var(--dt2-muted); font-size: 10.5px; font-weight: 650; }
.dt2-vs-wiz-steps li[data-state="done"] { color: var(--dt2-muted); }
.dt2-vs-wiz-steps li[data-state="done"] .dt2-vs-wiz-dot { background: color-mix(in srgb, var(--dt2-green) 16%, transparent); color: var(--dt2-green-ink); }
.dt2-vs-wiz-steps li[data-state="now"] { color: var(--dt2-text); font-weight: 600; }
.dt2-vs-wiz-steps li[data-state="now"] .dt2-vs-wiz-dot { background: var(--dt2-fill); color: var(--dt2-on-fill); }
.dt2-vs-wizard-body { display: flex; flex-direction: column; gap: 10px; }
.dt2-vs-wiz-fields { grid-template-columns: minmax(0, 1fr); }
.dt2-vs-field .dt2-vs-mono { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 11.5px; }
.dt2-vs-wiz-note { display: flex; align-items: flex-start; gap: 7px; margin: 0; padding: 8px 10px; border-radius: 11px; font-size: 12px; line-height: 1.55; }
.dt2-vs-wiz-note[data-tone="green"] { background: color-mix(in srgb, var(--dt2-green) 9%, var(--dt2-raised)); color: var(--dt2-green-ink); }
.dt2-vs-wiz-note[data-tone="amber"] { background: var(--dt2-amber-tint); color: var(--dt2-amber-ink); }
.dt2-vs-wiz-note svg { flex: none; margin-top: 2px; }
.dt2-vs-wiz-help { display: flex; align-items: flex-start; gap: 6px; margin: 0; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.55; }
.dt2-vs-wiz-help svg { flex: none; margin-top: 2px; color: var(--dt2-faint); }
.dt2-vs-wiz-guide { display: flex; align-items: flex-start; gap: 9px; padding: 10px 11px; border-radius: 12px; background: color-mix(in srgb, var(--dt2-accent) 6%, var(--dt2-raised)); }
.dt2-vs-wiz-guide > svg { flex: none; margin-top: 2px; color: var(--dt2-accent-ink); }
.dt2-vs-wiz-guide p { margin: 0 0 5px; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.6; }
.dt2-vs-wiz-summary { display: flex; flex-direction: column; gap: 5px; margin: 0; padding: 10px 11px; border-radius: 12px; background: var(--dt2-hover); }
.dt2-vs-wiz-summary > div { display: flex; align-items: baseline; gap: 9px; min-width: 0; }
.dt2-vs-wiz-summary dt { flex: none; width: 84px; color: var(--dt2-muted); font-size: 11px; }
.dt2-vs-wiz-summary dd { margin: 0; min-width: 0; color: var(--dt2-text); font-size: 11.5px; line-height: 1.5; overflow-wrap: anywhere; }
.dt2-vs-wiz-check { display: flex; align-items: center; gap: 7px; color: var(--dt2-text); font-size: 12px; cursor: pointer; }
.dt2-vs-wiz-check input { width: 15px; height: 15px; accent-color: var(--dt2-fill); }
.dt2-vs-wiz-actions { display: flex; align-items: center; gap: 7px; margin-top: 1px; }
.dt2-vs-wiz-actions .dt2-btn { min-height: 34px; padding: 0 12px; gap: 5px; border-radius: 10px; font-size: 12.5px; }
.dt2-vs-wiz-success { display: flex; align-items: flex-start; gap: 10px; padding: 12px; border-radius: 14px; background: color-mix(in srgb, var(--dt2-green) 8%, var(--dt2-raised)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-green) 22%, transparent); }
.dt2-vs-wiz-success-icon { flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: var(--dt2-green); color: var(--dt2-raised); }
.dt2-vs-wiz-success strong { display: block; font-size: 13.5px; font-weight: 600; line-height: 1.45; }
.dt2-vs-wiz-success p { margin: 3px 0 0; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.55; }
.dt2-vs-wiz-success-voice { display: flex; flex-direction: column; gap: 2px; }
.dt2-vs-wiz-success-voice b { color: var(--dt2-text); font-size: 12.5px; font-weight: 600; }
.dt2-vs-wiz-success-voice code { color: var(--dt2-muted); font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 10.5px; overflow-wrap: anywhere; }
.dt2-vs-gw-refresh { flex: none; min-height: 30px; padding: 0 9px; gap: 5px; border-radius: 9px; font-size: 12px; }
.dt2-vs-gw { display: flex; align-items: center; gap: 10px; padding: 10px 11px; border-radius: 14px; background: var(--dt2-hover); }
.dt2-vs-gw[data-online="1"] { background: color-mix(in srgb, var(--dt2-green) 7%, var(--dt2-board)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-green) 22%, transparent); }
.dt2-vs-gw[data-online="0"] { background: var(--dt2-amber-tint); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dt2-amber) 24%, transparent); }
.dt2-vs-gw-dot { flex: none; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--dt2-press); color: var(--dt2-muted); }
.dt2-vs-gw[data-online="1"] .dt2-vs-gw-dot { background: var(--dt2-green); color: var(--dt2-raised); }
.dt2-vs-gw[data-online="0"] .dt2-vs-gw-dot { background: var(--dt2-amber); color: var(--dt2-raised); }
.dt2-vs-gw[data-online="checking"] .dt2-vs-gw-dot::after { content: ''; width: 11px; height: 11px; border: 2px solid var(--dt2-faint); border-top-color: transparent; border-radius: 50%; animation: dt2-vs-spin 0.9s linear infinite; }
.dt2-vs-gw-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.dt2-vs-gw-main strong { font-size: 12.5px; font-weight: 600; line-height: 1.45; }
.dt2-vs-gw-main small { color: var(--dt2-muted); font-size: 11.5px; line-height: 1.45; overflow-wrap: anywhere; }
.dt2-vs-gw-start { flex: none; min-height: 32px; padding: 0 11px; border-radius: 10px; font-size: 12px; }
.dt2-vs-manage .dt2-vs-notice, .dt2-vs-manage .dt2-vs-problem { margin-top: 0; }
.dt2-vs-manage-empty { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--dt2-hover); color: var(--dt2-muted); font-size: 12px; line-height: 1.5; }
.dt2-vs-cloud-voices { display: flex; flex-direction: column; gap: 9px; }
.dt2-vs-cvoice { display: flex; flex-direction: column; gap: 9px; padding: 12px; border-radius: 16px; background: var(--dt2-board); box-shadow: inset 0 0 0 0.5px var(--dt2-line); }
.dt2-vs-cvoice[data-current="1"] { background: color-mix(in srgb, var(--dt2-accent) 7%, var(--dt2-raised)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--dt2-accent) 46%, transparent); }
.dt2-vs-avatar[data-cloud="1"] { color: var(--dt2-amber-ink); }
.dt2-vs-cloud-meta { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 8px 10px; border-radius: 11px; background: color-mix(in srgb, var(--dt2-accent) 5%, transparent); }
.dt2-vs-cloud-meta > div { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.dt2-vs-cloud-meta dt { flex: none; color: var(--dt2-muted); font-size: 11px; line-height: 1.5; }
.dt2-vs-cloud-meta dd { margin: 0; min-width: 0; color: var(--dt2-text); font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }
.dt2-vs-cloud-row-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.dt2-vs-cloud-row-actions .dt2-btn { min-height: 30px; padding: 0 10px; gap: 5px; border-radius: 9px; font-size: 12px; }
.dt2-vs-cloud-row-actions .dt2-vs-ext { min-height: 30px; padding: 0 10px; border-radius: 9px; font-size: 12px; }
.dt2-vs-cloud-row-actions .dt2-vs-ext-quiet svg { color: var(--dt2-faint); }
.dt2-vs-manage-foot { display: flex; align-items: flex-start; gap: 6px; margin: 0; padding: 0 2px; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.55; }
.dt2-vs-manage-foot svg { flex: none; margin-top: 2px; color: var(--dt2-faint); }
.dt2-vs-cloud-hero { position: relative; isolation: isolate; overflow: hidden; padding: 20px 20px 18px; border-radius: 22px; background: linear-gradient(130deg, #15356f 0%, #2b5fc0 55%, #3a86d8 100%); color: #fff; box-shadow: 0 18px 36px -22px rgba(20, 54, 118, 0.7); }
.dt2-vs-cloud-hero::before, .dt2-vs-cloud-hero::after { content: ''; position: absolute; z-index: -1; border-radius: 50%; pointer-events: none; }
.dt2-vs-cloud-hero::before { width: 240px; height: 240px; right: -70px; top: -120px; background: radial-gradient(circle, rgba(255, 208, 126, 0.35), transparent 68%); }
.dt2-vs-cloud-hero::after { width: 180px; height: 180px; right: 70px; bottom: -130px; background: radial-gradient(circle, rgba(255, 255, 255, 0.2), transparent 70%); }
.dt2-vs-cloud-badge { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 99px; background: rgba(255, 255, 255, 0.16); color: #fff; font-size: 11px; font-weight: 600; line-height: 1.65; }
.dt2-vs-cloud-hero h3 { margin: 9px 0 0; color: #fff; font-size: 20px; font-weight: 650; line-height: 1.35; letter-spacing: -0.005em; }
.dt2-vs-cloud-hero p { margin: 6px 0 0; max-width: 62ch; color: rgba(255, 255, 255, 0.87); font-size: 12.5px; line-height: 1.65; text-wrap: pretty; }
.dt2-vs-callout { display: flex; align-items: flex-start; gap: 8px; margin: 0; padding: 10px 12px; border-radius: 13px; background: var(--dt2-amber-tint); color: var(--dt2-amber-ink); font-size: 12px; line-height: 1.6; }
.dt2-vs-callout svg { flex: none; margin-top: 2px; }
.dt2-vs-cloud-steps { display: flex; flex-direction: column; gap: 9px; margin: 0; padding: 0; list-style: none; }
.dt2-vs-cloud-step { display: flex; align-items: flex-start; gap: 12px; padding: 13px 14px; border-radius: 18px; background: var(--dt2-raised); box-shadow: 0 0 0 0.5px var(--dt2-line), 0 2px 8px rgba(31, 53, 110, 0.045); }
.dt2-vs-cloud-no { flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 12px; background: var(--dt2-tint-2); color: var(--dt2-accent-ink); font-size: 12.5px; font-weight: 700; line-height: 1; letter-spacing: 0.02em; font-variant-numeric: tabular-nums; }
.dt2-vs-cloud-step[data-kind="pay"] .dt2-vs-cloud-no { background: var(--dt2-amber-tint); color: var(--dt2-amber-ink); }
.dt2-vs-cloud-step-main { flex: 1; min-width: 0; }
.dt2-vs-cloud-step-main h4 { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.4; }
.dt2-vs-cloud-step-main p { margin: 3px 0 0; color: var(--dt2-muted); font-size: 12px; line-height: 1.6; }
.dt2-vs-cloud-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 9px; }
.dt2-vs-ext { display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 34px; padding: 0 13px; border-radius: 10px; font-size: 12.5px; font-weight: 550; line-height: 1.2; text-decoration: none; white-space: nowrap; transition: background-color 160ms, color 160ms, box-shadow 180ms, transform 160ms var(--dt2-out); }
.dt2-vs-ext:hover { text-decoration: none; }
.dt2-vs-ext:active { transform: scale(0.975); }
.dt2-vs-ext-main { background: var(--dt2-fill); color: var(--dt2-on-fill); font-weight: 600; box-shadow: 0 7px 16px -10px color-mix(in srgb, var(--dt2-fill) 78%, transparent); }
.dt2-vs-ext-main:hover { background: var(--dt2-fill-hover); color: var(--dt2-on-fill); }
.dt2-vs-cloud-step[data-kind="pay"] .dt2-vs-ext-main { background: var(--dt2-amber-ink); color: var(--dt2-raised); }
.dt2-vs-cloud-step[data-kind="pay"] .dt2-vs-ext-main:hover { background: var(--dt2-amber-ink); color: var(--dt2-raised); filter: brightness(1.07); }
.dt2-vs-ext-quiet { background: var(--dt2-hover); color: var(--dt2-text); }
.dt2-vs-ext-quiet:hover { background: var(--dt2-press); color: var(--dt2-text); }
.dt2-vs-ext-quiet svg { color: var(--dt2-faint); }
.dt2-vs-plainlink { display: inline-flex; align-items: center; gap: 5px; color: var(--dt2-accent-ink); font-size: 12px; font-weight: 500; text-decoration: none; }
.dt2-vs-plainlink:hover { text-decoration: underline; text-underline-offset: 3px; }
.dt2-vs-cloud-notes { display: flex; flex-direction: column; gap: 6px; padding: 11px 13px; border-radius: 15px; background: var(--dt2-raised); box-shadow: 0 0 0 0.5px var(--dt2-line); }
.dt2-vs-cloud-notes p { display: flex; align-items: flex-start; gap: 7px; margin: 0; color: var(--dt2-muted); font-size: 11.5px; line-height: 1.6; }
.dt2-vs-cloud-notes svg { flex: none; margin-top: 2px; color: var(--dt2-faint); }
.dt2-vs-cloud-notes .dt2-vs-cloud-local { flex-wrap: wrap; align-items: center; gap: 5px 7px; padding-top: 7px; border-top: 1px solid var(--dt2-line-soft); color: var(--dt2-text); }
.dt2-vs-cloud-notes .dt2-vs-cloud-local svg { color: var(--dt2-accent); }
.dt2-vs-cloud-local .dt2-btn-link { margin-left: 1px; font-size: 12px; }
.dt2-vs-cloud-links { display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 0 3px 2px; }

@media (max-width: 760px) {
  .dt2-vs-backdrop { align-items: stretch; padding: 0; }
  .dt2-vs { width: 100%; height: 100%; max-height: none; border-radius: 0; }
  .dt2-vs-head { padding: 17px 18px 0; }
  .dt2-vs-close { right: 14px; top: 15px; }
  .dt2-vs-brand-text h2 { font-size: 20px; }
  .dt2-vs-brand-text p { font-size: 12px; }
  .dt2-vs-body { padding: 13px 16px 18px; }
  .dt2-vs-foot { padding: 10px 16px; }
  .dt2-vs-foot > span { font-size: 11px; }
  .dt2-vs-grid { grid-template-columns: minmax(0, 1fr); }
  .dt2-vs-engine { flex-wrap: wrap; }
  .dt2-vs-refresh { margin-left: 35px; }
  .dt2-vs-engine-actions { flex-direction: row; flex-wrap: wrap; margin-left: 35px; align-items: center; }
  .dt2-vs-off { flex-wrap: wrap; }
  .dt2-vs-stages { gap: 2px; }
  .dt2-vs-cloud-step { padding: 12px; }
  .dt2-vs-manage-head { flex-wrap: wrap; }
  .dt2-vs-gw { flex-wrap: wrap; }
  .dt2-vs-gw-start { margin-left: 34px; }
}
@media (max-width: 460px) {
  .dt2-vs-fields { grid-template-columns: minmax(0, 1fr); }
  .dt2-vs-stages { grid-template-columns: repeat(3, minmax(0, 1fr)); row-gap: 8px; }
  .dt2-vs-foot > span { display: none; }
  .dt2-vs-foot { justify-content: flex-end; }
  .dt2-vs-cloud-step { gap: 9px; }
  .dt2-vs-cloud-step-main h4 { font-size: 13.5px; }
}
@media (prefers-reduced-motion: reduce) {
  .dt2-vs-backdrop, .dt2-vs { animation: none; }
  .dt2-vs-bar i { transition: none; }
  .dt2-vs-engine-dot::after, .dt2-vs-spinner { animation-duration: 1ms; }
}
`
