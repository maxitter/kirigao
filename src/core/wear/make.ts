/**
 * 役割: 服の組み立て。服の番号から、種類ごとの形の関数を選んで呼び、体を下げた分だけ図形を下げる。
 * 入出力: wear(kind, color, shape, fit = 0) → Wear（入出力の詳細は wear.ts の冒頭）
 */
import { bodyDrop } from '../base.ts';
import { lower, type Shape } from '../geom.ts';
import type { Wear } from './types.ts';
import { wearCtx } from './wearCtx.ts';
import { HOOD } from './wearHood.ts';
import { JACKETS } from './wearJacket.ts';
import { KNITS } from './wearKnit.ts';
import { NECK_WRAP_WEARS } from './wearNeckWrap.ts';
import { PLAIN_WEARS } from './wearPlain.ts';
import { SHIRTS } from './wearShirts.ts';

/** 服（体を下げたあとの図形。入出力は冒頭） */
export function wear(kind: number, c: string, shape: number, fit = 0): Wear {
  const drop = bodyDrop(shape);
  const made = cut(kind, c, shape, drop, fit);
  if (!drop) return made;
  const down = (list: Shape[]) => list.map((s) => lower(s, drop));
  return { ...made, drop, behind: down(made.behind), under: down(made.under), on: down(made.on), front: down(made.front) };
}
/** 服の形（体を下げる前の座標で作る。あごの高さも、下げる前の座標に直して比べる） */
const MAKERS = new Map([...PLAIN_WEARS, ...SHIRTS, ...HOOD, ...NECK_WRAP_WEARS, ...JACKETS, ...KNITS]);
function cut(kind: number, c: string, shape: number, drop: number, fit: number): Wear {
  const k = wearCtx(kind, c, shape, drop, fit);
  return MAKERS.get(kind)?.(k) ?? k.plain;
}
