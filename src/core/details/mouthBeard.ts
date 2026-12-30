/**
 * 役割: 口のまわりのひげ（口のまわり・無精ひげ（口のまわり））の形。口ひげのはしが口の横を細く下りて、あごひげにつながる。
 * 入出力: mouthBeard(paper, kind 9 か 10) → { jaw, out, flow, outFlow, neck }（10 は jaw だけ）
 */
import { jawY } from '../base.ts';
import { fill } from '../geom.ts';
import { twin, type Beard, type Dot } from './beardGeom.ts';
import type { Paper } from './beardPaper.ts';
import { stacheLight } from './stache.ts';
import { stubble, STUBBLE } from './stubble.ts';
import { BAND_HARD } from './beardTable.ts';

/** 口のまわりの無精ひげの、あごの面の高さの上限（あごの先から上のはしまで） */
const CHIN_STUBBLE = 5.6;
/** 口のまわりの無精ひげの鼻の下の面で、中のこい面のはしを外のうすい面のはしより内へ寄せる量（たての寄せ幅に対する倍率） */
const STUBBLE_FADE = 2.3;
/** 口のまわりの無精ひげの鼻の下の面と口の間に、口をよける穴のあき（HOLE_CLEAR）のほかに見せる肌 */
const STUBBLE_LIP = 0.3;

/** 無精ひげ（口のまわり）の土台: 鼻の下とあごの2つに分ける（輪にしない）。g = 土台をうすくする量。w = あごの土台のはば */
function patch(f: Paper, w: number, g: number): string {
  const { m, c, low, H, S, shape, stache, mouthAt, holeBoth } = f;
  /** 鼻の下の土台の下のふち: 口のふち＋あきまで */
  const lipLow = (x: number) => Math.min(m + 0.5, ...[-1, -0.67, -0.33, 0, 0.33, 0.67, 1].flatMap((d) => [mouthAt(x + d)[0], mouthAt(-x - d)[0]])) - STUBBLE_LIP - g * 0.4;
  // 上のふちは、まん中が少しだけ低いなだらかな線（2つの山にしない）。左右のはしは、口角の外で太く丸く終わる（口角の下へ垂らさない・細くとがらせない。八の字の口ひげをうすくはったように見える）
  // 中のこい面は、口角の手前で終わる（外のうすい面だけが口角の外へ出て、はしはだんだんうすくなる）
  const end = S - g * STUBBLE_FADE;
  /** はしの下の高さ: 口角のすぐ上まで（小さい口・への字の口のわきへ垂らさない。口のはしの半分でいちばん高い所に合わせる） */
  const side = Math.min(m - 0.8, ...[0.55, 0.7, 0.85, 1].map((u) => lipLow(H * u)));
  const base = stache[1][1] + 0.6 + g;
  // 口角の高い口では、うすくなりすぎないよう面ごと少し上げる
  const top = Math.min(base, Math.max(base - 0.8, side - 1.9));
  const foot = Math.max(top + 1.2, side);
  const drop = Math.min(1.3, (foot - top) * 0.35);
  const tall = foot - top - drop;
  const lipPart = twin([
    [0, top + 0.25], [S * 0.3, top], [end * 0.6, top + drop * 0.3],
    ...[[0.82, -0.12], [0.945, 0.16], [1, 0.52], [0.965, 0.8], [0.87, 0.98]].map(([x, y]): Dot => [end * x, top + drop + tall * y]),
    ...[0.7, 0.5, 0.25, 0].map((u): Dot => [end * u, Math.max(top + 0.8, end * u > H ? foot : Math.min(lipLow(end * u), foot + 9 * (1 - u)))]),
  ]);
  /** あごの土台の上のふち: 口のふち＋あきより下・あごのふちより上 */
  const under = (x: number, y = -Infinity) => Math.min(jawY(shape, x) - BAND_HARD * 0.6, Math.max(y, holeBoth(x) + 0.3 + g * 0.5));
  // 口の下で細く、あごの線へなだらかに広がる（四角い板に見えない）
  const x1 = w * 1.12 - g * 1.3;
  // 高さはあごの先から CHIN_STUBBLE まで（あごの長い輪郭で口の下までのばすと、すその広い高い山＝おにぎりを貼ったように見える）。上は平らめ・肩は丸い（だ円の 4 分の 1）
  const y0 = Math.max(Math.min(low + 0.3 + g * 0.5, under(0, c - BAND_HARD)), c - CHIN_STUBBLE + g * 0.5);
  const dome = [0.3, 0.55, 0.75, 0.9, 0.98].map((u): Dot => [x1 * u, under(x1 * u, y0 + (jawY(shape, x1) - y0) * (1 - Math.sqrt(1 - u * u)))]);
  return lipPart + twin([[0, y0], ...dome, [x1, jawY(shape, x1), 1], [x1, c + 6, 1], [0, c + 6, 1]]);
}

export function mouthBeard(f: Paper, kind: 9 | 10): Partial<Beard> {
  const { c, m, S, mid, edge, stache, hair, hole, lipLocks, sheets, tuft, flows, nape } = f;
  // 口のまわり: 口ひげのはしが口の横を細く下りて、あごひげにつながる。あごでいちばん太く、下へ毛先を出す
  const w = Math.min(Math.max(kind === 9 ? 5.8 : 7, S * (kind === 9 ? 0.74 : 0.84)), edge.at(edge.sAt(Math.min(mid + 1.6, c - 0.6)))[0]);
  const from = edge.sOf(w);
  const jw = edge.at(from)[1];
  /** 外のふち（まん中の上 → あごの線の手前） */
  const side: Dot[] = [
    ...stache,
    [S * 0.92, Math.min(m - 2.4, stache[2][1] + 2.2)],
    [S, mid + 0.2],
    [w + (S - w) * 0.62, Math.max(mid + 1.2, (mid + jw) / 2 + 0.4)],
  ];

  // 無精ひげ（口のまわり）: 土台は鼻の下とあごの2つに分ける（輪にしない）。毛は土台の上だけに置く（口の横・口と鼻の下の間に、毛を1本ずつ浮かせない）
  if (kind === 10) return { jaw: stubble(f, STUBBLE, 1.7, patch(f, w, 0), patch(f, w, 0.9), true) };

  const { flow, outFlow } = flows(
    [],
    [...lipLocks(stacheLight(S / 8)), [[[S * 0.96, mid - 0.4], [S * 0.84, (mid + c) / 2 + 0.6], [w * 0.24, c + 2.2]], 2.8]],
  );
  return { jaw: sheets([...side, [w, jw, 1]], from, hole()), out: [fill(twin([...side, [w, jw], ...tuft(w, jw, c + 3, 1)]) + hole(), hair)], flow, outFlow, neck: nape(3, w * 0.7) };
}
