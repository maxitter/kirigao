// 役割: 「形の決まり」の契約テスト。めがねの形（ふち・ブリッジ・レンズ・サングラス・タイルでの見分け）。めがね 1 種ずつで合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-glasses.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { HEAD_SY } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { glasses as glassesOf, GLASSES_NAMES } from '../../src/core/details.ts';
import { EYE_S, faceArt, GLASS_DY, GLASS_S } from '../../src/core/draw.ts';
import { eye } from '../../src/core/features.ts';
import { fill as fillOf, line as lineOf, pathPoints } from '../../src/core/geom.ts';
import { INK, SKINS, WHITE } from '../../src/core/palette.ts';
import { FRAME } from './lib/face-glasses.mjs';
import { colorsOf, edges, every, lumaOf, lumps, P_BOX, P_RES, P_SIZE, ringOf } from './lib/face-paint.mjs';
import { SUNGLASSES } from './lib/face-tags.mjs';
import { OLD_INK } from './lib/face-tuck.mjs';

test('めがね①ふちの紙は、片方ずつ ひとつながり（ハーフリムの上の棒が レンズから はなれない）。ふちなしは、ふちの色で レンズを囲まない［F271・F272・F273］', () => {
  for (const kind of every('glasses').slice(1)) {
    const top = colorsOf(glassesOf(kind, FRAME).frame);
    assert.equal(lumps(top.map((c) => c !== null)).length, 1, `めがね ${kind} ${GLASSES_NAMES[kind]} の ふちが、いくつかに分かれている`);
  }
  const rimless = ringOf(colorsOf(glassesOf(GLASSES_NAMES.indexOf('ふちなし'), FRAME).frame), FRAME);
  assert.ok(rimless < 0.25, `ふちなしの めがねで、ふちの色が ${(rimless * 100).toFixed(0)}% を囲む`);
});

test('検査が効いている めがね①: レンズから はなれた上の棒は 2つに分かれて出る・細い黒いふちは 一周で出る［F271・F273］', () => {
  const half = [lineOf('M-6.5 -2.2 Q-6.3 5.5 0 5.5 Q6.3 5.5 6.5 -2.2', FRAME, 0.8), lineOf('M-6.6 -4.4 H6.6', FRAME, 2.4)];
  assert.equal(lumps(colorsOf(half).map((c) => c !== null)).length, 2);
  assert.ok(ringOf(colorsOf([{ k: 'e', x: 0, y: 0, rx: 6.8, ry: 4.6, s: FRAME, w: 0.6 }]), FRAME) > 0.95);
});

test('めがね③ハーフリムは、黒目の上に 肌が見える・レンズの下のふちに ふちの色が無い［F273］', () => {
  const flaws = (frame) => {
    const top = colorsOf(frame);
    const at = (x, y) => top[Math.floor((y + 10) * P_RES) * P_SIZE + Math.floor((x + 10) * P_RES)] === FRAME;
    // 点の目（半径 2.7。めがねの座標での 上のはし -2.7）の上に、肌が 1 以上（目の中心は、めがねの中心より GLASS_DY 上）
    let low = -10;
    for (let y = -10; y < 0; y += 1 / P_RES) if (at(0, y)) low = y;
    const gap = -GLASS_DY - (2.7 * EYE_S * HEAD_SY) / GLASS_S - low;
    const under = Array.from({ length: 9 }, (_, i) => i - 4).some((x) => Array.from({ length: 80 }, (_, k) => 1 + k / 10).some((y) => at(x, y)));
    return [gap < 1 && `黒目に近い（${gap.toFixed(2)}）`, under && '下に ふちの色'].filter(Boolean);
  };
  assert.deepEqual(flaws(glassesOf(GLASSES_NAMES.indexOf('ハーフリム'), FRAME).frame), []);
  const bad = flaws([{ k: 'p', d: 'M-7 -5 H6.5 V-2.6 H-7 Z', f: FRAME }, { k: 'p', d: 'M-7 -3 C-7 7 6.5 7 6.5 -3', s: FRAME, w: 0.5 }]);
  assert.equal(bad.length, 2, bad.join());
});

