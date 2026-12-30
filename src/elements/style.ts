/**
 * 役割: <kirigao-editor> の CSS（文字列）。外から変えられる物は先頭の --kirigao-…。面の色の差と余白だけで区切る（枠線・区切り線は使わない）。
 * 並びは、外から :host の display・height を書き替えられても崩れないように、中の .frame に持たせる。
 *   高さの指定が無いときは、.stage::before の高さ（狭い 228px・広い 584px）から、全体が 640px・600px になる。低すぎる指定は :host の min-height で止める
 * 幅は container query で見る（720px 以上は左に舞台・右に操作面）。動きは transform / opacity / scale だけ。
 */
import { CAMERA, POP, SLIDE, SNAP } from './motion.ts';

const LIGHT = '--l-bg:#E7E5E0;--l-panel:#FAF9F6;--l-tile:#EBE9E4;--l-ink:#2B2825;color-scheme:light;';
const DARK = '--l-bg:#141312;--l-panel:#211F1D;--l-tile:#35322E;--l-ink:#EFEBE4;color-scheme:dark;';

export const EDITOR_CSS = `
:host{${LIGHT}
  --bg:var(--kirigao-bg,var(--l-bg));--panel:var(--kirigao-panel,var(--l-panel));--tile:var(--kirigao-tile,var(--l-tile));--ink:var(--kirigao-ink,var(--l-ink));
  --accent:var(--kirigao-accent,var(--ink));--radius:var(--kirigao-radius,28px);--on:var(--panel);
  --ink2:color-mix(in srgb,var(--ink) 68%,var(--panel));
  --pop:cubic-bezier(.2,1.5,.4,1);--slide:cubic-bezier(.2,1.1,.4,1);--camera:cubic-bezier(.2,1,.4,1);--snap:cubic-bezier(.2,1.3,.4,1);
  display:block;min-width:0;min-height:400px;border-radius:var(--radius);overflow:hidden;background:var(--bg);color:var(--ink);
  font:500 16px/1.25 var(--kirigao-font,-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP","Segoe UI",sans-serif);text-align:start;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
:host(:disabled){opacity:.5}
.news{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
:host([theme=dark]){${DARK}}
@media (prefers-color-scheme:dark){:host(:not([theme=light])){${DARK}}}
:host([hidden]){display:none}
@supports (color:oklch(from red l c h)){:host{--on:oklch(from var(--accent) clamp(.2,(.66 - l)*1000,.975) .006 80)}}
@supports (transition-timing-function:linear(0,1)){:host{--pop:${POP.curve};--slide:${SLIDE.curve};--camera:${CAMERA.curve};--snap:${SNAP.curve}}}
*{box-sizing:border-box}
button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}
[hidden]{display:none!important}
.ic{display:block;width:24px;height:24px;flex:none}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}

.frame{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);width:100%;height:100%;min-height:inherit;max-height:inherit;container-type:inline-size;contain-intrinsic-inline-size:375px}
.root{--p:16px;min-height:0;display:grid;grid-template:minmax(0,37fr) minmax(0,63fr)/minmax(0,1fr);gap:8px;padding:8px}
.stage,.panel{position:relative;overflow:hidden;border-radius:max(0px,calc(var(--radius) - 8px));min-width:0;min-height:0}
.panel{background:var(--panel);display:flex;flex-direction:column;padding-top:8px}
.stage::before{content:"";display:block;height:228px}
@container (min-width:720px){.stage::before{height:584px}.root{grid-template:minmax(0,1fr)/minmax(0,41fr) minmax(0,59fr)}.panel{padding-top:12px}}

.camera{position:absolute;left:0;top:0;transform-origin:0 0;transition:transform ${CAMERA.ms}ms var(--camera);cursor:pointer}
.camera.still{transition:none}
.jelly{width:100%;height:100%}
.jelly svg{display:block;width:100%;height:100%;pointer-events:none}
.tools{position:absolute;display:flex;gap:8px}
.tools.back{left:12px;top:12px;flex-direction:column}
.tools.luck{right:12px;bottom:12px}
.tool{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--panel);color:var(--ink)}
.tool .ic{transition:opacity .16s}
.tool:disabled{cursor:default}
.tool:disabled .ic{opacity:.3}
.luck .tool{width:56px;height:56px}
.luck .ic{width:28px;height:28px}
.luck .tool.roll .ic{animation:roll .5s cubic-bezier(.3,.1,.2,1)}
@keyframes roll{to{transform:rotate(360deg)}}
@container (min-width:720px){.tools{left:16px;top:16px}.tools.back{left:16px;top:16px;flex-direction:row}.tools.luck{left:auto;top:auto;right:16px;bottom:16px}}

.press{transition:scale ${POP.ms}ms var(--pop)}
.press[data-press]{scale:.9;transition:scale 80ms ease-out}

.rail,.tabs,.colors,.scroll{scrollbar-width:none;overscroll-behavior:contain}
.rail::-webkit-scrollbar,.tabs::-webkit-scrollbar,.colors::-webkit-scrollbar,.scroll::-webkit-scrollbar{display:none}
.rail,.tabs{position:relative;display:flex;overflow-x:auto;overflow-y:hidden}
.tab{position:relative;flex:none;display:grid;place-items:center;color:var(--ink2)}
.pill{position:absolute;left:0;pointer-events:none;transition:transform ${SLIDE.ms}ms var(--slide),opacity .16s}
.pill.still{transition:none}
.rail{flex:none;padding:0 var(--p)}
.rail .tab{--n:6.45;width:calc((100cqw - 16px - var(--p))/var(--n));height:44px;border-radius:22px;outline-offset:-3px}
@container (max-width:339px){.root{--p:12px}.rail .tab{--n:5.45}}
@container (min-width:400px){.rail .tab{--n:7.45}}
@container (min-width:460px){.rail .tab{--n:8.45}}
@container (min-width:520px){.rail .tab{width:auto;flex:1 0 44px}}
.rail .ic{width:28px;height:28px}
.rail .pill{top:2px;height:40px;display:grid;place-items:center}
.rail .pill::before{content:"";width:min(100%,52px);height:40px;border-radius:20px;background:var(--accent)}
.tab[aria-selected=true]{color:var(--ink)}
.rail .tab[aria-selected=true]{color:var(--on)}

.row{flex:none;position:relative;height:44px;margin:8px var(--p) 0}
.row>*{position:absolute;inset:0;transition:opacity .16s,transform .16s,visibility 0s}
.row>.away{opacity:0;visibility:hidden;transition:opacity .12s,transform .16s,visibility 0s .12s}
.row>.bar{display:flex;align-items:center;gap:8px}
.row>.bar.away{transform:translateX(-12px)}
.row>.colors.away{transform:translateX(12px)}
.row>.colors.beside{right:50px}
.row>.end{left:auto;width:44px}
.tabs{flex:0 1 auto;min-width:0;height:40px;border-radius:20px;background:var(--tile);padding:0 3px}
.tabs .tab{height:40px;padding:0 13px;border-radius:17px;white-space:nowrap;font-weight:600;outline-offset:-4px}
.tabs .pill{top:3px;height:34px;border-radius:17px;background:var(--panel);box-shadow:0 1px 4px #0000002e}
@container (max-width:719px){.tabs .tab{padding:0 9px}}
.tabs.snug .tab{padding:0 6px;font-size:15.5px}
.tabs.tight .tab{padding:0 5px;letter-spacing:-.04em}
.tabs.split{align-items:center;border-radius:0;background:none;padding:0}
.tray{flex:none;display:flex;height:40px;border-radius:20px;background:var(--tile);padding:0 3px}
.rule{flex:none;width:2px;height:22px;border-radius:1px;margin:0 12px;background:color-mix(in srgb,var(--ink) 26%,var(--panel))}
@container (max-width:719px){.rule{margin:0 9px}}
.snug .rule,.tight .rule{margin:0 7px}
.gap{flex:1 1 0}
.round{width:44px;height:44px;border-radius:50%;background:var(--tile);display:grid;place-items:center}
.round>*{grid-area:1/1;transition:opacity .16s,transform ${SLIDE.ms}ms var(--slide)}
.round i{width:26px;height:26px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 14%,transparent)}
.round .ic{opacity:0;transform:rotate(-90deg)}
.round[aria-expanded=true] i{opacity:0;transform:scale(.5)}
.round[aria-expanded=true] .ic{opacity:1;transform:none}
.round:disabled{cursor:default}
.round:disabled i{opacity:.35}
.reset{flex:none;height:40px;padding:0 14px;border-radius:20px;background:var(--tile);display:grid;place-items:center;white-space:nowrap;font-weight:600;transition:opacity .16s,scale ${POP.ms}ms var(--pop)}
.reset:disabled{opacity:.4;cursor:default}
.reset .ic{display:none;width:22px;height:22px}
@container (max-width:719px){.reset{width:44px;height:44px;padding:0;border-radius:50%}.reset span{display:none}.reset .ic{display:block}}

.colors{display:flex;overflow-x:auto;overflow-y:hidden;margin:0 -4px;padding:0}
.dot{position:relative;flex:none;width:44px;height:44px;display:grid;place-items:center;color:#F7F3EA;border-radius:50%;cursor:pointer;outline-offset:-3px}
.dot.light{color:#2B2825}
.dot>span{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:var(--c);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 14%,transparent);transition:scale ${POP.ms}ms var(--pop)}
.dot .ic{width:22px;height:22px;opacity:0;scale:.4;transition:opacity .1s,scale ${POP.ms}ms var(--pop)}
.dot[aria-checked=true]>span,.dot.on>span{scale:1.22}
.dot[aria-checked=true] .ic,.dot.on .ic{opacity:1;scale:.82}
.free:not(.on)>span{background:conic-gradient(from 20deg,#C96A54,#CFA552,#8CA262,#5E9A94,#5C7FA8,#8C74A0,#C46F86,#C96A54)}
.free input{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;cursor:pointer}
.free:focus-within:has(:focus-visible){outline:3px solid var(--accent)}
.colors.off .dot{opacity:.35;cursor:default}
.colors.off input{cursor:default}

.body{position:relative;flex:1 1 0;min-height:0}
.page{position:absolute;inset:0}
.page.in{animation:in ${SLIDE.ms}ms var(--slide)}
@keyframes in{from{transform:translateX(var(--from,0))}}
.scroll{height:100%;overflow-y:auto;overflow-x:hidden;padding:12px var(--p) 16px}
.panel.bare .scroll{padding-top:16px}
.body::before{content:"";position:absolute;z-index:1;left:0;right:0;top:0;height:12px;pointer-events:none;background:linear-gradient(var(--panel),transparent)}
.grid{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
@container (min-width:460px){.grid{grid-template-columns:repeat(5,minmax(0,1fr))}}
@container (min-width:600px) and (max-width:719px){.grid{grid-template-columns:repeat(6,minmax(0,1fr))}}
@container (min-width:1040px){.grid{grid-template-columns:repeat(6,minmax(0,1fr))}}
.tile{position:relative;aspect-ratio:1;border-radius:16px;min-width:0}
.art{display:block;width:100%;height:100%;border-radius:16px;overflow:hidden;background:var(--paper,var(--tile));transition:scale ${SLIDE.ms}ms var(--slide)}
.art svg{display:block;width:100%;height:100%;pointer-events:none}
.tile[aria-checked=true]>.art{scale:.88}
@media (hover:hover){.tile:not([aria-checked=true]):hover>.art{scale:1.035}.tool:not(:disabled):hover,.round:not(:disabled):hover,.reset:not(:disabled):hover{color:var(--accent);scale:1.05}.rail .tab:not([aria-selected=true]):hover,.tabs .tab:hover{color:var(--ink)}.dot:not(:disabled):hover>span{scale:1.1}.dot[aria-checked=true]:hover>span,.dot.on:hover>span{scale:1.22}.colors.off .dot:hover>span{scale:1}}
.plate{position:absolute;left:0;top:0;border-radius:16px;background:var(--accent);pointer-events:none;transition:transform ${SLIDE.ms}ms var(--slide),opacity .12s}
.plate.still{transition:none}
.plate.off{opacity:0}
.thumb{position:absolute;z-index:2;top:0;right:8px;width:4px;border-radius:2px;background:var(--ink);opacity:0;transition:opacity .2s;touch-action:none}
.thumb::before{content:"";position:absolute;inset:0 -8px 0 -4px}
.thumb.on{opacity:.45}
.thumb:not(.on){pointer-events:none}

.rulers{direction:ltr;display:flex;flex-direction:column;gap:6px;max-width:560px;margin:0 auto;--g:36px}
@container (min-width:720px){.words{margin-bottom:4px}.rulers{gap:20px;--g:44px}}
.words{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;padding:0 4px;color:var(--ink2);line-height:18px}
.words :nth-child(2){color:var(--ink);font-weight:600}
.words :last-child{text-align:end}
.groove{margin-top:2px;height:var(--g);border-radius:22px;background:var(--tile);padding:0 calc(var(--g)/2);touch-action:pan-y;cursor:pointer}
.track{position:relative;height:100%}
.notch{position:absolute;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:var(--ink2);transition:transform .16s,opacity .16s}
.notch.mid{width:12px;height:12px;margin:-6px}
.knob{position:absolute;inset:0;transition:transform ${SNAP.ms}ms var(--snap)}
.knob::before{content:"";position:absolute;left:calc(4px - var(--g)/2);top:4px;width:calc(var(--g) - 8px);height:calc(var(--g) - 8px);border-radius:50%;background:var(--accent);transition:scale ${POP.ms}ms var(--pop)}
.held .knob::before{scale:1.14;transition:scale 80ms ease-out}
.moving .knob,.moving .notch{transition:none}
@media (hover:hover){.groove:hover .knob::before{scale:1.06}.groove.held .knob::before{scale:1.14}}

/* 強制カラー（ハイコントラスト）: 似顔絵と色の見本は本当の色のまま、選んだ印とつまみは利用者の強調色で見せる */
@media (forced-colors:active){
.stage,.art,.dot>span,.round i,input[type=color]{forced-color-adjust:none}
.pill,.tabs .pill,.rail .pill::before,.plate,.knob::before,.notch,.thumb,.rule{forced-color-adjust:none;background:Highlight}
.rail .pill{background:none}.notch,.rule{background:CanvasText}
.tab[aria-selected=true],.rail .tab[aria-selected=true]{forced-color-adjust:none;color:HighlightText}
.groove,.tool,.round,.reset,.tray,.tabs:not(.split){outline:1px solid CanvasText;outline-offset:-1px}
.dot[aria-checked=true]>span,.dot.on>span{outline:3px solid Highlight;outline-offset:2px}
}
@media (prefers-reduced-motion:reduce){*,*::before,.page.in{transition:none!important;animation:none!important}.press[data-press]{scale:1;opacity:.7}}
`;
