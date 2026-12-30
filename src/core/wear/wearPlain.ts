/**
 * 役割: そのほかの服の形（Tシャツ・Vネック・ボーダー・オーバーオール・ユニフォーム・ゆかた）。
 * 入出力: PLAIN_WEARS = 服の番号 → 作る関数 (WearCtx) => Wear の表（0・1・2・13・14・15）
 */
import { fill, flat, line, mix, sym } from '../geom.ts';
import { isLight, WHITE } from '../palette.ts';
import type { Wear } from './types.ts';
import { apart, BELOW, crease, GOLD, NAVY, NEAR, onto, seam, SHIRT } from './wearColor.ts';
import type { WearCtx } from './wearCtx.ts';
import { rib, sides } from './wearNeckline.ts';
import { pair, pips, up } from './wearPaper.ts';

/** Tシャツ */
function tee(k: WearCtx): Wear {
  const { plain, edge } = k;
  return { ...plain, on: [rib('crew', edge)], front: [sides(edge)] };
}

/** Vネック */
function vneck(k: WearCtx): Wear {
  const { plain, edge } = k;
  return { ...plain, neckline: 'v', on: [rib('v', edge)], front: [sides(edge)] };
}

/** ボーダー */
function border(k: WearCtx): Wear {
  const { plain, c, edge, ink } = k;
  return {
    ...plain,
    front: [sides(edge)],
    on: [line('M-16 90 H116 M-16 95 H116 M-16 100 H116 M-16 105 H116 M-16 110 H116 M-16 115 H116 M-16 120 H116 M-16 125 H116 M-16 130 H116', mix(c, ink, 0.86), 2.3), rib('crew', edge)],
  };
}

/** オーバーオール */
function overalls(k: WearCtx): Wear {
  const { plain, c, top, edge } = k;
  // オーバーオール: 肩ひもは肩を越えて背中へ。布は胴だけをおおう（腕は中の T シャツ）: 胸あてはわきの下で胴のはばまで広がって、下までまっすぐ。胸ポケットと前の縫い目
  const body = apart(c, SHIRT) < NEAR ? NAVY : SHIRT;
  const trim = seam(body, 0.18);
  return {
    ...plain,
    body,
    on: [rib('crew', trim)],
    front: [
      sides(trim),
      up(fill(sym(`M50 89.6 H66.6 Q67.6 89.6 67.7 90.6 C68.2 97 71.4 101.6 75.6 105.4 C79 108.6 80.6 112 80.6 118 V${BELOW} H50`), c), 1.2),
      flat(line(`M42 93 H58 V104.4 Q58 107 55.4 107 H44.6 Q42 107 42 104.4 V93 M50 107 V${BELOW}`, edge, 0.8)),
      // ひもの上のはしは、肩の線（base.ts の SHOULDER）にぴったりそろえる（間に中のシャツを残さない）
      up(fill(pair('M67 80.20 L69.5 80.77 L72 81.41 L66 93.4 Q64 94.6 62 93.4 Z'), top), 0.8),
      up(fill(pips([[36, 91.8], [64, 91.8]], 1.1), onto(top, GOLD)), 0.4),
    ],
  };
}

/** ユニフォーム（スポーツ） */
function uniform(k: WearCtx): Wear {
  const { plain, onWhite } = k;
  // ユニフォーム（スポーツ）: 袖の色が変わる切りかえ・えりのふち・胸の番号。服の色の紙に、白い胴を1枚のせる（白い紙にえり・袖の色をのせると、えりのきわに白いふちが点々とのぞく）。胴の上の角はえりの外のふち（肩の線より下）で終わる: 肩の上では袖の色がえりにじかにつながる
  return {
    ...plain,
    body: onWhite,
    front: [sides(onWhite)],
    on: [
      fill(sym(`M50 87.3 C55.6 87.3 60.2 85 62 81 C66.8 86 73.8 91.8 79 99 C80.6 101.4 81 104 81 108 V${BELOW} H50`), SHIRT),
      line('M44 91.6 L46 90.4 V98.8 V90.4 Z M50.6 92.6 Q50.6 90.4 53 90.4 Q55.4 90.4 55.4 92.6 V96.6 Q55.4 98.8 53 98.8 Q50.6 98.8 50.6 96.6 Z', onWhite, 1.7),
    ],
  };
}

/** ゆかた */
function yukata(k: WearCtx): Wear {
  const { plain, c, ink } = k;
  // ゆかた: 左右同じ色・同じはばのえりが、首に沿って曲がりながら合わさる。右前（見る人から「y」の字）: 下になるえり → 上になるえり
  const band = isLight(c) ? mix(c, NAVY, 0.66) : mix(c, WHITE, 0.45);
  return {
    ...plain,
    neckline: 'open',
    on: [line(Array.from({ length: 19 }, (_, i) => `M${5 + 5 * i} 74 V${BELOW}`).join(' '), mix(c, ink, 0.26), 0.8)],
    front: [
      flat(fill('M40 78.8 C43.2 84.3 46.6 89.4 50.2 94 L52.4 96.6 L50 97 L39.6 82 Z', crease(band))),
      up(fill('M40 79.1 C42.6 84.6 46 90 49.6 94.8 L52 97.6 L47.8 99.7 C43 94.4 38.2 88.4 35.8 79.6 Z', band), 0.8),
      // 上になるえりは、交わった所から胴の内側を下りる（下のはしは胴のはば 19 〜 81 の内。寝かせて袖の所までやると、肩から掛けた帯に見える）
      // その内のふちの影: 首の横から重なりを通って紙の下のはしまでひと続き
      flat(fill(`M60 78.8 C51.7 94.3 36.9 113.1 23.3 ${BELOW} H27 C40 113.8 54 95 62 79.8 Z`, crease(band))),
      up(fill(`M60 79.1 C52.4 94.7 37.6 113.6 24 ${BELOW} H29.6 C42.8 113.9 57 95.3 64.2 79.6 Z`, band), 1.2),
    ],
  };
}

export const PLAIN_WEARS: ReadonlyMap<number, (k: WearCtx) => Wear> = new Map([[0, tee], [1, vneck], [2, border], [13, overalls], [14, uniform], [15, yukata]]);
