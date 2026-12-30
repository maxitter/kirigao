/**
 * 役割: つなぎの紙に足す、ほおをおおう紙・姫カットの板の角を丸める紙の形（目の横がくびれて見えるのを防ぐ）
 * 入出力: hugCover(shape, ax, ay, my, reach, lean?) / plankCover(shape, edge, floor) → 足す紙のパス（要らないときは空の文字列）/ COVER_W（足す紙のふちどりの太さ）
 */
import { pathPoints } from '../geom.ts';
import { faceX, HUG_STEP, hugAt, hugEnd, JOIN_PAD } from './faceEdge.ts';
import { r2, type Spine } from './sheet.ts';

/**
 * 内のふちが下へ開く傾きの上限（下へ 1 で外へ HUG_OPEN ＝ 約 5 度。ほおの広い輪郭の、顔のふちそのものの開きと同じくらい）。
 *   寄せる線（hug）は、上のはしでは顔のふちの 2 ほど内がわ、M では顔のふちの上。ほおの広い輪郭（ふっくら・しかく・まんまる・しもぶくれ）では、
 *   その間に線が顔のふちよりずっと急に外へ開いて（15〜17 度）、目の横がくびれ、ほおが張って、顔が洋なし・電球に見える。
 *   開きを上限で止めた線でほおのはしを髪でおおい、顔のふちがその線へ寄ってきた所で顔のふちに乗りかえる
 */
const HUG_OPEN = 0.09;
/**
 * 上限の線 → 寄せる線の乗りかえの丸み: 2つの線が交わる所の上と下それぞれこの高さの間を、両はしで向きのそろう1本の曲線に置きかえる（大きいほどゆるい丸み）。
 *   置きかえの外は、上限の線・寄せる線とぴったり同じ（肌の輪郭に角も段も作らない）。大きい順に試して、うしろ髪が顔の横をおおっている高さ（reach）までにおさまる最初の物を使う
 */
const HUG_ROUNDS = [3, 2, 1.2] as const;
/** 足す紙（ほおをおおう紙・姫カットの角を丸める紙）は、ふちどりの線なし（形そのままに塗る。紙の先に丸い点を残さない） */
export const COVER_W = 0;
/**
 * 足す紙が、つなぎの紙・板の上に重なる最小のはば（つぎ目に肌のすじを見せない）。
 *   足す紙は顔の手前にのる。顔のふちの外は、顔の影が落ちるうしろ髪なので、そこまでおおうと影の中に明るい札・すじに見える。
 *   外のふちは「つなぎの紙のふち ＋ 重ね」と「顔のふち」の内がわを通す（つなぎの紙の上には重ね、顔の外へは出さない）
 */
const COVER_LAP = 0.3;
/**
 * 足す紙の外のふちが、顔のふちをこえる分。顔のふちは折れ線で測るので、本当のふち（曲線）は測った所より 0.02 ほど外にある。
 * ちょうどで止めると、紙と顔のふちの間に肌が髪の毛1本ぶんのぞき、ふつうの大きさで点線に見える（うしろ髪 46）。影の中に札を作らない小ささにとどめる
 */
const COVER_EPS = 0.08;

/** 折れ線（上 → 下）を、線に直角に内へ（まん中の方へ）d だけ寄せる（d が負なら外へ）。つなぎの紙の形の線を JOIN_PAD 寄せると、塗られるふち */
const inset = (pts: Spine, d: number): (readonly [number, number])[] =>
  pts.map(([x, y], i) => {
    const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
    const [tx, ty] = [b[0] - a[0], b[1] - a[1]];
    const n = Math.hypot(tx, ty) || 1;
    return [x - (d * ty) / n, y + (d * tx) / n];
  });
/**
 * 足す紙の形。どの線も「塗られる所」で渡す（つなぎの紙の形の線なら、JOIN_PAD 寄せた後）。
 *   inner = 足す紙の内のふち（上 → 下）/ edge = 同じ点の数の、つなぎの紙・板の内のふち（足す紙はここから外へ COVER_OUT 重ねる）/ taper = 下のはしへ向かって重ねをしぼる
 *   外のふち = 「edge ＋ 重ね」と「顔のふち」の内がわ（内のふちより内へは入らない）
 */
