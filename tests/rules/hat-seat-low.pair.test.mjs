// 役割: ツーブロックの低い形と、深くかぶらないかざり
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-seat-low.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { applyT, every } from './lib/hairBase.mjs';
import { WRAP_MIN, WRAP_OUT, WRAP_STEP, wearing, wrapSides, wrapStep } from './lib/hairHatSide.mjs';
import { TIP_WIDE, tipOf } from './lib/hairInner.mjs';
import { HAIR_KEY, PINS, reseat, seatIn } from './lib/hairPins.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 深く かぶらない 物の 全部 と、ツーブロックが 低い 形に なる うしろ髪の 全部（なし・えりあし・えりあし長め） */
const [LOW_HATS, LOW_BACKS] = [[7, 8, 9, 10, 11, 12, 15, 19], [0, 1, 29]];
const LOW_RES = 16;
const lowFace = (hat, back = 0) => ({ ...BASE, front: 25, back, hat });
/** 高い 形の 髪に 合わせて いた 置き方（直す前の 数。変わらない 反例）: 花かざり・王冠。リボンは いつもの 置き方 */
const TALL_SEATS = { 8: '', 10: 'translate(0.4 -8.7)', 15: 'translate(4 1) scale(0.92)' };
/** 低い 髪の 絵に、高い 形の 髪に 合わせた かぶり物（直す前の 形・置き方）を 付けた 絵 */
const oldWear = (kind) => {
  const art = faceArt(lowFace(kind));
  // 直す前の 置き方と 形: 帯は いつもの 形・ヘッドホンは 髪の無い頭の 形・リボンと 花と 王冠は TALL_SEATS
  const shape = { 7: 'front', 19: 'front', 11: 'bareFront' }[kind];
  if (shape) return wearing(art, hat(kind, '#888888')[shape]);
  return reseat(art, (t) => { const own = seatIn(t); assert.ok(own, `${HAT_NAMES[kind]}: 低い 形に 合わせた ずらしが 無い（${t}）`); return `${t.slice(0, -own.length)}${TALL_SEATS[kind]}`.trim(); });
};
/** 塗った絵 と、かぶり物を 外した 同じ 絵 → 画素ごとの { worn（かぶり物）, hair（髪。刈った面は のぞく）, body（背景で ない） } */
const lowPaint = (art) => {
  const p = paint(art, LOW_RES);
  const u = paint({ ...art, groups: art.groups.filter((g) => g.key !== 'hat' && g.key !== 'hatBehind') }, LOW_RES);
  const mask = p.masks[p.keys.indexOf('hat')];
  return { size: p.size, worn: (q) => mask[q] === 1, hair: (q) => u.top[q] >= 0 && HAIR_KEY.test(u.keys[u.top[q]]), body: (q) => u.top[q] >= 0 };
};
test('F12｜ツーブロック × かざり①: 深く かぶらない 物（8 種の 全部）を 付けても、上の髪は 低い 形の まま（頭が たてに のびない）。うしろ髪 なし・えりあし・えりあし長め', () => {
  assert.deepEqual(every('hat').filter((k) => k && hat(k, '#333333').hatY === null), LOW_HATS);
  const [LOW_D, TALL_D] = ['M50 22 C61.8 22 70.8 26.3', 'M50 16.4 C61.8 16.4 70.6 22.6'];
  const isLow = (face) => { const art = JSON.stringify(faceArt(face).groups); return art.includes(LOW_D) && !art.includes(TALL_D); };
  for (const kind of LOW_HATS) for (const back of LOW_BACKS) assert.ok(isLow(lowFace(kind, back)), `${HAT_NAMES[kind]} × うしろ髪 ${back}`);
  // 検査が効いている: 結んだ髪（頭の面が ある）では 高い 形
  assert.ok(!isLow(lowFace(8, 10)));
});

/** 髪かざりの 紙の まわりに 残る 髪の 下限（枠の座標）。紙が 髪の ふちに ぴったり 付くと、はみ出して 見える */
const PIN_ROOM = 0.7;
/** 髪かざりの 紙（まわり room を ふくむ）の うち、髪で ない 所（肌・刈った面・背景）に ある 点の 数 */
const offHair = (art, room) => {
  const { size, worn, hair } = lowPaint(art);
  const near = [0, ...Array.from({ length: 16 }, (_, i) => Math.round(room * LOW_RES * Math.sin((i * Math.PI) / 8)) * size + Math.round(room * LOW_RES * Math.cos((i * Math.PI) / 8)))];
  let n = 0;
  for (let q = 0; q < size * size; q++) if (worn(q) && near.some((d) => !hair(q + d))) n++;
  return n;
};
test('F12・F180｜ツーブロック × かざり②: リボン・ヘアピン・花かざりは 全部 髪の上（肌・刈った面・背景に 1 画素も 乗らない。まわりに 髪が 残る）', () => {
  for (const kind of PINS) for (const back of LOW_BACKS) assert.equal(offHair(faceArt(lowFace(kind, back)), PIN_ROOM), 0, `${HAT_NAMES[kind]} × うしろ髪 ${back}`);
  // 検査が効いている: 低い 形の 組を 外した リボン・花（髪の 上の かどから はみ出す）
  for (const kind of [8, 10]) assert.ok(offHair(oldWear(kind), 0) > 5 * LOW_RES ** 2, `反例 ${HAT_NAMES[kind]}: ${offHair(oldWear(kind), 0)}`);
});

