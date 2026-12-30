// 役割: 前髪とおろした髪を組んだ時の、こめかみからほおまでの内の線
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-inner.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { coversEars } from '../../src/core/hairBack.ts';
import { RES, SIZE, dressFront, every } from './lib/hairBase.mjs';
import { CHEEK_ROWS, SMOOTH_FRONTS, cheekLine, withoutLock } from './lib/hairInner.mjs';

/** 顔の紙だけの ふち（髪を 外した 顔）。cheekLine と 同じ高さで [右, 左]（まん中からの はば） */
const bareLine = (art, from = CHEEK_ROWS[0]) => {
  const m = raster([{ k: 'p', d: art.head, f: '#000' }], art.headT, RES);
  return [false, true].map((flipX) => Array.from({ length: (CHEEK_ROWS[1] - from) * RES }, (_, k) => {
    const y = from * RES + k;
    let x = 58 * RES;
    while (x < SIZE && m[y * SIZE + (flipX ? SIZE - 1 - x : x)]) x++;
    return x / RES - 50;
  }));
};
/**
 * 下へ行くほど 内へ 入る幅（くびれ）。髪が 作る くびれ だけを 数える:
 *   顔そのものが 細くなる分（ほっそり は 目の下から 細くなる）は 引く。横の髪の 内の線は 顔のふちに 沿うので、顔が 細くなれば 肌の はばも いっしょに 細くなる
 */
const pinch = (art, from) => {
  const [skin, bare] = [cheekLine(art, from), bareLine(art, from)];
  return Math.max(...skin.map((xs, side) => {
    let most = 0;
    for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) most = Math.max(most, xs[i] - xs[j] - Math.max(0, bare[side][i] - bare[side][j]));
    return most;
  }));
};
const PINCH_MAX = 0.45;
test('F63｜前髪Q: 横をおろした うしろ髪の、こめかみから ほおまでの 内の線は、内へ ふくらんで くびれない（前髪の全部 × 横をおろした うしろ髪の全部・輪郭の全部）', () => {
  const bad = [];
  const look = (face) => { const n = pinch(withoutLock({ ...BASE, ...face })); if (n > PINCH_MAX) bad.push(`${JSON.stringify(face)}: ${n}`); };
  for (const front of every('front').filter((k) => ![0, 1, 18, 20, 30, 32].includes(k))) {
    for (const back of every('back').filter((k) => coversEars(k))) look({ front, back });
    for (const shape of every('shape')) look({ front, back: 3, shape });
  }
  assert.deepEqual(bad, []);
});

test('F63｜検査が効いている 前髪Q: 目の高さで 内へ ふくらんで、下で 引っこむ 横の髪は 出る', () => {
  const lump = { k: 'p', d: 'M50 16.5 C67 16.5 79.5 28 79.2 43 L80 66 L73 66 L68 52 L71 44 L70 40 L30 40 L29 44 L32 52 L27 66 L20 66 L20.8 43 C20.5 28 33 16.5 50 16.5 Z', f: '#333333' };
  assert.ok(pinch(dressFront([lump], { fillToo: false })) > PINCH_MAX * 1.5);
});

const SMOOTH_FROM = 32;
test('F64｜前髪W: おでこを出す 前髪の 生えぎわは、こめかみから ほおまで でっぱり なしで 続く（6 種 × 横をおろした うしろ髪の全部・左右）', () => {
  const bad = [];
  for (const front of SMOOTH_FRONTS) {
    for (const back of every('back').filter((k) => coversEars(k))) {
      const n = pinch(faceArt({ ...BASE, front, back }), SMOOTH_FROM);
      if (n > PINCH_MAX) bad.push(`${front}×${back}: ${n}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('F64｜検査が効いている 前髪W: 左の こめかみに 小さな でっぱりが ある 横の髪は 出る', () => {
  const bump = { k: 'p', d: 'M50 16.5 C67 16.5 79.5 28 79.2 43 L80 66 L73 66 L71 44 L66 32 L34 32 L30 41 L31.2 43 L28.5 47 L27 66 L20 66 L20.8 43 C20.5 28 33 16.5 50 16.5 Z', f: '#333333' };
  assert.ok(pinch(dressFront([bump], { fillToo: false }), SMOOTH_FROM) > PINCH_MAX * 1.5);
});
