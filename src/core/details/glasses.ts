/**
 * 役割: めがね（レンズ・ふち・ブリッジ・つる）の形と、ふちの寸法。
 * 入出力: glasses(kind, frame) → { tint, frame, r }（右のレンズを原点中心・+x を外側で描く）/ bridge(kind, color, from, gy) / temple(kind, frame, shape, gx, gy, sx, sy)
 *   glassInner(kind)・glassDown(kind) → ふちが、レンズの中心から内・下へ届く長さ / GLASSES_NAMES（並びは番号と同じ）
 */
import { jawLine } from '../base.ts';
import { reachOf } from '../fit.ts';
import { dot, fill, flat, line, mix, oval, type Shape } from '../geom.ts';
import { WHITE } from '../palette.ts';
import { r2 } from './round.ts';

export const GLASSES_NAMES = ['なし', 'まる', 'しかく', 'ウェリントン', 'ボストン', 'オーバル', 'ハーフリム', '太ぶち まる', '太ぶち しかく', 'ふちなし', 'サングラス まる', 'サングラス', '小さいまる', 'フォックス'] as const;

// レンズの形（右。レンズの中心は、目の中心のすぐ外）。内のはし（−x）を外のはしより鼻の側へのばして、ブリッジをレンズの幅の半分より短くする（長いと、レンズ2つを棒でつないだように見える）
const SQUARE = 'M-7.3 -2.6 Q-7.3 -5 -4.9 -5 H4.3 Q6.7 -5 6.7 -2.6 V2.6 Q6.7 5 4.3 5 H-4.9 Q-7.3 5 -7.3 2.6 Z';
const WELLINGTON = 'M-5.4 -5 H4.8 Q7.3 -5 7.1 -2.8 L6.6 2.5 Q6.3 5.5 3.5 5.5 H-4.1 Q-6.9 5.5 -7.2 2.5 L-7.7 -2.8 Q-7.9 -5 -5.4 -5 Z';
/** ウェリントン（めがね 3）: 上の辺が広くまっすぐで、下へはっきりすぼまる台形（下の辺は上の7割）・しかく（2）より縦に深い。すぼまりが弱いと、小さく見たときしかくと同じ物に見える。サングラス（11）は上の WELLINGTON */
const WELLINGTON_DEEP = 'M-5.5 -5.3 H4.9 Q7.9 -5.3 7.3 -2.7 L6.1 2.9 Q5.4 5.8 2.6 5.8 H-3.2 Q-6 5.8 -6.7 2.9 L-7.9 -2.7 Q-8.5 -5.3 -5.5 -5.3 Z';
/** ボストン: 丸に近いおむすび形（上の辺もふくらみ、いちばん広い所は少し上寄り、下へ広い丸みでせまくなる。急にすぼめると、しずく・ギターのピックに見える） */
const BOSTON = 'M-0.4 -5.9 C4 -5.9 6.5 -4.4 6.5 -1.2 C6.5 3.5 4.4 6.3 -0.4 6.3 C-5.2 6.3 -7.3 3.5 -7.3 -1.2 C-7.3 -4.4 -4.8 -5.9 -0.4 -5.9 Z';
const RIMLESS = 'M-6.9 -1.6 C-6.9 -3.9 -5.6 -4.7 -3.4 -4.7 H3.4 C5.8 -4.7 6.8 -3.9 6.8 -1.6 C6.8 2.4 4.9 4.6 0 4.6 C-5 4.6 -6.9 2.4 -6.9 -1.6 Z';
const FOX = 'M-7.2 -1.4 C-7.2 -3.7 -5.8 -4.7 -3.4 -4.8 C0 -4.9 3.2 -5 5.8 -5.5 C7.4 -5.8 8.1 -4.9 7.8 -3.4 C7.2 -0.6 6.3 1.8 4.8 3.4 C3.5 4.7 1.6 5 -0.6 5 C-5 5 -7.2 2.7 -7.2 -1.4 Z';
/** ハーフリムのレンズと上のふち: ふちはレンズの上のはしにぴったり合い、両はしはレンズの横へ細く下りて、レンズの線のまん中で・その線と同じ太さで終わる（とがらせて垂らすと、きばに見える）（ブリッジとつるは、この紙から出る）。黒目との間に肌が見える高さに置く */
const HALF_LENS = 'M-7 -2.2 C-7 -4.6 -5.8 -5.4 -3.6 -5.4 H3 C5.4 -5.4 6.5 -4.6 6.5 -2.2 C6.5 2.8 4.2 5.65 -0.3 5.65 C-4.8 5.65 -7 2.8 -7 -2.2 Z';
const HALF_BROW = 'M-6.98 -0.8 C-7.5 -4.9 -6.4 -6 -3.8 -6 H3.3 C5.9 -6 7 -4.9 6.48 -0.8 L6.4 -0.8 C6.3 -3.5 5.2 -4.4 3 -4.4 H-3.6 C-5.7 -4.4 -6.8 -3.5 -6.9 -0.8 Z';
/** サングラスのレンズの色。青みの墨色（茶色がかった墨だと、肌に重ねたときにごった茶灰色になり、レンズでなく灰色の目玉に見える） */
const SMOKE = '#1E3440';
/** サングラスのガラスの手がかり: [上のこい色の段（下ほどうすいレンズ）, 上のふちの内側の細い光]。左のめがねは左右反転して描くので、どちらもほぼ左右対称の形にする（ななめの光の帯は、左右で「ハ」の字になる）。
 *   まるいレンズでは、段のさかい目を目の下まで下げる（目の上 3分の1 を横切ると、灰色の目玉にまぶたがかぶさったように見える）。光は 11 と同じ短いまっすぐなすじ（目の上にかぶさる弧だと、丸いレンズでは大きなひとみのつやに見える） */
