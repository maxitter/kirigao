/**
 * 役割: 毛先で下のふちを作る前髪の毛束（みじかい・ギザギザ・シースルー・ツイストパーマなど）
 * 入出力: tufts(first, list, …) → [影を落とす1枚, 同じ形の影の無い1枚, …重なる毛束] / wisps(…) → シースルーの細い束（同じ並び）
 *   curlEnd(ways) → 巻いた先の線の作り方（tufts の end に渡す）/ overSide(side, tufts, again?) → 横の髪の上に毛束をのせた並び
 */
import { wave } from '../geom.ts';
import { LOCK_LIFT, mirrorSpine, r2, weave, type Sheet, type Spine, type Tone } from './sheet.ts';

/** 前髪の毛束1つ: [先 x, 先 y, 色, その右の切れこみ x, 切れこみ y] */
type Lock = readonly [tipX: number, tipY: number, tone: Tone, dipX: number, dipY: number];
/** 毛束の先まわりの線: 左の切れこみ a → 先 → 右の切れこみ b（無しは弧2本のとがった先） */
type End = (a: readonly [number, number], lock: Lock, b: readonly [number, number], i: number) => string;
/** シースルーの細い束1本: [根もと x, 先 x, 先 y, はば, 曲がり（まん中のふくらみ。＋ は右へ）, 色, 右のすき間の上のはし y] */
type Wisp = readonly [rootX: number, tipX: number, tipY: number, w: number, bow: number, tone: Tone, gapY: number];
/** 束の根もとの高さ・すき間が上のはしからはばいっぱいに開くまでの長さ・すぼまり始める所（根もと 0 〜 先 1）・先のはば（束のはばの割合） */
const [WISP_TOP, WISP_OPEN, WISP_KEEP, WISP_TIP] = [22, 5.6, 0.58, 0.22];
/**
 * シースルー: 量の少ない細い束が、額をすかせて下りる（tufts の1つ。先まわりの線だけちがう）。
 *   束は上の6割が同じはば・そこから先へ細くすぼまって、先は小さく丸い。根もとからまっすぐ細る三角（きば）・はばが変わらない帯の丸い先（指・しずく）のどちらにもしない。
 *   1本ずつゆるい弧で同じ側へ流れ、間は狭い・広いがまざる（2本ずつ寄る）。はしの2本は、横の髪の内のふちへなめらかに入って終わる（厚い面を残さない・段を作らない）
 *   すき間の上のはしは、頭の紙のふちより下に置く（こめかみの上では y 30 より下。それより上は、髪と頭の間に背景がのぞく）
 */
