// 役割: 前髪の見え方（シースルー・つんつん・顔まわり・ながし前髪・ベリーショート）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front9.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { coversEars } from '../../src/core/hairBack.ts';
import { frontLock as FRONT9_lockOf } from '../../src/core/hairFlow/faceLock.ts';
import { RES, every } from './lib/hairBase.mjs';
import { FRONT9_apart, FRONT9_art, FRONT9_free, FRONT9_isHair } from './lib/hairFront9.mjs';

/**
 * 顔まわり × 横をおろした うしろ髪: ほおの横の 束が うしろ髪の 手前に 見える（みじかい × 同じ うしろ髪と、ほおの所で 髪の面が ちがう）。
 *   測った数: 直す前 0（全部の うしろ髪）→ 今 いちばん小さい組で 33（姫カット × ほおの広い輪郭）・ほかは 40 以上
 *   束は 顔と 髪の上だけに ある（顔の外・耳の上に 浮かない）
 */
const [FRONT9_LOCK_MIN, FRONT9_CHEEK] = [28, [24, 44, 76, 62]];
const FRONT9_DOWN = every('back').filter((k) => coversEars(k));
test('F54｜FRONT9 顔まわり: 横をおろした うしろ髪でも、ほおの横の 束が 手前に 見える（みじかい と ちがう絵）。束は 顔と 髪の上だけに ある。横のある うしろ髪の全部 × 輪郭の全部', () => {
  const bad = [];
  assert.ok(FRONT9_DOWN.length >= 14);
  for (const back of FRONT9_DOWN) for (const shape of every('shape')) {
    const [plain, art] = [2, 33].map((front) => FRONT9_art(front, { back, shape }));
    const n = FRONT9_apart(plain, art, FRONT9_CHEEK);
    if (n < FRONT9_LOCK_MIN) bad.push(`うしろ髪 ${back} × 輪郭 ${shape}: ちがう 面積 ${n}`);
    const [p, q] = [plain, art].map((one) => paint(one, RES));
    let off = 0;
    for (let i = 44 * RES * p.size; i < p.top.length; i++) if (FRONT9_isHair(q.keys[q.top[i]]) && p.keys[p.top[i]] !== 'head' && !FRONT9_isHair(p.keys[p.top[i]])) off++;
    if (off) bad.push(`うしろ髪 ${back} × 輪郭 ${shape}: 顔の外の 束 ${off / RES ** 2}`);
  }
  assert.deepEqual(bad, []);
});

test('F54｜検査が効いている FRONT9 顔まわり: 束の 紙を 外した絵（直す前の 見え方）は、みじかい と ほおの所が 同じ', () => {
  for (const back of [3, 6, 9]) {
    const lock = FRONT9_lockOf(0).map((sheet) => sheet.d);
    const was = FRONT9_free(FRONT9_art(33, { back }), (shapes) => shapes.filter((c) => !lock.includes(c.d)));
    assert.ok(FRONT9_apart(FRONT9_art(2, { back }), was, FRONT9_CHEEK) < FRONT9_LOCK_MIN / 4, `うしろ髪 ${back}`);
  }
});
