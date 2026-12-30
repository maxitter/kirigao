/**
 * 役割: 型紙の約束 2 の決まり。頭の上の玉（おだんご）の置き場所を、髪の上のふちの線（topLine.ts）から決める（純粋な関数）。前髪の番号は知らない。
 * 入出力: Ball … 玉1つの、いつもの場所と大きさ（髪の座標。y が小さいほど上）。way = 'up' 頭のてっぺんの玉（上へよける）/ 'out' 頭の横上の玉（外へよける）
 *   seatsOf(balls, line) → 玉ごとの Seat [右へ, 上へ, 大きさ]（いつもの場所からのずれ。大きさは、玉の上のはしを止めたまま掛ける）
 *   rangeOf(ball) → 玉のある範囲 [左, 右]（いつもの場所での x。topStand.ts が、前髪の立つ毛をよける範囲に使う）
 *   SMALL_BALL … 標準の玉（きっちり結んだ小さな玉）/ ROOF … 玉の上のはしの限り（髪の座標）/ HIDDEN_OK … かくれてよい割合の上の限り（点検が使う）
 * 決まり:
 *   てっぺんの玉: ① ふちの傾きの分だけ、低い側へ寄せる ② ふつうの前髪の時と同じ割合だけ、下が髪にかくれる高さまで上げる・となりに立つ毛先より CLEAR 高く出す
 *     ③ 玉の下に、囲まれた小さなすきまを残さない ④ 上は ROOF まで。それでも深くかくれる前髪では、低い側へ横によけるか小さくする（動きの小さい方）
 *   横上の玉: かくれる割合が HIDDEN_OK をこえる側だけ、外へよける。左右とも同じくらいよける前髪では、同じだけよける（つりあい）
 */
import { CROWN, heightAt, hiddenShare, pocket, type TopLine } from './topLine.ts';

export interface Ball {
  x: number;
  y: number;
  rx: number;
  ry: number;
  way: 'up' | 'out';
}
export type Seat = readonly [dx: number, up: number, k: number];

export const SMALL_BALL: Ball = { x: 50, y: 13, rx: 7.4, ry: 6.3, way: 'up' };
/** 一覧の絵の上のはしは枠の座標で -10。そこから 1.3 あける（1 ＋ 小さい絵の1画素）。髪の座標に直す（枠 = 1.166 × 髪 − 12.4。draw.ts の HAIR_T） */
export const ROOF = (-10 + 1.3 + 12.4) / 1.166;
/** いつもの割合（玉ごとに測る）から、これだけ深くかくれてもよい */
const SLACK = 0.02;
/** 上げる高さを決める時の、割合のゆとり（わずかな差で 0.1 上げない） */
const EXACT = 0.005;
/** 玉の下に囲まれて残ってよいすきま（髪の座標の面積。点検 V3 の穴 0.5 の半分） */
export const POCKET_OK = 0.25;
/** 立つ毛先のすぐ横（玉のはしから NEAR まで）では、玉の上のはしを毛先より CLEAR 高くする（毛先の列にうもれない） */
const [CLEAR, NEAR] = [2.6, 10];
/** 横へよける1段・玉のまん中が頭のまん中からはなれてよい限り（それより外は、横に付けた玉に見える）・小さくする段・大きさ 1 を、横の長さ何個分に数えるか（0.05 小さくするのは、横へ 2.25 よけるのと同じ重さ） */
const [SIDE_STEP, SIDE_MAX, SHRINK, SIZE_COST] = [0.5, 8, [1, 0.95, 0.9], 45] as const;
/** 横上の玉: かくれてよい割合の上の限り・よけ終える割合・1段・上げる割合と限り（外へ 1 で 上へ 0.25。頭の丸みからはなさない）・外への限り */
export const HIDDEN_OK = 0.24;
const [OUT_REST, OUT_STEP, OUT_RISE, OUT_UP, OUT_MAX] = [0.22, 0.2, 0.25, 1.4, 9];
/** 左右のよける量の差がこれ以内なら、大きい方にそろえる（わずかな差は、かしいで見える） */
const EVEN = 1.6;

const r1 = (v: number) => Math.round(v * 10) / 10;
/** 置いた玉（だ円） */
export const placed = (b: Ball, [dx, up, k]: Seat) => ({ x: b.x + dx, y: b.y - b.ry - up + b.ry * k, rx: b.rx * k, ry: b.ry * k });
const share = (b: Ball, line: TopLine, seat: Seat) => hiddenShare(line, placed(b, seat));
export const rangeOf = (b: Ball): readonly [number, number] => [b.x - b.rx, b.x + b.rx];

