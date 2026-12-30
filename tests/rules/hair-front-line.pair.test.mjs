// 役割: おでこを出す前髪の生えぎわが、目の高さでくびれない
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-line.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { coversEars } from '../../src/core/hairBack.ts';
import { frontFlow } from '../../src/core/hairFlow.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { TONE_C, TONE_L, every } from './lib/hairBase.mjs';
import { CHEEK_TURN_SKIN, SMOOTH_FRONTS } from './lib/hairInner.mjs';

/** おでこを出す髪 × 横をおろした髪: こめかみから ほおまでの 肌のふち（右・左）が、線の上の どの 2 点を 結ぶ 弦よりも 内へ 入る 量（枠の座標）。大きいと、目の横が くびれて 電球の形に 見える */
const WAIST_RES = 12;
const WAIST_ROWS = [38, 57];
const waistOf = (art) => {
  const p = paint(art, WAIST_RES);
  return Math.max(...[false, true].map((flipX2) => {
    const xs = [];
    for (let y = WAIST_ROWS[0] * WAIST_RES; y <= WAIST_ROWS[1] * WAIST_RES; y++) {
      let x = 62 * WAIST_RES;
      while (x < p.size && CHEEK_TURN_SKIN.includes(p.keys[p.top[y * p.size + (flipX2 ? p.size - 1 - x : x)]])) x++;
      xs.push(x / WAIST_RES);
    }
    let most = 0;
    for (let a = 0; a < xs.length; a += 6) for (let b = a + 24; b < xs.length; b += 6) for (let k = a; k <= b; k += 3) most = Math.max(most, xs[a] + ((xs[b] - xs[a]) * (k - a)) / (b - a) - xs[k]);
    return most;
  }));
};
const WAIST_MAX = 0.13;
/** 短い うしろ髪（ショートボブ・ウルフ）は、毛先が ほおに沿って 内へ 入る形 */
const WAIST_BACKS = every('back').filter((k) => coversEars(k) && ![2, 20].includes(k));
test('F63｜前髪AF: おでこを出す 前髪の 生えぎわは、こめかみから ほおまで 1 本の線で 続き、目の横で くびれない（電球の形に 見えない。6 種 × 横をおろした うしろ髪 ＋ 6 種 × ボブ × 輪郭の全部）', () => {
  const bad = [];
  const look = (face) => { const n = waistOf(faceArt({ ...BASE, ...face })); if (n > WAIST_MAX) bad.push(`${JSON.stringify(face)}: ${n.toFixed(2)}`); };
  for (const front of SMOOTH_FRONTS) {
    for (const back of WAIST_BACKS) look({ front, back });
    for (const shape of every('shape')) look({ front, back: 3, shape });
  }
  assert.deepEqual(bad, []);
});

test('F63｜検査が効いている 前髪AF: ふつうの つなぎ（直す前の おでこ出し・かきあげの 左）に 戻すと、目の横の くびれが 出る', () => {
  const [plainCover, plain] = frontFlow(3, TONE_C, TONE_L, true, 3).hold.slice(-2).map((s) => s.d);
  for (const front of [22, 35]) {
    const art = faceArt({ ...BASE, front, back: 3 });
    // つなぎの紙（w 1.2）と ほおを おおう紙（w 0）だけを 差しかえる
    const put = { ...art, groups: art.groups.map((g) => (g.key !== 'hairFrontFree' ? g : { ...g, shapes: g.shapes.map((s) => (s.w === 1.2 ? { ...s, d: plain } : s.w === 0 ? { ...s, d: plainCover } : s)) })) };
    assert.ok(waistOf(put) > WAIST_MAX * 1.15, `${FRONT_NAMES[front]}: ${waistOf(put).toFixed(2)}`);
  }
});