/** 絵に描かれた ブリッジ: 太さと、反り（はしと まん中の 高さの差） */
const bridgeForm = (shapes) => { const pts = pathPoints(shapes[0].d, 20).flat(); return { w: shapes[0].w, rise: pts[0][1] - Math.min(...pts.map((p) => p[1])) }; };

test('めがね④ブリッジは、丸いめがねでは 細い弧・四角いめがねでは 太く 平ら（どれも同じ弧にしない）。目は、レンズの まん中から 大きく外れない［F250・F276］', () => {
  const form = (glasses) => bridgeForm(faceArt({ ...BASE, glasses }).groups.find((g) => g.key === 'bridge').shapes);
  const differ = (round, square) => square.w > round.w * 1.2 && square.rise < round.rise * 0.6;
  for (const r of [1, 4]) for (const s of [2, 3]) assert.ok(differ(form(r), form(s)), `${GLASSES_NAMES[r]} と ${GLASSES_NAMES[s]}: ${JSON.stringify([form(r), form(s)])}`);
  const same = bridgeForm([lineOf('M45 53 Q50 51 55 53', FRAME, 1.5)]);
  assert.ok(!differ(same, same));
  // 丸いレンズの中心と、目の中心の 横のずれ（レンズの半径に対する割合）
  for (const kind of every('glasses').slice(1)) { const c = glassesOf(kind, FRAME).frame.find((sh) => sh.k === 'c'); if (c) assert.ok(Math.abs(c.x) / c.r < 0.13, `${GLASSES_NAMES[kind]}: ${(Math.abs(c.x) / c.r).toFixed(3)}`); }
  assert.ok(0.9 / 5.4 > 0.13 * 1.05, '反例: 半径 5.4 の輪を 0.9 寄せる');
});

test('めがね⑥ボストンは 下が 広い丸み（しずくに見えない）・ハーフリムの ふちの はしは レンズの線の上で 細く終わる・サングラスは 黒目が レンズから 見分けられる［F277］', () => {
  const rows = (d) => { const top = colorsOf([fillOf(d, FRAME)]); const out = []; for (let y = 0; y < P_SIZE; y++) { let c = 0; for (let x = 0; x < P_SIZE; x++) if (top[y * P_SIZE + x]) c++; if (c) out.push(c); } return out; };
  const low = (d) => { const r = rows(d); return r[Math.floor(r.length * 0.75)] / Math.max(...r); };
  assert.ok(low(glassesOf(4, FRAME).frame[0].d) > 0.83, low(glassesOf(4, FRAME).frame[0].d).toFixed(3));
  assert.ok(low('M-0.4 -5.9 C3.8 -5.9 6.5 -4.5 6.5 -1.6 C6.5 2.2 3.4 6.3 -0.4 6.3 C-4.2 6.3 -7.3 2.2 -7.3 -1.6 C-7.3 -4.5 -4.6 -5.9 -0.4 -5.9 Z') < 0.83 * 0.97, '反例: しずく');
  /** ハーフリムの ふちの、いちばん下の はしの 横の位置が、レンズの線の まん中から ずれた量と、はしの太さ */
  const ends = ([lens, brow]) => {
    const pts = pathPoints(brow.d, 60).flat();
    return [-1, 1].map((side) => { const mine = pts.filter(([x]) => x * side > 0); const y = Math.max(...mine.map((p) => p[1])); const foot = mine.filter((p) => p[1] > y - 0.15).map((p) => p[0]); const at = pathPoints(lens.d, 200).flat().filter(([x]) => x * side > 0).reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a)); return { off: Math.abs((Math.min(...foot) + Math.max(...foot)) / 2 - at[0]), wide: Math.max(...foot) - Math.min(...foot) + brow.w - lens.w }; });
  };
  for (const { off, wide } of ends(glassesOf(6, FRAME).frame)) assert.ok(off < 0.12 && Math.abs(wide) < 0.15, `ずれ ${off.toFixed(2)}・太さの差 ${wide.toFixed(2)}`);
  const lens = glassesOf(6, FRAME).frame[0];
  assert.ok(ends([lens, { k: 'p', d: 'M-7.1 -0.6 C-7.9 -5 -6.6 -6 -3.8 -6 H3.3 C6.4 -6 7.4 -5 6.6 -0.6 C6.3 -3.6 5.2 -4.4 3 -4.4 H-3.6 C-5.8 -4.4 -6.9 -3.6 -7.1 -0.6 Z', w: 0.4 }]).some((e) => e.off > 0.12), '反例: レンズの線と ずれた はし');
  const over = (skin, sh) => lumaOf(skin) + (lumaOf(sh.f) - lumaOf(skin)) * sh.o;
  const seen = (sh) => over(SKINS[0], sh) - over(INK, sh);
  for (const kind of SUNGLASSES) { const sh = glassesOf(kind, FRAME).frame[0]; assert.ok(sh.o < 1 && seen(sh) > 70, `${GLASSES_NAMES[kind]}: 黒目との差 ${seen(sh).toFixed(0)}`); }
  assert.ok(seen({ f: '#2A2420', o: 0.72 }) < 70 * 0.95, `反例: 濃い レンズ ${seen({ f: '#2A2420', o: 0.72 }).toFixed(0)}`);
});

