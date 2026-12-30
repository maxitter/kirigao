// 役割: 「形の決まり」の契約テスト。えりまわりの すき間・はみ出し・影。服 1 種 × 標準の台（輪郭の全部）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-collar.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { bodyDrop, HEAD_T, headPath, SHAPE_NAMES, shoulders } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { shadowLayers, shadowShape } from '../../src/core/paper.ts';
import { wear, WEAR_NAMES } from '../../src/core/wear.ts';
import { every, flipX, RES } from './lib/face-paint.mjs';
import { RIBBED, ROUND_NECKS } from './lib/face-tags.mjs';

/** ⑰ で数える、はみ出した 中の服の面積（枠の座標の平方）。これ以上で きず */
const UNDER_OUT_MIN = 0.15;

/** 上着・肩の紙（中に着る物を はさむ紙） */
const OUTER_KEYS = ['torso', 'wearOn', 'wear'];

/**
 * 中に着る物（wearUnder。シャツ・えり・ネクタイ）で 見えている画素のうち、上着の外へ はみ出した数。
 *   よい所: 首の紙の上（首に沿って立つ えり）・同じ行で 左右を 上着か肩の紙に はさまれた所（前の開きの中）
 *   きず: それ以外（上着のえりの上・外に、中のシャツが見える）
 */
const underOut = (art) => {
  const p = paint(art, RES);
  const at = (key) => p.keys.indexOf(key);
  const [under, neckAt] = [at('wearUnder'), at('neck')];
  if (under < 0) return 0;
  const outers = OUTER_KEYS.map(at).filter((i) => i >= 0);
  const outer = (q) => outers.some((i) => p.masks[i][q]);
  let n = 0;
  for (let y = 0; y < p.size; y++) {
    let [lo, hi] = [p.size, -1];
    for (let x = 0; x < p.size; x++) if (outer(y * p.size + x)) [lo, hi] = [Math.min(lo, x), x];
    for (let x = 0; x < p.size; x++) {
      const q = y * p.size + x;
      if (p.top[q] !== under) continue;
      if (neckAt >= 0 && p.masks[neckAt][q]) continue;
      if (x > lo && x < hi) continue;
      n++;
    }
  }
  return n;
};

test('⑰中に着る物（シャツ・えり・ネクタイ）は、上着の外へ はみ出して見えない（服の全部 × 輪郭の全部。首の上か、上着・肩の紙に はさまれた所だけに見える）［F312］', () => {
  const bad = [];
  for (const kind of every('wear')) {
    for (const shape of every('shape')) {
      const n = underOut(faceArt({ ...BASE, front: 0, back: 0, wear: kind, shape }));
      if (n >= UNDER_OUT_MIN * RES * RES) bad.push(`${WEAR_NAMES[kind]} × ${SHAPE_NAMES[shape]}: 中に着る物が、上着の外に ${n} 画素 見える`);
    }
  }
  assert.deepEqual(bad, []);
});

test('検査が効いている ⑰: 上着のえりを 低い所から始めると、シャツのえりの 外の角が 上着の上に出る。首の横まで上げると 出ない［F312］', () => {
  // 反例は、ここで作った 変わらない形で組む（本物の えりの形を 小道具にしない）
  const wing = (flipX) => ({ k: 'p', d: flipX ? 'M40 75.4 L36 79.2 L43.2 87.6 L49.5 86 Z' : 'M60 75.4 L64 79.2 L56.8 87.6 L50.5 86 Z', f: '#eeeeee' });
  const lapel = (top, flipX) => {
    const pts = [top, [66.6, 79.8], [60.8, 90.4], [63, 92], [52.4, 101], [50, 101]].map(([x, y]) => (flipX ? [100 - x, y] : [x, y]));
    return { k: 'p', d: `M${pts.map(([x, y]) => `${x} ${y}`).join(' L')} Z`, f: '#555555' };
  };
  const dress = (top) => {
    const art = faceArt({ ...BASE, front: 0, back: 0, wear: 9, shape: 0 });
    return {
      ...art,
      groups: art.groups.map((g) => (g.key === 'wearUnder' ? { ...g, shapes: [wing(false), wing(true)] } : g.key === 'wear' ? { ...g, shapes: [lapel(top, false), lapel(top, true)] } : g)),
    };
  };
  assert.ok(underOut(dress([60.4, 77.8])) >= UNDER_OUT_MIN * RES * RES, '直す前の えり（77.8 から始まる）で、はみ出しが出ない');
  assert.equal(underOut(dress([60, 75.1])), 0);
});