/**
 * かざりと 髪の 間（枠の座標）:
 *   gap … かざりの 紙と 髪・頭の 間に はさまれた 背景の 画素の 数。列ごとに 上から（かざりの 下 → 髪の 上のふち）。帯と ヘッドホンは、行ごとに 横からも（かざり → 髪・頭。耳当ての まん中の 高さまで）
 *   rise … かざりが 髪の 上のふちより 上へ 出る 量の いちばん 大きい 所 / sink … かざりの 下のふちが 髪の 上のふちより 下へ 入る 量の、いちばん 小さい 所・まん中の 列。from〜to の 列で 測る
 */
const lowFit = (art, from, to, sides) => {
  const { size, worn, hair, body } = lowPaint(art);
  const out = { gap: 0, rise: -Infinity, sink: Infinity, mid: 0 };
  for (let x = Math.round(from * LOW_RES); x < to * LOW_RES; x++) {
    const col = (ok, y = 0) => { while (y < size && !ok(y * size + x)) y++; return y; };
    const [top, crown] = [col(worn), col(hair)];
    if (top === size || crown === size) continue;
    for (let y = top; y < crown; y++) if (!worn(y * size + x) && !body(y * size + x)) out.gap++;
    const sink = (col((q) => !worn(q), top) - crown) / LOW_RES;
    out.rise = Math.max(out.rise, (crown - top) / LOW_RES);
    out.sink = Math.min(out.sink, sink);
    if (x === size / 2) out.mid = sink;
  }
  if (sides) for (let y = 0; y < 48 * LOW_RES; y++) for (const step of [1, -1]) {
    let [x, seen] = [step > 0 ? 0 : size - 1, false];
    for (; !body(y * size + x) && x !== size >> 1; x += step) { if (worn(y * size + x)) seen = true; else if (seen) out.gap++; }
  }
  return out;
};
/** かぶり物の i 枚目の紙だけを 着けた 絵（帯は 0・王冠の 前の 輪は 1。王冠の 先の玉・奥の ふちは、下に 背景が 見えて よい） */
const sheetOnly = (art, i) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hat' ? { ...g, shapes: [g.shapes[i]] } : g)) });
const bandOnly = (art) => sheetOnly(art, 0);
/** 王冠の すそ（ふちの 角から 角まで。左右の はしの 丸み 0.4 を のぞく）の 列 */
const crownHem = (art) => {
  const g = art.groups.find((x) => x.key === 'hat');
  const xs = pathPoints(g.shapes[0].d).flat().filter(([, y]) => y > 26).map(([x, y]) => applyT(g.t, [x, y])[0]);
  return [Math.min(...xs) + 0.4, Math.max(...xs) - 0.4];
};
/** 髪の ある 列（帯の はしの 1 を のぞく） */
const HAIR_COLS = [27, 73];
/** 髪へ 重なる 量の 下限（王冠・ヘッドホン）・ヘッドホンの バンドが 髪の てっぺんへ めりこむ 量の 上限・帯が 髪の 上のふちより 上へ 出て よい 量 */
const [SINK_MIN, SINK_MAX, RISE_MAX] = [0.8, 2.5, 0];
test('F12｜ツーブロック × かざり③: カチューシャ・ヘアバンド・ヘッドホン・王冠と 髪の 間に 背景が はさまれない。帯は 髪の 丸みの 中・ヘッドホンの バンドは 髪の てっぺんに 乗る・王冠の すそは 角まで 髪に 重なる', () => {
  for (const back of LOW_BACKS) {
    for (const kind of tagged('hat', 'arc')) {
      const art = faceArt(lowFace(kind, back));
      const [all, band] = [lowFit(art, ...HAIR_COLS, false), lowFit(bandOnly(art), ...HAIR_COLS, true)];
      assert.ok(all.gap === 0 && band.gap === 0, `${HAT_NAMES[kind]} × うしろ髪 ${back}: すき間 ${all.gap}・${band.gap}`);
      assert.ok(band.rise <= RISE_MAX, `${HAT_NAMES[kind]} × うしろ髪 ${back}: 帯が 髪の 上へ ${band.rise}`);
    }
    const phones = lowFit(faceArt(lowFace(11, back)), ...HAIR_COLS, true);
    assert.equal(phones.gap, 0, `ヘッドホン × うしろ髪 ${back}`);
    assert.ok(phones.sink >= SINK_MIN && phones.mid <= SINK_MAX, `ヘッドホン × うしろ髪 ${back}: 重なり ${phones.sink}・てっぺん ${phones.mid}`);
    const crown = sheetOnly(faceArt(lowFace(15, back)), 1);
    const hem = lowFit(crown, ...crownHem(crown), false);
    assert.ok(hem.gap === 0 && hem.sink >= SINK_MIN, `王冠 × うしろ髪 ${back}: すき間 ${hem.gap}・重なり ${hem.sink}`);
  }
  // 検査が効いている: 低い 形の 組を 外すと、帯は 髪の 上へ 出る・ヘッドホンと 王冠は 髪に 重ならない 列が ある
  for (const kind of tagged('hat', 'arc')) assert.ok(lowFit(bandOnly(oldWear(kind)), ...HAIR_COLS, true).rise > 0.5, `反例 ${HAT_NAMES[kind]}: ${JSON.stringify(lowFit(bandOnly(oldWear(kind)), ...HAIR_COLS, true))}`);
  const [phones, crown] = [oldWear(11), sheetOnly(oldWear(15), 1)];
  assert.ok(lowFit(phones, ...HAIR_COLS, true).mid > SINK_MAX, `反例 ヘッドホン: ${JSON.stringify(lowFit(phones, ...HAIR_COLS, true))}`);
  const hem = lowFit(crown, ...crownHem(crown), false);
  assert.ok(hem.gap > 0 && hem.sink < SINK_MIN, `反例 王冠: ${JSON.stringify(hem)}`);
});

