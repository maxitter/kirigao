// 役割: つなぎの紙と顔のふちの間に、肌が細くのぞかない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-join-skin.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { every, flipX } from './lib/hairBase.mjs';
import { SLIVER_MAX, checkCheekSliver, skinSliver } from './lib/hairSliver.mjs';

test('F67｜うしろ髪 46: つなぎの紙に 足す紙と 顔のふちの 間に、肌が 細く のぞかない（前髪 なし・マッシュ × 横をおろした うしろ髪 × 輪郭の全部）〔輪郭を 5 つに分けた 1 つめ〕', () => checkCheekSliver(every('shape').filter((_, i) => i % 5 === 0)));

/** 直す前の 足す紙（前髪なし × ロング × まる）: 外のふちが、折れ線で 測った 顔のふち ちょうどで 止まる */
const EXACT_COVER = 'M71.41 44.1 L71.49 44.6 L71.58 45.1 L71.67 45.61 L71.76 46.11 L71.86 46.61 L71.96 47.11 L72.06 47.62 L72.16 48.12 L72.26 48.62 L72.36 49.13 L72.47 49.64 L72.58 50.13 L72.68 50.63 L72.78 51.14 L72.88 51.64 L72.97 52.14 L73.04 52.64 L72.97 53.14 L72.9 53.63 L72.8 54.13 L72.7 54.63 L72.6 55.11 L72.48 55.61 L72.35 56.1 L72.22 56.58 L72.08 57.07 L71.92 57.55 L71.76 58.02 L71.6 58.51 L71.4 59 L71.2 59.5 L71 60 L70.76 60.5 L70.52 61 L70.28 61.5 L70 62 L69.99 62.01 L70.26 61.51 L70.49 61.02 L70.68 60.54 L70.86 60.06 L71 59.57 L71.12 59.1 L71.21 58.61 L71.28 58.12 L71.32 57.65 L71.33 57.17 L71.33 56.67 L71.29 56.19 L71.25 55.68 L71.2 55.15 L71.16 54.65 L71.11 54.14 L71.06 53.62 L71.02 53.11 L70.97 52.6 L70.93 52.09 L70.88 51.58 L70.83 51.07 L70.79 50.57 L70.74 50.06 L70.7 49.56 L70.65 49.06 L70.61 48.56 L70.56 48.05 L70.52 47.55 L70.47 47.05 L70.43 46.55 L70.38 46.05 L70.34 45.55 L70.29 45.05 L70.25 44.55 L70.2 44.05 Z';
test('F67｜検査が効いている うしろ髪 46: 外のふちを 顔のふち ちょうどで 止めた 足す紙（直す前の形）は 出る（高さ 0.3 より 多い。実測 0.40）。今の形に 戻すと 消える（実測 0）', () => {
  const art = faceArt({ ...BASE, front: 0, back: 7, shape: 0 });
  const exact = { ...art, groups: art.groups.map((g) => (g.key !== 'hairFrontFree' ? g : { ...g, shapes: g.shapes.map((sh) => (sh.w < 0.4 ? { ...sh, d: `${EXACT_COVER} ${flipX(EXACT_COVER)}` } : sh)) })) };
  const [was, now] = [skinSliver(exact), skinSliver(art)];
  assert.ok(was > 0.3, `直す前の形: ${was}`);
  assert.ok(now <= SLIVER_MAX, `今の形: ${now}`);
});
