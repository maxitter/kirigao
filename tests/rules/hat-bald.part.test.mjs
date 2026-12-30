// 役割: 髪の無い頭のかぶり物が、選ぶ画面で見分けられる
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-bald.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash as HAT9_createHash } from 'node:crypto';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { sym } from '../../src/core/geom.ts';
import { HAT_NAMES, hat as HAT9_hat } from '../../src/core/hats.ts';
import { pickFace } from '../../src/core/pairs.ts';
import { BGS as HAT9_BGS, CLOTH, CLOTH_NAMES, SKINS as HAT9_SKINS } from '../../src/core/palette.ts';
import { liftOf as HAT9_liftOf, shadowLayers as HAT9_layers, shadowShape as HAT9_shadow, shift as HAT9_shift } from '../../src/core/paper.ts';
import { CATEGORIES as HAT9_CATS } from '../../src/core/spec.ts';
import { every } from './lib/hairBase.mjs';

/** タイルの 一辺（px）・1 px を 縦横 いくつに 分けて 塗るか */
const HAT9_PX = 110;
const HAT9_SUB = 4;
const HAT9_VIEW = HAT9_CATS.flatMap((c) => c.pages).find((p) => p.part === 'hat').view.split(' ').map(Number);
const HAT9_BOX = { x: HAT9_VIEW[0], y: HAT9_VIEW[1], span: HAT9_VIEW[2] };
/** 髪に 留める かざり（髪の無い頭には 付かない。pairs.ts）を のぞく、かぶり物の 全部 */
const HAT9_KINDS = every('hat').filter((k) => k && pickFace(BASE, 'hat', k).front === BASE.front && faceArt({ ...BASE, front: 0, back: 0, hat: k }).groups.some((g) => g.key === 'hat'));
const HAT9_rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** 色の ちがい（明るさに 効く 重みつき。0〜255） */
const HAT9_far = (a, b) => Math.sqrt(0.3 * (a[0] - b[0]) ** 2 + 0.59 * (a[1] - b[1]) ** 2 + 0.11 * (a[2] - b[2]) ** 2);
/** 下から順の 塗り: [図形の 列, 置き方, 濃さ（影だけ）]。影は 塗りと 線に 別々に 濃さが 付く（paper.ts）ので、2 枚に 分ける */
const HAT9_coats = (groups) => groups.flatMap((g) => g.shapes.flatMap((s) => [
  ...HAT9_layers(HAT9_liftOf(s, g.lift), false).flatMap((l) => {
    const [cast, t] = [HAT9_shadow(s, l), HAT9_shift(l.dx, l.dy, g.t)];
    return [{ shape: { ...cast, s: undefined }, t, o: l.o, c: cast.f }, { shape: { ...cast, f: undefined }, t, o: l.o, c: cast.s }];
  }),
  { shape: { ...s, s: undefined }, t: g.t, o: 1, c: s.f }, { shape: { ...s, f: undefined }, t: g.t, o: 1, c: s.s },
]).filter((c) => c.c));
/** かぶり物の 下に ある 紙（耳・首・顔）と、かぶり物 */
const HAT9_under = (art) => art.groups.filter((g) => ['neck', 'ears', 'head'].includes(g.key));
const HAT9_worn = (art) => art.groups.filter((g) => g.key === 'hat');
const HAT9_mix = (coats, on, from) => coats.reduce((at, c, i) => { if (!on[i]) return at; const to = HAT9_rgb(c.c); return at.map((v, k) => v + (to[k] - v) * c.o); }, from);
/**
 * かぶり物 1 つを、色 16 × 肌 10 の 全部で 測る。make(art) = 絵を さしかえる 小道具（反例）
 *   → [{ hat, color, skin, seen（なし と 色が HAT9_DIFF より ちがう 画素の 数）, edge（縦の 1 列ずつの いちばん 大きい 色の ちがいの、まん中の 値）, tall（同じ列で、ちがう 画素が 上から 下まで 続く 高さ px の、まん中の 値）}]
 */
