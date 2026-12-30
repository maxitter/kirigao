// 役割: おだんごの玉の紙・つながり・巻いた毛のすじ
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bun-swirl.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { tileDiff as BACK9_tileDiff, tilePages as BACK9_pages } from '../../src/audit/auditTiles.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE, countOf } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { CAP, every, isHair, rehair, splitHair } from './lib/hairBase.mjs';
import { BACK9_C, BACK9_OLD, BACK9_VIEW } from './lib/hairBun.mjs';
import { BACK9_SEAT_BOX } from './lib/hairSeat.mjs';
import { BACK9_TOPS, BACK9_isCurl } from './lib/hairTied.mjs';

/**
 * 頭の上の 玉と 頭の つながり: 玉の まん中（高く 立つ 前髪では 玉が 横へ ずれる）の 幅 6（枠の座標）の たての線ごとに、玉の 上のはしから 下へ たどる。玉を ぬけたら、すぐ 髪の紙（背景を はさまない）。
 *   → つながっていない 線の 数。玉が 1 画素も 見えないとき（髪の無い 頭）は null
 */
const BACK9_loose = (art) => {
  const cut = splitHair(art);
  const p = paint(cut, 8, BACK9_SEAT_BOX);
  const size = BACK9_SEAT_BOX.span * 8;
  const at = cut.groups.findIndex((g, i) => String(g.key).startsWith('hairBehind#') && cut.groups[i + 1] && BACK9_isCurl(cut.groups[i + 1].shapes[0]) && !BACK9_isCurl(g.shapes[0]));
  if (at < 0) return null;
  let bad = 0;
  const cols = [...p.masks[at].keys()].filter((q) => p.masks[at][q]).map((q) => q % size);
  const mid = (cols.reduce((a, b) => Math.min(a, b)) + cols.reduce((a, b) => Math.max(a, b))) / 2;
  for (let x = Math.round(mid - 3 * 8); x < mid + 3 * 8; x++) {
    let y = 0;
    while (y < size && !p.masks[at][y * size + x]) y++;
    while (y < size && p.masks[at][y * size + x]) y++;
    // 玉の下のはし: そこに 髪の紙が のっている ＝ 頭に かくれている。背景が 見えたら 浮いている
    const [last, next] = [p.top[(y - 1) * size + x], p.top[y * size + x]];
    const hides = (i) => i > at && isHair(p.keys[i]) && !String(p.keys[i]).startsWith('hairBehind#');
    if (!hides(last) || next < 0) bad++;
  }
  return bad;
};
test('F91｜うしろ髪 57: 頭の上の 玉は 頭と つながって 見える（玉の下のはしが 頭の紙に かくれる・間に 背景の 画素が 無い。頭の上の おだんご 3 種 × 前髪の全部 × 輪郭の全部）', () => {
  let seen = 0;
  for (const back of BACK9_TOPS) for (const front of every('front')) for (const shape of every('shape')) {
    const n = BACK9_loose(faceArt({ ...BASE, back, front, shape, hat: 0 }));
    if (n === null) continue;
    seen++;
    assert.equal(n, 0, `${BACK_NAMES[back]} × 前髪 ${front} × ${SHAPE_NAMES[shape]}: ${n} 本`);
  }
  assert.ok(seen >= BACK9_TOPS.length * (countOf('front') - 2) * countOf('shape'), `${seen}`);
  const up = [CAP, { k: 'e', x: 50, y: 7, rx: 7.6, ry: 6.4, f: BACK9_C }, { ...BACK9_OLD.curls[1], lift: 0 }];
  assert.ok(BACK9_loose(rehair(faceArt({ ...BASE, back: 15, front: 3 }), { hairBehind: up })) > 20, '反例: 浮いた 玉');
});

const BACK9_APART = 20;
test('F141｜うしろ髪 59: おだんごと ゆるおだんごは、うしろ髪の タイルで 見分けられる（前髪の全部。玉の 大きさ・形だけで）', () => {
  const page = { ...BACK9_pages().find((p) => p.part === 'back'), view: BACK9_VIEW };
  const got = every('front').map((front) => [front, BACK9_tileDiff(page, 15, 34, { ...BASE, front })]);
  const least = got.reduce((a, b) => (b[1] < a[1] ? b : a));
  assert.ok(least[1] >= BACK9_APART, `前髪 ${least[0]}: ちがう画素 ${least[1]}`);
  assert.equal(BACK9_tileDiff(page, 34, 34, BASE), 0);
});
