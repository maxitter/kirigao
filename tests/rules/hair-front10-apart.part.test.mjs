// 役割: 前髪どうしが、アイコンの大きさで見分けられる
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front10-apart.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { FRONT_NAMES, front } from '../../src/core/hairFront.ts';
import { every } from './lib/hairBase.mjs';
import { FRONT10_WAS20, FRONT10_WAS31, FRONT10_art, FRONT10_isHair, FRONT10_was } from './lib/hairFront10.mjs';

/**
 * 前髪どうしの 見分け: 顔全体の アイコン（96px。範囲は 前髪の タイルと 同じ 8 -7 84 84）で、髪か どうかが ちがう 画素の 数。前髪 36 種の 全部の組 × うしろ髪 なし・ボブ。
 *   直す前: 8 と 31 は 82・20 と 21 は 118〜119（点検役が「見分けられない」とした 組）→ 今: 8 と 31 は 302〜340・20 と 21 は 246〜254
 *   しきい値に 届かない ほかの組は FRONT10_NEAR に わけ つきで 置く（数は 測った 値。これより 近く ならない ことだけ 見る）。新しい 組を 足す 前に、形を 離せないかを 先に 考える
 */
const FRONT10_ICON = 96;
const FRONT10_APART = 125;
const FRONT10_NEAR = [
  // 司令塔が「直さない」と 決めた 組（3 と 29・2 と 33）は、この 測り方では どちらも 240 以上 ちがうので、表に 要らない
  // ゆるい まるい前髪の 仲間（下のふちが まゆの 上の 1 本の線。まん中の 切れこみ・はね毛・かたむき・まっすぐ で 見分ける）
  [5, 23, 30, 'ちがいは 頭の上の はね毛'], [5, 27, 68, 'かたむき'], [5, 24, 72, 'まん中の 分け目'], [3, 24, 88, 'まん中の 分け目'], [24, 27, 88, '分け目と かたむき'],
  [23, 27, 98, 'はね毛と かたむき'], [23, 24, 102, 'はね毛と 分け目'], [3, 27, 118, 'まっすぐと かたむき'], [3, 5, 124, 'まっすぐと 弧'],
  // 長さ・毛先の ちがい
  [2, 4, 105, 'ざっくりした 毛先と まっすぐ'], [9, 29, 108, 'まん中の 分け目と まっすぐ'],
  // うしろ髪 ボブ の時だけ（マッシュの 横の ふくらみが うしろ髪に つながる）
  [9, 11, 88, 'まん中の 分け目'], [11, 29, 112, '弧と まっすぐ'],
];
/** うしろ髪 ボブ × 前髪 なし は、前髪が オールバックに 替わる（pairs.ts の 決まり）。坊主・ソフトモヒカンと、横を 刈った 髪は うしろ髪を 描かない */
const FRONT10_SAME = [[0, 15]];
const FRONT10_icon = (art) => {
  const p = paint(art, FRONT10_ICON / 84, { x: 8, y: -7, span: 84 });
  return Uint8Array.from(p.top, (i) => (FRONT10_isHair(p.keys[i]) ? 1 : 0));
};
const FRONT10_differ = (a, b) => a.reduce((n, v, i) => n + (v === b[i] ? 0 : 1), 0);
test('F54｜FRONT10 見分け: 前髪の 全部の組は、96px の アイコンで 決めた 数 以上の 画素が ちがう（うしろ髪 なし・ボブ）', () => {
  const bad = [];
  for (const back of [0, 3]) {
    const icons = every('front').map((front) => FRONT10_icon(FRONT10_art(front, { back })));
    for (const a of every('front')) for (const b of every('front')) {
      if (b <= a || (back && FRONT10_SAME.some(([c, d]) => a === c && b === d))) continue;
      const n = FRONT10_differ(icons[a], icons[b]);
      const near = FRONT10_NEAR.find(([c, d]) => a === c && b === d);
      if (n < (near ? near[2] * 0.9 : FRONT10_APART)) bad.push(`${a} ${FRONT_NAMES[a]} と ${b} ${FRONT_NAMES[b]}（うしろ髪 ${back}）: ${n}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('F54｜FRONT10 見分け: 例外の 表は 要る 組だけ（どちらかの うしろ髪で しきい値に 届かない）', () => {
  for (const [a, b] of FRONT10_NEAR) {
    const least = Math.min(...[0, 3].map((back) => FRONT10_differ(...[a, b].map((front) => FRONT10_icon(FRONT10_art(front, { back }))))));
    assert.ok(least < FRONT10_APART, `${a} と ${b}: ${least}。表から 外せる`);
  }
});

test('F54｜検査が効いている FRONT10 見分け: 直す前の センターパートと センター分け・直す前の アシメと ながし前髪は、しきい値に 届かない', () => {
  for (const [d, other] of [[FRONT10_WAS31, 8], [FRONT10_WAS20, 21]]) {
    const n = FRONT10_differ(FRONT10_icon(FRONT10_was(other, d)), FRONT10_icon(FRONT10_was(other, front(other, '#333333')[0].d)));
    assert.ok(n < FRONT10_APART, `${FRONT_NAMES[other]}: ${n}`);
  }
});