/** 髪・帽子の無い、服だけの顔 */
const dressed = (kind, shape = 0, more = {}) => faceArt({ ...BASE, front: 0, back: 0, wear: kind, shape, ...more });

/** これ以上の面積（枠の座標の平方）で きず */
const NECK_HOLE_MIN = 0.3;

/**
 * 首まわりの きず: [あごの下から続いていない 肌の面積（えりの下に あいた穴）, 首と 服の間に のぞく 背景の面積（首から 浮いた えり）]
 *   背景: 同じ行で、首の紙と 服の紙に はさまれた、はば 3 より せまい すき間
 */
const neckFaults = (art) => {
  const p = paint(art, RES);
  const at = (key) => p.keys.indexOf(key);
  const [neck, head] = [at('neck'), at('head')];
  const isWear = (i) => i >= 0 && /^(torso|wear)/.test(p.keys[i]);
  // 顔の紙から つながっている肌を たどる
  const reached = new Uint8Array(p.top.length);
  const queue = [];
  p.top.forEach((v, q) => { if (v === head) { reached[q] = 1; queue.push(q); } });
  while (queue.length) {
    const q = queue.pop();
    for (const r of [q - 1, q + 1, q - p.size, q + p.size]) if (p.top[r] === neck && !reached[r]) { reached[r] = 1; queue.push(r); }
  }
  let [hole, gap] = [0, 0];
  p.top.forEach((v, q) => { if (v === neck && !reached[q]) hole++; });
  for (let y = 0; y < p.size; y++) {
    for (let x = 1; x < p.size; x++) {
      if (p.top[y * p.size + x] !== -1 || p.top[y * p.size + x - 1] === -1) continue;
      let end = x;
      while (end < p.size && p.top[y * p.size + end] === -1) end++;
      if (end === p.size) break;
      const [a, b] = [p.top[y * p.size + x - 1], p.top[y * p.size + end]];
      if (end - x < 3 * RES && ((a === neck && isWear(b)) || (b === neck && isWear(a)))) gap += end - x;
      x = end;
    }
  }
  return [hole / RES ** 2, gap / RES ** 2];
};

test('服②えりの下に 肌の穴が あかない・えりと首の間に 背景が のぞかない（服の全部 × 輪郭の全部）［F321］', () => {
  const bad = [];
  for (const kind of every('wear')) {
    for (const shape of every('shape')) {
      const [hole, gap] = neckFaults(dressed(kind, shape));
      if (hole >= NECK_HOLE_MIN) bad.push(`${WEAR_NAMES[kind]} × ${SHAPE_NAMES[shape]}: えりの下に 肌の穴 ${hole}`);
      if (gap >= NECK_HOLE_MIN) bad.push(`${WEAR_NAMES[kind]} × ${SHAPE_NAMES[shape]}: 首と えりの間に 背景 ${gap}`);
    }
  }
  assert.deepEqual(bad, []);
});

/** わざと壊した絵: 服の層を、ここで作った形に差し替える */
const redress = (neckline, layers) => {
  const art = dressed(0);
  const kept = art.groups.filter((g) => !g.key.startsWith('wear'));
  const at = kept.findIndex((g) => g.key === 'torso');
  const layer = (key, shapes) => ({ key, shapes, each: true, ...(key === 'wearOn' ? { clip: 'torso' } : {}) });
  const torso = { ...kept[at], shapes: [{ k: 'p', d: neckline, f: '#4c6c92' }] };
  return { ...art, torso: neckline, groups: [...kept.slice(0, at), torso, ...(layers.on ? [layer('wearOn', layers.on)] : []), ...(layers.front ? [layer('wear', layers.front)] : []), ...kept.slice(at + 1)] };
};
const SIDE = (x) => 100 - x;
const mirrored = (pts, f) => [pts, pts.map(([x, y]) => [SIDE(x), y])].map((list) => ({ k: 'p', d: `M${list.map(([x, y]) => `${x} ${y}`).join(' L')} Z`, f }));

