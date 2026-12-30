/**
 * 役割: パーカー（おろしたフード）の形。
 * 入出力: HOOD = 服の番号 → 作る関数 (WearCtx) => Wear の表（5）/ HOOD_TUCK_RIGHT・HOOD_TUCK_LEFT（うしろの布をしまう半分。hoodFit.ts が、測って決める時に使う）
 */
import { fill, flat, flip, mirrorBack, mix, soft, sym } from '../geom.ts';
import { isLight } from '../palette.ts';
import { r2 } from './round.ts';
import type { Wear } from './types.ts';
import { apart, crease, over } from './wearColor.ts';
import type { WearCtx } from './wearCtx.ts';
import { caster, pair, pips, up } from './wearPaper.ts';

/**
 * パーカーのフード（おろした形。正面）。どれも右半分・体を下げる前の座標。
 *   ゆったり低くたれる形にする。うしろの布と輪の上があごの高さ（61）まで上がり、はばも頭と同じだと、フードに見えない（えりの付け根は 79.2）。
 *   HOOD_BAND   = 首のうしろから回って、肩から胸へ深くたれる輪。上のはしは首のふち（x 60）の高さ 71.6 〜 75.6（首のうしろへ回るように見える）・
 *                 いちばん開く所は高さ 82 あたり（はば 42）・胸のまん中の高さ 93.6 〜 100.2 で合わさる
 *   HOOD_INSIDE = フードの内がわの暗い面。肩の紙に刷る（肩の紙の形で切り抜かれる）ので、首の切りこみの下から輪までの三日月に見える
 *   HOOD_MOUND  = 首のうしろから肩の上に低くのる布。上のはしは高さ 73.4（あごより 12 下）・はばは首の2.6倍。首の横では、輪と首の間にこの布が見える
 *   HOOD_FOLD   = のる布の折り目1本。輪のうしろから出て、外のふちと同じ向きに曲がり、両はしが細く消える
 */
const HOOD_BAND = 'M60 71.6 C67 72.2 71.2 77 71 82.6 C70.4 91.4 61 97.8 50 100.2 L50 93.6 C58 91.8 65 87.6 66 82.4 C66.4 78.6 64 75.8 60 75.6 Z';
/**
 * 輪の影を落とす紙（右半分）: 輪の上のはし（首の横）を、首のふち（x 60）から 1.2 引っこめた形（x 61.2 から始まる）。この上に、影なしの見える紙（HOOD_BAND）を重ねる。
 *   紙の影は右へ 1.1・左へ 0.5 まで届く（paper.ts の3層）。そのまま影を付けると、左の輪だけ首の肌に影の帯が落ちる。1.2 引っこめると左右とも届かない。
 *   形は HOOD_BAND の2本の曲線（外のふち・内のふち）を x 61.2 の所で切った残り（同じ曲線の上なので、見える紙からはみ出さない。HOOD_BAND を変えたらここも切り直す）。線は見える紙（0.6）より少し細い 0.5（座標の丸めの分だけ内へ入れる）
 */
const HOOD_CAST = 'M61.2 71.75 C67.48 72.76 71.19 77.33 71 82.6 C70.4 91.4 61 97.8 50 100.2 L50 93.6 C58 91.8 65 87.6 66 82.4 C66.36 79 64.47 76.4 61.2 75.75 Z';
const HOOD_INSIDE = 'M50 85 C55.4 84.2 59.6 81.4 60 77.4 L60 75.2 L61 75.2 C64.8 76.4 67 79.2 66.8 82.6 C66 88 58.6 92.6 50 94.6';
const HOOD_MOUND = 'M50 73.4 L60 73.4 C66 73.2 71.6 75.6 74.2 79.4 C75.2 80.8 75.7 82.2 75.9 83.8 L50 90';
const HOOD_FOLD = 'M65.4 74.6 C69 76 71.6 78.6 72.8 81.8 C70.8 79 68.4 76.6 65.4 74.6 Z';
/**
 * うしろの布を輪のうしろにしまった形（右半分）: 外のふちが、輪の外のふち（HOOD_BAND の1本目の曲線）より 0.4 〜 0.6 内がわを通る。
 *   輪の外には見えず、輪の開きの中（首の横）には、そのままの形と同じに見える。
 *   使うのは、肩に下がる束（三つ編み・おさげ・編みおろし）やはねた毛先のわきに、布が細くのぞく組だけ（どの髪・輪郭で使うかは、hoodFit.ts が形から測って決める）。
 *   ふだんはそのまま（fit 0）。fit = しまう半分（HOOD_TUCK_RIGHT = 画面の右・HOOD_TUCK_LEFT = 画面の左）の足し算。しまった半分は折り目も出さない
 */