const HAT9_DIFF = 10;
const HAT9_measure = (kind, make = (art) => art) => {
  const face = (over) => make(faceArt({ ...BASE, front: 0, back: 0, hat: kind, ...over }));
  const size = HAT9_PX * HAT9_SUB;
  const first = face({});
  const [low, high] = [HAT9_coats(HAT9_under(first)), HAT9_coats(HAT9_worn(first))];
  const masks = [...low, ...high].map((c) => raster([c.shape], c.t, size / HAT9_BOX.span, HAT9_BOX));
  // どの 紙が 重なって いるか が 同じ 点を まとめる（色は まとまりごとに 1 回だけ 計算する）
  const [names, sets, cells] = [new Map(), [], new Map()];
  for (let p = 0; p < size * size; p++) {
    if (!masks.slice(low.length).some((m) => m[p])) continue;
    const on = masks.map((m) => m[p]);
    const name = on.join('');
    if (!names.has(name)) { names.set(name, sets.length); sets.push(on); }
    const cell = Math.floor(Math.floor(p / size) / HAT9_SUB) * HAT9_PX + Math.floor((p % size) / HAT9_SUB);
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push(names.get(name));
  }
  const out = [];
  for (let color = 0; color < CLOTH.length; color++) for (let skin = 0; skin < HAT9_SKINS.length; skin++) {
    const art = face({ hatColor: color, skin });
    const [under, worn] = [HAT9_coats(HAT9_under(art)), HAT9_coats(HAT9_worn(art))];
    const ground = HAT9_rgb(HAT9_BGS[BASE.bg]);
    const change = sets.map((on) => { const was = HAT9_mix(under, on, ground); return HAT9_mix(worn, on.slice(low.length), was).map((v, k) => v - was[k]); });
    let seen = 0;
    const columns = Array.from({ length: HAT9_PX }, () => ({ most: 0, top: Infinity, end: -1 }));
    for (const [cell, ids] of cells) {
      const d = HAT9_far([0, 1, 2].map((k) => ids.reduce((sum, id) => sum + change[id][k], 0) / HAT9_SUB ** 2), [0, 0, 0]);
      const [col, y] = [columns[cell % HAT9_PX], Math.floor(cell / HAT9_PX)];
      col.most = Math.max(col.most, d);
      if (d <= HAT9_DIFF) continue;
      seen++;
      [col.top, col.end] = [Math.min(col.top, y), Math.max(col.end, y)];
    }
    // 頭の はばの 列（枠の x 30〜70）
    const mid = columns.slice(Math.round(0.3 * HAT9_PX), Math.round(0.7 * HAT9_PX));
    const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
    out.push({ hat: kind, color, skin, seen, edge: middle(mid.map((c) => c.most)), tall: middle(mid.map((c) => Math.max(0, c.end - c.top + 1))) });
  }
  return out;
};
const HAT9_say = (v) => `${HAT_NAMES[v.hat]} × ${CLOTH_NAMES[v.color]}（${v.color}）× 肌 ${v.skin}: ちがう画素 ${v.seen}・ふち ${v.edge.toFixed(1)}・高さ ${v.tall}`;
/** 直す前の カチューシャ（帯 1 枚。頭の てっぺんの すぐ下を 通る） */
const HAT9_OLD = 'M50 20.1 C60.6 20.1 68.6 23.9 74.05 30.18 C75.8 32.77 77.13 35.64 78.02 38.5 C71.3 29.7 62.6 23.9 50 23.9';
/** 帯 1 枚だけを、頭の丸みが 見える 高さへ 下げた 形（影が 下のふちの 1 本だけ なのは 同じ） */
const HAT9_LOWER = 'M50 25.8 C61.67 25.8 70.76 30.52 75.97 33.93 C77.21 36.61 78.24 39.45 78.67 42.4 C72.09 34.88 62.91 29.7 50 29.7';
const HAT9_with = (d) => (art) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hat' ? { ...g, shapes: [{ ...g.shapes[0], d: sym(d) }] } : g)) });
/**
 * (a) なしの タイルと ちがう 画素の 数。測った 数（カチューシャの いちばん 小さい 組 = 白 × 肌 0）: 直す前 126・下げただけ 119 → 今 224。ほかの かぶり物は 343 以上
 * (b) ふちの 色の ちがい。いちばん 濃い肌に 落ちる 影 1 層ぶん（13.2）より 上。測った いちばん 小さい 数: 14.9（茶色 × 肌 9）。影が 消えた 時に 落ちる（直す前の 白 × 肌 0 は、影の 線は 濃いので (b) では 落ちない）
 * (c) カチューシャの 帯が 帯に 見える 高さ（px）。影 1 本だけの 線は 2・今の いちばん 小さい 数は 6。はちまきは 結び目と 輪郭の 外へ 出る はしで 分かるので、(a) だけで 見る
 */
const HAT9_SEEN = 200;
const HAT9_EDGE = 14;
const HAT9_TALL = 4;
const HAT9_fails = (list) => list.filter((v) => v.seen < HAT9_SEEN || v.edge < HAT9_EDGE || (v.hat === 7 && v.tall < HAT9_TALL));
test('F182｜HAT9 髪の無い頭の かぶり物は、かぶり物の色 16 × 肌の色 10 の 全部で、選ぶ タイル（110px）で「なし」と 見分けられる（肌に 近い色でも、帯・かざりが のって いると 分かる）', () => {
  assert.ok([7, 11, 12, 19].every((k) => HAT9_KINDS.includes(k)) && [8, 9, 10].every((k) => !HAT9_KINDS.includes(k)), `${HAT9_KINDS}`);
  const all = HAT9_KINDS.flatMap((kind) => HAT9_measure(kind));
  assert.equal(all.length, HAT9_KINDS.length * 160);
  assert.deepEqual(HAT9_fails(all).map(HAT9_say), []);
});