test('検査が効いている 服②: 直す前の シャツ（えりが 86.8 で合わさり、首の切りこみは 89.6 まで）は 肌の穴・直す前の ブラウス（首から 0.8 はなれた えり）は 背景として 出る［F321］', () => {
  const vNeck = 'M50 89.6 L60.8 79.2 L101 102 V130 H-1 V102 L39.2 79.2 Z';
  const shirt = redress(vNeck, { front: mirrored([[60, 75.4], [64.8, 79.4], [58.2, 90], [50, 87], [50, 86]], '#6b86a5') });
  assert.ok(neckFaults(shirt)[0] >= NECK_HOLE_MIN);
  const round = 'M50 85.4 C55.6 85.4 59.8 82.8 60.8 79.2 L101 102 V130 H-1 V102 L39.2 79.2 C40.2 82.8 44.4 85.4 50 85.4 Z';
  const blouse = redress(round, { front: mirrored([[60.8, 77.2], [65.6, 79], [66, 84], [60, 90], [50.4, 87.8], [50.4, 85.4], [57, 84], [60.8, 79.2]], '#ece5d7') });
  assert.ok(neckFaults(blouse)[1] >= NECK_HOLE_MIN);
  assert.deepEqual(neckFaults(redress(vNeck, {})), [0, neckFaults(redress(vNeck, {}))[1]]);
});

/** ふちの はしが、肩の線の上へ 飛び出してよい面積（枠の座標の平方。画素の丸めの分） */
const RIB_OUT_MAX = 0.4;

/** 肩の紙の 外の線より 上・外へ出た、服の紙（首の紙にのる所は 数えない）の面積 */
const ribOut = (art) => {
  const p = paint(art, RES);
  const [torso, neck] = [p.keys.indexOf('torso'), p.keys.indexOf('neck')];
  let n = 0;
  p.top.forEach((v, q) => { if (v >= 0 && p.keys[v].startsWith('wear') && !p.masks[torso][q] && !p.masks[neck][q] && Math.abs((q % p.size) / RES - 50) > 11) n++; });
  return n / RES ** 2;
};

test('服③えりのふち（リブ）の両はしが、肩の線の上へ 飛び出さない（首の後ろへ 回りこんで見える。リブのある服 × 輪郭の全部）［F323］', () => {
  const bad = [];
  for (const kind of RIBBED) for (const shape of every('shape')) {
    const out = ribOut(dressed(kind, shape));
    if (out > RIB_OUT_MAX) bad.push(`${WEAR_NAMES[kind]} × ${SHAPE_NAMES[shape]}: 肩の線より上に ${out}`);
  }
  assert.deepEqual(bad, []);
});

test('検査が効いている 服③: 切りこみの線に 太い線を のせただけの ふち（はしが 丸い棒の先になる）は 出る［F323］', () => {
  const round = 'M50 85.4 C55.6 85.4 59.8 82.8 60.8 79.2 L101 102 V130 H-1 V102 L39.2 79.2 C40.2 82.8 44.4 85.4 50 85.4 Z';
  const ring = { k: 'p', d: 'M39.2 79.2 C40.2 82.8 44.4 85.4 50 85.4 C55.6 85.4 59.8 82.8 60.8 79.2', s: '#3f5673', w: 3.2 };
  assert.ok(ribOut(redress(round, { front: [ring] })) > RIB_OUT_MAX);
  assert.ok(ribOut(redress(round, { on: [ring] })) <= RIB_OUT_MAX);
});

/** 首のはし（60）と 切りこみの間の 細い すき間に、背景か 首のうしろの紙が のぞく面積 */
const wedgeGap = (art, drop) => {
  const p = paint(art, RES * 2, { x: 30, y: 70, span: 40 });
  let n = 0;
  for (let y = Math.ceil((79.5 + drop - 70) * RES * 2); y < (82 + drop - 70) * RES * 2; y++) for (const [a, b] of [[60.05, 60.7], [39.3, 39.95]]) {
    for (let x = Math.ceil((a - 30) * RES * 2); x < (b - 30) * RES * 2; x++) {
      // 首の紙のうしろの層（影が落ちる）・背景が のぞいている所
      const key = p.keys[p.top[y * p.size + x]];
      if (!key || key === 'wearBehind') n++;
    }
  }
  return n / (RES * 2) ** 2;
};

