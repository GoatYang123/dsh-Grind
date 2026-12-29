/** 主图的样子。颜色和别的图一样：蓝是讲的东西，橙是学习者自己的，红是错的，绿是对的。 */
export const SCENE_STYLES = `
.dt2-wb-figure .dt2-wb-scene-text, .dt2-wb-figure .dt2-wb-scene-note, .dt2-wb-figure .dt2-wb-scene-new, .dt2-wb-figure .dt2-wb-scene-aside { text-anchor: middle; font-family: var(--dsw-font-family, system-ui); font-size: 15px; font-weight: 600; }
.dt2-wb-figure .dt2-wb-scene-note { font-size: 12.5px; font-weight: 400; fill: var(--dt2-muted); }
.dt2-wb-figure .dt2-wb-scene-aside { font-size: 14px; paint-order: stroke; stroke: var(--dt2-raised); stroke-width: 6px; stroke-linejoin: round; }
.dt2-wb-scene { --p: var(--dt2-accent); } .dt2-wb-scene [data-tone="mine"] { --p: var(--mine); --ink: var(--dt2-amber-ink); } .dt2-wb-scene [data-tone="wrong"] { --p: var(--dt2-coral); --ink: var(--dt2-coral-ink); } .dt2-wb-scene [data-tone="right"] { --p: var(--dt2-green); --ink: var(--dt2-green); }
.dt2-wb-figure [data-tone] :is(.dt2-wb-scene-text, .dt2-wb-scene-aside) { fill: var(--ink); }
.dt2-wb-scene-card { fill: color-mix(in srgb, var(--p) 10%, var(--dt2-raised)); stroke: var(--p); stroke-width: 1.8; stroke-linejoin: round; } .dt2-wb-scene-shade { fill: var(--p); opacity: 0.13; }
[data-look="bright"] > g > .dt2-wb-scene-card { fill: color-mix(in srgb, var(--p) 24%, var(--dt2-raised)); stroke-width: 2.8; }
[data-look="ghost"] > g > .dt2-wb-scene-card { fill: var(--dt2-raised); stroke-dasharray: 5 6; } [data-look="ghost"] > g > .dt2-wb-scene-shade { opacity: 0; }
.dt2-wb-figure [data-look="ghost"] .dt2-wb-scene-text { fill: color-mix(in srgb, var(--p) 78%, var(--dt2-text)); }
.dt2-wb-scene-line path { fill: none; stroke: color-mix(in srgb, var(--p) 74%, var(--dt2-text)); stroke-width: 2.4; stroke-linecap: round; } .dt2-wb-scene-line path[data-thick] { stroke-width: 6; } .dt2-wb-scene-line[data-look="bright"] path { stroke: var(--p); stroke-width: 4; }
.dt2-wb-scene-tip { fill: color-mix(in srgb, var(--dt2-accent) 74%, var(--dt2-text)); }
/* 主图是这节课的主角，纸面带一点蓝，不是一张白卡片 */
.dt2-wb-figure.dt2-wb-scene .dt2-wb-paper { background: radial-gradient(130% 100% at 50% 0%, color-mix(in srgb, var(--dt2-accent) 15%, var(--dt2-raised)), color-mix(in srgb, var(--dt2-accent) 5%, var(--dt2-raised)) 72%); }
.dt2-wb-scene-thing image { transition: opacity 300ms, filter 300ms; } .dt2-wb-scene-thing[data-look="ghost"] image { opacity: 0.4; filter: grayscale(1); }
/* 前面几段写过的，缩成一行留在上面 */
.dt2-wb-earlier { display: flex; flex-direction: column; gap: 2px; padding-bottom: 10px; border-bottom: 1px dashed color-mix(in srgb, var(--dt2-accent) 34%, transparent); }
.dt2-wb-earlier > span { color: var(--dt2-muted); font-family: var(--dsw-font-family, system-ui); font-size: 12px; }
.dt2-wb-earlier > button { margin: 0 -8px; padding: 3px 8px; border: 0; border-radius: 8px; background: none; color: color-mix(in srgb, var(--dt2-text) 72%, var(--dt2-board)); font: inherit; font-size: 0.86em; line-height: 1.6; text-align: left; cursor: pointer; transition: background-color 160ms; }
.dt2-wb-earlier > button:hover { background: var(--dt2-tint); }
/* 主图旁边的板书：画通一步写一行，一行接一行往下长。左边一条线串起来，看得出是一步推一步 */
.dt2-wb-group[data-scene] .dt2-wb-note:not([data-style]) { padding: 2px 0 2px 22px; font-size: 1.12em; line-height: 1.75; }
.dt2-wb-group[data-scene] .dt2-wb-note:not([data-style])::before { content: ''; position: absolute; top: 0.72em; bottom: 0.5em; left: 5px; width: 3px; border-radius: 9px; background: linear-gradient(var(--dt2-accent), color-mix(in srgb, var(--dt2-accent) 18%, transparent)); }
.dt2-wb-group[data-scene] .dt2-wb-note:not([data-style])::after { content: ''; position: absolute; top: 0.62em; left: 0; width: 13px; height: 13px; border-radius: 50%; background: var(--dt2-accent); box-shadow: 0 0 0 4px var(--dt2-board); }
.dt2-wb-scene-dot circle { fill: var(--dt2-coral); stroke: var(--dt2-raised); stroke-width: 1.5; } .dt2-wb-scene-dot[data-look="bright"] text { fill: var(--dt2-coral-ink); }
.dt2-wb-scene-shape { fill: color-mix(in srgb, var(--p) 13%, var(--dt2-raised)); stroke: color-mix(in srgb, var(--p) 80%, var(--dt2-text)); stroke-width: 2.6; stroke-linejoin: round; } .dt2-wb-scene-shape[data-look="ghost"] { fill: none; stroke-dasharray: 5 7; } .dt2-wb-scene-shape[data-look="bright"] { fill: color-mix(in srgb, var(--p) 26%, var(--dt2-raised)); }
.dt2-wb-scene-block path { stroke: color-mix(in srgb, var(--p) 62%, var(--dt2-text)); stroke-linecap: round; } .dt2-wb-scene-body { fill: var(--p); stroke: color-mix(in srgb, var(--p) 46%, var(--dt2-text)); stroke-width: 2; } .dt2-wb-scene-shine { fill: #ffffff; opacity: 0.55; }
.dt2-wb-scene-palm { fill: var(--dt2-raised); stroke: color-mix(in srgb, var(--p) 62%, var(--dt2-text)); stroke-width: 1.8; }
.dt2-wb-scene-block[data-look="bright"] .dt2-wb-scene-body { stroke-width: 4; }
.dt2-wb-scene-open { fill: var(--mine); fill-opacity: 0; stroke: none; cursor: pointer; } .dt2-wb-scene-open:is(:hover, :focus-visible) { fill-opacity: 0.32; outline: none; }
.dt2-wb-scene-word rect { fill: var(--dt2-fill); } .dt2-wb-figure .dt2-wb-scene-word text { fill: var(--dt2-on-fill); } .dt2-wb-figure .dt2-wb-scene-word .dt2-wb-scene-note { opacity: 0.92; } .dt2-wb-scene-leader { fill: none; stroke: var(--dt2-fill); stroke-width: 2.4; stroke-linecap: round; }
.dt2-wb-lost { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 10px 4px 2px; color: var(--dt2-coral-ink); font-size: 13px; } .dt2-wb-lost > .dt2-chip { min-height: 32px; padding: 0 12px; border-radius: 99px; }
.dt2-wb-wonder { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 10px 4px 2px; color: var(--dt2-muted); font-size: 13px; } .dt2-wb-wonder > .dt2-chip { min-height: 32px; padding: 0 12px; border-radius: 99px; background: var(--dt2-amber-tint); color: var(--dt2-amber-ink); font-size: 13px; } .dt2-wb-wonder > .dt2-chip:hover { background: color-mix(in srgb, var(--dt2-amber) 24%, transparent); color: var(--dt2-amber-ink); }
`
