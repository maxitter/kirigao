/**
 * 役割: 上着の服の形（ブレザー・スーツ・ジャケットとTシャツ）。
 * 入出力: JACKETS = 服の番号 → 作る関数 (WearCtx) => Wear の表（9・11・19）
 */
import { fill, flat, line, mix, type Shape } from '../geom.ts';
import { INK } from '../palette.ts';
import { FLAP_SMALL, SHIRT_PANEL, STAND_IN, TIE_IN, TIE_KNOT, TIE_STRIPES } from './shirtParts.ts';
import type { Wear } from './types.ts';
import { BELOW, crease, GOLD, onto, RED } from './wearColor.ts';
import type { WearCtx } from './wearCtx.ts';
import { rim, TEE_PANEL, TEE_RIB } from './wearNeckline.ts';
import { both, buttons, pair, up } from './wearPaper.ts';

// ---- 上着 ----
/**
 * 上着のえり（右）。前の開きに沿い、左右が高さ 98 で合わさる。上えりと下えりの間に切れこみ。
 * 上のはしは、首の横（60・75.1）まで上げる: 中に着るシャツのえり（FLAP_SMALL。上のはし 60・75.6）の外のふちを、全部かくす。
 *   低い所（77.8）から始めると、シャツのえりの外の角が、上着のえりの上へ白くはみ出す（シャツのえりが上着より外にある絵になる）
 */
const LAPEL = 'M60 75.1 L66.6 79.8 L64.4 87.4 L61 87.8 L65 90.6 L50.2 99.8 L50.2 97.8 Z';
/** 上えりと下えりの縫い目（前の開きから切れこみまで）。切れこみの角（えりの紙は 0.3 ふとるので 61.8・88）をまたいで、はしを切れこみの上下のふちに沿って切る（角の手前で終わると、えりに置いた棒に見える） */
const GORGE = 'M56.2 83.2 L62.4 87.9 L61.8 88 L62.3 88.35 L61.5 88.45 L55.9 83.9 Z';
/** 上着のえりの内のふちの影 */
const LAPEL_IN = 'M60 74.9 Q53.7 85.9 50.1 98 L52 96 L60 78 Z';
/**
 * 前の合わせの線（上に重なった身ごろのふち）。えりの合わさった所（99.8）のすぐ下から紙の下のはしまで。ボタンはそのすぐ横。
 *   えりより下に残る前の開き（切りこみの底 101 まで）も、この線がふさぐ（中のシャツが、合わせ目にのぞかない）
 */
const FRONT_EDGE = `M50 100.5 C49.2 101.2 48.4 102.2 48.4 104 V${BELOW}`;
const JACKET_BUTTONS = [103.6, 114.6, 125.6] as const;

/** 校章の中のななめの帯（無地の盾は、警察のバッジやアイコンに見える）。はしは盾のふちで切る */
const CREST_BAND = 'M68.75 88.9 L70.3 88.35 L73.65 92.3 Q73.3 93.4 72.6 94.05 L68.75 90.9 Z';

/** 上着の3つ（ブレザー・スーツ・ジャケットとTシャツ）。inner = ネクタイ（無いときは中に T シャツ）・chest = 胸の飾り（肩の紙に貼る）・pip = ボタンの色 */
function jacket(k: WearCtx, inner: Shape[] | null, chest: Shape[], pip: string): Wear {
  const { plain, inside, collar, c, top } = k;

  return {
    ...plain,
    neckline: 'deep',
    under: [...(inner ? [fill(STAND_IN, inside), SHIRT_PANEL, ...inner, ...both(FLAP_SMALL, collar, 1)] : [up(TEE_PANEL, 0.8), TEE_RIB])],
    on: chest,
    front: [flat(line(FRONT_EDGE, crease(c), 0.9)), up(fill(buttons(1.25, 51.2, JACKET_BUTTONS), pip), 0.4), rim(LAPEL_IN, top), ...both(LAPEL, top, 1.3), flat(fill(pair(GORGE), crease(top)))],
  };
}

/** ブレザー（学校の制服） */
function blazer(k: WearCtx): Wear {
  const { c, tie } = k;
  // ブレザー（学校の制服）: しまのネクタイ・胸の校章・金ボタン
  return jacket(k, 
    [up(fill(TIE_IN, tie), 0.8), flat(fill(TIE_STRIPES, GOLD)), up(fill(TIE_KNOT, mix(tie, INK, 0.2)), 0.6)],
    [{ ...fill('M68.4 88.6 Q71.2 87.6 74 88.6 V91.6 Q73.8 94.2 71.2 95.2 Q68.6 94.2 68.4 91.6 Z', onto(c, GOLD)), s: mix(onto(c, GOLD), INK, 0.5), w: 0.7 } as Shape, fill(CREST_BAND, onto(onto(c, GOLD), RED))],
    onto(c, GOLD),
  );
}

/** スーツ */
function suit(k: WearCtx): Wear {
  const { c, ink, tie } = k;
  // スーツ: 無地のネクタイ・胸ポケットの切りこみ
  return jacket(k, [up(fill(TIE_IN, tie), 0.8), up(fill(TIE_KNOT, mix(tie, INK, 0.2)), 0.6)], [fill('M68 91.6 L75.4 90.2 V92 L68 93.4 Z', crease(c))], mix(c, ink, 0.5));
}

/** ジャケットとTシャツ */
function jacketTee(k: WearCtx): Wear {
  const { c, ink } = k;
  // ジャケットとTシャツ: 上着の前をあけて、中に丸首の T シャツ
  return jacket(k, null, [], mix(c, ink, 0.5));
}

export const JACKETS: ReadonlyMap<number, (k: WearCtx) => Wear> = new Map([[9, blazer], [11, suit], [19, jacketTee]]);
