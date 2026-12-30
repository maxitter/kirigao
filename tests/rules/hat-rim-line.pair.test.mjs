// 役割: かぶり物のふちのとげ・外の線の角・細い線・片がわだけの肌（決まり E〜H）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-rim-line.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as HAT8 from '../../src/audit/hatRules.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { every } from './lib/hairBase.mjs';
import { HAT8_art, HAT8_plus, HAT8_rim, HAT8_sweep } from './lib/hairRim.mjs';

test('F203・F209｜帽×髪⑫（決まり E）流した前髪が かぶり物の ふちから 出てくる所に、小さな とげが 1 本 つき出ない（下のふちは なめらかに 下がる一方）。見せている組が ある', () => {
  const sweeps = HAT8.SWEPT.filter((k) => k !== 25);
  assert.deepEqual(HAT8_sweep(HAT8.COVERS, sweeps, (art, front) => { const v = HAT8.flowNotch(art, front === 7 || front === 28); return v > HAT8.FLOW_BACK ? `もどる 高さ ${v.toFixed(2)}` : ''; }), []);
  // 額を かくす かぶり物の うち、ふちが 高い物では アシメ（かぶり物の 下 専用の ゆるい ななめ）と ながし前髪を 見せる（しまうと、かぶった時だけ 額が 丸出しに なり、別の人に 見える）
  for (const [front, least] of [[20, ['ベレー帽', 'はちまき', '角帽', 'うしろ向きキャップ']], [21, ['ベレー帽', '角帽', 'うしろ向きキャップ']]]) {
    // 足したかぶり物が増えるのは よい。ここにある 組が しまわれたら 落ちる
    const shown = HAT8.COVERS.filter((hat) => HAT8.browOf(HAT8_art(hat, front)).area >= HAT8.DUST).map((hat) => HAT_NAMES[hat]);
    assert.deepEqual(least.filter((name) => !shown.includes(name)), [], `前髪 ${front} を 見せなくなった かぶり物`);
  }
});

test('F203・F209｜検査が効いている 帽×髪⑫: 流れの 始まりに 短い毛先を 1 本 足すと 出る。なめらかな 流れは 出ない', () => {
  const art = HAT8_art(2, 1);
  const y = HAT8_rim(art);
  const flow = `M50 ${y - 3} L50 ${y} C58 ${y + 3} 64 ${y + 9} 72 ${y + 12} V${y - 3} Z`;
  assert.ok(HAT8.flowNotch(HAT8_plus(art, 'hairFrontFree', flow)) < HAT8.FLOW_BACK / 2);
  assert.ok(HAT8.flowNotch(HAT8_plus(HAT8_plus(art, 'hairFrontFree', flow), 'hairFrontFree', `M51.5 ${y - 1} H55 L54 ${y + 4} Z`)) > HAT8.FLOW_BACK * 1.5);
});

/** 横の 外の線が 頭の丸みで ない 前髪: なし・坊主（肌・刈った面）・くるくる（玉の 列）・ツーブロック（刈った面の 上で 終わる） */
const HAT8_ROUGH = [0, 1, 18, 25];
test('F204｜帽×髪⑬（決まり F）王冠の 横の 髪の 外の線は 1 本の 丸い線（立てた髪の 上を 切った所が、耳の上で 角に ならない）', () => {
  assert.deepEqual(HAT8_sweep([HAT8.CROWN], every('front').filter((k) => !HAT8_ROUGH.includes(k)), (art) => { const v = HAT8.crownCorner(art); return v > HAT8.CORNER_MAX ? `折れ ${v.toFixed(1)} 度` : ''; }), []);
});

test('F204｜検査が効いている 帽×髪⑬: 耳の上まで たての 壁で、そこから 丸みに もどる 髪（直す前の形）は 出る', () => {
  assert.ok(HAT8.crownCorner(HAT8_plus(HAT8_art(HAT8.CROWN, 15), 'hairFront', 'M40 26 H70 L80.9 34 L79.6 45 H60 Z')) > HAT8.CORNER_MAX * 1.2);
});

test('F205｜帽×髪⑭（決まり G）王冠・ヘアバンドの 下のふちと 額の 間の 髪は、面に 見える 厚さか、まん中で かくれるか（かぶり物の ふち取りに 見える 細い線に しない。前髪の全部）', () => {
  assert.deepEqual(HAT8_sweep([HAT8.CROWN, HAT8.HAIRBAND], every('front'), (art) => { const v = HAT8.hemLine(art); return v === null ? '' : `線の 厚さ ${v.toFixed(2)}`; }), []);
});

test('F205｜検査が効いている 帽×髪⑭: 王冠の下に 厚さ 1.6 の 線（直す前の形）は 出る。厚さ 3 の 面は 出ない', () => {
  const art = HAT8_art(HAT8.CROWN, 0);
  const y = HAT8_rim(art);
  const under = (h) => HAT8_plus(art, 'hairFrontFree', `M24 ${y - 12} H76 V${y - 3 + h} Q50 ${y + h + 1.4} 24 ${y - 3 + h} Z`);
  assert.ok(HAT8.hemLine(under(1.4)) !== null);
  assert.equal(HAT8.hemLine(under(3.4)), null);
});

test('F206｜帽×髪⑮（決まり H）はちまきの 上に 見える おでこの肌は、左右 同じ形か、無し（片がわへ とがった くさびで、帯の上が かたむいて 見えない。前髪の全部）', () => {
  assert.deepEqual(HAT8_sweep([HAT8.BAND], every('front').slice(1), (art) => { const v = HAT8.browLop(art); return v > HAT8.BROW_LOP ? `左右の 差 ${v.toFixed(2)}` : ''; }), []);
});

test('F206｜検査が効いている 帽×髪⑮: 片がわだけ 高い 肌（直す前の形）は 出る。左右 同じ肌は 出ない', () => {
  const art = HAT8_art(HAT8.BAND, 14);
  assert.ok(HAT8.browLop(HAT8_plus(art, 'head', 'M36 34 L42 25 L66 34 Z')) > HAT8.BROW_LOP * 2);
  assert.ok(HAT8.browLop(HAT8_plus(art, 'head', 'M36 34 L50 25 L64 34 Z')) < HAT8.BROW_LOP / 2);
});
