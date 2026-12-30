// 役割: 横をおろした髪の内の線が、外へ大きく開かない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-inner-open-2.part.test.mjs）
import { test } from 'node:test';
import { every } from './lib/hairBase.mjs';
import { checkCheekOpen } from './lib/hairCheek.mjs';

test('F63｜つなぎ①: 横をおろした髪の 内の線は、こめかみから ほおまで、外へ 大きく 開かない（前髪の全部 × ボブ × 輪郭の全部 ＋ ぱっつん・マッシュ・アップバング × 横をおろした うしろ髪 × 輪郭の全部）〔輪郭を 3 つに分けた 2 つめ〕', () => checkCheekOpen(every('shape').filter((_, i) => i % 3 === 1)));
