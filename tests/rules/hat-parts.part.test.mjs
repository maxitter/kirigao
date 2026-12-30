// 役割: かぶり物の部品の形（ポンポン・校章・パッド・結び目・編み目）
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-parts.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints, sym as symOf } from '../../src/core/geom.ts';
import { hat } from '../../src/core/hats.ts';
import { applyT, gray } from './lib/hairBase.mjs';

/** ふちの山から山までの角度（度）の列。at = まん中（帽子の座標） */
const tufts = (d, [cx, cy]) => {
  const pts = pathPoints(d).flat().map(([x, y]) => [Math.hypot(x - cx, (y - cy) * 1.166), (Math.atan2(x - cx, cy - y) * 180) / Math.PI]);
  const tops = pts.filter(([r], i) => r > pts.at(i - 1)[0] && r >= pts[(i + 1) % pts.length][0]).map(([, a]) => a).sort((a, b) => a - b);
  return tops.map((a, i) => (i ? a - tops[i - 1] : a - tops.at(-1) + 360));
};
/** いちばん広い 山の間は、いちばん せまい間の これ以上 */
const TUFT_UNEVEN = 1.8;
const tuftUneven = (d, at) => { const gaps = tufts(d, at).filter((g) => g > 3); return Math.max(...gaps) / Math.min(...gaps); };
test('F165｜帽⑬ポンポンの ふちは ふぞろいで、中に 毛糸の筋がある（同じ波を 等間隔に並べた びんの王冠・クッキーに しない）', () => {
  const list = hat(3, '#888888').front;
  assert.ok(tuftUneven(list.at(-2).d, [50, 15.7]) > TUFT_UNEVEN, `山の間の ばらつき ${tuftUneven(list.at(-2).d, [50, 15.7])}`);
  assert.ok((list.at(-1).d.match(/M/g) ?? []).length >= 6 && list.at(-1).s !== list.at(-2).f, '毛糸の筋が 無い');
  // 検査が効いている: 12 この 同じ波
  const at = (r, k) => `${50 + r * Math.sin((k * Math.PI) / 12)} ${14.8 - r * 0.86 * Math.cos((k * Math.PI) / 12)}`;
  const cap = `M${at(4.5, 0)} ${Array.from({ length: 12 }, (_, i) => `Q${at(5.7, i * 2 + 1)} ${at(4.5, i * 2 + 2)}`).join(' ')} Z`;
  assert.ok(tuftUneven(cap, [50, 14.8]) < TUFT_UNEVEN);
});

/** 校章の ふちの、まん中からの いちばん近い所 ÷ いちばん遠い所。小さいと、花びらの根もとが細い（クローバー・手裏剣） */
const CREST_FULL = 0.6;
const fullness = (d, [cx, cy]) => { const r = pathPoints(d).flat().map(([x, y]) => Math.hypot(x - cx, (y - cy) / 0.86)); return Math.min(...r) / Math.max(...r); };
test('F166｜帽⑭学生帽の校章は 桜（花びらの根もとが 太く、となりと くっつく）', () => {
  const crest = hat(13, '#888888').front.at(-2);
  assert.ok(fullness(crest.d, [50, 28]) > CREST_FULL);
  // 検査が効いている: 根もとの細い 花びら 5枚
  const at = (r, deg) => `${50 + r * Math.sin((deg * Math.PI) / 180)} ${28.4 - r * 0.86 * Math.cos((deg * Math.PI) / 180)}`;
  const clover = `M${at(1.5, -36)} ${[0, 72, 144, 216, 288].map((a) => `Q${at(4, a - 32)} ${at(3.9, a - 10)} L${at(3.1, a)} L${at(3.9, a + 10)} Q${at(4, a + 32)} ${at(1.5, a + 36)}`).join(' ')} Z`;
  assert.ok(fullness(clover, [50, 28.4]) < CREST_FULL);
});

