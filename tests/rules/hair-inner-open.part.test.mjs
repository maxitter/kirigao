// 役割: 横をおろした髪の内の線が、外へ大きく開かない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-inner-open.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { every } from './lib/hairBase.mjs';
import { CHEEK_OPEN_MAX, checkCheekOpen, cheekOpen } from './lib/hairCheek.mjs';
import { swapJoin } from './lib/hairSeat.mjs';

test('F63｜つなぎ①: 横をおろした髪の 内の線は、こめかみから ほおまで、外へ 大きく 開かない（前髪の全部 × ボブ × 輪郭の全部 ＋ ぱっつん・マッシュ・アップバング × 横をおろした うしろ髪 × 輪郭の全部）〔輪郭を 3 つに分けた 1 つめ〕', () => checkCheekOpen(every('shape').filter((_, i) => i % 3 === 0)));

/** 直す前の つなぎ（ぱっつん × ボブ × しもぶくれ）: 内の線が、こめかみの 内がわから ほおの はしまで、顔のふちを 追って 外へ 開く */
const PEAR_JOIN = 'M79.2 36 L79.2 43 C79.37 53.08 80.38 63.87 78.45 72.39 L78.22 72.24 L77.96 72.05 L77.69 71.81 L77.41 71.52 L77.11 71.19 L76.81 70.81 L76.49 70.39 L76.17 69.92 L75.85 69.4 L75.52 68.84 L75.2 68.23 L74.88 67.57 L74.64 67.04 L74.85 66.52 L75.03 65.97 L75.16 65.44 L75.25 64.89 L75.3 64.37 L75.29 63.82 L75.26 63.3 L75.2 62.78 L75.11 62.27 L75.01 61.76 L74.9 61.25 L74.77 60.74 L74.64 60.24 L74.49 59.74 L74.34 59.24 L74.18 58.74 L74.02 58.24 L73.85 57.74 L73.69 57.24 L73.52 56.75 L73.35 56.25 L73.19 55.75 L73.03 55.26 L72.87 54.76 L72.72 54.26 L72.58 53.77 L72.44 53.27 L72.31 52.77 L72.19 52.28 L72.08 51.78 L71.98 51.28 L71.9 50.78 L71.82 50.28 L71.75 49.79 L71.7 49.29 L71.66 48.79 L71.63 48.29 L71.61 47.79 L71.59 47.29 L71.55 46.6 C73 42 76 38 79.2 36 Z';
test('F63｜検査が効いている つなぎ①: 内の線が 顔のふちを 追って 開く つなぎ（直す前の形）は 出る（しきい値の 1.5 倍より 大きい）。今の形に 戻すと 消える', () => {
  const art = faceArt({ ...BASE, front: 3, back: 3, shape: 9 });
  const pear = swapJoin(art, PEAR_JOIN);
  const [was, now] = [cheekOpen(pear), cheekOpen(art)];
  assert.ok(was > CHEEK_OPEN_MAX * 1.5, `直す前の形: ${was}`);
  assert.ok(now < CHEEK_OPEN_MAX, `今の形: ${now}`);
});