/** 頭のまん中のふちの傾き（標準の玉のはばで、まっすぐな線を当てる）× そのはば ＝ 右と左の高さの差。0.5 刻み。＋ は右が低い */
function lean(line: TopLine): number {
  const { x, rx } = SMALL_BALL;
  let [n, sy, sxx, sxy] = [0, 0, 0, 0];
  for (let u = -rx; u <= rx + 1e-9; u += rx / 30) {
    const y = heightAt(line, x + u);
    [n, sy, sxx, sxy] = [n + 1, sy + y, sxx + u * u, sxy + u * y];
  }
  return n && sxx ? (2 * rx * sxy) / sxx : 0;
}
/** 玉 b を横へ dx・大きさ k で置く時に、上げる量（限りまで） */
function rise(b: Ball, line: TopLine, dx: number, k: number, want: number): number {
  const most = Math.floor((b.y - b.ry - ROOF) * 10) / 10;
  let near = Infinity;
  for (let d = 0; d <= NEAR; d += 0.5) near = Math.min(near, heightAt(line, b.x + dx - b.rx * k - d), heightAt(line, b.x + dx + b.rx * k + d));
  let up = Math.max(0, Math.ceil((b.y - b.ry - near + CLEAR) * 10) / 10);
  while (up < most && share(b, line, [dx, up, k]) > want) up = r1(up + 0.1);
  return Math.min(most, up);
}
/** てっぺんの玉。from = よけ始めの横の位置（標準の玉が決めた物。どの玉も、同じ低い所へ寄せる） */
function topSeat(b: Ball, line: TopLine, from: number, side: 1 | -1): Seat {
  const usual = share(b, CROWN, [0, 0, 1]);
  // 大きな玉も、動かす時はかくれすぎない高さまで上げる
  const want = Math.min(usual, HIDDEN_OK) + EXACT;
  let [best, cost, over]: [Seat, number, boolean] = [[from, 0, 1], Infinity, true];
  for (const k of SHRINK) {
    for (let d = 0; Math.abs(from + side * d) <= SIDE_MAX; d += SIDE_STEP) {
      const dx = from + side * d;
      // かくれる割合がいつもと変わらなければ、上げない（わずかな差で動かさない）
      const still = rise(b, line, dx, k, usual + SLACK);
      const seat: Seat = [dx, still && rise(b, line, dx, k, want), k];
      if (pocket(line, placed(b, seat)) > POCKET_OK) continue;
      const deep = share(b, line, seat);
      const fits = deep <= usual + SLACK;
      // 収まる所のうち、動きのいちばん小さい所。どこにも収まらない前髪（単体の点検 pattern-top.test.mjs が落とす）だけは、いちばん浅い所
      const c = fits ? d + (1 - k) * SIZE_COST : deep;
      if (fits ? over || c < cost : over && c < cost) [best, cost, over] = [seat, c, !fits];
      if (fits) break;
    }
  }
  return best;
}
/** 横上の玉が、外へよける量 */
function outward(b: Ball, line: TopLine): number {
  if (share(b, line, [0, 0, 1]) <= HIDDEN_OK) return 0;
  let d = 0;
  while (d < OUT_MAX && share(b, line, outSeat(b, d)) > OUT_REST) d = r1(d + OUT_STEP);
  return d;
}
const outSeat = (b: Ball, d: number): Seat => (d ? [b.x < 50 ? -d : d, r1(Math.min(OUT_UP, d * OUT_RISE)), 1] : [0, 0, 1]);

export function seatsOf(balls: readonly Ball[], line: TopLine): Seat[] {
  const outs = balls.map((b) => (b.way === 'out' ? outward(b, line) : 0));
  const moved = outs.filter((d) => d > 0);
  const even = moved.length > 1 && Math.max(...moved) - Math.min(...moved) <= EVEN ? Math.max(...moved) : 0;
  const tilt = lean(line);
  const from = Math.round(tilt * 2) / 2;
  const side = tilt > 0 ? 1 : -1;
  const start = balls.some((b) => b.way === 'up') ? topSeat(SMALL_BALL, line, from, side)[0] : 0;
  return balls.map((b, i) => (b.way === 'out' ? outSeat(b, even || outs[i]) : topSeat(b, line, start, side)));
}
