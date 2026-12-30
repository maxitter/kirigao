// 役割: つなぎの紙と顔のふちの間の、細い肌（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import assert from 'node:assert/strict';
import { paint } from '../../../src/audit/auditPaint.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { coversEars } from '../../../src/core/hairBack.ts';
import { every } from './hairBase.mjs';
import { CHEEK_TURN_SKIN } from './hairInner.mjs';

/**
 * うしろ髪 46: つなぎの紙に 足す紙（ほおを おおう紙・姫カットの 角を 丸める紙）と 顔のふちの 間に、肌が 細く のぞかない。
 *   足す紙の 外のふちを 顔のふち ちょうどで 止めると、折れ線で 測った ふちと 本当の ふち（曲線）の 差（0.02 ほど）だけ 肌が 残り、ふつうの大きさで 髪の上の 明るい 点線に 見える（再点検 3 人が 同じ指摘）。
 *   測り方: 右のほお（SLIVER_BOX）を 細かく 塗り、横に「いちばん手前の髪（hairFrontFree）→ 肌 → 肌で ない物」と 並ぶ所の 肌の はばが SLIVER_WIDE 以下の 行を 数えて、高さ（枠の単位）で 返す。
 *   見る組: 横の毛束が ほおへ 下りない 前髪（なし・マッシュ）× 横をおろした うしろ髪 × 輪郭の全部
 */
export const SLIVER_RES = 96;
export const SLIVER_BOX = { x: 67, y: 50, span: 14 };
export const SLIVER_WIDE = 0.12;
export const SLIVER_MAX = 0.1;
export const skinSliver = (art) => {
  const p = paint(art, SLIVER_RES, SLIVER_BOX);
  const size = SLIVER_BOX.span * SLIVER_RES;
  const free = p.keys.indexOf('hairFrontFree');
  const skin = (q) => CHEEK_TURN_SKIN.includes(p.keys[p.top[q]]);
  let rows = 0;
  for (let y = 0; y < size; y++) for (let x = 1; x < size; x++) {
    if (p.top[y * size + x - 1] !== free || !skin(y * size + x)) continue;
    let e = x;
    while (e < size && skin(y * size + e)) e++;
    if (e < size && (e - x) / SLIVER_RES <= SLIVER_WIDE) { rows++; break; }
  }
  return rows / SLIVER_RES;
};
/** うしろ髪 46: つなぎの紙に 足す紙と 顔のふちの 間に、肌が 細く のぞかない。輪郭の一部だけを受け取る（重いので、テストを 5 つのファイルに分けている） */
export const checkCheekSliver = (shapes) => {
  const bad = [];
  for (const shape of shapes) for (const front of [0, 11]) for (const back of every('back').filter((k) => coversEars(k))) {
    const n = skinSliver(faceArt({ ...BASE, front, back, shape }));
    if (n > SLIVER_MAX) bad.push(`${JSON.stringify({ front, back, shape })}: ${n.toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
};