/** 紙の下のふちの、4 ごとの かたむきの差の いちばん大きい値（x 26〜80。帽子の座標）。大きいと、折れ目・段に見える */
const EDGE_BEND = 0.07;
const bend = (shape) => {
  const res = 16;
  const size = 100 * res;
  const mask = raster([shape], undefined, res);
  const low = (x) => { let y = size - 1; while (y > 0 && !mask[y * size + Math.round(x * res)]) y--; return y / res; };
  const slope = [];
  for (let x = 26; x <= 76; x += 2) slope.push((low(x + 4) - low(x)) / 4);
  return Math.max(...slope.slice(2).map((v, i) => Math.abs(v - slope[i])));
};
test('F170｜帽⑰ベレー帽の ふくらみの下の辺は、かぶり口から 垂れの先まで 1本の なめらかな線（途中で 折れて 段にならない）', () => {
  const h = hat(6, '#888888');
  for (const list of [h.front, h.bareFront]) { assert.ok(bend(list[1]) < EDGE_BEND, `かたむきの差 ${bend(list[1])}`); }
  // 検査が効いている: 右から 4分の1 で 折れる ふくらみ
  const kink = gray('M19 31.6 C15.4 21 30 12.4 49 12.4 C70 12.4 89.6 19.4 87.4 30 C86.2 35 79 35 73 34.8 C62 36.4 36 37 25 34.4 C21.6 33.6 19.8 33.4 19 31.6 Z');
  assert.ok(bend(kink) > EDGE_BEND);
});

/** パッドの 右のはしから 2 の内にある 面積（帽子の座標）。大きいと、はしが 角のある 舌に見える */
const PAD_END = 2.5;
const padEnd = (shape) => {
  const mask = raster([shape], undefined, 8);
  let [ex, ey] = [0, 0];
  for (let q = 0; q < mask.length; q++) if (mask[q] && q % 800 > ex) [ex, ey] = [q % 800, Math.floor(q / 800)];
  let n = 0;
  for (let q = 0; q < mask.length; q++) if (mask[q] && Math.hypot((q % 800) - ex, Math.floor(q / 800) - ey) < 16) n++;
  return n / 64;
};
test('F174｜帽⑲ヘッドホンの てっぺんのパッドは、両はしが 細くなって バンドに 消える', () => {
  const h = hat(11, '#888888');
  for (const list of [h.front, h.bareFront, h.lowFront]) { assert.ok(padEnd(list[1]) < PAD_END, `はしの面積 ${padEnd(list[1])}`); }
  const tongue = gray('M32 20.8 C42 12.2 58 12.2 68 20.8 C57 16.6 43 16.6 32 20.8 Z', 1.6);
  assert.ok(padEnd(tongue) > PAD_END);
});

/** 結び目の耳 2つの、横の広がり ÷ 高さ（画面での比）の下限。小さいと、上へ立つ うさぎの耳・双葉に見える */
const KNOT_OPEN = 1.8;
const knotOpen = (d) => { const pts = pathPoints(d).flat(); const [xs, ys] = [pts.map(([x]) => x), pts.map(([, y]) => y)]; return (Math.max(...xs) - Math.min(...xs)) / ((Math.max(...ys) - Math.min(...ys)) * 1.166); };
test('F167｜帽⑳ヘアバンドの 結び目の耳は 左右へ開き、しわがある（うさぎの耳・双葉の芽に見えない）', () => {
  const [, ears, folds] = hat(19, '#888888').front;
  assert.ok(knotOpen(ears.d) > KNOT_OPEN);
  assert.ok((folds.d.match(/M/g) ?? []).length >= 2 && folds.s !== ears.f, 'しわが 無い');
  assert.ok(knotOpen('M50 24.4 C44.4 23 38.8 17.8 40.2 13.4 C42.2 10 48.8 15.4 50 24.4 C51.2 15.4 57.8 10 59.8 13.4 C61.2 17.8 55.6 23 50 24.4 Z') < KNOT_OPEN);
});

