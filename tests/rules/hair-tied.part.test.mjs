// 役割: 結ぶ髪・編む髪の、結び目・束・編み目
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-tied.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { CAP, every, isHair, isTie, plainFace, rehair, splitHair } from './lib/hairBase.mjs';
import { tagged } from './lib/hairTags.mjs';
import { TAIL_LOW, braidFaults, napeFaults, swirlOf, tailEnd, tieFaults } from './lib/hairTied.mjs';

/** おだんごの 全部: 玉 1 枚 ＋ すじ 2 本。ゴムを 見せない（玉の下に のった 札・口・細い 棒に 見える） */
const BACK10_BUNS = tagged('back', 'ball');
const TIED_KINDS = tagged('back', 'tied');
const PAIRED = tagged('back', 'pairTied');
const BACK9_tieCount = (art) => art.groups.reduce((n, g) => n + (isHair(g.key) ? g.shapes.filter(isTie).length : 0), 0);
test('F92｜うしろ髪 1: 結ぶ髪型には 結び目（ゴム）が見える（ぱっつん・前髪なし × 輪郭の全部。束を 頭に じかに 貼らない）。おだんごは どれも ゴムを 見せない（玉の下に のった 札・口・細い 棒に 見える）', () => {
  const bad = [];
  for (const back of TIED_KINDS) {
    for (const bangs of [0, 3]) for (const shape of every('shape')) for (const f of tieFaults(faceArt({ ...BASE, back, front: bangs, shape, hat: 0 }), PAIRED.includes(back) ? 2 : 1)) bad.push(`${BACK_NAMES[back]} × 前髪 ${bangs} × ${SHAPE_NAMES[shape]}: ${f}`);
  }
  for (const back of BACK10_BUNS) for (const bangs of [0, 3]) if (BACK9_tieCount(faceArt({ ...BASE, back, front: bangs, hat: 0 }))) bad.push(`${BACK_NAMES[back]} × 前髪 ${bangs}: 玉に ゴム`);
  assert.deepEqual(bad, []);
  // 反例: 玉の下に ゴムを のせた 直す前の おだんご
  const old = [CAP, { k: 'e', x: 50, y: 8.38, rx: 7.52, ry: 5.42, f: '#674835' }, { k: 'p', d: 'M47.8 12.25 Q50 12.91 52.2 12.25', s: '#957f72', w: 2 }];
  assert.equal(BACK9_tieCount(rehair(plainFace({ back: 15 }), { hairBehind: old })), 1);
});

test('F88｜うしろ髪 2: 低い位置で結ぶ・編む髪（ひとつ結び・おさげ・三つ編み・低めのおだんご・編みおろし）は、うなじ（首の横）から出る。ほお・口の横から 生えて見えない（輪郭の全部）', () => {
  const bad = [];
  for (const back of tagged('back', 'lowSeat')) for (const shape of every('shape')) for (const f of napeFaults(plainFace({ back, shape }))) bad.push(`${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]}: ${f}`);
  assert.deepEqual(bad, []);
});

test('F93｜うしろ髪 3: 結んだ束（ポニーテール・ツインテール・サイドポニー・ハーフツイン）は、あごの高さより下まで 落ちる（短い束は、垂れた耳に見える）', () => {
  // ハーフツインの束は、おろした髪（hairOver の はじめの 2枚）の 手前に 重なる 3枚目
  for (const [back, key] of [[10, 'hairTail'], [12, 'hairShoulder'], [26, 'hairShoulder'], [32, 'hairOver#2']]) {
    const art = plainFace({ back });
    const end = tailEnd(key.includes('#') ? splitHair(art) : art, key);
    assert.ok(end >= TAIL_LOW, `${BACK_NAMES[back]}: 束の先が 高さ ${end}`);
  }
});

/** 編み目の紙（ふちの線が 細い）の、右側ぶん（左右の対は 1つのパスで、はじめの輪が 右）。描く順は 下の目から */
const stitches = (g) => g.shapes.filter((sh) => sh.k === 'p' && sh.w === 0.5).map((sh) => ({ ...sh, d: sh.d.match(/^M[^M]*/)[0] })).reverse();
test('F95｜うしろ髪 5: 編んだ髪（三つ編み・編みおろし）の目は、左右から 交互に ななめに 重なる（丸を並べない。数珠に見える）', () => {
  for (const back of tagged('back', 'braid')) {
    const g = plainFace({ back }).groups.find((x) => x.key === 'hairShoulder');
    assert.deepEqual(braidFaults(stitches(g), g.t), [], BACK_NAMES[back]);
  }
});

/** おだんごの紙の中に見えている、巻いた毛の すじの割合。これより小さいと、無地の丸（耳・ぼんぼん・袋）に見える。大きすぎても、玉の色と すじの色が 入れかわって 見える */
const SWIRL_SHARE = 0.16;
const BACK9_SWIRL_MOST = 0.4;
test('F96｜うしろ髪 6: おだんごには、巻いた毛の すじが見える（無地の丸は、くまの耳・ぼんぼん・袋に見える。すじは 玉の 4 割まで）', () => {
  for (const back of tagged('back', 'ball')) for (const bangs of [0, 3]) {
    const share = swirlOf(faceArt({ ...BASE, back, front: bangs, hat: 0 }));
    assert.ok(share >= SWIRL_SHARE && share <= BACK9_SWIRL_MOST, `${BACK_NAMES[back]} × 前髪 ${bangs}: すじが ${(share * 100).toFixed(0)}%`);
  }
  // 反例: 無地の 玉
  const plain = [CAP, { k: 'e', x: 50, y: 11.6, rx: 7.6, ry: 6.4, f: '#5f4231' }];
  assert.equal(swirlOf(rehair(plainFace({ back: 15, front: 3 }), { hairBehind: plain })), 0);
});
