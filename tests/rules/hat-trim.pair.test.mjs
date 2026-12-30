// 役割: はちまき・王冠・ヘアバンド・ヘッドホンのふちに、とげ・細い線・こぶを残さない（決まり C）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-trim.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BAND, CROWN, HAIRBAND, PHONES, trimFaults } from '../../src/audit/hatRules.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { RES, every } from './lib/hairBase.mjs';
import { SEEN, box, label, plus, wornBy } from './lib/hairWorn.mjs';

/** ヘッドホンの パッドの 内がわに 見える 前髪の はば（高さ 40〜48 の 行の、左右の せまいほうの いちばん せまい所）。測った数: センターパート 2.6 以上・反例の つめ 0 */
const LOCK_WIDE = 2.2;
const besidePad = (art) => {
  const p = paint(art, RES);
  const wide = (y, dir) => { let [x, n] = [50 * RES, 0]; while (x > 0 && x < p.size && p.keys[p.top[y * p.size + x]] !== 'hat') { if ((p.keys[p.top[y * p.size + x]] ?? '').startsWith('hairF')) n++; x += dir; } return n / RES; };
  return Math.min(...Array.from({ length: 8 * RES }, (_, i) => Math.min(wide(40 * RES + i, -1), wide(40 * RES + i, 1))));
};
test('F200｜帽×髪⑧（決まり C）はちまき・王冠・ヘアバンド・ヘッドホンの ふちに、とげ・細い線・こぶ・小さな肌・片がわだけの三日月・つめを 残さない（前髪の全部）', () => {
  const bad = [];
  for (const [back, shape] of SEEN) for (const hat of [BAND, CROWN, HAIRBAND, PHONES]) for (const front of every('front')) {
    const art = wornBy(hat, front, back, shape);
    // センターパートの 長い前髪は、分け目から パッドの わきを 通って 目の下まで 続く 太い束（切れた つめでない）。束が 太く 続いて 見えることを たしかめて、「ほおへ 出る つめ」だけ 見ない
    const why = trimFaults(art, hat).filter((w) => !(hat === PHONES && front === 31 && w.startsWith('ほおへ') && besidePad(art) >= LOCK_WIDE));
    if (why.length) bad.push(`${label(hat, front, back, shape)}: ${why.join(' / ')}`);
  }
  assert.deepEqual(bad, []);
});

test('F200｜検査が効いている 帽×髪⑧: 髪の無い頭に 切れはしを 1 つ 足すと、それぞれ 出る（歯・こぶ・細い線・外の すじ・三日月・つめ・小さな肌）', () => {
  const say = (hat, key, d, f) => trimFaults(plus(wornBy(hat, 0, 0, 0), key, d, f), hat).join(' / ');
  for (const hat of [BAND, CROWN, HAIRBAND, PHONES]) assert.deepEqual(trimFaults(wornBy(hat, 0, 0, 0), hat), [], HAT_NAMES[hat]);
  // 帯の下のふちの 高さ（まん中）
  const p = paint(wornBy(CROWN, 0, 0, 0), RES);
  let rim = 56 * RES;
  while (p.keys[p.top[rim * p.size + 50 * RES]] !== 'hat') rim--;
  rim = (rim + 1) / RES;
  assert.match(say(CROWN, 'hairFrontFree', box(48, rim - 0.5, 2, 3.5)), /切れはし/);
  assert.match(say(CROWN, 'hairFrontFree', box(43, rim - 1.5, 14, 6)), /こぶ/);
  assert.match(say(CROWN, 'hairFrontFree', `M20 ${rim - 8} H80 V${rim + 0.4} H20 Z`), /細い線|切れはし/);
  assert.match(say(CROWN, 'hairBehind', box(30, 4, 1, 6)), /細い すじ/);
  assert.match(say(PHONES, 'hairBehind', 'M52 12 C66 12 78 17 86 28 L87 26 C79 14 66 9 52 9 Z'), /三日月/);
  assert.match(say(PHONES, 'hairFrontFree', 'M26 40 H29 V52 L31 58 L27 54 Z'), /つめ/);
  assert.ok(besidePad(plus(wornBy(PHONES, 0, 0, 0), 'hairFrontFree', 'M26 40 H29 V52 L31 58 L27 54 Z')) < LOCK_WIDE);
  assert.match(say(BAND, 'hairFront', 'M20 16 H80 V36 H20 Z M48 30 V34 H53 V30 Z'), /小さな肌/);
});
