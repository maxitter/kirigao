/**
 * 役割: 服のうしろの布（パーカーのフードなど）を、うしろ髪と輪郭に合わせて「輪のうしろにしまう」かを決める。
 * 入出力: hoodFit(wear, back, shape) → fit（wear.ts の wear の4つ目の引数。0 = そのまま・1 = 画面の右をしまう・2 = 左をしまう・3 = 両方）
 *   うしろに布の無い服（hasBackCloth が false）は、いつも 0
 *   hasBackCloth(wear) → 服の札「うしろに布がある」（形から決まる。服の behind に紙があるか）
 *   clothLeft(wear, back, shape) → 束の外に残る布の太さ [右, 左] / clothOf・hairOn → 測るのに使う升目（どちらも点検が読む）
 * 決まり（型紙の約束 3）: 布を束の横で測り、束の外に残るはばが 1.5 より細い側だけをしまう（pattern/strandCloth.ts）。髪・服・輪郭ごとの表は持たない。
 *   組ごとに1回だけ測って控える（色・表情を替えても測り直さない）。帽子・ひげは見ない（うしろ髪は、帽子なしの形で測る）
 */
import { headPath, HEAD_SX, HEAD_SY, HEAD_T, neck, shoulders } from './base.ts';
import { matOf } from './bounds.ts';
import { fill, pathPoints, type Shape } from './geom.ts';
import { back as hairBack } from './hairBack.ts';
import { ready } from './pattern/ready.ts';
import { sheetsOf, strandsOf, thinBeside, tucks, type Sheets, type Strands } from './pattern/strandCloth.ts';
import type { Area } from './pattern/strandGrid.ts';
import { HOOD_TUCK_LEFT, HOOD_TUCK_RIGHT, wear as wearOf } from './wear.ts';

/** 形だけを測るので、色は何でもよい */
const INK = '#000000';
const cloths = new Map<number, boolean>();
export function hasBackCloth(wear: number): boolean {
  let has = cloths.get(wear);
  if (has === undefined) cloths.set(wear, (has = wearOf(wear, INK, 0).behind.length > 0));
  return has;
}
/** 輪郭の紙を、枠の座標で */
const HEAD_M = matOf(HEAD_T)!;
const headShape = (shape: number): Shape =>
  fill(pathPoints(headPath(shape), 12).map((l) => `M${l.map(([x, y]) => `${x * HEAD_SX + HEAD_M[4]} ${y * HEAD_SY + HEAD_M[5]}`).join(' L')} Z`).join(' '), INK);

/** 服の布と、その手前の紙の升目 [右, 左]。fit = しまい方（点検が、しまった形も測る） */
export function clothOf(wear: number, shape: number, fit = 0): readonly Sheets[] {
  const w = wearOf(wear, INK, shape, fit);
  const cover = [...neck(INK, w.drop), ...w.under, fill(shoulders(w.neckline, w.drop), INK), ...w.front, headShape(shape)];
  return sheetsOf(w.behind, cover);
}
/** うしろ髪の、布の手前に下がる束と、布のうしろの髪の升目 [右, 左] */
export function hairOn(back: number, area: Area): readonly Strands[] {
  const hair = hairBack(back, INK, INK);
  return strandsOf([...hair.shoulder, ...hair.over], hair.behind, area);
}
/** 直前に測った布・髪の控え（選ぶ画面は、片方を替えながら並べる。升目は大きいので1つだけ） */
let lastCloth: { key: string; sheets: readonly Sheets[] } | undefined;
let lastHair: { key: string; strands: readonly Strands[] } | undefined;
/** 布の外に残る太さ [右, 左] */
export function clothLeft(wear: number, back: number, shape: number): number[] {
  // 肩に下がる束の無い髪（おだんご・えりあしなど）は、測らない
  const { shoulder, over } = hairBack(back, INK, INK);
  if (!shoulder?.length && !over.length) return [0, 0];
  const cloth = `${wear}|${shape}`;
  if (lastCloth?.key !== cloth) lastCloth = { key: cloth, sheets: clothOf(wear, shape) };
  const { sheets } = lastCloth;
  const { area } = sheets[0];
  const hair = `${back}|${area.x} ${area.y} ${area.cols} ${area.rows}`;
  if (lastHair?.key !== hair) lastHair = { key: hair, strands: hairOn(back, area) };
  const { strands } = lastHair;
  return sheets.map((s, i) => thinBeside(s, strands[i]));
}

const fits = new Map<string, number>();
export function hoodFit(wear: number, back: number, shape: number): number {
  if (!back || !hasBackCloth(wear)) return 0;
  const key = `${wear}|${back}|${shape}`;
  let fit = fits.get(key);
  if (fit === undefined) {
    fit = ready('hood', [wear, back, shape], () => {
      const [right, left] = clothLeft(wear, back, shape);
      return (tucks(right) ? HOOD_TUCK_RIGHT : 0) + (tucks(left) ? HOOD_TUCK_LEFT : 0);
    });
    fits.set(key, fit);
  }
  return fit;
}