const coverPath = (shape: number, inner: Spine, edge: Spine, taper: boolean): string => {
  const steps = Math.round(COVER_TAPER / HUG_STEP);
  const outer = edge.map(([x, y], k): readonly [number, number] => [Math.max(inner[k][0], Math.min(x + Math.max(COVER_LAP, COVER_OUT * (taper ? Math.min(1, (edge.length - 1 - k) / steps) : 1)), faceX(shape, y) + COVER_EPS)), y]);
  // 下のはしは 1 点（外のふちの終わり）にとがらせる。はばを残して終わると小さな水平の切り口が、内のふちの終わりにとがらせると顔のふちの内がわに肌の切れこみが見える
  return `M${[...outer, ...inner.slice(0, -1).reverse()].map(([x, y]) => `${r2(x)} ${r2(y)}`).join(' L')} Z`;
};
/** ほおをおおう紙の外のふち: 寄せる線よりこの分外（今までの紙の上に重ねて、つぎ目を見せない）。顔のふちは COVER_EPS までしかこえない */
const COVER_OUT = 1.2;
/** ほおをおおう紙の先を細くする長さ（下のはしからこの高さの間で、はばを 0 までしぼる） */
const COVER_TAPER = 3;
/** ほおをおおう紙の下のはしと、うしろ髪が顔の横をおおう下のはしの間に残す分 */
const COVER_ROOM = 1;
/**
 * ほおをおおう紙（つなぎの紙に足す形）: 内のふちは、寄せる線が上限より急に開きはじめる所から上限の線（まっすぐ）で下り、寄せる線が上限の線へ戻ってきた所でなめらかに寄せる線に乗りかえる。
 *   reach = うしろ髪が顔の横をおおっている下のはし（髪の座標）。乗りかえがそこまでに終わらなければ足さない
 *   戻り値: 足す紙の形（ふちどりの線なしで塗る1つの輪）。開きが上限にかからない・乗りかえが reach までに終わらないときは ''
 */
export function hugCover(shape: number, ax: number, ay: number, my: number, reach: number, lean?: number): string {
  const at = hugAt(shape, ax, ay, hugEnd(shape, my), lean);
  const line: (readonly [number, number])[] = [[ax, ay]];
  for (let y = ay + HUG_STEP; line[line.length - 1][1] < reach - COVER_ROOM; y += HUG_STEP) line.push(at(y));
  // 開きが上限をこえる手前の点 i0
  let i0 = 0;
  while (i0 + 1 < line.length && line[i0 + 1][0] - line[i0][0] <= HUG_OPEN * (line[i0 + 1][1] - line[i0][1]) + 1e-9) i0++;
  if (i0 + 1 >= line.length) return '';
  const [x0, y0] = line[i0];
  const over = line.map(([x, y]) => x - (x0 + HUG_OPEN * (y - y0)));
  // 寄せる線が上限の線へ戻ってくる所 cross（無ければ足さない）
  const cross = over.findIndex((d, i) => i > i0 && d < 0);
  if (cross < 0) return '';
  const slope = (i: number) => (line[i + 1][0] - line[i - 1][0]) / (line[i + 1][1] - line[i - 1][1]);
  for (const round of HUG_ROUNDS) {
    const n = Math.round(round / HUG_STEP);
    const [from, to] = [Math.max(i0, cross - n), cross + n];
    if (to > line.length - 2) continue;
    const [[xs, ys], [xe, ye]] = [[line[from][0] - Math.max(0, over[from]), line[from][1]], line[to]];
    const [tall, ms, me] = [ye - ys, HUG_OPEN, slope(to)];
    const inner = line.slice(i0, to + 1).map(([x, y], k): readonly [number, number] => {
      const i = i0 + k;
      const cap = x - Math.max(0, over[i]);
      if (i <= from) return [cap, y];
      const t = (y - ys) / tall;
      const curve = (2 * t ** 3 - 3 * t * t + 1) * xs + (t ** 3 - 2 * t * t + t) * tall * ms + (-2 * t ** 3 + 3 * t * t) * xe + (t ** 3 - t * t) * tall * me;
      return [Math.min(cap, curve), y];
    });
    // 外のふちは、下のはしへ向かって寄せる線に寄せる（先を細くとがらせる）。顔のふちはこえない（顔の影の中に明るい札を作らない）
    return coverPath(shape, inset(inner, JOIN_PAD), inset(line.slice(i0, to + 1), JOIN_PAD), true);
  }
  return '';
}
/**
 * 姫カットの板の角を丸める紙（つなぎの紙の手前に足す）。
 *   板の内のふちはたての線。ほおの細い輪郭（まる・たまご・ほっそり・逆三角など）では、切り口より上で顔のふちがこの線の内へ入り、そこで肌の輪郭が折れる（たての線 → あごのななめの線）。
 *   交わる所の上と下を、両はしで向きのそろう1本の曲線に置きかえて、板の線から顔のふちへなめらかに乗りかえる。
 *   ほおの広い輪郭では、切り口まで顔のふちが線の外にあるので足さない（切り口の角が顔の上に見える ＝ その髪型の形）
 *   edge = 板の内のふち（下 → 上の順の形の線）/ floor = 切り口の高さ。丸みは切り口の上で終わらせる
 */