test('めがね⑦サングラスは ガラスに見える: 上が濃い 2段・上のふちの内がわに 細い光・肌の茶色に寄らない（茶色の目玉に見えない）・左右を返しても 光の向きが そろう［F278］', () => {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  /** レンズの中の点の色（肌の上に、すける紙を 順に重ねる） */
  const seen = (shapes, x, y) => shapes.reduce((under, sh) => (sh.f && raster([{ ...sh, s: undefined }], undefined, P_RES, P_BOX)[Math.floor((y + 10) * P_RES) * P_SIZE + Math.floor((x + 10) * P_RES)] ? under.map((v, i) => v + (rgb(sh.f)[i] - v) * (sh.o ?? 1)) : under), rgb(SKINS[0]));
  const bright = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
  const flaws = (shapes) => {
    const [low, high] = [seen(shapes, -0.4, 2.5), seen(shapes, -0.4, -2.2)];
    const shine = Math.max(...[-4.6, -4.3, -4, -3.7, -3.4].map((y) => bright(seen(shapes, -0.4, y))));
    // 光の 左右のずれ（レンズの まん中 -0.35 から）
    const light = shapes.filter((sh) => sh.f === WHITE).flatMap((sh) => pathPoints(sh.d, 24).flat().map((p) => p[0]));
    return [bright(low) - bright(high) < 15 && '1色の面', shine - bright(high) < 15 && '光が無い', low[0] - low[2] > 14 && '茶色', light.length && Math.abs((Math.min(...light) + Math.max(...light)) / 2 + 0.35) > 0.2 && '光が 片よる'].filter(Boolean);
  };
  for (const kind of SUNGLASSES) assert.deepEqual(flaws(glassesOf(kind, FRAME).frame), [], GLASSES_NAMES[kind]);
  assert.deepEqual(flaws([{ k: 'c', x: -0.4, y: 0, r: 6.4, f: '#2A2420', o: 0.58 }]), ['1色の面', '光が無い', '茶色']);
  assert.deepEqual(flaws([...glassesOf(10, FRAME).frame.slice(0, 2), { ...fillOf('M-4.6 -4 L-2 -4 L-3 2 L-5 2 Z', WHITE), o: 0.4 }]), ['光が無い', '光が 片よる']);
});

