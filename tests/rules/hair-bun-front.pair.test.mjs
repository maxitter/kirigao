// 役割: 頭の上の玉と前髪・はね毛・長さの順・ひとつ結び
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bun-front.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES, back as BACK10_of } from '../../src/core/hairBack.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { RES, STAGE_BOX, every, isHair, rehair } from './lib/hairBase.mjs';
import { BACK10_C, BACK10_D, BACK10_OLD_BUN, BACK10_OLD_LOOSE, BACK10_ball } from './lib/hairBun.mjs';
import { tagged } from './lib/hairTags.mjs';
import { BACK9_isCurl } from './lib/hairTied.mjs';

const BACK10_backdrop = (art) => art.groups.find((g) => g.key === 'hairBehind');
/** 玉 ball（1 枚）を うしろ髪の かわりに 置いて、ほかの紙（前髪・頭）に かくれる 割合 */
const BACK10_hidden = (front, back, ball) => {
  const art = rehair(faceArt({ ...BASE, front, back, hat: 0 }), { hairBehind: [ball] });
  const p = paint(art, RES, STAGE_BOX);
  const i = art.groups.findIndex((g) => g.key === 'hairBehind');
  let [all, hid] = [0, 0];
  p.masks[i].forEach((v, q) => { if (v) { all++; if (p.top[q] !== i) hid++; } });
  return hid / all;
};
const BACK10_ballsOf = (shapes) => shapes.filter((s, i) => !BACK9_isCurl(s) && shapes[i + 1] && BACK9_isCurl(shapes[i + 1]));
/** 玉の かくれる 割合の 上限・下限（下限より 小さいと 頭から 浮く） */
const BACK10_HIDDEN = 0.3;
const BACK10_ROOTED = 0.04;
/** 坊主・ソフトモヒカンは うしろ髪を 描かない（組み合わせの決まり） */
const BACK10_FRONTS = every('front').filter((f) => ![1, 30].includes(f));
test('F103｜うしろ髪 64: 頭の上の 玉（おだんご・ハーフアップ・ゆるおだんご・おだんご2つ）は、どの前髪と 組んでも 7 割 以上 見える・頭から 浮かない（高く 立つ 前髪では 玉を ずらす）', () => {
  const bad = [];
  for (const back of tagged('back', 'topBall')) for (const front of BACK10_FRONTS) {
    const balls = BACK10_ballsOf(BACK10_backdrop(faceArt({ ...BASE, front, back, hat: 0 })).shapes);
    assert.equal(balls.length, back === 16 ? 2 : 1);
    for (const ball of balls) {
      const hid = BACK10_hidden(front, back, ball);
      if (hid > BACK10_HIDDEN || hid < BACK10_ROOTED) bad.push(`${BACK_NAMES[back]} × ${FRONT_NAMES[front]}: ${hid.toFixed(3)}`);
    }
  }
  assert.deepEqual(bad, []);
  // 反例: 直す前の 玉（どの前髪でも 同じ 所）・ずらさない おだんご2つ。つんつんは いつもの 毛先 8 本（玉の 無い ポニーテールの 前髪）に 重ねる
  const under = (front, back) => (front === 14 ? 10 : back);
  for (const front of [13, 14, 18, 35]) for (const [back, ball] of [[15, BACK10_OLD_BUN], [34, BACK10_OLD_LOOSE]]) assert.ok(BACK10_hidden(front, under(front, back), ball) > BACK10_HIDDEN * 1.1, `反例: ${BACK_NAMES[back]} × ${FRONT_NAMES[front]} ${BACK10_hidden(front, back, ball).toFixed(3)}`);
  assert.ok(BACK10_ballsOf(BACK10_of(16, BACK10_C, BACK10_D).behind).some((b) => BACK10_hidden(14, under(14, 16), b) > BACK10_HIDDEN * 1.5), '反例: つんつんに 沈む おだんご2つ');
  assert.ok(BACK10_hidden(3, 15, BACK10_ball(50, 0, 7.4, 6.3)) < BACK10_ROOTED, '反例: 浮いた 玉');
});

/** 前髪 ぴょこ の はね毛（o: 1 の 印の 紙）の 画素 */
const BACK10_tuft = (back) => {
  const g = faceArt({ ...BASE, front: 23, back, hat: 0 }).groups.filter((it) => isHair(it.key)).map((it) => ({ t: it.t, shapes: it.shapes.filter((s) => s.o === 1) })).find((it) => it.shapes.length);
  return raster(g.shapes, g.t, RES, STAGE_BOX);
};
test('F104｜うしろ髪 65: ぴょこの はね毛は、頭の上の 玉に 重ならない（玉の 横から 出る。玉の つの・矢に 見えない）・根もとは 髪の中・先は 髪の外', () => {
  const hairOf = (back) => { const art = faceArt({ ...BASE, front: 3, back, hat: 0 }); const p = paint(art, RES, STAGE_BOX); return p.top.map((t) => (t >= 0 && isHair(p.keys[t]) ? 1 : 0)); };
  const measure = (back, tuft) => {
    const g = BACK10_backdrop(faceArt({ ...BASE, front: 23, back, hat: 0 }));
    const ball = raster(BACK10_ballsOf(g.shapes), g.t, RES, STAGE_BOX);
    const hair = hairOf(back);
    const sum = (hit) => tuft.reduce((n, v, q) => n + (v && hit(q) ? 1 : 0), 0) / RES ** 2;
    return { on: sum((q) => ball[q]), inside: sum((q) => hair[q]), outside: sum((q) => !hair[q]) };
  };
  for (const back of [15, 25, 34]) {
    const { on, inside, outside } = measure(back, BACK10_tuft(back));
    assert.ok(on === 0 && inside > 1 && outside > 3, `${BACK_NAMES[back]}: 玉の上 ${on.toFixed(1)}□・髪の中 ${inside.toFixed(1)}□・外 ${outside.toFixed(1)}□`);
    // 反例: 頭の てっぺんの まん中に 立つ はね毛（ほかの 髪型と 同じ 所）
    assert.ok(measure(back, BACK10_tuft(0)).on > 1, `反例: ${measure(back, BACK10_tuft(0)).on.toFixed(1)}□`);
  }
});