test('服⑥リブの はしと 首の横の間に、くさび形の すき間が あかない（首の うしろの紙・背景が のぞかない。丸首・V の服 × 輪郭の全部）［F322］', () => {
  const bad = [];
  for (const kind of ROUND_NECKS) for (const shape of every('shape')) {
    const n = wedgeGap(dressed(kind, shape), bodyDrop(shape));
    if (n > 0) bad.push(`${WEAR_NAMES[kind]} × ${SHAPE_NAMES[shape]}: ${n}`);
  }
  assert.deepEqual(bad, []);
});

test('検査が効いている 服⑥: すき間を 首の うしろの紙だけで うめた 丸首は 出る［F322］', () => {
  const round = 'M50 85.4 C55.6 85.4 59.8 82.8 60.8 79.2 L101 102 V130 H-1 V102 L39.2 79.2 C40.2 82.8 44.4 85.4 50 85.4 Z';
  assert.ok(wedgeGap(redress(round, {}), 0) > 0.3);
});

/** 首の肌（あごより下で、服の紙に おおわれていない所）に、えりの紙（under・front）の影が 落ちている面積 [左, 右]。肩の紙の影は 数えない（服の図形ではない） */
const NECK_VIEW = { x: 38, y: 66, span: 24 };
const NECK_RES = 16;

const collarShade = (w, shape) => {
  const size = NECK_VIEW.span * NECK_RES;
  const cover = raster([...w.under, { k: 'p', d: shoulders(w.neckline, w.drop), f: w.body }, ...w.front], undefined, NECK_RES, NECK_VIEW);
  const chin = raster([{ k: 'p', d: headPath(shape), f: '#fff' }], HEAD_T, NECK_RES, NECK_VIEW);
  const shade = new Uint8Array(size * size);
  for (const [list, lift] of [[w.under, 0], [w.front, 1]]) for (const sh of list) for (const l of shadowLayers(sh.lift ?? lift, true)) {
    raster([shadowShape(sh, l)], `translate(${l.dx} ${l.dy})`, NECK_RES, NECK_VIEW).forEach((v, p) => { if (v) shade[p] = 1; });
  }
  const area = [0, 0];
  shade.forEach((v, p) => {
    const x = NECK_VIEW.x + ((p % size) + 0.5) / NECK_RES;
    if (v && !cover[p] && !chin[p] && x > 40 && x < 60) area[x < 50 ? 0 : 1] += 1 / NECK_RES ** 2;
  });
  return area;
};

/** 首の肌に落ちる えりの影の 左右の差の 上限（面積）。直す前の えりは 0.5 〜 1.6 */
const SHADE_GAP = 0.25;

test('服㉗えりの紙の影は、首の肌に 左だけ 落ちない（左の えりの 上のはしに かぎ形の点が できない。首の側の影は、左右 同じ形の 内側の紙だけ。服の全部 × 輪郭の全部）［F337］', () => {
  const bad = [];
  for (const kind of every('wear')) for (const shape of every('shape')) {
    const [left, right] = collarShade(wear(kind, '#3b5b8c', shape), shape);
    if (Math.abs(left - right) > SHADE_GAP) bad.push(`${WEAR_NAMES[kind]} × ${SHAPE_NAMES[shape]}: 左 ${left.toFixed(2)}・右 ${right.toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
});

test('検査が効いている 服㉗: 左右の えりの紙が どちらも そのまま 影を落とす えり（直す前の作り）は 出る［F337］', () => {
  const w = wear(20, '#3b5b8c', 0);
  const flap = 'M60 76 C64.4 77.6 66 82.2 63 85.8 C60.2 89 54.6 89.2 50.3 86.6 L50.3 85 C54.8 85 58.4 81.4 60 76 Z';
  const [left, right] = collarShade({ ...w, front: [flap, flipX(flap)].map((d) => ({ k: 'p', d, f: '#eae2d5', s: '#eae2d5', w: 0.6, lift: 1.2 })) }, 0);
  assert.ok(left - right > SHADE_GAP * 1.2, `左 ${left}・右 ${right}`);
});
