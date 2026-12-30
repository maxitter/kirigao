// 役割: えりあし・ウルフの毛先と、耳を出す髪・耳にかけた髪
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-nape.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BACK_NAMES, coversEars } from '../../src/core/hairBack.ts';
import { backFace, every, plainFace } from './lib/hairBase.mjs';
import { WISP_OUT, wispOut } from './lib/hairHem.mjs';
import { napeTips } from './lib/hairSeat.mjs';
import { tagged } from './lib/hairTags.mjs';
import { FLARE_MAX, napeFlare } from './lib/hairTied.mjs';

test('F110｜うしろ髪 7: えりあし・ウルフ・えりあし長めの 毛先は、首に沿って下りる（あごの横から 外へ 開かない。輪郭の全部）', () => {
  const bad = [];
  for (const back of tagged('back', 'nape')) for (const shape of every('shape')) if (napeFlare(plainFace({ back, shape })) > FLARE_MAX) bad.push(`${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]}: ${napeFlare(plainFace({ back, shape })).toFixed(2)} 外へ開く`);
  assert.deepEqual(bad, []);
});

test('F112｜うしろ髪 9: 耳を出す髪型の 横の髪は、頭・耳の外に ぶら下がらない（ゆるおだんごの後れ毛 など。耳にかけた髪は、うしろ髪の面の上に のる）', () => {
  for (const back of every('back').filter((k) => !coversEars(k) && !tagged('back', 'tucked').includes(k))) assert.ok(wispOut(plainFace({ back })) <= WISP_OUT, `${BACK_NAMES[back]}: 外のはし ${wispOut(plainFace({ back }))}`);
});

test('F110｜うしろ髪 27: ウルフの えりあしは、毛先が 2つ以上に 分かれる（左右 1本ずつの とがりは、牙に見える）', () => {
  assert.ok(napeTips(backFace({ back: 20 })) >= 2, `${napeTips(backFace({ back: 20 }))} 本`);
});