export function plankCover(shape: number, edge: string, floor: number): string {
  const pts = pathPoints(edge, 24)[0].slice().reverse();
  const lineX = (y: number): number => {
    const i = pts.findIndex((q) => q[1] >= y);
    if (i <= 0) return pts[i < 0 ? pts.length - 1 : 0][0];
    const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
    return ax + ((bx - ax) * (y - ay)) / Math.max(1e-6, by - ay);
  };
  const ys: number[] = [];
  for (let y = pts[0][1]; y <= floor - JOIN_PAD + 1e-9; y += HUG_STEP) ys.push(y);
  // 塗られる所で比べる: 板のふち（形の線より JOIN_PAD 内）と顔のふち
  const line = ys.map((y) => lineX(y) - JOIN_PAD);
  const face = ys.map((y) => faceX(shape, y));
  const cross = face.findIndex((x, i) => i > 0 && x < line[i]);
  if (cross < 0) return '';
  for (const round of [...HUG_ROUNDS, 0.6]) {
    const n = Math.round(round / HUG_STEP);
    const [from, to] = [Math.max(0, cross - n), cross + n];
    if (to > ys.length - 2 || from < 1) continue;
    const tall = ys[to] - ys[from];
    const [ms, me] = [(line[from + 1] - line[from - 1]) / (2 * HUG_STEP), (face[to + 1] - face[to - 1]) / (2 * HUG_STEP)];
    const inner = ys.slice(from, to + 1).map((y, k): readonly [number, number] => {
      const t = (y - ys[from]) / tall;
      const curve = (2 * t ** 3 - 3 * t * t + 1) * line[from] + (t ** 3 - 2 * t * t + t) * tall * ms + (-2 * t ** 3 + 3 * t * t) * face[to] + (t ** 3 - t * t) * tall * me;
      return [Math.min(line[from + k], face[from + k], curve), y];
    });
    // 曲線が顔のふちに重なった所で終わる（そこから先はおおう肌が無い。顔のふちの外に細い線を残さない）
    const merged = inner.findIndex(([x], k) => from + k > cross && face[from + k] - x < 0.08);
    const body = inner.slice(0, merged < 0 ? inner.length : merged + 1);
    // 外のふち: 板の上には広く重ね、顔のふちはこえない
    return coverPath(shape, body, body.map(([, y], k): readonly [number, number] => [line[from + k], y]), false);
  }
  return '';
}