const ROUND_GLASS = ['M-6.1 2.9 A6.4 6.4 0 1 1 5.3 2.9 Q-0.4 1.7 -6.1 2.9 Z', 'M-3.2 -4.1 Q-3 -4.65 -2.4 -4.65 H1.6 Q2.2 -4.65 2.4 -4.1 Z'] as const;
/** まるいサングラスの上の段の色: レンズの色を少し明るくして、濃く重ねる（奥の目はうっすら見えるだけ・レンズは黒い板にならない）。こい目の円がはっきり見えると、丸いレンズ全体が灰色のひとみの目玉に見える */
const ROUND_HAZE = mix(SMOKE, WHITE, 0.08);
const WELLINGTON_GLASS = ['M-5.4 -5 H4.8 Q7.3 -5 7.1 -2.8 L6.95 -0.9 Q-0.3 -2.3 -7.5 -0.9 L-7.7 -2.8 Q-7.9 -5 -5.4 -5 Z', 'M-5.7 -3.1 C-5.5 -4 -5 -3.95 -4 -3.95 H3.4 C4.5 -3.95 5 -4 5.1 -3.1 C3 -3.35 -3.6 -3.35 -5.7 -3.1 Z'] as const;

export function glasses(kind: number, c: string): { tint: Shape[]; frame: Shape[]; r: number } {
  const TINT = 0.3;
  /** まる: 中心を鼻の側へ in だけ寄せる。r は、レンズの中心から内のはしまで（ブリッジがそこから出る） */
  const ring = (r: number, w: number, inward = 0.4) => ({ tint: [dot(-inward, 0, r, WHITE, TINT)], frame: [{ k: 'c', x: -inward, y: 0, r, s: c, w } as Shape], r: r + inward });
  const path = (d: string, w: number, r: number) => ({ tint: [fill(d, WHITE, TINT)], frame: [{ k: 'p', d, s: c, w } as Shape], r });
  /** サングラス: 色つきのレンズを目の上に重ねる。目はすけてはっきり見える（ふちと同じこさにすると、黒い板の中のしみに見える）。上がこく下がうすい2段と細い光で、ガラスに見せる（1色の面のまん中に黒目があると、灰色の目玉に見える） */
  const shade = (g: { tint: Shape[]; frame: Shape[]; r: number }, [top, shine]: readonly [string, string], [all, upper]: readonly [number, number] = [0.5, 0.42], haze: string = SMOKE) => ({
    tint: [],
    frame: [{ ...g.tint[0], f: SMOKE, o: all } as Shape, flat(fill(top, haze, upper)), flat(fill(shine, WHITE, 0.4)), ...g.frame],
    r: g.r,
  });
  switch (kind) {
    case 1:
      return ring(6.5, 1.5, 0.6);
    case 2:
      return path(SQUARE, 1.5, 7.3);
    case 3:
      return path(WELLINGTON_DEEP, 1.6, 7.8);
    case 4:
      return path(BOSTON, 1.5, 7.3);
    case 5:
      return { tint: [oval(-0.3, 0, 7.2, 4.9, WHITE, 0, TINT)], frame: [{ k: 'e', x: -0.3, y: 0, rx: 7.2, ry: 4.9, s: c, w: 1.5 }], r: 7.5 };
    case 6:
      // 上だけの太いふち。レンズの下にはふちの色を使わない（黒い線を引くと、上だけ太いふつうのめがねに見える）。ガラスのはしの白い線だけ
      return { tint: [fill(HALF_LENS, WHITE, 0.35)], frame: [{ k: 'p', d: HALF_LENS, s: WHITE, w: 0.5 }, { k: 'p', d: HALF_BROW, f: c, s: c, w: 0.4 }], r: 6.9 };
    case 7:
      return ring(6.4, 2.6, 0.3);
    case 8:
      return path(SQUARE, 2.6, 7.3);
    case 9:
      // ふちなし: レンズはうすい色の面と、ガラスのはしの白い線だけ。金具（ブリッジの付け根・つるの付け根）だけをふちの色で描く
      return { tint: [fill(RIMLESS, WHITE, 0.5)], frame: [{ k: 'p', d: RIMLESS, s: WHITE, w: 0.5 }, line('M-7 -1 H-5.7 M5.6 -2.6 H6.9', c, 1)], r: 6.9 };
    case 10:
      // 目は段の中に入る。下地も段も 11 よりこくして、目とレンズの明るさの差を小さくする（目がくっきり見えると目玉に見える）
      return shade(ring(6.4, 1.5), ROUND_GLASS, [0.6, 0.6], ROUND_HAZE);
    case 11:
      return shade(path(WELLINGTON, 1.6, 7.6), WELLINGTON_GLASS);
    case 12:
      // 小さいまる: まる（1）よりひと回り小さく、線も細い（少し小さいだけだと、1 と同じ物に見える）
      return ring(5.35, 0.95, 0.65);
    case 13:
      return path(FOX, 1.6, 7.2);
    default:
      return { tint: [], frame: [], r: 0 };
  }
}