/** 編み目の弧の 右のはしが、山の輪郭（線をふくむ）まで あと どれだけか（帽子の座標） */
const WEAVE_GAP = 0.8;
const weaveGap = (crown, weave) => {
  const mask = raster([crown], undefined, 8);
  return Math.max(...pathPoints(weave.d).map((pts) => {
    const [x, y] = pts.reduce((a, b) => (b[0] > a[0] ? b : a));
    let hi = 799;
    while (hi > 0 && !mask[Math.round(y * 8) * 800 + hi]) hi--;
    return (hi + 1) / 8 - x;
  }));
};
test('F169｜帽㉑麦わら帽子の 編み目の弧は、山の輪郭まで届く（上に かいた 短い線に見えない）', () => {
  const list = hat(5, '#888888').front;
  assert.ok(Math.abs(weaveGap(list[2], list[3])) < WEAVE_GAP);
  assert.ok(weaveGap(list[2], { d: 'M27 17.6 Q38.5 20.6 50 20.6 Q61.5 20.6 73 17.6 M22.4 22.6 Q36.2 26.2 50 26.2 Q63.8 26.2 77.6 22.6' }) > WEAVE_GAP);
});

/** パッドが、バンドの外の線（上の輪郭。x = 24〜76）より 外へ出る量の いちばん大きい所（帽子の座標） */
const padBump = (band, pad) => {
  const R = 16;
  const size = 100 * R;
  const tops = [[band], [band, pad]].map((shapes) => raster(shapes, undefined, R));
  const topOf = (mask, x) => { let y = 0; while (y < size && !mask[y * size + x]) y++; return y; };
  let worst = 0;
  for (let x = 24 * R; x <= 76 * R; x++) worst = Math.max(worst, (topOf(tops[0], x) - topOf(tops[1], x)) / R);
  return worst;
};
const BUMP_MAX = 0.1;
test('F174｜帽㉓ヘッドホンの バンドの外の線は、てっぺんから 耳当てまで 1本の弧（パッドの両はしで 折れない）。パッドは 影を 落とさない（厚みの影は バンドの紙が 落とす）', () => {
  const h = hat(11, '#888888');
  for (const [band, pad] of [h.front, h.bareFront, h.lowFront]) {
    assert.ok(padBump(band, pad) < BUMP_MAX, `外へ出る量 ${padBump(band, pad)}`);
    assert.equal(pad.lift, 0);
    assert.notEqual(band.lift, 0);
  }
  // 検査が効いている: 線のバンドの上に、外へ ふくらむ パッドを のせた形
  const bow = { k: 'p', d: 'M20.2 50 C19.8 27.4 33 15.6 50 15.6 C67 15.6 80.2 27.4 79.8 50', s: '#888888', w: 2.8 };
  const bump = padBump(bow, gray(symOf('M50 13.6 C60 13.6 68.4 17.6 74.4 28.2 C68 20.4 60 18 50 18'), 0.4));
  assert.ok(bump > BUMP_MAX * 4, `反例 ${bump}`);
});

/** たれの紙の、枠の右はしまでの あき・内接する円までの あき（枠の座標。ふちの線の太さを ふくむ） */
const tailRoom = (d, w) => {
  const g = faceArt({ ...BASE, hat: 12, front: 8, back: 0 }).groups.find((x) => x.key === 'hat');
  const pts = pathPoints(d).flat().map((pt) => applyT(g.t, pt));
  return [100 - Math.max(...pts.map(([x]) => x)) - w / 2, 50 - Math.max(...pts.map(([x, y]) => Math.hypot(x - 50, y - 50))) - w / 2];
};
const TAIL_ROOM = 5;
const TAIL_ROUND = 4.5;
test('F173｜帽㉕はちまきの たれの先は、枠の右はしから 5 以上 内側（丸い切り抜きでも 欠けない）', () => {
  const [side, round] = tailRoom(hat(12, '#888888').front[0].d, 1.2);
  assert.ok(side >= TAIL_ROOM && round >= TAIL_ROUND, `右はしまで ${side}・円まで ${round}`);
  assert.ok(tailRoom('M80.4 38.6 C87 38.8 93.6 42.4 98.4 49.6 L95 52.6 C91 46.8 86.4 44 80.6 43.4 Z', 1.2)[0] < TAIL_ROOM);
});
