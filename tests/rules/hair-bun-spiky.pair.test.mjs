// 役割: 頭の上の玉とつんつん・姫カットの切り口と見分け
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bun-spiky.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt, tuckOf } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { BACK_NAMES, coversEars as BACK11_joined, cradleOf as BACK11_cradle } from '../../src/core/hairBack.ts';
import { FRONT_NAMES, front } from '../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { HAT_SITS } from '../../src/core/pattern/wornData.ts';
import { every } from './lib/hairBase.mjs';
import { BACK11_hairOf } from './lib/hairBun.mjs';
import { tagged } from './lib/hairTags.mjs';
import { BACK9_isCurl } from './lib/hairTied.mjs';

const BACK11_TOPS = tagged('back', 'topBall');
const BACK11_SPIKY = 14;
const BACK11_RES = 8;
const BACK11_BOX = { x: 0, y: -14, span: 100 };
const BACK11_SIZE = BACK11_RES * BACK11_BOX.span;
/** 玉（すじの すぐ下の 紙）の 列 */
const BACK11_balls = (art) => BACK11_hairOf(art, 'hairBehind').shapes.filter((s, i, all) => !BACK9_isCurl(s) && all[i + 1] && BACK9_isCurl(all[i + 1]));
/**
 * 玉 1 枚の 見え方: seen = 見える 割合 / rim = ふち（輪郭の 画素）の 見える 割合 / notch = 前髪の 切り口の ふれ（枠の座標）。
 *   notch … 玉の 上に のった 前髪の 上のはしを 左から 右へ たどり、下がってから また 上がる 谷の いちばん 深い所。頭の丸み・ななめの 前髪は 0、毛先が 2 本 玉の 手前に 立つと 大きい。
 *   ふちの「見える・かくれる の 切りかわりの 数」では 測れない（谷が 玉の 中に あると、ぎざぎざでも 2 回の まま）
 */
const BACK11_look = (art, ball) => {
  const at = art.groups.findIndex((g) => g.key === 'hairBehind');
  const p = paint({ ...art, groups: art.groups.map((g, i) => (i === at ? { ...g, shapes: [ball] } : g)) }, BACK11_RES, BACK11_BOX);
  const m = p.masks[at];
  let [all, seen, edge, clear] = [0, 0, 0, 0];
  const cut = [];
  for (let x = 0; x < BACK11_SIZE; x++) {
    let top = -1;
    for (let y = 0; y < BACK11_SIZE; y++) {
      const q = y * BACK11_SIZE + x;
      if (!m[q]) continue;
      const shown = p.top[q] === at;
      all++;
      if (shown) seen++;
      else if (top < 0) top = y;
      if (!(m[q - 1] && m[q + 1] && m[q - BACK11_SIZE] && m[q + BACK11_SIZE])) { edge++; if (shown) clear++; }
    }
    if (top >= 0) cut.push(top);
  }
  const notch = Math.max(0, ...cut.map((y, k) => y - Math.max(Math.min(...cut.slice(0, k + 1)), Math.min(...cut.slice(k)))));
  return { seen: seen / all, rim: clear / edge, notch: notch / BACK11_RES };
};
/**
 * 切り口の ふれの 上限。測った数: 直す前の つんつん 3.25（ゆるおだんご）・6.5 と 6.6（おだんご2つ）→ 今 0。範囲の いちばん 大きい組は くるくる 0.88（巻き毛の 丸）。アップバング・ぴょこ は 0
 * ふちの 見える 割合の 下限: いちばん 小さい組 0.613（ゆるおだんご × アップバング）。16 回目の 直しの 前の アップバング・つんつんは 0.5 より 下
 * つんつんの 見える 割合の 下限: 直す前 0.72〜0.79 → 今 0.82〜0.84
 */