/** ブリッジの形: [レンズの内のはしでの高さ, まん中の高さ（曲げる点）, 線の太さ]。高さは、レンズの中心から（頭の座標。上がマイナス） */
const BRIDGES: readonly (readonly [number, number, number])[] = [
  [0, 0, 0], [-0.9, -2.9, 1.2], [-2.4, -2.9, 1.7], [-2.6, -3.1, 1.8], [-1.9, -3.7, 1.3], [-0.9, -2.3, 1.2], [-3, -3.6, 1.5],
  [-1.1, -2.7, 2.2], [-2.1, -2.7, 2.4], [-0.9, -2.5, 0.8], [-0.9, -2.9, 1.2], [-2.6, -3.1, 1.8], [-0.9, -3.1, 0.9], [-1.6, -2.5, 1.4],
];
/** ブリッジのはしが、レンズの内のはし（ふちの線のまん中）をこえる長さ（頭の座標。いちばん細いふちの太さの半分 0.6 より短い） */
const BRIDGE_IN = 0.25;
/**
 * 左右のレンズをつなぐブリッジ（頭の座標。中心は x 50）。丸・ボストンは上へ反る細い弧、しかく・ウェリントンは上寄りの太くまっすぐめの橋、太ぶちはふちと一体の太さ、ふちなしは細い金具
 *   from = 顔の中心から、レンズの内のはしまで / gy = レンズの中心の高さ
 */