test('めがね⑩まるい サングラスの 色の段の さかい目は、目の上を 横切らない（灰色の目玉に まぶたが かぶさったように 見えない）［F279］', () => {
  /** 目（点の目）の 高さの範囲を めがねの部品の座標に 直す。目の中心は レンズの中心より GLASS_DY 上 */
  const pupil = edges(colorsOf(eye(1).r));
  const [hi, lo] = [Math.min(...pupil.map((c) => c[1])), Math.max(...pupil.map((c) => c[2]))].map((y) => (y * EYE_S - GLASS_DY) / GLASS_S);
  /** レンズの まん中の列で、2段目の紙の 下のはし（目の上のはし = 0・下のはし = 1） */
  const cross = (d) => { const c = edges(colorsOf([fillOf(d, INK)])); return (Math.max(...c.filter(([x]) => Math.abs(x + 0.4) < 0.3).map((v) => v[2])) - hi) / (lo - hi); };
  const at = cross(glassesOf(10, FRAME).frame[1].d);
  assert.ok(at > 0.95, `目の下のはしまで ${at.toFixed(2)}`);
  const old = cross('M-6.75 -0.9 A6.4 6.4 0 0 1 5.95 -0.9 Q-0.4 -2.3 -6.75 -0.9 Z');
  assert.ok(old > 0 && old < 0.95 * 0.7, `反例: 目の上の方を 横切る段 ${old.toFixed(2)}`);
});
const LENS_EYE_MAX = 42; // まるい サングラスの 奥の 目と レンズの 明るさの差

test('めがね⑪まるい サングラスの 奥の目は、うっすら 見えるだけ（灰色の ひとみの 目玉に 見えない。肌の全部）・光は 目の上に かぶさる 弧でなく、上のふちの きわの 短い すじ［F278］', () => {
  /** 目の高さ（レンズの まん中）での、地の 明るさ ground に、すける紙を 順に 重ねた 明るさ */
  const through = (shapes, ground, y = 0) => shapes.reduce((under, sh) => (sh.f && raster([{ ...sh, s: undefined }], undefined, P_RES, P_BOX)[Math.floor((y + 10) * P_RES) * P_SIZE + Math.floor((-0.4 + 10) * P_RES)] ? under + (lumaOf(sh.f) - under) * (sh.o ?? 1) : under), ground);
  const flaws = (shapes) => {
    const eyeGap = (skin) => through(shapes, lumaOf(skin)) - through(shapes, lumaOf(INK));
    const light = shapes.filter((sh) => sh.f === WHITE).flatMap((sh) => pathPoints(sh.d, 24).flat().map((p) => p[1]));
    return [
      Math.max(...SKINS.map(eyeGap)) > LENS_EYE_MAX && '目が くっきり',
      eyeGap(SKINS[0]) < 12 && '目が 見えない',
      SKINS.some((skin) => through(shapes, lumaOf(skin)) > through(shapes, lumaOf(skin), 3.5) + 5) && '上の段が 下より 明るい',
      Math.max(...light) > -3.8 && '光が 目に かぶさる',
    ].filter(Boolean);
  };
  const now = glassesOf(10, FRAME).frame;
  assert.deepEqual(flaws(now), []);
  const old = [{ ...now[0], o: 0.54 }, { ...now[1], f: '#1E3440', o: 0.33 }, { ...fillOf('M-4.6 -2.9 C-3 -5.4 2.2 -5.4 3.8 -2.9 C1.8 -4.5 -2.6 -4.5 -4.6 -2.9 Z', WHITE), o: 0.4 }];
  assert.deepEqual(flaws(old), ['目が くっきり', '光が 目に かぶさる'], '反例: 直す前');
  assert.deepEqual(flaws([{ ...now[0], o: 0.8 }, { ...now[1], f: '#1E3440', o: 0.8 }, now[2]]), ['目が 見えない'], '反例: 黒い板');
});

