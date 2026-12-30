/**
 * 役割: 紙の質感を、紙1枚ごとに、その形へ切り抜いて貼る（純粋な関数）。画面にではなく紙に貼るので、紙が動けば質感も一緒に動く。
 *   軽くする決まり: 1つの層（同じ紙から切った形の集まり）に、切り抜き1つ。形ごとに貼ると、描く時間が何倍にもなる
 * 入出力:
 *   grainDefs(href, id) → 質感の画像の定義（<defs> に1回だけ置く）
 *   grainPlan(groups, apart?) → 層ごとに「描いたあとに、どの層の質感を貼るか」
 *   grainOn(group, id) → その層の形へ貼る SVG。その層と同じ切り抜き（clip・mask）の中に置く
 *   grainSheet(box, id) → 四角 [左, 上, 右, 下] いっぱいに貼る SVG（背景の紙）
 *   GRAIN_TILE … 画像1枚ぶんの大きさ（枠 100 に対して）。画像は、継ぎ目なく並べられる正方形
 */
import type { Group } from './draw.ts';
import { pathPoints, reversed, type Shape } from './geom.ts';
import type { LayerKey } from './layers.ts';
import { memo } from './memo.ts';

export const GRAIN_TILE = 45;

/** 質感を貼る層。目・口・めがね などの小さな紙片と、肌に付ける印には貼らない */
const PAPERS = /^(hair|hat|wear|neck|torso|ears|head|beard)/;
/** 層ごとの、紙の向き（0〜3 = 90° ずつ）。となり合う紙で変える。書いていない層は 2 */
const TURN: Partial<Record<LayerKey, number>> = { torso: 3, wearOn: 3, neck: 1, head: 0, ears: 1 };

type Box = readonly [number, number, number, number];
const n = (v: number) => String(Math.round(v * 100) / 100);

/** 1つの輪（M から始まるパス）を、時計回りにそろえる。逆回りの輪が重なると、まとめたときに穴があく */
function turned(d: string): string {
  const ring = pathPoints(d, 2)[0] ?? [];
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [[x, y], [p, q]] = [ring[i], ring[(i + 1) % ring.length]];
    area += x * q - p * y;
  }
  if (area >= 0) return d;
  if (/^[MLCQHVZ\d\s.,-]*$/.test(d)) return reversed(d);
  return `M${(pathPoints(d, 8)[0] ?? []).reverse().map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
}

/** 形の輪郭のパスと、囲む箱 */
interface Outline { d: string; box: Box }
const around = (boxes: readonly Box[]): Box => [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];
const ofPath = memo((d: string): Outline => {
  const box = around(pathPoints(d, 4).flat().map(([x, y]) => [x, y, x, y] as const));
  return { d: (d.match(/M[^M]*/g) ?? []).map((ring) => turned(ring.trim())).join(''), box };
}, 2000);
function outline(s: Shape): Outline {
  if (s.k === 'p') return ofPath(s.d);
  const [rx, ry, rot] = s.k === 'c' ? [s.r, s.r, 0] : [s.rx, s.ry, s.rot ?? 0];
  const [dx, dy] = [rx * Math.cos((rot * Math.PI) / 180), rx * Math.sin((rot * Math.PI) / 180)];
  const [a, b] = [`${n(s.x - dx)} ${n(s.y - dy)}`, `${n(s.x + dx)} ${n(s.y + dy)}`];
  const r = Math.max(rx, ry);
  return { d: `M${a}A${rx} ${ry} ${rot} 0 1 ${b}A${rx} ${ry} ${rot} 0 1 ${a}Z`, box: [s.x - r, s.y - r, s.x + r, s.y + r] };
}

/** 箱が隠れるだけ、画像を並べる */
function tiles([x0, y0, x1, y1]: Box, turn: number, id: string): string {
  // 紙の向きだけ逆に回した箱で、並べる数を決める
  const [a, b, c, e] = [[x0, y0, x1, y1], [y0, -x1, y1, -x0], [-x1, -y1, -x0, -y0], [-y1, x0, -y0, x1]][turn];
  const at = (v: number) => Math.floor(v / GRAIN_TILE);
  let body = '';
  for (let i = at(a); i <= at(c); i++) for (let j = at(b); j <= at(e); j++) body += `<use href="#${id}grain" x="${i * GRAIN_TILE}" y="${j * GRAIN_TILE}"/>`;
  return turn ? `<g transform="rotate(${turn * 90})">${body}</g>` : body;
}

/** 上の層が、下の層（土台）の形の内側だけに描く組。質感は、両方をまとめて、上の層のあとに土台の形で1回だけ貼る */
const ON: Partial<Record<LayerKey, LayerKey>> = { wearOn: 'torso', hairBehindFlow: 'hairBehind', hairFrontFlow: 'hairFront', beardOutFlow: 'beardOut', beardFlow: 'beard', beardLipFlow: 'beardLip' };
/** すけた図形（影・印）と、線だけの図形には貼らない。範囲の決まった毛束（within）は、同じ範囲をおおう下の紙に貼る分で足りる */
const papers = (g: Group) => g.shapes.filter((s) => s.f && s.f !== 'none' && (s.o ?? 1) === 1 && !s.within);

/** groups[i] を描いたあとに質感を貼る層（無ければ undefined）。apart: 層を1枚ずつ動かす描き方。まとめずに、それぞれの紙へ貼る */
export function grainPlan(groups: readonly Group[], apart = false): (Group | undefined)[] {
  return groups.map((g, i) => {
    if (apart) return PAPERS.test(g.key) ? g : undefined;
    const [under, over] = [groups[i - 1], groups[i + 1]];
    if (!PAPERS.test(g.key) || (over && ON[over.key] === g.key)) return undefined;
    // 同じ形の紙が、すぐ上に重なるときは見えない
    if (g.key === 'hairFill' && over?.key === 'hairFront' && papers(g).every((s) => s.k === 'p' && over.shapes.some((o) => o.k === 'p' && o.d === s.d))) return undefined;
    return under && ON[g.key] === under.key ? under : g;
  });
}

export const grainDefs = (href: string, id: string) => `<image id="${id}grain" href="${href}" width="${GRAIN_TILE}" height="${GRAIN_TILE}"/>`;

export function grainOn(g: Group, id: string): string {
  const cut = papers(g).map(outline);
  if (!cut.length) return '';
  const name = `${id}${g.key}-g`;
  return `<clipPath id="${name}"><path d="${cut.map((c) => c.d).join('')}"/></clipPath><g${g.t ? ` transform="${g.t}"` : ''}><g clip-path="url(#${name})">${tiles(around(cut.map((c) => c.box)), TURN[g.key] ?? 2, id)}</g></g>`;
}

export const grainSheet = (box: Box, id: string) => tiles(box, 0, id);
