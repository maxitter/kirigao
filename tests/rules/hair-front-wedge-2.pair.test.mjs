// 役割: 前髪の横の毛束とおろした髪の間に、肌のくさびがあかない
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-wedge-2.pair.test.mjs）
import { test } from 'node:test';
import { every } from './lib/hairBase.mjs';
import { checkCheekWedge } from './lib/hairWedge.mjs';

test('F60｜前髪N: 前髪の横の毛束と うしろ髪の横の面の間に、肌の くさびが あかない（前髪の全部 × 横をおろした うしろ髪の全部 × 輪郭の全部）〔輪郭を 4 つに分けた 2 つめ〕', () => checkCheekWedge(every('shape').filter((_, i) => i % 4 === 1)));
