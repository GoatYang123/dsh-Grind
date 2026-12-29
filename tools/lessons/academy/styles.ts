// 两行窄屏导航把学科和课次分开。原题和三维实体共用课堂画板，不挤进并排的小格子。
export const academyStyles=`
.dt2-academy .dt2-samples-bar select { width:clamp(172px,19vw,274px); }
.dt2-academy .dt2-samples-bar .dt2-path-tabs { gap:2px; }
.dt2-academy .dt2-path-tabs a { padding-inline:12px; }
.dt2-academy .dt2-samples-bar strong { min-width:0; }
.dt2-academy .dt2-path-index h3 { letter-spacing:.012em; }
.dt2-academy .dt2-path-index a { font-weight:480; }
.dt2-academy .dt2-path-index a[aria-current] { font-weight:640; }
.dt2-academy .dt2-circuit-practice { min-width:0;min-height:0; }
.dt2-academy .dt2-grill-dots { gap:2px; }
.dt2-academy .dt2-lesson-quiz { color:var(--dt2-accent-ink); text-decoration:none; white-space:nowrap; padding:9px 7px; font-weight:580; }
.dt2-academy .dt2-lesson-quiz:hover { text-decoration:underline; text-underline-offset:4px; }
@media(max-width:640px){
 .dt2-academy .dt2-samples-bottom:has(.dt2-lesson-quiz) { flex-wrap:wrap; justify-content:flex-end; }
 .dt2-academy .dt2-samples-bottom:has(.dt2-lesson-quiz) p { flex-basis:calc(100% - 48px); }
 .dt2-academy .dt2-lesson-quiz { margin-inline-end:auto; }
}
.dt2-academy .dt2-samples-bar select:focus-visible { outline:2px solid var(--dt2-accent-ink); outline-offset:1px; }
.dt2-academy .dt2-lab-givens:empty, .dt2-academy .dt2-lab-compare:empty {display:none;}
.dt2-academy .dt2-circuit-practice .dt2-lab { margin:0; }
.dt2-academy .dt2-circuit-practice .dt2-lab header { padding-bottom:4px; }
.dt2-academy .dt2-wb-sheet:has(.dt2-lab) { padding-top:clamp(12px,3.6vh,46px); }
.dt2-academy .dt2-wb-group-lesson:has(.dt2-lab[data-model=firstangle],.dt2-lab[data-model=sectioncut],.dt2-lab[data-model=explodedfit]) {
  width:100%;max-width:clamp(760px,92vh,940px);
}
.dt2-academy :is([data-model=firstangle],[data-model=sectioncut],[data-model=explodedfit]) {max-width:none;}
.dt2-academy .dt2-wb-group-lesson:has(.dt2-dc[data-dc-mode=try]) :is(.dt2-wb-group-head,.dt2-wb-item:has(> .dt2-wb-note)) {display:none;}
@media(min-width:1050px) {
 .dt2-academy .dt2-samples-bar strong {min-width:calc(clamp(216px,19vw,264px) - 37px);}
 .dt2-academy .dt2-circuit-practice { grid-area:2 / 2 / 4 / 3; }
}
@media(min-width:841px) and (max-width:1150px) {
 .dt2-academy .dt2-path-tabs a {padding-inline:8px;}
 .dt2-academy .dt2-samples-bar strong {min-width:0;}
 .dt2-academy .dt2-samples-bar .dt2-path-tabs {margin-left:0;}
}
@media(max-width:840px) {
 .dt2-academy .dt2-samples-bar {display:flex; flex-wrap:wrap; column-gap:6px;row-gap:1px;padding:4px 12px 0;}
 .dt2-academy .dt2-samples-bar strong {display:flex;min-width:30px;margin:0;}
 .dt2-academy .dt2-samples-bar select {flex:1;max-width:none;padding:2px;font-size:15px;}
 .dt2-academy .dt2-samples-bar .dt2-path-tabs {order:2;flex-basis:100%;margin:0;justify-content:space-between;}
 .dt2-academy .dt2-path-tabs a {padding:0 6px;justify-content:center;font-size:14px;min-height:38px;flex:1 0 auto;}
 .dt2-academy .dt2-path-tabs a[aria-current]::after {bottom:0;left:8px;right:8px;}
 .dt2-academy .dt2-samples-bar .dt2-btn {min-width:36px;min-height:38px}
 .dt2-academy .dt2-wb-sheet:has(.dt2-lab) { padding-top:13px; }
}
@media(max-width:368px) {
 .dt2-academy .dt2-samples-bar {padding-inline:6px;column-gap:2px;}
 .dt2-academy .dt2-samples-bar .dt2-path-tabs a {padding:0 3px;font-size:13px;}
}
`