/** 選ぶ画面の タイル（写す範囲 27 27.6 46 46・96px）で、めがねの紙（すき通る レンズを のぞく）が ちがう 画素の数 */
const TILE_PX = 96;
const TILE_VIEW = { x: 27, y: 27.6, span: 46 };

const tileSpecs = (groups) => {
  const out = new Uint8Array(TILE_PX ** 2);
  for (const g of groups) if (['glassesR', 'glassesL', 'lensR', 'lensL', 'bridge'].includes(g.key)) raster(g.shapes.filter((sh) => !sh.o || sh.o === 1), g.t, TILE_PX / TILE_VIEW.span, TILE_VIEW).forEach((v, q) => { if (v) out[q] = 1; });
  return out;
};
const tileWorn = (glasses) => faceArt({ ...BASE, front: 0, back: 0, glasses }).groups;
const tileDiffer = (a, b) => { const [p, q] = [tileSpecs(a), tileSpecs(b)]; return p.reduce((n, v, i) => n + (v !== q[i] ? 1 : 0), 0); };

/** 左右の ふちの紙を 替えた めがね */
const tileReframe = (groups, frame) => groups.map((g) => (g.key === 'glassesR' || g.key === 'glassesL' ? { ...g, shapes: [frame] } : g));

/** まる と 小さいまる は 792（直す前 264）・しかく と ウェリントン は 272（直す前 164） */
const [TILE_SMALL, TILE_TAPER] = [600, 220];

test('めがね⑫小さいまるは、タイル（96px）でも まる と 別の 物に 見える 小ささ・細さ［F280］', () => {
  const [round, small] = [GLASSES_NAMES.indexOf('まる'), GLASSES_NAMES.indexOf('小さいまる')];
  const v = tileDiffer(tileWorn(round), tileWorn(small));
  assert.ok(v >= TILE_SMALL, `${v}`);
  const old = tileDiffer(tileWorn(round), tileReframe(tileWorn(round), { k: 'c', x: -0.7, y: 0, r: 6.15, s: OLD_INK, w: 1.2 }));
  assert.ok(old < TILE_SMALL / 2, `反例: 半径 6.15 の 輪（直す前） ${old}`);
});

test('めがね⑬ウェリントンは、タイル（96px）でも しかく と 見分けられる 下すぼまり（下の辺が 上の辺の 0.6 〜 0.8 倍）［F280］', () => {
  const [square, taper] = [GLASSES_NAMES.indexOf('しかく'), GLASSES_NAMES.indexOf('ウェリントン')];
  const v = tileDiffer(tileWorn(square), tileWorn(taper));
  assert.ok(v >= TILE_TAPER, `${v}`);
  /** レンズの 下から 2 割の高さの はば ÷ 上から 2 割の高さの はば */
  const lean = (d) => { const pts = pathPoints(d, 60).flat(); const ys = pts.map((p) => p[1]); const [a, b] = [Math.min(...ys), Math.max(...ys)]; const at = (y) => { const xs = pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]; return (p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1] ? [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])] : []; }); return Math.max(...xs) - Math.min(...xs); }; return at(b - (b - a) * 0.2) / at(a + (b - a) * 0.2); };
  const now = lean(glassesOf(taper, OLD_INK).frame[0].d);
  assert.ok(now >= 0.6 && now <= 0.83, now.toFixed(3));
  const old = 'M-5.4 -5 H4.8 Q7.3 -5 7.1 -2.8 L6.6 2.5 Q6.3 5.5 3.5 5.5 H-4.1 Q-6.9 5.5 -7.2 2.5 L-7.7 -2.8 Q-7.9 -5 -5.4 -5 Z';
  assert.ok(lean(old) > 0.83 * 1.05, `反例: 直す前の 形 ${lean(old).toFixed(3)}`);
  const before = tileDiffer(tileWorn(square), tileReframe(tileWorn(taper), { k: 'p', d: old, s: OLD_INK, w: 1.6 }));
  assert.ok(before < TILE_TAPER * 0.9, `反例: 直す前の 形 ${before}`);
});
