// 役割: つなぎの紙と顔のふちの間に、肌が細くのぞかない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-join-skin-5.part.test.mjs）
import { test } from 'node:test';
import { every } from './lib/hairBase.mjs';
import { checkCheekSliver } from './lib/hairSliver.mjs';

test('F67｜うしろ髪 46: つなぎの紙に 足す紙と 顔のふちの 間に、肌が 細く のぞかない（前髪 なし・マッシュ × 横をおろした うしろ髪 × 輪郭の全部）〔輪郭を 5 つに分けた 5 つめ〕', () => checkCheekSliver(every('shape').filter((_, i) => i % 5 === 4)));