test('F182｜検査が効いている HAT9 見分け: てっぺんの すぐ下を 通る 1 枚の 帯（直す前）・その帯を 下げただけの 形は、白 × 明るい肌で 落ちる。黒い帯は 落ちない', () => {
  for (const [name, d] of [['直す前', HAT9_OLD], ['下げただけ', HAT9_LOWER]]) {
    const list = HAT9_measure(7, HAT9_with(d));
    const white = list.find((v) => v.color === 0 && v.skin === 0);
    assert.ok(white.seen < HAT9_SEEN * 0.8 && white.tall < HAT9_TALL, `${name}: ${HAT9_say(white)}`);
    assert.ok(!HAT9_fails(list).some((v) => v.color === 1 && v.skin === 0), name);
  }
});

test('F182｜検査が効いている HAT9 見分け: 影を 落とさない 帯は、肌に 近い色（白 × 肌 0・茶色 × 肌 9）で ふちが 消えて 落ちる', () => {
  const list = HAT9_measure(7, (art) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hat' ? { ...g, shapes: g.shapes.map((s) => ({ ...s, lift: 0 })) } : g)) }));
  for (const [color, skin, most] of [[0, 0, HAT9_EDGE * 0.6], [5, 9, HAT9_EDGE * 0.9]]) {
    const v = list.find((w) => w.color === color && w.skin === skin);
    assert.ok(v.edge < most, HAT9_say(v));
  }
});

/** まん中の 列で、頭の てっぺんから 帯の 上のふちまでの 高さ（枠の座標）。測った数: 直す前 3.0 → 今 7.9 */
const HAT9_DOME = 6;
const HAT9_dome = (art) => {
  const p = paint(art, 16);
  const [head, worn] = ['head', 'hat'].map((key) => p.keys.indexOf(key));
  const topOf = (ok) => { let y = 0; while (y < p.size && !ok(p.top[y * p.size + (p.size >> 1)])) y++; return y / 16; };
  return topOf((v) => v === worn) - topOf((v) => v === head || v === worn);
};
test('F155｜HAT9 カチューシャ × 髪の無い頭: 帯の 上にも 頭の丸みが 見える（輪郭の全部）', () => {
  for (const shape of every('shape')) {
    const n = HAT9_dome(faceArt({ ...BASE, hat: 7, front: 0, back: 0, shape }));
    assert.ok(n >= HAT9_DOME, `${SHAPE_NAMES[shape]}: ${n}`);
  }
  // 検査が効いている: 直す前の 帯
  const old = HAT9_dome(HAT9_with(HAT9_OLD)(faceArt({ ...BASE, hat: 7, front: 0, back: 0 })));
  assert.ok(old < HAT9_DOME * 0.7, `反例 ${old}`);
});

/** 帯の 下のふちの すぐ下（まん中 ±12）に 髪が 細く のぞく 高さ（枠の座標）の、いちばん 大きい 所 */
const HAT9_sliver = (art) => {
  const p = paint(art, 16);
  const worn = p.keys.indexOf('hat');
  let most = 0;
  for (let x = 38 * 16; x <= 62 * 16; x++) {
    let y = p.size - 1;
    while (y >= 0 && p.top[y * p.size + x] !== worn) y--;
    let n = 0;
    while (/^hair/.test(p.keys[p.top[(y + 1 + n) * p.size + x]] ?? '')) n++;
    most = Math.max(most, n / 16);
  }
  return most;
};
const HAT9_SLIVER = 0.3;
test('F205｜HAT9 カチューシャ × 坊主・ソフトモヒカン: 帯の 下のふちは 生えぎわの まん中を かくす（髪が 帯の下に 細い線で のぞかない）', () => {
  for (const front of [1, 30]) {
    const n = HAT9_sliver(faceArt({ ...BASE, hat: 7, front, back: 0 }));
    assert.ok(n <= HAT9_SLIVER, `前髪 ${front}: ${n}`);
  }
  // 検査が効いている: 生えぎわの 少し 上で 終わる 帯
  const high = HAT9_sliver(HAT9_with('M50 23 C61.2 23 69.9 28.2 74.95 31.95 C76.5 34.8 77.8 38 78.4 41 C71.8 33 62.7 27.2 50 27.2')(faceArt({ ...BASE, hat: 7, front: 30, back: 0 })));
  assert.ok(high > HAT9_SLIVER * 2, `反例 ${high}`);
});

/** 髪の ある 頭の かざり（front）の 控え: 今回 直したのは 髪の 無い 頭の 形（bareFront）だけ。形を わざと 変えたら、絵を 見てから 控えを 取り直す */
const HAT9_KEPT = { 7: 'bcfbc46082', 12: '47379816f6', 19: '6ae76e713f' };
const HAT9_sum = (shapes) => HAT9_createHash('sha1').update(JSON.stringify(shapes)).digest('hex').slice(0, 10);
test('F205｜HAT9 髪の ある 頭の カチューシャ・はちまき・ヘアバンドの 形は、髪の 無い 頭の 形を 直しても 変わらない', () => {
  assert.deepEqual(Object.fromEntries(Object.keys(HAT9_KEPT).map((k) => [k, HAT9_sum(HAT9_hat(Number(k), '#888888').front)])), HAT9_KEPT);
  // 検査が効いている: 髪の 無い 頭の 形は 別の 控えに なる
  assert.notEqual(HAT9_sum(HAT9_hat(7, '#888888').bareFront), HAT9_KEPT[7]);
});
