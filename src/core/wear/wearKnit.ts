/**
 * 役割: ニット類の服の形（カーディガン・ニット）。
 * 入出力: KNITS = 服の番号 → 作る関数 (WearCtx) => Wear の表（12・16）
 */
import { NECKLINES } from '../base.ts';
import { fill, flat, flip, line, mix, pathPoints, sym } from '../geom.ts';
import { r2 } from './round.ts';
import type { Wear } from './types.ts';
import { BELOW, crease, mark } from './wearColor.ts';
import type { WearCtx } from './wearCtx.ts';
import { rib, sides, TEE_PANEL, TEE_RIB } from './wearNeckline.ts';
import { bandCaster, buttons, up } from './wearPaper.ts';

/** カーディガンの前立ての右半分（影を落とす紙。同上） */
const CARDIGAN_BAND = `M60 79 C58.4 83.6 54 87.8 50 90.9 V${BELOW} H52.1 V98 Q52.1 96.7 52.8 96 C57 92 61.8 86.2 63.4 79.5 Z`;
/**
 * 縄編み（x = まん中・side = ねじれの向き 1 か -1）。太い束がななめに重なっていく形: 同じ向きの S の字の束を、肩の線から紙の下のはしまですき間少なく並べる（輪をつなぐと、くさり・ネックレスに見える。葉の形を左右から出すと、草の飾りに見える）
 */
const cable = (x: number, side: number) => Array.from({ length: 16 }, (_, i) => {
  const y = 71 + 4.05 * i;
  const at = (dx: number, dy: number) => `${r2(x + side * dx)} ${r2(y + dy)}`;
  return `M${at(2.2, 0)} C${at(3.7, 1)} ${at(3.4, 2.9)} ${at(2.1, 3.6)} C${at(0.4, 4.5)} ${at(-0.6, 6.3)} ${at(-2.2, 6.9)} C${at(-3.7, 5.9)} ${at(-3.4, 4)} ${at(-2.1, 3.3)} C${at(-0.4, 2.4)} ${at(0.6, 0.6)} ${at(2.2, 0)} Z`;
}).join(' ');
/** 縄編みの束の間のみぞ（束の後ろに敷く暗い帯。束の間にだけ細く見える） */
const cableBed = (x: number) => `M${x - 2.1} 74 H${x + 2.1} V${BELOW} H${x - 2.1} Z`;
/** ニットのえりのたての筋（切りこみの線から外へ） */
const KNIT_TICKS = (() => {
  // 切りこみの線（右半分。前の中心からえりの付け根へ）の点と、そこから外への向き
  const pts = pathPoints(NECKLINES.wide, 14)[0];
  return pts.slice(0, -1).filter((_, i) => i % 2 === 0).map(([x, y], i) => {
    const [ax, ay] = pts[Math.max(0, i * 2 - 1)];
    const [bx, by] = pts[i * 2 + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const [ox, oy] = i ? [(ay - by) / len, (bx - ax) / len] : [0, 1];
    const tick = `M${r2(x + ox * 0.6)} ${r2(y + oy * 0.6)} L${r2(x + ox * 2)} ${r2(y + oy * 2)}`;
    return i ? `${tick} ${flip(tick)}` : tick;
  }).join(' ');
})();

/** カーディガン */
function cardigan(k: WearCtx): Wear {
  const { plain, edge } = k;
  // カーディガン: 前のあきに沿う太いふち（前立て）。ボタンはその帯のまん中に、V の先から等間隔に並ぶ
  // 帯の外のふちは、肩の紙の切りこみ（open）より外を通る（つなぎ目に、中のシャツが点になってのぞかない）
  const band = fill(sym(`M50 90.9 C54 87.8 58.4 83.6 60 79 L63.4 79.5 C61.8 86.2 57 92 52.8 96 Q52.1 96.7 52.1 98 V${BELOW} H50`), edge);
  return {
    ...plain,
    neckline: 'open',
    under: [up(TEE_PANEL, 0.8), TEE_RIB],
    front: [
      bandCaster(CARDIGAN_BAND, edge, 0.6, 0),
      flat(band),
      up(fill(buttons(1.05), mix(edge, mark(edge), 0.75)), 0.4),
    ],
  };
}

/** ニット */
function knit(k: WearCtx): Wear {
  const { plain, c, top, edge } = k;
  // ニット: リブの筋のある太めのえり・胸に縄編み2本
  return {
    ...plain,
    neckline: 'wide',
    front: [sides(top), flat(line(KNIT_TICKS, edge, 0.6))],
    on: [fill(`${cableBed(32)} ${cableBed(68)}`, crease(c, 0.26)), fill(`${cable(32, 1)} ${cable(68, -1)}`, mix(c, top, 0.85)), rib('wide', top, 2.6)],
  };
}

export const KNITS: ReadonlyMap<number, (k: WearCtx) => Wear> = new Map([[12, cardigan], [16, knit]]);
