// 役割: ほおの輪郭の角・内の線の開き（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import assert from 'node:assert/strict';
import { paint, raster } from '../../../src/audit/auditPaint.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { coversEars } from '../../../src/core/hairBack.ts';
import { every } from './hairBase.mjs';
import { CHEEK_TURN_BOX, CHEEK_TURN_MAX, CHEEK_TURN_RES, CHEEK_TURN_ROWS, CHEEK_TURN_SKIN, CHEEK_TURN_SPAN, slopeOf, turnEdge, withoutLock } from './hairInner.mjs';

export const bareEdges = new Map();
/** 肌の輪郭の、顔には 無い 折れの いちばん 大きい物（度） */
export const cheekTurn = (art) => {
  const p = paint(art, CHEEK_TURN_RES, CHEEK_TURN_BOX);
  const skin = turnEdge((q) => CHEEK_TURN_SKIN.includes(p.keys[p.top[q]]));
  if (!bareEdges.has(art.head)) {
    const m = raster([{ k: 'p', d: art.head, f: '#000' }], art.headT, CHEEK_TURN_RES, CHEEK_TURN_BOX);
    bareEdges.set(art.head, turnEdge((q) => m[q] === 1));
  }
  const bare = bareEdges.get(art.head);
  const s = Math.round(CHEEK_TURN_SPAN * CHEEK_TURN_RES);
  const turn = (xs, k) => ((Math.atan(slopeOf(xs, k - s, k)) - Math.atan(slopeOf(xs, k, k + s))) * 180) / Math.PI;
  let worst = 0;
  for (let k = (CHEEK_TURN_ROWS[0] - CHEEK_TURN_BOX.y) * CHEEK_TURN_RES; k <= (CHEEK_TURN_ROWS[1] - CHEEK_TURN_BOX.y) * CHEEK_TURN_RES; k++) {
    if (skin[k - s] === bare[k - s] && skin[k] === bare[k] && skin[k + s] === bare[k + s]) continue;
    const [mine, face] = [turn(skin, k), turn(bare, k)];
    worst = Math.max(worst, Math.min(Math.abs(mine), Math.abs(mine - face)));
  }
  return worst;
};
/** 見ない前髪: なし・坊主（つなぎが無い）と、CHEEK_TURN_LOCKS（横の毛束そのものが ほおへ 下りる 髪型。毛束の先の角は その髪型。アシメの 長い側・センターパートの 左右の 束） */
export const CHEEK_TURN_LOCKS = [20, 31];
/** 前髪X: ほおの輪郭に、横の髪が 作る 角が 無い。輪郭の一部だけを受け取る（重いので、テストを 3 つのファイルに分けている） */
export const checkCheekTurn = (shapes) => {
  const bad = [];
  const look = (face) => {
    const n = cheekTurn(withoutLock({ ...BASE, ...face }));
    if (n > CHEEK_TURN_MAX) bad.push(`${JSON.stringify(face)}: ${n.toFixed(1)}`);
  };
  for (const shape of shapes) {
    for (const front of every('front').filter((k) => k > 1 && !CHEEK_TURN_LOCKS.includes(k))) look({ front, back: 3, shape });
    for (const front of [3, 11, 13]) for (const back of every('back').filter((k) => coversEars(k) && k !== 23 && k !== 3)) look({ front, back, shape });
  }
  assert.deepEqual(bad, []);
};
/**
 * つなぎ①: 横をおろした髪の 内の線（肌の 右のふち）は、こめかみから ほおまで、外へ 大きく 開かない。
 *   内の線が、上では 顔のふちの 2 ほど 内がわ・ほおでは 顔のふちの上 だと、その間に 線が 急に 外へ 開く（直す前: ほおの広い輪郭で 下へ 1 で 外へ 0.16〜0.31 ＝ 9〜17 度）。
 *   目の横が くびれて ほおが 張り、顔が 洋なし・電球に見える。開きは、顔のふち そのものの 開き ぐらい（0.09）まで。
 *   測り方: 右のほお（CHEEK_TURN_BOX）を 細かく 塗り、高さ CHEEK_OPEN_ROWS の間の 肌のふちを 直線で 近似した 傾き（下へ 1 で 外へ いくつ）。
 *   見ない組: 前髪Q と 同じ 前髪（つなぎが 無い・横の毛束 そのものが ほおへ 下りる）／毛先が ほおの高さで 終わる 短い うしろ髪（ショートボブ・ウルフ。毛先が ほおに沿って 内へ 入る形）／姫カット（水平の 切り口の 板）
 */
export const CHEEK_OPEN_ROWS = [47, 60];
export const CHEEK_OPEN_MAX = 0.13;
export const CHEEK_OPEN_SKIP = { front: [0, 1, 18, 20, 30, 31, 32], back: [2, 20, 23] };
export const cheekOpen = (art) => {
  const p = paint(art, CHEEK_TURN_RES, CHEEK_TURN_BOX);
  const skin = turnEdge((q) => CHEEK_TURN_SKIN.includes(p.keys[p.top[q]]));
  const [a, b] = CHEEK_OPEN_ROWS.map((y) => (y - CHEEK_TURN_BOX.y) * CHEEK_TURN_RES);
  return slopeOf(skin, a, b);
};
/** つなぎ①: 横をおろした髪の 内の線は、こめかみから ほおまで、外へ 大きく 開かない。輪郭の一部だけを受け取る（重いので、テストを 3 つのファイルに分けている） */
export const checkCheekOpen = (shapes) => {
  const bad = [];
  const look = (face) => {
    const n = cheekOpen(faceArt({ ...BASE, ...face }));
    if (n > CHEEK_OPEN_MAX) bad.push(`${JSON.stringify(face)}: ${n.toFixed(3)}`);
  };
  for (const shape of shapes) {
    for (const front of every('front').filter((k) => !CHEEK_OPEN_SKIP.front.includes(k))) look({ front, back: 3, shape });
    for (const front of [3, 11, 13]) for (const back of every('back').filter((k) => coversEars(k) && k !== 3 && !CHEEK_OPEN_SKIP.back.includes(k))) look({ front, back, shape });
  }
  assert.deepEqual(bad, []);
};
