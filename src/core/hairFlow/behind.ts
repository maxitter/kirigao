/**
 * 役割: うしろ髪の面に重ねる毛束と、その色付け。どちらを重ねるかは、うしろ髪の札（pattern/sideData.ts の strands）で決まる
 * 入出力: STRANDS[札] → 毛束の並び / paint(strands, color, layer) → 描く図形（2色を左右の組ごとに交互に使う）
 */
import { ribbon, type Shape } from '../geom.ts';
import type { BackSide } from '../pattern/sideData.ts';
import type { Strand } from './sheet.ts';

/** うしろ髪（頭のうしろから、まっすぐ下ろす） */
const BACK_DOWN: Strand[] = [17, 83, 25, 75, 33, 67].map((x) => ({ spine: [[50 + (x - 50) * 0.5, 15], [x, 48], [x + (x > 50 ? 1.2 : -1.2), 104]] as const, w: 11, tip: 0.8 }));
/** うしろ髪（波うつ） */
const BACK_WAVE: Strand[] = [17, 83, 25, 75, 33, 67].map((x) => {
  const s = x > 50 ? 1 : -1;
  return { spine: [[50 + (x - 50) * 0.5, 15], [x, 44], [x + s * 3, 60], [x - s * 2.5, 76], [x + s * 3, 92], [x, 106]] as const, w: 11, tip: 0.7 };
});

export const STRANDS: Readonly<Record<NonNullable<BackSide['strands']>, Strand[]>> = { down: BACK_DOWN, wave: BACK_WAVE };

export const paint = (strands: Strand[] | undefined, c: string, layer: string): Shape[] =>
  (strands ?? []).map((s, i) => {
    const f = (i >> 1) % 2 ? c : layer;
    return { k: 'p', d: ribbon(s.spine, s.w, { root: s.root, tip: s.tip }), f, s: f, w: 0.4 };
  });
