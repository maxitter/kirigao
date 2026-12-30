/**
 * 役割: シャツ類の服の形（シャツ・シャツとネクタイ・セーラー服・ポロシャツ・ブラウス・チェックシャツ）。
 * 入出力: SHIRTS = 服の番号 → 作る関数 (WearCtx) => Wear の表（3・4・8・18・20・21）
 */
import { fill, flat, line, mix, type Shape, soft } from '../geom.ts';
import { INK, isLight } from '../palette.ts';
import { CHECK_BANDS, CHECK_LINES, FLAP, FLAP_CHECK, FLAP_IN, FLAP_POLO, FLAP_ROUND, FLAP_TIE, PLACKET, ROUND_IN, SAILOR_LINES, STAND_IN, TIE_KNOT, TIE_LONG } from './shirtParts.ts';
import type { Wear } from './types.ts';
import { BELOW, crease, seam, SHIRT } from './wearColor.ts';
import type { WearCtx } from './wearCtx.ts';
import { rim } from './wearNeckline.ts';
import { both, BUTTON_Y, buttons, pair, pips, up } from './wearPaper.ts';

/** シャツ */
function shirt(k: WearCtx): Wear {
  const { plain, c, top, ink } = k;
  // シャツ: 前立ての帯に、ボタンが等間隔に並ぶ
  return {
    ...plain,
    under: [fill(FLAP_IN, crease(top))],
    on: [fill(PLACKET, seam(c, 0.16)), fill(buttons(0.95), mix(c, ink, 0.85))],
    front: both(FLAP, top, 1.3),
  };
}

/** シャツとネクタイ */
function tieShirt(k: WearCtx): Wear {
  const { plain, collar, inside, onWhite } = k;
  return {
    ...plain,
    body: SHIRT,
    under: [fill(STAND_IN, inside)],
    front: [up(fill(TIE_LONG, onWhite), 1), up(fill(TIE_KNOT, mix(onWhite, INK, 0.22)), 0.8), ...both(FLAP_TIE, collar, 1.3)],
  };
}

/** セーラー服 */
function sailor(k: WearCtx): Wear {
  const { plain, c, top, ink, tie } = k;
  // セーラー服: 肩まで広がるえりに2本の線・小さな結び目と、下へひらく2枚のたれ
  return {
    ...plain,
    body: SHIRT,
    // えりの V は浅め。結び目が、あごの長い輪郭（体を 4.5 下げる）でも枠の中に見える
    neckline: 'sailor',
    front: [
      rim('M60.2 78 Q54.2 82.2 50 87.8 L50 90 L60.6 81 Z', isLight(c) ? top : c),
      ...both('M60.2 78.2 L75.4 82.6 C69.6 88.4 62 93 52.6 96 L50.2 92.4 L50.2 88 Z', isLight(c) ? top : c, 1.3),
      flat(fill(SAILOR_LINES, ink)),
      up(soft(pair('M50 92.6 C53 94 56.4 96.2 58.4 98.4 L53 99.4 C52 97 51 95 50 92.6 Z'), tie, 0.6), 0.9),
      up(soft('M48 90.6 Q50 89.8 52 90.6 L51.6 94 Q50 94.6 48.4 94 Z', mix(tie, INK, 0.2), 0.6), 0.6),
    ],
  };
}

/** ポロシャツ */
function polo(k: WearCtx): Wear {
  const { plain, c, top, ink } = k;
  // ポロシャツ: 小さいえり・えりの合わせ目から始まる短い前立てにボタン2つ
  return {
    ...plain,
    under: [fill(FLAP_IN, crease(top))],
    on: [fill('M47.8 84 H52.2 V97.4 H47.8 Z', seam(c, 0.16)), fill(pips([[50, 88.6], [50, BUTTON_Y]], 0.9), mix(c, ink, 0.85))],
    front: both(FLAP_POLO, top, 1.2),
  };
}

/** ブラウス */
function blouse(k: WearCtx): Wear {
  const { plain, c, collar, inside } = k;
  // ブラウス: 白い丸えり・前立てに小さなボタン
  return {
    ...plain,
    under: [fill(ROUND_IN, inside)],
    on: [line(`M50 85 V${BELOW}`, crease(c), 0.7), fill(buttons(0.95), isLight(c) ? mix(c, INK, 0.45) : collar)],
    // 左右のえりはまん中でふれる。境を細い線で見せる（線が無いと、1枚のよだれかけに見える）
    front: [...both(FLAP_ROUND, collar, 1.2), flat(line('M50 84.8 V86.7', inside, 0.4))],
  };
}

/** チェックシャツ */
function checkShirt(k: WearCtx): Wear {
  const { plain, c, top, ink } = k;
  // チェックシャツ: たて・よこ同じはば・同じ間かくの帯が交わる。えりも同じチェック（ななめ）
  return {
    ...plain,
    under: [fill(FLAP_IN, crease(top))],
    on: [
      fill(CHECK_BANDS, mix(c, ink, 0.62)),
      { ...fill(CHECK_BANDS, mix(c, ink, 0.32)), rule: 'evenodd' } as Shape,
      line(CHECK_LINES, mix(c, ink, 0.55), 0.6),
      // 前立ても同じ布: 柄はそのまま通し、両わきの影の線だけで見せる（無地の帯をのせると、柄がまん中で断ち切られる）
      line(`M48 84 V${BELOW} M52 84 V${BELOW}`, crease(c, 0.3), 0.5),
      fill(buttons(0.95), mix(c, ink, 0.95)),
    ],
    front: [...both(FLAP, top, 1.3), flat(fill(FLAP_CHECK, mix(top, ink, 0.62))), flat({ ...fill(FLAP_CHECK, mix(top, ink, 0.32)), rule: 'evenodd' } as Shape)],
  };
}

export const SHIRTS: ReadonlyMap<number, (k: WearCtx) => Wear> = new Map([[3, shirt], [4, tieShirt], [8, sailor], [18, polo], [20, blouse], [21, checkShirt]]);