const [BACK11_NOTCH, BACK11_RIM, BACK11_SPIKY_SEEN] = [1.5, 0.58, 0.8];
const BACK11_faults = (front, { seen, rim, notch }) => [
  notch > BACK11_NOTCH && `下の ふちが ぎざぎざ（${notch.toFixed(2)}）`,
  rim < BACK11_RIM && `丸い ふちが とぎれる（${rim.toFixed(3)}）`,
  front === BACK11_SPIKY && seen < BACK11_SPIKY_SEEN && `玉が かくれる（${seen.toFixed(3)}）`,
].filter(Boolean);
/** 直す前の つんつん（毛先 8 本。玉の ある 時も 同じ 形）と、玉の 置き場所 */
const BACK11_oldSpiky = (back, ball) => {
  const plain = faceArt({ ...BASE, front: BACK11_SPIKY, back: BACK11_joined(back) ? 3 : 0 });
  const kept = faceArt({ ...BASE, front: BACK11_SPIKY, back }).groups.filter((g) => !['hairFill', 'hairFront', 'hairFrontFlow', 'hairFrontFree'].includes(g.key));
  const groups = [...kept.map((g) => (g.key === 'hairBehind' ? { ...g, shapes: [ball] } : g)), ...plain.groups.filter((g) => ['hairFront', 'hairFrontFree'].includes(g.key))];
  return { ...plain, groups };
};
const BACK11_OLD_BALLS = [[15, { k: 'e', x: 57.4, y: 8.49, rx: 6.22, ry: 5.29, f: '#674835' }], [34, { k: 'p', f: '#674835', d: 'M59.33 3.2 C65.4 3.2 70.33 6.02 70.33 9.5 C70.33 12.56 66 15.04 60.67 15.04 C54.54 15.04 49.58 12.22 49.58 8.74 C49.58 5.68 53.95 3.2 59.33 3.2 Z' }], [16, { k: 'e', x: 74.8, y: 15, rx: 7.2, ry: 6.15, f: '#674835' }], [16, { k: 'e', x: 25, y: 15, rx: 7.2, ry: 6.15, f: '#674835' }]];
test('F103｜うしろ髪 69: 頭の上の 玉の 下の ふちは、どの前髪でも 1 本の なめらかな 線で 前髪に 入る（毛先で ぎざぎざに 切れない）・丸い ふちが 大きく 見える（おだんご・おだんご2つ・ハーフアップ・ゆるおだんご × 前髪の全部）', () => {
  const bad = [];
  for (const back of BACK11_TOPS) for (const front of every('front').filter((f) => ![1, 30].includes(f))) {
    const art = faceArt({ ...BASE, front, back, hat: 0 });
    const balls = BACK11_balls(art);
    assert.equal(balls.length, back === 16 ? 2 : 1);
    for (const ball of balls) for (const why of BACK11_faults(front, BACK11_look(art, ball))) bad.push(`${BACK_NAMES[back]} × ${FRONT_NAMES[front]}: ${why}`);
  }
  assert.deepEqual(bad, []);
});

test('F103｜検査が効いている うしろ髪 69: 直す前の つんつん（玉の 手前に 毛先が 立つ）は、ゆるおだんご・おだんご2つ で ぎざぎざ、おだんご で かくれすぎ と 出る', () => {
  const say = BACK11_OLD_BALLS.map(([back, ball]) => BACK11_faults(BACK11_SPIKY, BACK11_look(BACK11_oldSpiky(back, ball), ball)).join());
  assert.match(say[0], /かくれる/);
  for (const s of say.slice(1)) assert.match(s, /ぎざぎざ/);
});

/** 前髪の 層の 紙だけ（くらべる 用） */
const BACK11_fringe = (art) => JSON.stringify(art.groups.filter((g) => ['hairFill', 'hairFront', 'hairFrontFlow', 'hairFrontFree'].includes(g.key)).map((g) => [g.key, g.t, g.mask, g.shapes]));
/** 土台の 上の 輪郭に ある 毛先の 数（左右の 2 より 高い 所が 山に なっている 所） */
const BACK11_tips = (d) => {
  const pts = pathPoints(d, 12)[0].filter(([, y]) => y < 27);
  return pts.filter(([, y], i) => i > 0 && i < pts.length - 1 && y < pts[i - 1][1] - 0.2 && y < pts[i + 1][1] - 0.2).length;
};
test('F105｜うしろ髪 70: 玉の ある つんつんも つんつんに 見える（とがった 毛先 5 本 以上・玉の 左右 どちらにも ある）。玉の 無い うしろ髪・かぶり物の下で 作り直す 組では、いつもの つんつんの まま', () => {
  for (const back of BACK11_TOPS) {
    const d = BACK11_hairOf(faceArt({ ...BASE, front: BACK11_SPIKY, back, hat: 0 }), 'hairFront').shapes[0].d;
    assert.ok(BACK11_tips(d) >= 5, `${BACK_NAMES[back]}: 毛先 ${BACK11_tips(d)}`);
  }
  assert.ok(BACK11_tips(front(15, '#000000')[0].d) < 5, '反例: オールバック');
  const [hair, layer] = ['#123456', '#654321'];
  for (const back of every('back')) if (!BACK11_TOPS.includes(back)) assert.equal(BACK11_cradle(back, BACK11_SPIKY), 0, BACK_NAMES[back]);
  for (const kind of every('front')) if (kind !== BACK11_SPIKY) for (const back of BACK11_TOPS) assert.equal(BACK11_cradle(back, kind), 0, `${BACK_NAMES[back]} × ${FRONT_NAMES[kind]}`);
  // 並びを 渡さない つんつん = 毛先 8 本の いつもの 形
  assert.equal(BACK11_tips(front(BACK11_SPIKY, hair, layer)[0].d), 8);
  // 毛先を しまう・おさえる かぶり物では、玉が あっても 無くても 同じ 前髪（はちまき・王冠は、上に 立つ 毛先が 見えるので、かぶり物の無い 時と 同じに 玉の 左右へ 分ける）
  for (const hat of every('hat').filter((h) => h && tuckOf(h, BACK11_SPIKY) && !['band', 'ring'].includes(HAT_SITS[h]))) for (const back of [15, 16, 34]) {
    assert.equal(BACK11_fringe(faceArt({ ...BASE, front: BACK11_SPIKY, back, hat })), BACK11_fringe(faceArt({ ...BASE, front: BACK11_SPIKY, back: 10, hat })), `${HAT_NAMES[hat]} × ${BACK_NAMES[back]}`);
  }
});
