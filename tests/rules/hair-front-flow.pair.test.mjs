// 役割: とかした髪の筋とつなぎの紙・つんつんの額
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-flow.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { FRONT7_LOST, checkCombedCut, front7Lost, front7Tones } from './lib/hairStreak.mjs';
import { tagged } from './lib/hairTags.mjs';

test('F62｜前髪AH: とかした髪の 筋は、横をおろした うしろ髪と 重ねても、同じ弧のまま 生えぎわまで 流れる（つなぎの紙に まっすぐ 切られて「く」の字に 折れない。とかし上げる 6 種 ＋ 前髪なし × 横をおろした うしろ髪の全部 ＋ × ボブ × 輪郭の全部）〔前髪を 2 つに分けた 1 つめ〕', () => checkCombedCut([...tagged('front', 'combed'), 0].filter((_, i) => i % 2 === 0)));

test('F62｜検査が効いている 前髪AH: 筋の上に つなぎの紙を 敷く 重ね方（直す前）は、欠けが 出る', () => {
  const own = '#333333';
  const [streak, sheet] = [{ k: 'p', d: 'M30.4 45 Q8 31 38 16.8 Q16 30 31.6 40 Z', f: '#777777' }, { k: 'p', d: 'M20.8 36 L20.8 70 L28 70 L29.2 44 C27 41 24 36.4 21.4 30.8 Z', f: own }];
  const art = faceArt({ ...BASE, front: 35, back: 3 });
  const dress = (shapes) => front7Tones({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes } : g.key === 'hairFront' ? { ...g, shapes: [{ ...g.shapes[0], f: own }] } : g)) });
  const whole = dress([streak]);
  assert.ok(front7Lost(whole, dress([streak, sheet])) > FRONT7_LOST * 4, `${front7Lost(whole, dress([streak, sheet]))}`);
  assert.ok(front7Lost(whole, dress([sheet, streak])) < FRONT7_LOST * 0.5, `${front7Lost(whole, dress([sheet, streak]))}`);
});
