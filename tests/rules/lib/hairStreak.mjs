// 役割: とかした髪の筋の色の地図・筋の欠け（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import assert from 'node:assert/strict';
import { paint, raster } from '../../../src/audit/auditPaint.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { BACK_NAMES, coversEars } from '../../../src/core/hairBack.ts';
import { FRONT_NAMES } from '../../../src/core/hairFront.ts';
import { every } from './hairBase.mjs';
import { tagged } from './hairTags.mjs';

export const STREAK_RES = 10;
export const STREAK_BOX = { x: 14, y: -8, span: 72 };
export const STREAK_SIZE = STREAK_BOX.span * STREAK_RES;
/** 前髪の 筋（髪の色と ちがう 毛先の紙）が 見えている 画素 = 1・髪の ほかの 画素 = 0・髪で ない所 = -1 */
export const streakMap = (art) => {
  const p = paint(art, STREAK_RES, STREAK_BOX);
  const g = art.groups.find((x) => x.key === 'hairFrontFree');
  const own = art.groups.find((x) => x.key === 'hairFront').shapes[0].f;
  const out = Int8Array.from(p.top, (k) => (k >= 0 && String(p.keys[k]).startsWith('hair') ? 0 : -1));
  const at = p.keys.indexOf('hairFrontFree');
  for (const sh of g?.shapes ?? []) raster([sh], g.t, STREAK_RES, STREAK_BOX).forEach((v, q) => { if (v && p.top[q] === at) out[q] = (sh.f ?? sh.s) === own ? 0 : 1; });
  return out;
};
export const FRONT7_RES = 10;
export const FRONT7_BOX = { x: 14, y: -8, span: 72 };
export const FRONT7_SIZE = FRONT7_BOX.span * FRONT7_RES;
/** 前髪の 毛先の紙の、画素ごとの 見えている色（髪で ない所・ほかの層は ''）。own = 髪の色 */
export const front7Tones = (art) => {
  const p = paint(art, FRONT7_RES, FRONT7_BOX);
  const g = art.groups.find((x) => x.key === 'hairFrontFree');
  const at = p.keys.indexOf('hairFrontFree');
  const tone = Array(FRONT7_SIZE ** 2).fill('');
  for (const sh of g.shapes) raster([sh], g.t, FRONT7_RES, FRONT7_BOX).forEach((v, q) => { if (v && p.top[q] === at) tone[q] = sh.f ?? sh.s; });
  return { tone, own: art.groups.find((x) => x.key === 'hairFront').shapes[0].f, hair: Array.from(p.top, (k) => k >= 0 && String(p.keys[k]).startsWith('hair')) };
};
/** 筋の 欠け: 頭の横に うしろ髪の無い 絵（whole）で 見えている 筋（髪の色と ちがう 毛先の紙）のうち、横をおろした髪との 絵（cut）で 髪の色に おおわれた 面積（枠の座標の平方） */
export const front7Lost = (whole, cut) => whole.tone.reduce((n, v, q) => n + (v && v !== whole.own && cut.hair[q] && cut.tone[q] !== v ? 1 : 0), 0) / FRONT7_RES ** 2;
export const FRONT7_COMBED = tagged('front', 'combed');
/** 欠けの 上限（枠の座標の平方）。直す前は M字 0.37・オールバックと 前髪なし 0.44・おでこ広め 4.15・かきあげ 14.28。今は どれも 0 */
export const FRONT7_LOST = 0.3;
/** 前髪AH: とかした髪の 筋は、横をおろした うしろ髪と 重ねても、同じ弧のまま 生えぎわまで 流れる。前髪の一部だけを受け取る（重いので、テストを 2 つのファイルに分けている） */
export const checkCombedCut = (kinds) => {
  const bad = [];
  for (const kind of kinds) {
    // 前髪なし は、うしろ髪が あるとき だけ 上の髪を 描く。耳の出る 襟足だけの うしろ髪（1）を もとの絵に する
    const whole = front7Tones(faceArt({ ...BASE, front: kind, back: kind ? 0 : 1 }));
    assert.ok(whole.tone.some((v) => v && v !== whole.own), `前髪 ${kind}: 筋が 無い`);
    const faces = [...every('back').filter((k) => coversEars(k)).map((back) => ({ back, shape: 0 })), ...every('shape').slice(1).map((shape) => ({ back: 3, shape }))];
    for (const face of faces) {
      const lost = front7Lost(whole, front7Tones(faceArt({ ...BASE, front: kind, ...face })));
      if (lost > FRONT7_LOST) bad.push(`${FRONT_NAMES[kind]} × ${BACK_NAMES[face.back]}・輪郭 ${face.shape}: 欠け ${lost.toFixed(2)}`);
    }
  }
  assert.deepEqual(bad, []);
};