const HOOD_MOUND_TUCK = 'M50 73.4 L60 73.4 C66.6 73.6 70.6 77.4 70.4 82.6 L50 90';
export const [HOOD_TUCK_RIGHT, HOOD_TUCK_LEFT] = [1, 2] as const;
const hoodMound = (fit: number) =>
  fit ? `${fit & HOOD_TUCK_RIGHT ? HOOD_MOUND_TUCK : HOOD_MOUND}${mirrorBack(fit & HOOD_TUCK_LEFT ? HOOD_MOUND_TUCK : HOOD_MOUND)}Z` : sym(HOOD_MOUND);
const hoodFolds = (fit: number) => [fit & HOOD_TUCK_RIGHT ? '' : HOOD_FOLD, fit & HOOD_TUCK_LEFT ? '' : flip(HOOD_FOLD)].filter(Boolean).join(' ');
/** 影の線のこさ（crease の割合）: 折り目（たまる布より）・内がわの暗い面（服の色より） */
const [HOOD_CREASE, HOOD_IN] = [0.12, 0.44];
/**
 * たまる布の色: 輪と同じ布の続きに見えるように、輪の色（over）を影の色へわずかに寄せる（奥にある分だけ暗い）。明るさの順は輪 ＞ たまる布 ＞ 内がわ。
 *   そのままでは肩の紙とほとんど同じ色になる服（グレー・むらさき）だけは、服の色より少し暗くする（肩の線が消えると、肩の筋肉に見える）
 */
export const SHOULDER_GAP = 14;
const hoodBack = (c: string) => {
  const near = mix(over(c), crease(c), isLight(c) ? 0.3 : 0.2);
  return apart(near, c) >= SHOULDER_GAP ? near : crease(c, 0.1);
};
/** ひもの穴の高さ（輪が合わさる所のはばのまん中）・穴の左右の位置（まん中から）・ひもの長さ */
const [HOOD_HOLE, HOOD_HOLE_X, HOOD_CORD] = [96.8, 3.8, 6.4];

/** パーカー */
function hoodie(k: WearCtx): Wear {
  const { plain, c, top, ink, fit } = k;
  // パーカー: 肩から胸へたれる輪・輪の中の暗い内がわ・肩の上に低くのる布の3つで、おろしたフードに見せる（形とわけは HOOD_BAND の説明）。
  //   ひも2本は、輪が合わさる所の穴から下がる
  const cloth = hoodBack(c);
  const [x, y, end] = [HOOD_HOLE_X, HOOD_HOLE, HOOD_HOLE + HOOD_CORD];
  const folds = hoodFolds(fit);
  return {
    ...plain,
    neckline: 'hood',
    behind: [soft(hoodMound(fit), cloth, 0.6), ...(folds ? [flat(fill(folds, crease(cloth, HOOD_CREASE)))] : [])],
    on: [fill(sym(HOOD_INSIDE), crease(c, HOOD_IN))],
    front: [
      caster(HOOD_CAST, HOOD_CAST, top, 1, 0.5),
      flat(soft(pair(HOOD_BAND), top, 0.6)),
      flat(fill(pips([[50 - x, y], [50 + x, y]], 0.95), crease(top, 0.5))),
      up(fill(pair(`M${r2(49.5 + x)} ${y} H${r2(50.5 + x)} L${r2(51 + x)} ${r2(end)} C${r2(51.8 + x)} ${r2(end + 0.4)} ${r2(51.9 + x)} ${r2(end + 2.4)} ${r2(50.9 + x)} ${r2(end + 2.4)} C${r2(49.8 + x)} ${r2(end + 2.4)} ${r2(49.6 + x)} ${r2(end + 0.6)} ${r2(50.1 + x)} ${r2(end)} Z`), ink), 0.5),
    ],
  };
}

export const HOOD: ReadonlyMap<number, (k: WearCtx) => Wear> = new Map([[5, hoodie]]);
