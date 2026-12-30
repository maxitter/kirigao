// 役割: ほおの輪郭に、横の髪が角を作らない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-inner-cheek-3.part.test.mjs）
import { test } from 'node:test';
import { every } from './lib/hairBase.mjs';
import { checkCheekTurn } from './lib/hairCheek.mjs';

test('F65｜前髪X: ほおの輪郭に、横の髪が 作る 角が 無い（前髪の全部 × ボブ × 輪郭の全部 ＋ ぱっつん・マッシュ・アップバング × 横をおろした うしろ髪の全部 × 輪郭の全部。姫カットは のぞく）〔輪郭を 3 つに分けた 3 つめ〕', () => checkCheekTurn(every('shape').filter((_, i) => i % 3 === 2)));
