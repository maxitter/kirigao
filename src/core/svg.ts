/**
 * 役割: 組み立てた顔（FaceArt）を SVG の文字列にする（純粋な関数）。外から使う入口は index.ts の faceSvg。
 * 入出力: artSvg(art, { size?, view?, id?, grain?, background?, fluid?, title?, layers?, cull? }) → '<svg …>…</svg>'
 *   size … 一辺の px（横）。影の層の数も、この大きさで決まる（paper.ts の FINE_FROM）/ view … 写す範囲（viewBox）。縦の px は、view の縦横比から決まる
 *   id … clipPath の名前の接頭辞（1つの文書に複数並べるとき変える）/ fluid … width・height を書かない（置いた場所の大きさに合わせる）
 *   grain … 紙の質感の画像（href。継ぎ目なく並べられる正方形）。層の紙ごとに、その形へ貼る（grain.ts）。省くと貼らない / background … 背景の紙を敷くか / title … 読み上げの名前
 *   cull（既定 true）: 写す範囲に入らない図形と、使われない切り抜きを置かない（bounds.ts。絵は同じで、要素の数だけ減る）。false は確認用
 */
import { seenArt } from './bounds.ts';
import type { FaceArt, Group } from './draw.ts';
import type { Shape } from './geom.ts';
import { grainDefs, grainOn, grainPlan, grainSheet } from './grain.ts';
import { cutter, FINE_FROM, liftOf, shadowLayers, shadowShape, shift } from './paper.ts';

/** so = 影の濃さ（塗りと線に別々に付ける。paper.ts の決まり） */
const attrs = (s: Shape, so?: number) =>
  `fill="${s.f ?? 'none'}"${s.s ? ` stroke="${s.s}" stroke-width="${s.w ?? 1}" stroke-linecap="round" stroke-linejoin="round"` : ''}` +
  `${s.o !== undefined ? ` opacity="${s.o}"` : ''}${so !== undefined ? ` fill-opacity="${so}" stroke-opacity="${so}"` : ''}`;

const tf = (...parts: (string | undefined)[]) => {
  const v = parts.filter(Boolean).join(' ');
  return v ? ` transform="${v}"` : '';
};

function el(s: Shape, t?: string, so?: number): string {
  if (s.k === 'c') return `<circle cx="${s.x}" cy="${s.y}" r="${s.r}"${tf(t)} ${attrs(s, so)}/>`;
  if (s.k === 'e') return `<ellipse cx="${s.x}" cy="${s.y}" rx="${s.rx}" ry="${s.ry}"${tf(t, s.rot ? `rotate(${s.rot} ${s.x} ${s.y})` : undefined)} ${attrs(s, so)}/>`;
  return `<path d="${s.d}"${s.rule ? ' fill-rule="evenodd"' : ''}${tf(t)} ${attrs(s, so)}/>`;
}

/** 文字として成り立たない半分だけの符号（\uD800 など）は、XML でも URL でも例外になるので「�」にする */
const esc = (v: string) => String(v).replace(/\p{Surrogate}/gu, '\uFFFD').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** 層1つ。paper … 描いたあとに質感を貼る層 */
function groupSvg(g: Group, id: string, fine: boolean, paper?: Group): string {
  let body = '';
  if (g.each) {
    // 紙片ごとに: 影（その紙片だけ）→ 紙片
    // within（紙と影を描く範囲）が同じ紙が続く間は、切り抜き1つにまとめる
    let area: string | undefined;
    g.shapes.forEach((s, i) => {
      if (s.within !== area) {
        if (area) body += '</g>';
        area = s.within;
        if (area) body += `<clipPath id="${id}${g.key}${i}"><path d="${area}"${tf(g.t)}/></clipPath><g clip-path="url(#${id}${g.key}${i})">`;
      }
      for (const l of shadowLayers(liftOf(s, g.lift), fine)) body += el(shadowShape(s, l), shift(l.dx, l.dy, g.t), l.o);
      body += el(s, g.t);
    });
    if (area) body += '</g>';
  } else {
    // まとめて1枚: 影（影を落とす形を全部）→ 形
    const cast = g.shapes.filter((s) => liftOf(s, g.lift) > 0);
    if (cast.length) {
      for (const l of shadowLayers(g.lift ?? 0, fine)) for (const s of cast) body += el(shadowShape(s, l), shift(l.dx, l.dy, g.t), l.o);
    }
    body += `<g${tf(g.t)}>${g.shapes.map((s) => el(s)).join('')}</g>`;
  }
  if (paper === g) body += grainOn(g, id);
  if (g.mask) body = `<clipPath id="${id}${g.key}">${el(cutter(g.mask), g.t)}</clipPath><g clip-path="url(#${id}${g.key})">${body}</g>`;
  const within = (inner: string, clip: Group['clip']) => (clip ? `<g clip-path="url(#${id}${clip})">${inner}</g>` : inner);
  return within(body, g.clip) + (paper && paper !== g ? within(grainOn(paper, id), paper.clip) : '');
}

export interface ArtSvgOptions {
  size?: number;
  view?: string;
  id?: string;
  grain?: string;
  background?: boolean;
  fluid?: boolean;
  title?: string;
  /** 層ごとに <g data-layer="名前"> で包む（層を CSS で動かすとき） */
  layers?: boolean;
  cull?: boolean;
}

export function artSvg(art: FaceArt, { size = 100, view = '0 0 100 100', id = 'f', grain, background = true, fluid = false, title, layers = false, cull = true }: ArtSvgOptions = {}): string {
  const [vx, vy, vw, vh] = view.split(' ').map(Number);
  const seen = cull ? seenArt(art, view, size) : { groups: art.groups, face: true, torso: true, hair: true };
  const defs =
    (grain ? grainDefs(esc(grain), id) : '') +
    (seen.face ? `<clipPath id="${id}face"><path d="${art.head}" transform="${art.headT}"/></clipPath>` : '') +
    (seen.torso ? `<clipPath id="${id}torso"><path d="${art.torso}"/></clipPath>` : '') +
    (art.hatY === null || !seen.hair ? '' : `<clipPath id="${id}hair">${art.hatClip ? `<path d="${art.hatClip}"/>` : `<rect x="-40" y="${art.hatY}" width="180" height="160" transform="${art.headT}"/>`}</clipPath>`);
  const papers = grain ? grainPlan(seen.groups, layers) : [];
  const body = seen.groups
    .map((g, i) => {
      const layer = groupSvg(g, id, size >= FINE_FROM, papers[i]);
      return layers ? `<g data-layer="${g.key}">${layer}</g>` : layer;
    })
    .join('');
  const px = fluid ? '' : ` width="${size}" height="${Math.max(0.01, Math.round((size * vh * 100) / vw) / 100)}"`;
  const name = title ? ` role="img" aria-label="${esc(title)}"` : ' aria-hidden="true"';
  const sheet = background ? `<rect x="-50" y="-50" width="200" height="200" fill="${art.bg}"/>${grain ? grainSheet([Math.max(vx, -50), Math.max(vy, -50), Math.min(vx + vw, 150), Math.min(vy + vh, 150)], id) : ''}` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg"${px} viewBox="${view}"${name}><defs>${defs}</defs>${sheet}${body}</svg>`;
}