export function wisps(list: readonly Wisp[], first: readonly [number, number], last: readonly [number, number], temple: Spine): Sheet[] {
  const ease = (t: number) => t * t * (3 - 2 * t);
  // 高さ y での束のふちの x（way: -1 左・1 右）
  const edge = ([root, tx, ty, w, bow]: Wisp, y: number, way: 1 | -1): number => {
    const t = (y - WISP_TOP) / (ty - WISP_TOP);
    const half = (w / 2) * (1 - (1 - WISP_TIP) * ease(Math.max(0, t - WISP_KEEP) / (1 - WISP_KEEP)));
    return root + (tx - root) * t + bow * 4 * t * (1 - t) + way * half;
  };
  const gaps = list.slice(0, -1).map((s, i) => [r2((edge(s, s[6], 1) + edge(list[i + 1], s[6], -1)) / 2), s[6]] as const);
  // 束の片がわのふち: すき間の上のはし（谷）→ 先の手前（上から下。谷の点をふくむ）。となりにすき間の無いはしは空
  const side = (s: Wisp, gap: readonly [number, number] | undefined, way: 1 | -1): [number, number][] => {
    if (!gap) return [];
    const from = gap[1] + WISP_OPEN;
    const mouth = [0, 0.25, 0.5, 0.75].map((k): [number, number] => {
      const y = gap[1] + WISP_OPEN * k;
      return [gap[0] + (edge(s, y, way) - gap[0]) * (1 - (1 - k) ** 1.7), y];
    });
    return [...mouth, ...Array.from({ length: 6 }, (_, k): [number, number] => { const y = from + ((s[2] - 0.5 - from) * k) / 5; return [edge(s, y, way), y]; })];
  };
  const run = (pts: [number, number][]) => wave(pts).replace(/^M[^C]+/, '');
  const at = (x: number, y: number) => `${r2(x)} ${r2(y)}`;
  const end: End = (_, [x, y], b, i) => {
    const [l, r] = [side(list[i], gaps[i - 1], -1), side(list[i], gaps[i], 1)];
    const [down, up] = [l.length ? run(l) : '', r.length ? run([...r].reverse()) : ''];
    if (!l.length) return `L${at(x, y)} L${at(...r[r.length - 1])} ${up}`;
    if (!r.length) return `${down} L${at(x, y)} L${at(b[0], b[1])}`;
    return `${down} Q${at(x, y + 0.55)} ${at(...r[r.length - 1])} ${up}`;
  };
  return tufts(first, list.map((s, i): Lock => { const [x, y] = gaps[i] ?? last; return [s[1], s[2], s[5], x, y]; }), { temple, end });
}
/**
 * ツイストパーマの巻いた先: way の向き（1 右・-1 左）へ曲がり（長い辺はふくらみ・短い辺はへこむ）、先は丸い（round = 角を落とす長さ）。向きが混ざるので、同じ形の先が並ばない
 */
export const curlEnd = (ways: readonly (1 | -1)[], long = 0.3, short = 0.16, round = 1.5): End => (a, [x, y], b, i) => {
  const n = (...v: number[]) => v.map(r2).join(' ');
  const [bowL, bowR] = ways[i] > 0 ? [long, -short] : [-short, long];
  // 2 次曲線（ふくらみ out）を、先から round 手前で止める
  const side = (from: readonly [number, number], out: number) => {
    const [dx, dy] = [x - from[0], y - from[1]];
    const mid = [(from[0] + x) / 2 - dy * out, (from[1] + y) / 2 + dx * out] as const;
    const t = 1 - round / Math.hypot(dx, dy);
    const q = [from[0] + (mid[0] - from[0]) * t, from[1] + (mid[1] - from[1]) * t] as const;
    const w = [mid[0] + (x - mid[0]) * t, mid[1] + (y - mid[1]) * t] as const;
    return { q, end: [q[0] + (w[0] - q[0]) * t, q[1] + (w[1] - q[1]) * t] as const };
  };
  const [l, r] = [side(a, bowL), side(b, -bowR)];
  return `Q${n(...l.q, ...l.end)} Q${n(x, y, ...r.end)} Q${n(...r.q, ...b)}`;
};
/**
 * 毛先で下のふちを作る前髪（みじかい・シースルー・ギザギザ・ベリーショート・顔まわり・ツイストパーマ）。毛束は頭のてっぺんから流れてきて、その先がそのまま前髪の下のふちになる。
 *   毛先のうしろに、なめらかな1本の生えぎわの線を続けて見せない（帽子のふちからひもが下がる・くし・のこぎりに見える）。だから:
 *     ・土台（hairFront.ts）の下のふちは、どの切れこみよりも上（この紙の下にかくれる）
 *     ・切れこみの深さ・毛束のはば・先の高さはふぞろい。向きは1つ（先は毛束のまん中より流れる側に寄る）
 *     ・おでこへ影を落とすのは、全部の毛束を合わせた1枚だけ。毛束は1つずつの紙で、その上に重ねる（影は髪の上だけ。境の線は切れこみからてっぺんへ上がる）
 *   横の髪（もみあげ）との重ね順: 横の髪 → 影を落とす1枚 → 横の髪（影なし）をもう 1 度 → 同じ形の影の無い1枚 → 重なる毛束（overSide）。
 *     影の線は髪の上に出ない・横をおろしたうしろ髪のつなぎの紙（横の髪の上に入る）は毛先を切らない
 *   first = いちばん左の切れこみ / temple = こめかみ側のはし（右。外 → 内。左は返す）。はじめの点は横の髪の中
 *   両はしの束は、先がこめかみの横の髪のすぐ手前・さいごの切れこみが横の髪の中（束と横の髪の間に、肌のとがりを残さない）
 *   bow = 毛束のふちのふくらみ [左, 右]（0 = まっすぐ。長さにかける）/ end = 先まわりの線の作り方（無しは弧2本のとがった先）/ wavy = 境の線を左右に波うたせる幅
 */
