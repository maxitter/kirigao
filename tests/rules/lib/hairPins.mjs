// 役割: 髪に留めるかざりの置き方（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import assert from 'node:assert/strict';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { FRONT_NAMES } from '../../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../../src/core/hats.ts';
import { bareT, HAIR_T } from '../../../src/core/pattern/seatSpace.ts';
import { every } from './hairBase.mjs';
import { tagged } from './hairTags.mjs';

export const SEAT_RES = 8;
/** 髪の紙（刈った面は 髪に 数えない） */
export const HAIR_KEY = /^hair(?!Shaved)/;
/** かぶり物の 置き方だけを 替えた絵。to(いまの置き方) → 置き方 */
export const reseat = (art, to) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hat' ? { ...g, t: to(g.t) } : g)) });
/** かぶり物の 置き方のうち、その前髪に 合わせた ずらし（いつもの 置き方の うしろに 足された 分。無ければ 空の文字） */
export const seatIn = (t) => { const base = [HAIR_T, bareT()].find((b) => t.startsWith(b)); assert.ok(base, `知らない 置き方: ${t}`); return t.slice(base.length).trim(); };
export const seatFor = (art) => seatIn(art.groups.find((g) => g.key === 'hat').t);
/** その前髪だけの ずらしを 外した絵（いつもの置き方） */
export const unseat = (art, kind, front) => reseat(art, (t) => { const own = seatIn(t); assert.ok(own, `${HAT_NAMES[kind]} × ${FRONT_NAMES[front]}: ずらしが 使われていない（${t}）`); return t.slice(0, -own.length - 1); });
export const PINS = tagged('hat', 'pin');
/** 前髪の全部 × うしろ髪 なし・ロング（かぶり物を 描かない組は のぞく） */
export const seatHeads = (kind) => [0, 7].flatMap((back) => every('front').map((front) => ({ ...BASE, hat: kind, front, back }))).filter((face) => faceArt(face).groups.some((g) => g.key === 'hat'));
