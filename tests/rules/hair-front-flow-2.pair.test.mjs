// 役割: とかした髪の筋とつなぎの紙・つんつんの額
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-flow-2.pair.test.mjs）
import { test } from 'node:test';
import { checkCombedCut } from './lib/hairStreak.mjs';
import { tagged } from './lib/hairTags.mjs';

test('F62｜前髪AH: とかした髪の 筋は、横をおろした うしろ髪と 重ねても、同じ弧のまま 生えぎわまで 流れる（つなぎの紙に まっすぐ 切られて「く」の字に 折れない。とかし上げる 6 種 ＋ 前髪なし × 横をおろした うしろ髪の全部 ＋ × ボブ × 輪郭の全部）〔前髪を 2 つに分けた 2 つめ〕', () => checkCombedCut([...tagged('front', 'combed'), 0].filter((_, i) => i % 2 === 1)));
