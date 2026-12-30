/**
 * 役割: 耳かざり（ピアス・リング・パール）の形。
 * 入出力: earring(kind, hx, hy) → Shape[]（右の耳のピアスの穴 (hx, hy)〔頭の座標。base.ts の lobe〕と、その左右反転の位置に描く）/ EARRING_NAMES（並びは番号と同じ）
 */
import { fill, flat, line, mix, oval, type Shape } from '../geom.ts';
import { INK, WHITE } from '../palette.ts';
import { r2 } from './round.ts';

export const EARRING_NAMES = ['なし', '金のピアス', '銀のピアス', '金のリング', '銀のリング', 'パール'] as const;
/** 輪は、穴の位置よりこれだけ顔の側へ寄せる（耳の外の角から出たように見せない） */
const HOOP_IN = 0.2;
/** 輪の半径・線の太さ・穴に付く粒の直径・粒と輪のすき間（ふちの線をふくむ外のり） */
const HOOP_R = 1.75;
const HOOP_LINE = 0.66;
const HOOP_BEAD = 1.12;
const HOOP_GAP = 0.3;
/** 銀の輪だけに付ける、こい銀のふち（片側の太さ）と、その分太くした輪の線・粒。粒にはふちを付けない（粒は肌の上。ふちが付くと小さな輪に見えて、大小2つの輪をつないだ鎖に見える）。銀は肌・背景のどちらとも明るさが近いので、ふちが無いと小さく見たとき輪の下半分が背景にとけて消える（影は右下にしか出ず、小さい表示では描かれない） */
const HOOP_RIM = 0.16;
const RIM_LINE = 1;
const RIM_BEAD = 1.42;
const GOLD = '#D9B25A';
const SILVER = '#C4C9D0';
/** 銀の輪のふち（こい銀。うすいと、小さい表示で中の銀とまざった色が背景の青・灰と同じ明るさになって消える）。中と粒は銀のピアスと同じ銀 */
const SILVER_EDGE = mix(SILVER, INK, 0.75);
/** 真珠: 白い紙より白い玉（銀の粒と見分けられる・明るい肌の上でも玉の色で見える）と、その右下だけに付ける三日月の影（玉より暗い暖かい灰色）。線で一周かこむと、小さく見たとき線だけが残って、輪・ボタンに見える */
const PEARL = mix(WHITE, '#FFFFFF', 0.8);
const PEARL_SHADE = mix(PEARL, '#5A4632', 0.3);
/** 三日月のはし（玉のまん中から見た角。度。0 = 右・90 = 下）と、内のふちを引っこめる深さ（玉の半径に対する割合。まん中でいちばん太く、はしはとがって玉のふちで消える） */
const PEARL_ARC = [0, 90] as const;
const PEARL_DEEP = 0.92;

/** (hx, hy) = ピアスの穴（右。頭の座標。base.ts の lobe が耳と輪郭から決める） */
export function earring(kind: number, hx: number, hy: number): Shape[] {
  const both = (make: (s: 1 | -1) => Shape[]) => [...make(1), ...make(-1)];
  /** 右の耳の横の位置を、side の耳へ写す */
  const at = (s: 1 | -1, px: number) => r2(s === 1 ? px : 100 - px);
  /** 粒のピアス。頭の縦横比でたてにのびる分、よこ長にして、画面でまん丸にする */
  const stud = (r: number, c: string) => (s: 1 | -1): Shape[] => [oval(at(s, hx), hy, r, r2(r * 0.85), c)];
  /**
   * 輪: 耳たぶの穴に小さな粒が付き、輪はそのすぐ下に細いすき間（HOOP_GAP）をあけてぶら下がる。粒が輪にくっつくと、石の付いた指輪・ドアのたたき輪に、輪だけだと耳の角にはりつけたように見える。
   *   輪は切れ目の無い閉じた輪（切れ目がほおや耳たぶの上に出ると、C の形の金具に見える）。パスの1つ目の点（M だけ。何も描かない）は、ぶら下がる元の穴の位置
   */
  const hoop = (c: string, edge?: string) => (s: 1 | -1): Shape[] => {
    const [x, y] = [at(s, hx - HOOP_IN), r2(hy)];
    const [w, bead] = edge ? [RIM_LINE, RIM_BEAD] : [HOOP_LINE, HOOP_BEAD];
    const top = r2(hy + bead / 2 + HOOP_GAP + w / 2);
    const low = r2(top + HOOP_R * 1.9);
    const arc = `A${HOOP_R} ${r2(HOOP_R * 0.95)} 0 1 1`;
    const ring = (color: string, width: number) => line(`M${x} ${y} M${x} ${top} ${arc} ${x} ${low} ${arc} ${x} ${top} Z`, color, width);
    const knob = line(`M${x} ${y} L${r2(x - 0.1)} ${y} L${r2(x + 0.1)} ${y}`, c, bead);
    return edge ? [ring(edge, w), knob, flat(ring(c, r2(w - HOOP_RIM * 2)))] : [ring(c, w), knob];
  };
  /** 真珠: 白い玉と、玉の右下のふちに沿う三日月の影の2枚。光は左上から来るので、左右の耳とも影は右下 */
  const pearl = (s: 1 | -1): Shape[] => {
    const [x, rx, ry] = [at(s, hx), 1.35, 1.15];
    const on = (deg: number, k = 1) => `${r2(x + Math.cos((deg * Math.PI) / 180) * rx * k)} ${r2(hy + Math.sin((deg * Math.PI) / 180) * ry * k)}`;
    const [from, to] = PEARL_ARC;
    return [oval(x, hy, rx, ry, PEARL), flat(fill(`M${on(from)} A${rx} ${ry} 0 0 1 ${on(to)} Q${on((from + to) / 2, PEARL_DEEP)} ${on(from)} Z`, PEARL_SHADE))];
  };
  switch (kind) {
    case 1:
      return both(stud(1.05, GOLD));
    case 2:
      return both(stud(1.05, SILVER));
    case 3:
      return both(hoop(GOLD));
    case 4:
      return both(hoop(SILVER, SILVER_EDGE));
    case 5:
      return both(pearl);
    default:
      return [];
  }
}