export function bridge(kind: number, c: string, from: number, gy: number): Shape[] {
  const [y, mid, w] = BRIDGES[kind] ?? BRIDGES[0];
  // 線の丸いはしが、ふちの線のまん中の少し先（BRIDGE_IN）で終わる長さ（はしがレンズの中へ出ない・ふちとの間にすき間を作らない）
  const end = from - w / 2 + BRIDGE_IN;
  return w ? [line(`M${r2(50 - end)} ${r2(gy + y)} Q50 ${r2(gy + mid)} ${r2(50 + end)} ${r2(gy + y)}`, c, w)] : [];
}

/** つるの付け根（種類の番号と同じ並び）: [レンズの中心から外へ, 高さ, つるの太さ]。ふちの線の下から始まる、外の上の角（ふちより内から始めると、レンズの中に切れはしがのぞく）。レンズの座標 */
const HINGES: readonly (readonly [number, number, number])[] = [
  [0, 0, 0], [5.7, -2.3, 1.2], [6.7, -2.9, 1.2], [7.1, -3, 1.3], [6.4, -2.6, 1.2], [6.2, -2, 1.2], [6.5, -3.9, 1.2],
  [5.6, -2.3, 1.9], [6.7, -2.8, 1.9], [6.4, -2.6, 0.8], [5.6, -2.3, 1.2], [7.1, -3, 1.3], [4.55, -1.4, 0.85], [7.5, -4.6, 1.2],
];
/** 顔のふち（右）の、高さ y での横の長さ（顔の中心から。頭の座標）。頭のいちばん広い高さ（y 48）より上は、どの輪郭でも同じ 25 */
function faceHalf(shape: number, y: number): number {
  let x = y <= 48 ? 25 : 0;
  const pts = jawLine(shape);
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1];
    const [bx, by] = pts[k];
    if (ay !== by && (ay - y) * (by - y) <= 0) x = Math.max(x, ax + ((bx - ax) * (y - ay)) / (by - ay) - 50);
  }
  return x;
}
/**
 * めがねのつる（右。レンズの座標。レンズの色と同じ層に描く＝目と前髪の下・顔の紙の上）: ふちの外の上の角から、顔のふちまで。
 *   長さは目の間かく・輪郭で変わるので、顔のふちの位置から出す（顔の外へ飛び出さない・途中で終わって宙に浮かない）。はしは顔のふちにそって切る（その先は顔の横へ回って見えない）
 *   gx・gy = レンズの中心（顔の中心から横・頭の座標の高さ）/ sx・sy = レンズの座標 → 頭の座標の倍率
 */
export function temple(kind: number, c: string, shape: number, gx: number, gy: number, sx: number, sy: number): Shape[] {
  const [x, y, w] = HINGES[kind] ?? HINGES[0];
  if (!w) return [];
  const edge = (v: number) => (faceHalf(shape, gy + v * sy) - gx) / sx;
  const [top, low] = [y - w / 2, y + w / 2];
  return [fill(`M${x} ${r2(top)} L${r2(edge(top))} ${r2(top)} L${r2(edge(low))} ${r2(low)} L${x} ${r2(low)} Z`, c)];
}

/** めがねの片方のふちが、レンズの中心から顔の中心の側へ届く長さ（線の太さを含む。レンズの座標）。種類ごとに1回だけ出す */
const inners = new Map<number, number>();
export function glassInner(kind: number): number {
  let v = inners.get(kind);
  if (v === undefined) inners.set(kind, (v = Math.max(0, ...reachOf(glasses(kind, '#000000').frame).pts.map(([x, , pad]) => pad - x))));
  return v;
}

/** めがねのふちが、レンズの中心から下へ届く長さ（線の太さを含む。レンズの座標）。めがねなしは 0。種類ごとに1回だけ出す */
const downs = new Map<number, number>();
export function glassDown(kind: number): number {
  let v = downs.get(kind);
  if (v === undefined) downs.set(kind, (v = reachOf(glasses(kind, '#000000').frame).down));
  return v;
}