export function tufts(first: readonly [number, number], list: readonly Lock[], { bow = [0.13, 0.07] as readonly [number, number], temple = [[75, 42], [71.6, 39.8]] as Spine, wavy = 0, end = undefined as End | undefined } = {}): Sheet[] {
  const p = ([x, y]: readonly [number, number]) => `${r2(x)} ${r2(y)}`;
  const edge = (a: readonly [number, number], b: readonly [number, number], out: number) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    return `Q${p([(a[0] + b[0]) / 2 - dy * out, (a[1] + b[1]) / 2 + dx * out])} ${p(b)}`;
  };
  const dips = [first, ...list.map((l) => [l[3], l[4]] as const)];
  // 毛束の先まわり: 左の切れこみ → 先 → 右の切れこみ（ふくらみは毛束の外へ）
  const tip = (l: Lock, i: number) => end ? end(dips[i], l, dips[i + 1], i) : `${edge(dips[i], [l[0], l[1]], bow[0])} ${edge([l[0], l[1]], dips[i + 1], bow[1])}`;
  // 毛束の境の線: てっぺん → 切れこみ
  const seam = ([x, y]: readonly [number, number]): Spine => {
    const top = 50 + (x - 50) * 0.2;
    const down = (k: number) => 11 + (y - 11) * k;
    if (wavy) return [[top, 11], ...[0.22, 0.42, 0.62, 0.82].map((k, i) => [top + (x - top) * k ** 0.62 + (i % 2 ? wavy : -wavy) * (0.7 + 0.4 * k), down(k)] as const), [x, y]];
    return [[top, 11], [top + (x - top) * 0.5, down(0.2)], [top + (x - top) * 0.82, down(0.45)], [top + (x - top) * 0.97, down(0.74)], [x, y]];
  };
  const back = (line: Spine) => wave([...line].reverse() as [number, number][]).slice(1);
  const last = dips[dips.length - 1];
  // 頭の輪郭の外を通して、こめかみの横の髪の中まで
  const rimR: Spine = [[60, 11], [80, 14], [85, 28], [80.4, Math.min(38, temple[0][1] - 2)], temple[0]];
  const whole = `${wave(mirrorSpine(rimR) as [number, number][])} L${wave([...mirrorSpine(temple), first] as [number, number][]).slice(1)} ${list.map(tip).join(' ')} L${back([...temple, last])} L${back(rimR)} Z`;
  // 毛束1つを1枚の紙に。境の線をとなりへふくらませて重ねる
  const over = (line: Spine, dx: number): Spine => line.map(([x, y], i) => [x + dx * [0.5, 1, 0.9, 0.5, 0][Math.min(4, Math.round((i * 4) / (line.length - 1)))], y] as const);
  const own = list.map((l, i): Sheet => ({
    tone: l[2], lift: LOCK_LIFT, within: whole,
    d: `${wave(over(seam(dips[i]), -1.7) as [number, number][])} ${tip(l, i)} L${back(over(seam(dips[i + 1]), 1.7))} Z`,
  }));
  return [{ tone: 0, d: whole }, { tone: 0, d: whole, lift: 0 }, ...weave(own)];
}
/** 横の髪（side）の上に毛束（tufts）をのせる。影を落とす紙のすぐ上に、横の髪の影の無い紙（again）をもう 1 度重ねる */
export const overSide = (side: Sheet[], [cast, ...locks]: Sheet[], again: Sheet[] = side.slice(1)): Sheet[] => [...side, cast, ...again, ...locks];
