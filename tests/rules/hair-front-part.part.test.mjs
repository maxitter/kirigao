// 役割: 分け目・つんつんの横・くるくるの玉の間・もみあげのふち
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-part.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pathPoints } from '../../src/core/geom.ts';
import { front } from '../../src/core/hairFront.ts';
import { TONE_C, TONE_L } from './lib/hairBase.mjs';
import { freeOf, windsIn } from './lib/hairInner.mjs';

/** おでこ出しの 分け目: 頭頂から 額の手前まで、まん中（x 50）だけ 毛束が 無く、すぐ横は 毛束が ある高さの 数 / 明るい束の 根もとが、分け目の線に そろっているか（まん中からの はなれ） */
const partRows = (shapes) => Array.from({ length: 11 }, (_, i) => 17.5 + i * 0.5).filter((y) => !shapes.some((s) => windsIn(s.d, 50, y)) && [49, 51].every((x) => shapes.some((s) => windsIn(s.d, x, y)))).length;
const rootGap = (s) => Math.min(...pathPoints(s.d, 16).flat().filter(([x, y]) => x > 50 && y > 17).map(([x]) => x - 50));
test('F35｜前髪Y⑤おでこ出しは、分け目の線が 頭頂から 額まで 1本 通り、束は その線から 生える', () => {
  const free = freeOf(22);
  assert.equal(partRows(free), 11);
  for (const s of free.filter((sh) => sh.f !== TONE_C)) assert.ok(rootGap(s) < 1, `${rootGap(s)}`);
  // 反例: 左右ひと続きの紙・分け目から はなれた所で 丸く始まる 束
  assert.equal(partRows([{ d: 'M30 17 L70 17 L70 24 L30 24 Z' }]), 0);
  assert.ok(rootGap({ d: 'M53 18 L66 30 L73 45 L60 32 Z' }) > 1.05);
});

/** つんつんの 外の線: もみあげの高さ（43）から 上へ、たての壁（43 の幅から 1 以内）が 続く長さ / 横（まん中から 25 より外）に 出る 毛先の数 */
const outerWall = (d, side) => {
  const pts = pathPoints(d, 24).flat();
  const reach = (y) => {
    let far = 0;
    pts.forEach(([ax, ay], i) => {
      const [bx, by] = pts[(i + 1) % pts.length];
      if (ay <= y !== by <= y) far = Math.max(far, side * (ax + ((bx - ax) * (y - ay)) / (by - ay) - 50));
    });
    return far;
  };
  let y = 42.5;
  while (y > 5 && Math.abs(reach(y - 0.25) - reach(42.5)) < 1) y -= 0.25;
  return 43 - y;
};
const sideTips = (d, side) => {
  const pts = pathPoints(d, 24).flat();
  return pts.filter(([x, y], i) => y < 40 && side * (x - 50) > 25 && [1, 2, 3].every((k) => y < pts.at(i - k)[1] && y < pts[(i + k) % pts.length][1])).length;
};
const WALL_MAX = 15;
test('F36｜前髪Y⑥つんつんの 横は、頭の丸みから 細い毛束が 2本ずつ 立つ（たての壁・太い角 1本に 見えない）', () => {
  const [{ d }] = front(14, TONE_C, TONE_L);
  for (const side of [1, -1]) {
    assert.ok(outerWall(d, side) < WALL_MAX, `壁 ${outerWall(d, side)}`);
    assert.equal(sideTips(d, side), 2);
  }
  // 反例: 直す前の形（もみあげから 毛先まで 1 本の壁・外の山は 1 つずつ）
  const crown = 'M20.8 43 C20.8 35 21 27 18.6 18.8 C22.4 20.6 25.4 23.2 27.8 26.4 L33.6 9 L50 16 L67.2 10.8 C67.8 15.8 69.6 21 72.4 26 C74.8 23.6 78 21.6 81.6 20.4 C79.4 28 79.4 35.6 79.2 43 L72 43 L50 28 L28 43 Z';
  for (const side of [1, -1]) {
    assert.ok(outerWall(crown, side) > WALL_MAX * 1.05, `反例の壁 ${outerWall(crown, side)}`);
    assert.equal(sideTips(crown, side), 1);
  }
});

/** 生えぎわ（高さ）が、となりの x（0.1 はなれた所）との間で 急に 変わる 量。分け目の 根もとの 段 */
const partStep = (shapes, from = 34, to = 44) => {
  const low = (x) => { let y = 48; while (y > 20 && !shapes.some((s) => windsIn(s.d, x, y))) y -= 0.05; return y; };
  const ys = Array.from({ length: (to - from) * 10 }, (_, i) => low(from + i * 0.1 + 0.03));
  return Math.max(...ys.slice(1).map((y, i) => Math.abs(y - ys[i])));
};
const PART_STEP_MAX = 0.4;
test('F29｜前髪Y⑧かきあげの 分け目で、左右の 生えぎわは 1点で 合う（段が 無い）', () => {
  const free = freeOf(35).filter((s) => s.lift !== undefined);
  assert.ok(partStep([...free, ...front(35, TONE_C, TONE_L)]) < PART_STEP_MAX, `${partStep([...free, ...front(35, TONE_C, TONE_L)])}`);
  assert.ok(partStep([{ d: 'M20 10 L38.8 10 L38.8 28.6 L28 40 L20 40 Z' }, { d: 'M38.8 10 L70 10 L70 32 L38.8 29.8 Z' }]) > PART_STEP_MAX * 1.5);
});

/** センターパートの 明るい束の先が、もみあげの 内のふちから どれだけ 外に あるか（近いと、束のふちと もみあげのふちが 二重に見える） */
const tipIn = (shapes) => {
  const strand = shapes.find((s) => s.f === TONE_L);
  const [x, y] = pathPoints(strand.d, 16).flat().filter(([px]) => px > 50).reduce((a, b) => (b[1] > a[1] ? b : a));
  const side = shapes.find((s) => s.lift === 0 && s.f === TONE_C && windsIn(s.d, 75, 52));
  let edge = 66;
  while (edge < 80 && !windsIn(side.d, edge, Math.min(y, 54))) edge += 0.05;
  return x - edge;
};
const TIP_IN = 2;
test('F51｜前髪Y⑨センターパートの 明るい束の先は、もみあげの 内のふちから はなれて 終わる（耳の前の 二重のふち）', () => {
  const free = freeOf(31);
  // ほお骨まで 下りる 今の束は、もみあげの 内のふちより 顔がわで 終わる（−4 ほど）。内でも 外でも はなれて いれば よい
  assert.ok(Math.abs(tipIn(free)) > TIP_IN, `${tipIn(free)}`);
  assert.ok(tipIn([{ d: 'M52.4 7 L69.6 38 L74.4 54.2 L60 30 Z', f: TONE_L }, ...free.filter((s) => s.f !== TONE_L)]) < TIP_IN * 0.95);
  assert.ok(Math.abs(tipIn([{ d: 'M52.4 7 L69.6 38 L73.2 54.2 L60 30 Z', f: TONE_L }, ...free.filter((s) => s.f !== TONE_L)])) < TIP_IN * 0.95);
});