/** 帯の 太さ（枠の座標）を 測る 横の 位置（まん中から。てっぺん・その 間・肩）と、いつもの 帯の 同じ 所との 比の 下限・上限 */
const LOW_AT = [0, 7, 14];
const [THICK_LOW, THICK_HIGH] = [0.85, 1.2];
/** 列 x での 帯の たての 太さを、その 所の 帯の かたむきで 直した 太さ */
const thickAt = (art, x) => {
  const { size, worn } = lowPaint(art);
  const ends = (cx) => { const c = Math.round(cx * LOW_RES); let a = 0; while (a < size && !worn(a * size + c)) a++; let b = a; while (b < size && worn(b * size + c)) b++; return [a / LOW_RES, b / LOW_RES]; };
  const [[a, b], [c, d], [e, f]] = [ends(x), ends(x - 1), ends(x + 1)];
  return (b - a) * Math.cos(Math.atan(((e + f) - (c + d)) / 4));
};
const thickOdds = (art, usual) => LOW_AT.map((dx) => thickAt(art, 50 + dx) / thickAt(usual, 50 + dx));
const sameThick = (odds) => odds.every((v) => v >= THICK_LOW && v <= THICK_HIGH);
test('F13｜ツーブロック × かざり④: カチューシャ・ヘアバンドの 帯は、てっぺんから 肩まで いつもの 帯と ほぼ 同じ 太さ（てっぺんで 細く ならない）・輪郭に かどを 作らず、先は 輪郭を ななめに 横切って 奥へ 回る・はしの 高さは いつもの 帯と 同じ', () => {
  const lowEnd = (art) => { const { size, worn } = lowPaint(art); let q = size * size - 1; while (!worn(q)) q--; return Math.floor(q / size) / LOW_RES; };
  for (const kind of tagged('hat', 'arc')) {
    const art = bandOnly(faceArt(lowFace(kind)));
    const odds = thickOdds(art, bandOnly(oldWear(kind)));
    assert.ok(sameThick(odds), `${HAT_NAMES[kind]}: 太さの 比 ${odds}`);
    const [out, step] = wrapStep(lowFace(kind), art.groups.find((g) => g.key === 'hat').shapes[0]);
    assert.ok(out < WRAP_OUT && step < WRAP_STEP, `${HAT_NAMES[kind]}: 外へ ${out}・急な増え方 ${step}`);
    // 上の髪の はばが せまい 分（帯を 0.806 倍に せばめて 置く）、先の 幅の 下限も せまい
    assert.ok(tipOf(art, 4) > TIP_WIDE[kind] * 0.806, `${HAT_NAMES[kind]}: 先の幅 ${tipOf(art, 4)}`);
    assert.ok(Math.min(...wrapSides(art)) >= WRAP_MIN, `${HAT_NAMES[kind]}: 輪郭に 届く 高さ ${wrapSides(art)}`);
    assert.ok(Math.abs(lowEnd(art) - lowEnd(bandOnly(oldWear(kind)))) <= 0.1, `${HAT_NAMES[kind]}: はしの 高さ`);
  }
  // 検査が効いている: いつもの 帯を たてに つぶした 形は、てっぺんだけ 細い
  for (const kind of tagged('hat', 'arc')) {
    const usual = bandOnly(oldWear(kind));
    const odds = thickOdds(reseat(usual, (t) => `${t} translate(0 31.6) scale(1 0.632) translate(0 -31.6)`), usual);
    assert.ok(!sameThick(odds), `反例 ${HAT_NAMES[kind]}: ${odds}`);
  }
});
