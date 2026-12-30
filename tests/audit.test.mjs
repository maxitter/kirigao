// 役割: 似顔絵の「組み合わせの点検」（audit.ts・auditPaint.ts）の契約テスト。塗り分けが合っていること・わざと壊した絵で決まりの違反が出ること・点検する組み合わせがそろっていることを確かめ、その全部を流す。
// 使い方: node --test tests/audit.test.mjs
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { test } from 'node:test';
import { LIP_BEARDS } from '../src/core/details.ts';
import { compare, tally } from './tally.mjs';
import { Worker } from 'node:worker_threads';

/** 全部の組み合わせで、違反 0 件を守らせる決まり。新しい決まりを足したら、絵を直し終えてからここに入れる */
const ENFORCED = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10', 'V11', 'V12'];

/** 組み合わせの点検の一部（audit-sweep.mjs）を、別のスレッドで流す */
const sweep = (at, hands) =>
  new Promise((ok, fail) => {
    const w = new Worker(new URL('./audit-sweep.mjs', import.meta.url), { workerData: { at, hands, enforced: ENFORCED, inners: INNERS } });
    w.once('message', ok);
    w.once('error', fail);
    w.once('exit', (code) => code && fail(new Error(`点検のスレッドが終了コード ${code} で止まった`)));
  });

const { check, combos, diceFaces, paint, RULES, SETS } = await import('../src/audit/audit.ts');
const { faceArt, layout, FEATURE_GAP, GLASS_GAP, GLASS_S, GLASS_DY, LIP_UNDER_NOSE, EYE_TOP, NOSE_TOP, NOSE_CLEAR, EYE_S } = await import('../src/core/draw.ts');
const { BASE, countOf, faceId } = await import('../src/core/code.ts');
const { FACE_MARGIN } = await import('../src/core/fit.ts');
const { mouth: mouthOf, nose: noseOf, eye: eyeOf, TONGUE } = await import('../src/core/features.ts');
const { raster } = await import('../src/audit/auditPaint.ts');
const { WHITE } = await import('../src/core/palette.ts');
const { beard, glasses: glassesOf, mole: moleOf, MOLE_R, MOLE_GAP } = await import('../src/core/details.ts');
const { headPath, HEAD_SX, HEAD_SY, HEAD_T } = await import('../src/core/base.ts');
const { pathPoints } = await import('../src/core/geom.ts');
const { hatSide } = await import('../src/core/hatSide.ts');

const every = (part) => Array.from({ length: countOf(part) }, (_, i) => i);
const RED = '#ff0000';
const box = (x, y, w, h) => ({ k: 'p', d: `M${x} ${y} H${x + w} V${y + h} H${x} Z`, f: RED });
const HEAD = 'M20 20 H80 V80 H20 Z';
/** 図形だけの小さな絵。頭と肩の切り抜きは、分かりやすい四角にする */
const art = (...groups) => ({ bg: '#fff', head: HEAD, headT: 'translate(10 0)', torso: 'M0 60 H100 V100 H0 Z', hatY: 30, groups });
const count = (mask) => mask.reduce((sum, v) => sum + v, 0);
const near = (got, want, rate, what) => assert.ok(Math.abs(got - want) <= want * rate, `${what}: ${got}（正しくは ${want}）`);
/** 1単位の面積での大きさ（res = 2 なので、1単位の四角 = 4画素） */
const areaOf = (...groups) => count(paint(art(...groups)).masks[0]) / 4;

test('塗り: 円・楕円・曲線・線の面積が合う', () => {
  near(areaOf({ key: 'head', shapes: [{ k: 'c', x: 50, y: 50, r: 20, f: RED }] }), Math.PI * 400, 0.03, '円');
  near(areaOf({ key: 'head', shapes: [{ k: 'e', x: 50, y: 50, rx: 30, ry: 12, rot: 35, f: RED }] }), Math.PI * 360, 0.03, '回した楕円');
  // 2次曲線の下の面積は、囲む四角の 2/3 の半分（底辺 60・制御点の高さ 60 → 60 × 60 / 3）
  near(areaOf({ key: 'head', shapes: [{ k: 'p', d: 'M20 80 Q50 20 80 80 Z', f: RED }] }), 1200, 0.03, '2次曲線');
  // 円弧: 半径 20 の半円・大きい方の弧（3/4 の円 ＋ 三角）・半径が足りない弧（半径 20 に広がる）
  near(areaOf({ key: 'head', shapes: [{ k: 'p', d: 'M30 50 A20 20 0 0 1 70 50 Z', f: RED }] }), Math.PI * 200, 0.03, '半円');
  near(areaOf({ key: 'head', shapes: [{ k: 'p', d: 'M50 30 A20 20 0 1 0 70 50 Z', f: RED }] }), Math.PI * 300 + 200, 0.03, '大きい弧');
  near(areaOf({ key: 'head', shapes: [{ k: 'p', d: 'M30 50 A5 5 0 0 0 70 50 Z', f: RED }] }), Math.PI * 200, 0.03, '半径が足りない弧');
  // 相対の l（しわの線が使う）
  near(areaOf({ key: 'head', shapes: [{ k: 'p', d: 'M20 20 l40 0 l0 30 l-40 0 Z', f: RED }] }), 1200, 0.001, '相対の直線');
  // 長さ 40・太さ 6 の線（両端は丸）
  near(areaOf({ key: 'head', shapes: [{ k: 'p', d: 'M30 50 L70 50', s: RED, w: 6 }] }), 240 + Math.PI * 9, 0.03, '線');
});

test('塗り: 重なったパスは nonzero。rule が evenodd なら穴があく', () => {
  const d = 'M20 20 H80 V80 H20 Z M40 40 H60 V60 H40 Z';
  assert.equal(areaOf({ key: 'head', shapes: [{ k: 'p', d, f: RED }] }), 3600);
  assert.equal(areaOf({ key: 'head', shapes: [{ k: 'p', d, f: RED, rule: 'evenodd' }] }), 3200);
});

test('重なり: 上の層が下の層を隠す。半透明の印は隠さない', () => {
  const p = paint(art({ key: 'head', shapes: [box(20, 20, 40, 40)] }, { key: 'hat', shapes: [box(40, 40, 40, 40), { ...box(20, 20, 10, 10), o: 0.5 }] }));
  const at = (x, y) => p.top[y * 2 * p.size + x * 2];
  assert.deepEqual([at(30, 30), at(50, 50), at(70, 70), at(5, 5), at(22, 22)], [0, 1, 1, -1, 0]);
  assert.equal(count(p.marks[1]), 400);
  assert.equal(count(p.masks[1]), 6400);
});

test('切り抜き: clip（face・torso・hair）と mask で切れる', () => {
  const shapes = [box(0, 0, 100, 100)];
  assert.equal(areaOf({ key: 'beard', clip: 'face', shapes }), 3600);
  assert.equal(areaOf({ key: 'wearOn', clip: 'torso', shapes }), 4000);
  assert.equal(areaOf({ key: 'hairFront', clip: 'hair', shapes }), 7000);
  assert.equal(areaOf({ key: 'hairFrontFlow', mask: box(10, 10, 20, 30), shapes }), 600);
  // mask は、その層と同じ transform で置く
  assert.equal(areaOf({ key: 'hairFrontFlow', t: 'scale(0.5)', mask: box(10, 10, 20, 30), shapes }), 150);
});

test('transform: translate・scale・rotate を、SVG と同じ順で掛ける', () => {
  const p = paint(art({ key: 'head', t: 'translate(50 50) rotate(90) scale(2 1)', shapes: [box(0, 0, 10, 5)] }));
  // (0..10, 0..5) → scale (0..20, 0..5) → rotate 90°（x 右 → y 下） (-5..0, 0..20) → translate (45..50, 50..70)
  assert.equal(count(p.masks[0]), 400);
  for (const [x, y, v] of [[46, 51, 1], [49, 69, 1], [44, 60, 0], [51, 60, 0], [47, 71, 0], [47, 49, 0]]) assert.equal(p.masks[0][y * 2 * p.size + x * 2], v, `(${x}, ${y})`);
  // 線の太さは、変換の前の座標で決まる（SVG と同じ）。横に4倍した横線（太さ 2）: 縦の太さは 2 のまま・両はしの丸は横 4 × 縦 1 のだ円
  near(areaOf({ key: 'head', t: 'scale(4 1)', shapes: [{ k: 'p', d: 'M5 50 H20', s: RED, w: 2 }] }), 60 * 2 + Math.PI * 4 * 1, 0.03, '横に拡大した 横線');
  // 縦線は、横に4倍太くなる（太さ 8）: 20 × 8 と、両はしのだ円
  near(areaOf({ key: 'head', t: 'scale(4 1)', shapes: [{ k: 'p', d: 'M10 40 V60', s: RED, w: 2 }] }), 20 * 8 + Math.PI * 4 * 1, 0.03, '横に拡大した 縦線');
  // 回してから縦横の倍率を変えても同じ（頭の座標の中で傾けた眉・目）: 45° の線（長さ 20√2・太さ 6）を、横 0.5・縦 2 に（面積は、変換の前の面積 × 0.5 × 2）
  near(areaOf({ key: 'head', t: 'translate(50 30) scale(0.5 2) rotate(45)', shapes: [{ k: 'p', d: 'M0 0 H28.284', s: RED, w: 6 }] }), (28.284 * 6 + Math.PI * 9) * 0.5 * 2, 0.03, '回してから 縦横の倍率を変えた線');
});

test('読めない物は例外にする（黙って飛ばさない）', () => {
  const draw = (d, t) => () => paint(art({ key: 'head', t, shapes: [{ k: 'p', d, f: RED }] }));
  assert.throws(draw('M10 10 S5 5 20 20 Z'), /読めないパスの命令: S/);
  assert.throws(draw('M10 10 h5 v5 Z'), /読めないパスの命令: h/);
  assert.throws(draw('M10 10 L5'), /数が足りない/);
  assert.throws(draw(HEAD, 'skewX(10)'), /読めない transform/);
});

/** 髪の短い、普通の顔に手を加える。edit(groups) → 新しい groups */
const broken = (face, edit) => {
  const a = faceArt({ ...BASE, ...face });
  return check({ ...a, groups: edit(a.groups) });
};
const rules = (list) => list.map((v) => v.rule);
/** 層 key の図形を差し替える。無ければ、層 before のすぐ下に足す */
const withLayer = (groups, group, before) => {
  const rest = groups.filter((g) => g.key !== group.key);
  const i = rest.findIndex((g) => g.key === before);
  return [...rest.slice(0, i), group, ...rest.slice(i)];
};

test('検査が効いている V1: 宙に浮いた丸を足すと出る', () => {
  assert.ok(!rules(broken({}, (g) => g)).includes('V1'));
  const list = broken({}, (g) => [...g, { key: 'hat', shapes: [{ k: 'c', x: 8, y: 8, r: 4, f: RED }] }]).filter((v) => v.rule === 'V1');
  assert.equal(list.length, 1);
  assert.match(list[0].detail, /hat/);
  assert.ok(Math.hypot(list[0].where[0] - 8, list[0].where[1] - 8) < 1);
});

test('検査が効いている V1: 斜めのすき間（はば 0.636・0.283）をはさんだ2枚は、つながっていない', () => {
  // 45 度の辺が向かい合う三角2枚。画素の角だけでふれる所を「つながっている」と数えると、見のがす
  const pair = (x) => art({ key: 'head', shapes: [{ k: 'p', d: 'M35 35 H55.05 L35 55.05 Z', f: RED }] }, { key: 'hat', shapes: [{ k: 'p', d: `M55 55 H${x} L55 ${x} Z`, f: RED }] });
  const floats = (x, res) => rules(check(pair(x), paint(pair(x), res))).includes('V1');
  for (const res of [2, 4, 8]) assert.ok(floats(35.95, res), `はば 0.636・1単位 ${res} 画素`);
  for (const res of [4, 8]) assert.ok(floats(35.45, res), `はば 0.283・1単位 ${res} 画素`);
  for (const res of [2, 4, 8]) assert.ok(!floats(34.5, res), `重なっている2枚・1単位 ${res} 画素`);
});

test('検査が効いている V2: 耳を半端に隠すと出る。全部見える・全部隠れるなら出ない', () => {
  // hairOver（枠の座標で置く）。右の耳を、上から h だけ隠す
  const cover = (h) => rules(broken({}, (g) => withLayer(g, { key: 'hairOver', shapes: [box(68, 44, 14, h)] }, 'head')));
  assert.ok(!rules(broken({}, (g) => g)).includes('V2'));
  assert.ok(cover(12).includes('V2'));
  assert.ok(!cover(30).includes('V2'));
});

test('検査が効いている V3: 髪の面に小さな穴をあけると出る。肌が囲みに入るすき間・大きな余白は出ない', () => {
  // 枠の右上（何も無い所）に、髪の紙で「小さな穴のあいた四角」を置く。頭とは、細い髪の紙でつなぐ（宙に浮かせない）
  const holed = (hole, key = 'hairBehind') =>
    rules(broken({}, (g) => withLayer(g, { key, shapes: [{ k: 'p', d: `M84 4 H98 V18 H84 Z ${hole}`, f: RED, rule: 'evenodd' }, box(70, 10, 16, 2), box(70, 10, 2, 20)] }, 'neck')));
  assert.ok(!rules(broken({}, (g) => g)).includes('V3'));
  assert.ok(holed('M90 10 H92 V12 H90 Z').includes('V3'));
  // 大きな穴は、わざと空けた余白
  assert.ok(!holed('M86 6 H96 V16 H86 Z').includes('V3'));
  // 面積は、細かい格子で測る。粗い格子（1単位 2 画素）が大きめに数える穴（2.4 × 1.9 = 18.2 画素分を、20 画素と数える）も出る
  assert.ok(holed('M89.9 9.9 H92.3 V11.8 H89.9 Z').includes('V3'));
  // 粗い格子が小さめに数える穴（2.4 × 2.4 = 23 画素分を、16 画素と数える）は、大きな余白なので出ない
  assert.ok(!holed('M90.3 10.3 H92.7 V12.7 H90.3 Z').includes('V3'));
  // 服の紙が囲んでいる穴は、自然なすき間
  assert.ok(!holed('M90 10 H92 V12 H90 Z', 'wearBehind').includes('V3'));
  // しっぽの紙そのものに開いた穴は出る。しっぽとほかの髪の間（囲みが、しっぽと髪の両方）は、自然な余白
  assert.ok(holed('M90 10 H92 V12 H90 Z', 'hairTail').includes('V3'));
  const half = (key, d) => ({ key, shapes: [{ k: 'p', d, f: RED, rule: 'evenodd' }, ...(key === 'hairBehind' ? [box(70, 10, 16, 2), box(70, 10, 2, 20)] : [])] });
  const between = broken({}, (g) =>
    withLayer(withLayer(g, half('hairBehind', 'M84 4 H91 V18 H84 Z M90 10 H91 V12 H90 Z'), 'neck'), half('hairTail', 'M91 4 H98 V18 H91 Z M91 10 H92 V12 H91 Z'), 'neck'),
  );
  assert.ok(!rules(between).includes('V3'));
});

test('検査が効いている V4: ひげと服に挟まれた首の細い残り・耳の切れはしで出る', () => {
  // 首を、まん中の 1 × 1 だけ残して、ひげの紙でおおう（残りは、ひげに囲まれる）
  const a = faceArt({ ...BASE });
  const cut = (shapes) => rules(broken({}, (g) => withLayer(g, { key: 'beardOut', shapes }, 'mouth')));
  assert.ok(!rules(broken({}, (g) => g)).includes('V4'));
  const neck = paint(a);
  const id = neck.keys.indexOf('neck');
  const seen = [];
  for (let p = 0; p < neck.top.length; p++) if (neck.top[p] === id) seen.push(p);
  assert.ok(seen.length > 40, '首が見えている');
  const xs = seen.map((p) => (p % neck.size) / 2);
  const ys = seen.map((p) => Math.floor(p / neck.size) / 2);
  const [x0, x1, y0, y1] = [Math.min(...xs) - 1, Math.max(...xs) + 2, Math.min(...ys) - 1, Math.max(...ys) + 2];
  const my = Math.round((y0 + y1) / 2);
  // 上と下をおおい、まん中の高さ 1 の帯は、左右をおおって 1 だけ残す
  const cover = [box(x0, y0, x1 - x0, my - y0), box(x0, my + 1, x1 - x0, y1 - my - 1), box(x0, my, 49.5 - x0, 1), box(50.5, my, x1 - 50.5, 1)];
  assert.ok(cut(cover).includes('V4'));
  // 全部おおえば出ない
  assert.ok(!cut([box(x0, y0, x1 - x0, y1 - y0)]).includes('V4'));
  // 首のはばいっぱいの、高さ h の帯だけを残す: 線のように細い帯（高さ 0.5・1）は、長くても出る。太い帯（高さ 2）は、見えていてよい首
  const band = (h) => cut([box(x0, y0, x1 - x0, my - y0), box(x0, my + h, x1 - x0, y1 - my - h)]);
  assert.ok(band(0.5).includes('V4'));
  assert.ok(band(1).includes('V4'));
  assert.ok(!band(2).includes('V4'));
  // 斜め 45 度の帯だけを残す（縦に測ったはば v）: 縦横に測ると太く見える帯（v = 1.2 → 太さ 0.85）も、細い線として出る。太い帯（v = 4 → 太さ 2.8）は出ない
  // 帯が顔の紙にふれないように、あごの下のふち（顔の中心の列）より 1 下までは、全部おおう
  const top = Math.min(...seen.filter((p) => Math.abs((p % neck.size) / 2 - 50) < 0.5).map((p) => Math.floor(p / neck.size) / 2)) + 1;
  const slant = (v) => {
    const at = (x) => (top + y1) / 2 + (x - 50);
    const quad = (pts) => ({ k: 'p', d: `M${pts.map(([x, y]) => `${x} ${y}`).join(' L')} Z`, f: RED });
    const far = 40;
    return cut([
      box(x0, y0, x1 - x0, top - y0),
      quad([[x0, at(x0) - v / 2], [x1, at(x1) - v / 2], [x1, y0 - far], [x0, y0 - far]]),
      quad([[x0, at(x0) + v / 2], [x1, at(x1) + v / 2], [x1, y1 + far], [x0, y1 + far]]),
    ]);
  };
  assert.ok(slant(1.2).includes('V4'), '斜めの細い帯');
  assert.ok(!slant(4).includes('V4'), '斜めの太い帯');
});

test('検査が効いている V4: 耳かざりが無くても、背景にふれている耳の切れはしで出る', () => {
  const p = paint(faceArt({ ...BASE }));
  assert.ok(!p.keys.includes('earring'), '耳かざりの層が無い');
  const id = p.keys.indexOf('ears');
  const px = [];
  for (let q = 0; q < p.top.length; q++) if (p.top[q] === id && q % p.size >= p.size / 2) px.push(q);
  assert.ok(px.length > 20, '右の耳が見えている');
  const xs = px.map((q) => (q % p.size) / 2);
  const ys = px.map((q) => Math.floor(q / p.size) / 2);
  const [x0, x1, y0, y1] = [Math.min(...xs) - 1, Math.max(...xs) + 2, Math.min(...ys) - 1, Math.max(...ys) + 2];
  // いちばん外にある画素の高さで、耳の外のはしの 1 × 1 だけを残して、髪の紙でおおう（残りは、外側で背景にふれる）
  const outer = px.reduce((a, b) => (b % p.size > a % p.size ? b : a));
  const [ox, oy] = [(outer % p.size) / 2, Math.floor(outer / p.size) / 2];
  const cover = [box(x0, y0, x1 - x0, oy - y0), box(x0, oy + 1, x1 - x0, y1 - oy - 1), box(x0, oy, ox - 0.5 - x0, 1)];
  const a = faceArt({ ...BASE });
  const groups = withLayer(a.groups, { key: 'hairOver', shapes: cover }, 'head');
  const left = paint({ ...a, groups });
  let bit = 0;
  for (let q = 0; q < left.top.length; q++) if (left.top[q] === left.keys.indexOf('ears') && q % left.size >= left.size / 2) bit++;
  assert.ok(bit >= 3 && bit < 6, `残した耳は ${bit} 画素（3〜5 画素で試す）`);
  const found = check({ ...a, groups }).filter((v) => v.rule === 'V4');
  assert.ok(found.some((v) => /耳の切れはし/.test(v.detail)), '耳の切れはしが出る');
});

test('検査が効いている V4: 耳かざりのとなりにあるだけの耳の切れはしは出る。輪の中に見える耳は出ない', () => {
  const head = { key: 'head', shapes: [box(30, 20, 60, 60)] };
  // 輪のない耳かざりの左に、耳が 1×1 だけ残る
  const beside = art({ key: 'ears', shapes: [box(20, 30, 10, 1)] }, { key: 'earring', shapes: [box(21, 29, 2, 3)] }, head);
  // 輪の外に 1×1 だけ残り、輪の中には何も見えない
  const ring = (x) => ({ key: 'earring', shapes: [{ k: 'p', d: `M${x} 28 H${x + 3} V33 H${x} Z M${x + 1} 30 H${x + 2} V31 H${x + 1} Z`, f: RED, rule: 'evenodd' }] });
  const outside = art({ key: 'ears', shapes: [box(20, 30, 1, 1), box(24, 30, 6, 1)] }, ring(21), head);
  const inside = art({ key: 'ears', shapes: [box(22, 27, 8, 7)] }, ring(24), head);
  for (const res of [2, 4, 8]) {
    const bits = (a) => check(a, paint(a, res)).filter((v) => v.rule === 'V4' && /耳の切れはし/.test(v.detail)).length;
    assert.equal(bits(beside), 1, `となりの切れはし・1単位 ${res} 画素`);
    assert.equal(bits(outside), 1, `輪の外の切れはし・1単位 ${res} 画素`);
    assert.equal(bits(inside), 0, `輪の中の耳・1単位 ${res} 画素`);
  }
});

/** 見えている割合の下限（V5。テストは、実装の表ではなくこの数字と比べる） */
const SEEN = { eyeR: 0.6, eyeL: 0.6, mouth: 0.9, nose: 0.9, glassesR: 0.85, glassesL: 0.85, earring: 0.85, hat: 0.97, beard: 0.6, beardOut: 0.6, beardLip: 0.6, mole: 0.9 };

test('検査が効いている V5: 目（右・左）・口・鼻・めがね・耳かざり・帽子・ひげ・ほくろの1つずつで、見えている割合が下限を割ると出る。割らなければ出ない', () => {
  for (const [key, min] of Object.entries(SEEN)) {
    // 20×20 の四角を、上から part の割合だけ、前髪の毛先の層の紙でおおう
    const seen = (part) => check(art({ key, shapes: [box(40, 40, 20, 20)] }, { key: 'hairFrontFree', shapes: [box(38, 36, 24, 4 + 20 * part)] })).filter((v) => v.rule === 'V5' && v.detail.startsWith(`${key} の見えている割合`)).length;
    assert.equal(seen(1 - min + 0.03), 1, `${key} が ${min} より見えない`);
    assert.equal(seen(1 - min - 0.02), 0, `${key} が ${min} より見える`);
  }
});

test('検査が効いている V5: 粗い格子では下限より十分見えていても、数えちがいで下限を割りうる物は、細かい格子で測り直す', () => {
  // 細長い目に、はば 0.98 の紙をのせる。粗い格子では 80%・細かい格子では 55.6%
  const a = art({ key: 'eyeR', shapes: [box(52, 40, 12, 2.3)] }, { key: 'hat', shapes: [box(52, 40.26, 12, 0.98)] });
  for (const p of [paint(a), paint(a, 4), paint(a, 8)]) assert.match(check(a, p).find((v) => v.rule === 'V5')?.detail ?? '', /^eyeR の見えている割合 55\.6%.*1単位 8 画素の格子/, `1単位 ${p.res} 画素から`);
  // 重なってよい紙（めがね）の下でも同じ。粗い格子では 60%・細かい格子では 11% しか、実際に見えていない
  const nose = art({ key: 'nose', shapes: [box(52, 40, 12, 2.3)] }, { key: 'bridge', shapes: [box(52, 40.26, 12, 0.98), box(52, 41.26, 12, 0.98)] });
  assert.match(check(nose).find((v) => v.rule === 'V5')?.detail ?? '', /ほとんど覆われている。実際に見えている割合 11\.1%/);
});

test('検査が効いている V5: 小さい物は、粗い格子でかくれた所が1画素も無くても、紙がとなりにあれば測り直す', () => {
  // 4×4 の鼻（64 画素）。上の紙の、はば 0.44 の細い所は、粗い格子の画素の中心の間に落ちて1画素も出ない。右のとなりの太い所だけが出る
  const a = art({ key: 'nose', shapes: [box(48, 50, 4, 4)] }, { key: 'hat', shapes: [box(47, 51.28, 5, 0.44), box(52, 51, 1, 1)] });
  const p = paint(a);
  assert.equal(p.top.filter((id) => id === 0).length, 64, '粗い格子では、鼻が全部見えている');
  assert.match(check(a, p).find((v) => v.rule === 'V5')?.detail ?? '', /^nose の見えている割合 87\.5%/);
});

test('検査が効いている V5: 図形のある層は、どの1枚でも、切り抜きで全部消えると出る（めがねのブリッジ・髪・服も）', () => {
  const nothing = box(0, 0, 0.1, 0.1);
  const gone = (a, key) => check({ ...a, groups: a.groups.map((g) => (g.key === key ? { ...g, mask: nothing } : g)) }).filter((v) => v.rule === 'V5' && v.detail.startsWith(`${key} が、1画素も描かれていない`)).length;
  const keys = new Set();
  // 帽子なしの顔2つと、髪を切り落とす帽子の顔（帽子で切れたのではなく、別の理由で消えた髪は出る）
  for (const face of [{ front: 3, back: 8, glasses: 1, beard: 8, mole: 1, cheek: 1, earring: 3, brow: 1, nose: 1 }, { front: 5, back: 13, beard: 7, wear: 5 }, { front: 3, back: 8, hat: 1 }]) {
    const a = faceArt({ ...BASE, ...face });
    assert.ok(!rules(check(a)).includes('V5'), JSON.stringify(face));
    const p = paint(a);
    a.groups.forEach(({ key }, i) => {
      // 帽子の中にすっかり入った髪は、もともと描かれていない
      if (!p.masks[i].some(Boolean) && !p.marks[i].some(Boolean)) return;
      assert.equal(gone(a, key), 1, `${key}（${JSON.stringify(face)}）`);
      keys.add(key);
    });
  }
  for (const key of ['bridge', 'hairFront', 'hairBehind', 'neck', 'torso', 'browR', 'hat']) assert.ok(keys.has(key), `${key} を試した`);
});

test('検査が効いている V5: 鼻の上に紙をのせて隠すと出る。めがねがのるのは出ない', () => {
  const face = { nose: 1 };
  const nose = paint(faceArt({ ...BASE, ...face }));
  const id = nose.keys.indexOf('nose');
  assert.ok(id >= 0, '鼻の層がある');
  const px = [];
  for (let p = 0; p < nose.top.length; p++) if (nose.masks[id][p]) px.push(p);
  const [x, y] = [Math.min(...px.map((p) => p % nose.size)) / 2, Math.min(...px.map((p) => Math.floor(p / nose.size))) / 2];
  const tall = Math.max(...px.map((p) => Math.floor(p / nose.size))) / 2 + 0.5 - y;
  const over = (key, h = 8) => broken(face, (g) => [...g, { key, shapes: [box(x - 1, y - 1, 8, h)] }]).filter((v) => v.rule === 'V5' && /nose/.test(v.detail));
  assert.ok(!rules(broken(face, (g) => g)).includes('V5'));
  assert.equal(over('hat').length, 1);
  // めがねが、鼻の上の方にのるのは出ない（上の4割）。めがねでも、すっかり覆えば出る
  assert.equal(over('bridge', 1 + tall * 0.4).length, 0);
  assert.match(over('bridge')[0].detail, /ほとんど覆われている/);
});

test('検査が効いている V5: 小さい物は、その場所だけを細かい格子で測る。切り抜きで全部消えた物も出る', () => {
  const face = { nose: 1 };
  const nose = paint(faceArt({ ...BASE, ...face }));
  const id = nose.keys.indexOf('nose');
  const px = [];
  for (let p = 0; p < nose.top.length; p++) if (nose.masks[id][p]) px.push(p);
  const xs = px.map((p) => (p % nose.size) / 2);
  const ys = px.map((p) => Math.floor(p / nose.size) / 2);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 0.5, Math.min(...ys), Math.max(...ys) + 0.5];
  // 鼻の下の3割を、帽子の紙でおおう
  const found = broken(face, (g) => [...g, { key: 'hat', shapes: [box(x0 - 1, y1 - (y1 - y0) * 0.3, x1 - x0 + 2, 6)] }]).filter((v) => v.rule === 'V5' && /nose/.test(v.detail));
  assert.equal(found.length, 1);
  assert.match(found[0].detail, /1単位 8 画素の格子/);
  // 顔の紙で切り抜く層（ほくろ）に、顔の外の点だけがある: 1画素も描かれない
  const gone = broken({}, (g) => withLayer(g, { key: 'mole', clip: 'face', shapes: [{ k: 'c', x: 50, y: 97, r: 1, f: RED }] }, 'mouth')).filter((v) => v.rule === 'V5');
  assert.equal(gone.length, 1);
  assert.match(gone[0].detail, /mole が、1画素も描かれていない/);
});

test('検査が効いている V5: 大きい物も、下限に近ければ細かい格子で測り直す。同じ組の紙の1枚だけが、切り抜きで消えても出る', () => {
  // 口を 10×10 の四角にして、上のはしを帽子の紙でおおう。高さ 1.15（11.5%）は、粗い格子では 2 行（10%）に見えて、下限の 90% ちょうどになる
  const big = (cover) =>
    broken({}, (g) => [...withLayer(g, { key: 'mouth', shapes: [box(45, 60, 10, 10)] }, 'nose'), { key: 'hat', shapes: [box(44, 60.3, 12, cover)] }]).filter((v) => v.rule === 'V5' && /mouth/.test(v.detail));
  assert.equal(big(1.15).length, 1);
  assert.match(big(1.15)[0].detail, /1単位 8 画素の格子/);
  assert.equal(big(0.5).length, 0);
  // あごひげ（顔の紙で切り抜く紙と、輪郭の外へ出る紙）の、切り抜く方だけが顔の外にある
  const lost = broken({ beard: 4 }, (g) => g.map((x) => (x.key === 'beard' ? { ...x, shapes: [{ k: 'c', x: 50, y: 97, r: 1, f: RED }] } : x))).filter((v) => v.rule === 'V5');
  assert.equal(lost.length, 1);
  assert.match(lost[0].detail, /^beard が、1画素も描かれていない/);
});

test('検査が効いている V5: ほくろは、口・めがね・帽子の下に入ると出る。ひげの下は、実物でも隠れるので出ない', () => {
  const mole = (list) => list.filter((v) => v.rule === 'V5' && /mole/.test(v.detail));
  const at = (face) => {
    const a = faceArt({ ...BASE, ...face });
    const p = paint(a);
    const id = p.keys.indexOf('mole');
    const q = p.masks[id].findIndex(Boolean);
    return [(q % p.size) / 2, Math.floor(q / p.size) / 2];
  };
  assert.equal(mole(broken({ mole: 7 }, (g) => g)).length, 0);
  const [x, y] = at({ mole: 7 });
  const cover = (key) => mole(broken({ mole: 7 }, (g) => withLayer(g, { key, shapes: [box(x - 3, y - 3, 6, 6)] }, 'hat')));
  assert.equal(cover('mouth').length, 1, '口の層の紙の下');
  assert.equal(cover('glassesR').length, 1, 'めがねの層の紙の下');
  assert.equal(cover('beardOut').length, 0, 'ひげの層の紙の下');
  // 本物の絵: あごのほくろ × フルひげ・長いひげ（すっかり隠れる）は出ない
  for (const beard of [6, 7]) assert.equal(mole(check(faceArt({ ...BASE, mole: 7, beard }))).length, 0);
});

test('検査が効いている V5: 半透明の印だけのひげ（無精ひげ）も、紙をのせて隠すと出る', () => {
  // 半透明の印だけのひげ（テストの中で作った形。本物の無精ひげは不透明の色で描く）
  const thin = (g) => g.map((l) => (l.key === 'beard' ? { ...l, shapes: [{ k: 'e', x: 50, y: 74, rx: 9, ry: 5, f: '#48352b', o: 0.4 }] } : l));
  const art1 = faceArt({ ...BASE, beard: 1 });
  const stubble = paint({ ...art1, groups: thin(art1.groups) });
  const id = stubble.keys.indexOf('beard');
  assert.ok(id >= 0 && !stubble.masks[id].some(Boolean) && stubble.marks[id].some(Boolean), '半透明の印だけ');
  const beard = (list) => list.filter((v) => v.rule === 'V5' && /beard/.test(v.detail));
  assert.equal(beard(broken({ beard: 1 }, thin)).length, 0);
  assert.equal(beard(broken({ beard: 1 }, (g) => [...thin(g), { key: 'hat', shapes: [box(10, 50, 80, 40)] }])).length, 1);
});

test('検査が効いている V5: 前髪が目を隠している所は、その手前にめがねのふちが重なっていても、隠れた所に数える', () => {
  const eye = { key: 'eyeR', shapes: [box(40, 40, 10, 10)] };
  const eyeV5 = (...over) => check(art(eye, ...over)).filter((v) => v.rule === 'V5' && v.detail.startsWith('eyeR')).length;
  // 前髪が 50% を隠す（6割以上見えていない）。その前髪の手前にめがねのふちが重なっても、同じ
  assert.equal(eyeV5({ key: 'hairFront', shapes: [box(40, 40, 10, 5)] }), 1);
  assert.equal(eyeV5({ key: 'hairFront', shapes: [box(40, 40, 10, 5)] }, { key: 'glassesR', shapes: [box(40, 41, 10, 2)] }), 1, '前髪の手前に めがねのふちを重ねたら、見のがした');
  // 前髪が 30%・めがねのふちが別の 20% にかかるだけなら、出ない（埋める紙が隠すのは4割まで・全部で3割以上見える）
  assert.equal(eyeV5({ key: 'hairFront', shapes: [box(40, 40, 10, 3)] }, { key: 'glassesR', shapes: [box(40, 45, 10, 2)] }), 0);
  // めがねのふちだけなら、6割かかっても出ない（3割以上は見える）
  assert.equal(eyeV5({ key: 'glassesR', shapes: [box(40, 41, 10, 6)] }), 0);
});

test('検査が効いている V5: 色がすっかり透明な紙（transparent・アルファが 0 の色・o が 0）は、描かれていない物として出る。半分だけ透明な色は、描かれている', () => {
  const made = faceArt({ ...BASE, glasses: 1 });
  const lost = (edit) => check({ ...made, groups: made.groups.map((g) => (g.key === 'bridge' ? { ...g, shapes: g.shapes.map((sh) => ({ ...sh, ...edit })) } : g)) }).filter((v) => v.rule === 'V5' && /bridge が、1画素も描かれていない/.test(v.detail)).length;
  assert.equal(lost({}), 0);
  for (const edit of [{ s: 'transparent' }, { s: '#00000000' }, { s: '#0000' }, { s: 'rgba(0,0,0,0)' }, { s: 'rgba(0, 0, 0, 0.0)' }, { s: 'hsla(0, 0%, 0%, 0)' }, { s: 'rgb(0 0 0 / 0)' }, { o: 0 }]) assert.equal(lost(edit), 1, JSON.stringify(edit));
  for (const edit of [{ s: 'rgba(0,0,0,0.5)' }, { s: '#00000080' }, { s: '#000' }, { s: '#000000' }, { o: 0.5 }]) assert.equal(lost(edit), 0, JSON.stringify(edit));
});

test('検査が効いている V2: 粗い格子ではちょうど半分に見える耳（本当は 44%）も、細かい格子で測り直して出す', () => {
  // 4 × 4 の耳の、上の 2.23 を髪が覆う（見えているのは 1.77 / 4）
  const a = art({ key: 'ears', shapes: [box(60, 40, 4, 4)] }, { key: 'hairOver', shapes: [box(60, 40, 4, 2.23)] });
  for (const res of [2, 4, 8]) assert.ok(rules(check(a, paint(a, res))).includes('V2'), `1単位 ${res} 画素`);
  // 細い耳（顔の外に出ているのははば 1.72）の、外側の 0.94 をサイドの髪が覆う（見えているのは 43%。粗い格子では 67% に見える）
  const c = art({ key: 'ears', shapes: [box(69, 40, 2.72, 6)] }, { key: 'hairOver', shapes: [box(70.78, 40, 2, 6)] }, { key: 'head', shapes: [box(30, 20, 40, 50)] });
  for (const res of [2, 4, 8]) assert.ok(rules(check(c, paint(c, res))).includes('V2'), `細い耳・1単位 ${res} 画素`);
  // 半分より多く見えている耳（上の 1.6 を覆う。60%）は出ない
  const b = art({ key: 'ears', shapes: [box(60, 40, 4, 4)] }, { key: 'hairOver', shapes: [box(60, 40, 4, 1.6)] });
  for (const res of [2, 4, 8]) assert.ok(!rules(check(b, paint(b, res))).includes('V2'), `60% 見えている耳・1単位 ${res} 画素`);
});

test('検査が効いている V5: 重なってよい紙（めがね）の下で、埋める紙（前髪）が覆っている小さい所も、細かい格子で測り直して数える', () => {
  // 6 × 6 の鼻に、0.98 × 0.98 の前髪が4枚。その手前に、同じ形のめがねの紙（見えているのは 88.9%。鼻の下限は9割）
  const blocks = [41.26, 44.26].flatMap((x) => [41.26, 44.26].map((y) => box(x, y, 0.98, 0.98)));
  const a = art({ key: 'head', shapes: [box(30, 20, 60, 60)] }, { key: 'nose', shapes: [box(40, 40, 6, 6)] }, { key: 'hairFront', shapes: blocks }, { key: 'bridge', shapes: blocks });
  for (const res of [2, 4, 8]) assert.ok(check(a, paint(a, res)).some((v) => v.rule === 'V5' && /nose/.test(v.detail)), `1単位 ${res} 画素`);
});

test('検査が効いている V6: こめかみより下でも、横へ大きく飛び出した毛先で出る。輪郭のすぐ外に垂れる毛先は出ない', () => {
  assert.ok(faceArt({ ...BASE, front: 3 }).groups.some((g) => g.key === 'hairFrontFree'), '毛先の層がある');
  const tips = (d) => rules(broken({ front: 3 }, (g) => g.map((x) => (x.key === 'hairFrontFree' ? { ...x, shapes: [{ k: 'p', d, f: RED }] } : x))));
  assert.ok(tips('M76 45 H90 V47 H76 Z').includes('V6'));
  assert.ok(!tips('M76 45 H82 V47 H76 Z').includes('V6'));
});

test('検査が効いている V6: 前髪の毛先が、髪の輪郭より上へ出ると出る', () => {
  const a = faceArt({ ...BASE, front: 3 });
  const t = a.groups.find((g) => g.key === 'hairFront').t;
  const free = (shape) => rules(broken({ front: 3 }, (g) => withLayer([...g, { key: 'hat', shapes: [] }], { key: 'hairFrontFree', t, shapes: [shape] }, 'hat')));
  assert.ok(free(box(48, 8, 4, 6)).includes('V6'));
  assert.ok(!free(box(48, 30, 4, 20)).includes('V6'));
});

test('検査が効いている V7: 顔に重なるサイドの髪を、顔の紙の手前へ動かすと出る', () => {
  const side = { key: 'hairOver', shapes: [box(68, 40, 12, 30)] };
  assert.ok(!rules(broken({}, (g) => withLayer(g, side, 'head'))).includes('V7'));
  assert.ok(rules(broken({}, (g) => withLayer(g, side, 'mouth'))).includes('V7'));
});

test('検査が効いている V8: 口を顔の紙の外へ動かすと出る。ほくろは外へ出ると出る。ほっぺの印は、ふちの外にあっても出ない', () => {
  assert.ok(!rules(broken({}, (g) => g)).includes('V8'));
  // 口の層を、あごの下（首の上）へ動かす
  const moved = broken({}, (g) => g.map((x) => (x.key === 'mouth' ? { ...x, t: `translate(0 14) ${x.t}` } : x))).filter((v) => v.rule === 'V8');
  assert.equal(moved.length, 1);
  assert.match(moved[0].detail, /mouth/);
  // ほっぺの層（顔の紙で切り抜く）: 不透明な点（ほくろ）が顔の外にあれば出る。半透明の印（ほっぺ）は出ない
  const cheek = (o) => broken({}, (g) => withLayer(g, { key: 'cheek', clip: 'face', shapes: [{ k: 'c', x: 50, y: 92, r: 2, f: RED, o }] }, 'mouth')).filter((v) => v.rule === 'V8');
  assert.match(cheek(undefined)[0].detail, /cheek/);
  assert.equal(cheek(0.4).length, 0);
  // 粗い格子では 1画素しか出ないはみ出し（0.8 × 0.8）も、細かい格子で測り直して出す。下限（面積 0.5）より狭いはみ出し（0.4 × 0.4）は出ない
  const out = (w, h) => check(art({ key: 'head', shapes: [box(20, 20, 40.35, 40)] }, { key: 'mouth', shapes: [box(57, 30.35, 3.35 + w, h)] })).filter((v) => v.rule === 'V8');
  assert.match(out(0.8, 0.8)[0]?.detail ?? '', /mouth .*1単位 8 画素の格子/);
  assert.equal(out(0.4, 0.4).length, 0);
  // 粗い格子が大きめに数えるはみ出し（0.4 × 0.6。粗い格子では 2 画素）も、測り直して、出さない
  const thin = art({ key: 'head', shapes: [box(20, 20, 40.2, 40)] }, { key: 'mouth', shapes: [box(56, 30.2, 4.6, 0.6)] });
  for (const res of [2, 4, 8]) assert.equal(check(thin, paint(thin, res)).filter((v) => v.rule === 'V8').length, 0, `下限より狭い はみ出し・1単位 ${res} 画素`);
});

test('検査が効いている V4: 粗い格子が大きめに数える耳の切れはし（1.1 × 1.1）も、細かい格子で測り直して出す。切れはしより大きい耳（2 × 2）は出ない', () => {
  const head = { key: 'head', shapes: [box(16.3, 20, 30, 30)] };
  const bit = art({ key: 'ears', shapes: [box(15.2, 25.2, 5, 1.1)] }, head);
  const big = art({ key: 'ears', shapes: [box(14.3, 25.2, 5, 2)] }, head);
  for (const res of [2, 4, 8]) {
    const bits = (a) => check(a, paint(a, res)).filter((v) => v.rule === 'V4' && /耳の切れはし/.test(v.detail)).length;
    assert.equal(bits(bit), 1, `1.1 × 1.1 の切れはし・1単位 ${res} 画素`);
    assert.equal(bits(big), 0, `2 × 2 の耳・1単位 ${res} 画素`);
  }
});

/** 集合ごとの人数と「ちがう顔の数:合い印」は、控え（tally.audit.json）と比べる。合い印は、同じ顔の重複もふくめた並びの全体から作る（重複した顔の片方だけが別の顔に替わっても落ちる） */
const mark = (ids) => {
  let h = 0;
  for (const id of ids) for (let k = 0; k < id.length; k++) h = (Math.imul(h, 31) + id.charCodeAt(k)) >>> 0;
  return h.toString(16);
};

test('点検する組み合わせ: 集合ごとの人数が決まった数で、集合の中で総当たりになっている', () => {
  const list = combos();
  for (const c of list) assert.ok(c.set in SETS, `SETS に無い集合 ${c.set}`);
  // 控えを取った時の種類だけの顔を選んで、並びまで比べる（種類を足しても、前からある顔が別の顔に入れ替わったら落ちる）。乱数の集合 I は、種類の数で顔が変わるので、控えを取った時の数で作り直して比べる
  tally('audit', '集合ごとの顔', (kinds) => {
    const ids = Object.fromEntries(Object.keys(SETS).map((set) => [set, []]));
    for (const c of list) if (c.set !== 'I' && Object.entries(kinds).every(([part, n]) => c.face[part] < n)) ids[c.set].push(faceId(c.face));
    ids.I = diceFaces(kinds).map(faceId);
    return Object.fromEntries(Object.entries(ids).map(([set, l]) => [set, `${l.length}人 ${new Set(l).size}:${mark(l)}`]));
  });
  const some = (part) => every(part).slice(1);
  const [lo, mid, hi] = [0, 3, 6];
  /** 集合 set の中に、axes の値の全部の組がある */
  const full = (set, axes) => {
    const parts = Object.keys(axes);
    const want = parts.reduce((n, part) => n * axes[part].length, 1);
    const seen = new Set();
    for (const c of list) if (c.set === set && parts.every((part) => axes[part].includes(c.face[part]))) seen.add(parts.map((part) => c.face[part]).join(','));
    assert.equal(seen.size, want, `集合 ${set} で ${parts.join(' × ')} が総当たりになっていない（${seen.size} / ${want}）`);
  };
  full('A', { front: every('front'), back: every('back') });
  full('B', { back: every('back'), shape: every('shape'), ear: every('ear') });
  full('C', { front: every('front'), shape: every('shape'), back: [0, 3] });
  full('D', { front: every('front'), hat: every('hat') });
  full('D', { back: every('back'), hat: every('hat') });
  full('E', { front: every('front'), glasses: every('glasses'), eyeY: [lo, mid, hi] });
  full('F', { back: every('back'), ear: every('ear'), earring: every('earring') });
  full('G', { shape: every('shape'), wear: every('wear') });
  full('G', { back: every('back'), wear: every('wear') });
  full('H', { shape: every('shape'), beard: every('beard') });
  full('H', { beard: every('beard'), mouthY: [lo, mid, hi] });
  // 頭の横に髪の面が無いうしろ髪（4種）× 前髪 × 帽子
  full('J', { front: every('front'), back: [0, 1, 24, 29], hat: every('hat') });
  full('K', { back: every('back'), hat: every('hat'), earring: every('earring') });
  full('L', { shape: every('shape'), beard: every('beard'), wear: every('wear') });
  full('L', { shape: every('shape'), beard: every('beard'), mouthY: [mid, hi], mouthSize: [mid, hi] });
  full('M', { shape: every('shape'), mouth: every('mouth'), mouthY: [mid, hi], mouthSize: [lo, hi] });
  full('M', { nose: every('nose'), noseY: [lo, mid, hi], noseSize: [lo, mid, hi], mouth: [0, 2, 8] });
  full('M', { shape: every('shape'), cheek: every('cheek'), eyeY: [lo, mid, hi] });
  full('M', { shape: every('shape'), mole: every('mole'), eyeY: [lo, hi], eyeGap: [lo, hi], mouthY: [lo, hi] });
  full('M', { shape: every('shape'), line: every('line'), eyeY: [lo, hi], eyeGap: [lo, hi], noseY: [lo, hi] });
  full('M', { shape: every('shape'), eye: every('eye'), eyeY: [lo, hi], eyeTilt: [lo, hi] });
  full('M', { shape: every('shape'), brow: every('brow'), browY: [lo, mid, hi], browTilt: [lo, hi] });
  full('N', { glasses: some('glasses'), nose: some('nose'), eyeGap: [lo, 1, mid], eyeY: [mid, hi], noseSize: [lo, hi], noseY: [lo, mid] });
  full('N', { glasses: some('glasses'), nose: some('nose'), eyeGap: [lo, 1, mid], eyeY: [mid, hi], noseSize: [lo, hi], mouth: [19] });
  full('O', { glasses: some('glasses'), mouth: every('mouth'), shape: every('shape'), eyeY: [hi], mouthY: [lo], mouthSize: [hi] });
  full('P', { mole: [5, 6, 7], mouth: every('mouth'), shape: every('shape'), mouthSize: [lo, hi], mouthY: [lo, hi] });
  full('P', { mole: [1, 2, 3, 4], glasses: some('glasses'), shape: every('shape'), eyeY: [lo, hi], eyeGap: [lo, hi] });
  const lips = [...LIP_BEARDS];
  full('Q', { beard: lips, glasses: every('glasses'), nose: every('nose'), eyeY: [lo, hi], mouthY: [lo, hi], noseSize: [lo, hi], noseY: [lo, hi] });
  full('Q', { beard: lips, glasses: some('glasses'), mouth: every('mouth'), nose: [5, 8], eyeGap: [lo, 1], eyeY: [hi], mouthY: [lo], noseSize: [hi], noseY: [hi] });
  full('Q', { beard: lips, shape: every('shape'), mouth: every('mouth'), mouthSize: [lo, hi], mouthY: [lo, hi] });
  full('R', { mole: [5, 6], glasses: some('glasses'), shape: every('shape'), mouth: [0, 5, 19], mouthSize: [hi], mouthY: [lo, hi], eyeY: [hi] });
  full('R', { mole: [1, 2, 3, 4], glasses: [0, 2, 8], shape: every('shape'), mouth: [5, 19], mouthSize: [hi], mouthY: [lo], eyeGap: [lo], eyeY: [mid, hi] });
  full('R', { mole: [1, 2], eye: every('eye'), eyeSize: [lo, hi], eyeTilt: [lo, hi], eyeGap: [lo, hi] });
  // めがねは、下のふちの高さ（絵の図形から測った RIMS）がちがう物の全部
  const rims = every('glasses').filter((kind, i, list) => list.findIndex((k) => Math.abs(RIMS[k] - RIMS[kind]) < 1e-3) === i);
  assert.ok(rims.length > 5);
  full('R', { mole: [7], glasses: rims, shape: every('shape'), mouth: every('mouth'), mouthSize: [hi], mouthY: [hi], eyeY: [hi] });
  full('S', { shape: every('shape'), beard: [0, ...lips], glasses: [0, 1, 7], mole: [0, 7], mouth: [0, 5, 9, 19], mouthSize: [lo, hi], eyeY: [lo, hi] });
  full('S', { shape: every('shape'), beard: lips, glasses: [1, 7], mole: [1, 2, 3, 4], mouth: [5, 9, 19], mouthSize: [hi], mouthY: [lo], eyeGap: [lo], eyeY: [lo, hi] });
  full('T', { front: every('front'), eye: every('eye'), eyeY: [lo], eyeSize: [lo, hi], eyeGap: [lo, hi], eyeTilt: [lo, hi], glasses: [0, 6, 7, 12] });
  full('U', { eye: every('eye'), eyeSize: [lo, hi], brow: every('brow'), browY: [hi], browTilt: [lo, hi], glasses: [0, 6, 12] });
  // ひげ（全部）× 口（全部）× 口の高さ・大きさの両端: 口がひげの紙にのらない（V9）
  full('W', { beard: some('beard'), mouth: every('mouth'), mouthY: [lo, hi], mouthSize: [lo, hi], shape: [0, 2, 4, 6, 8] });
  full('W', { beard: some('beard'), mouth: [2, 9, 10], mouthY: [hi], mouthSize: [hi], glasses: [3, 7], eyeY: [hi], noseY: [hi], noseSize: [hi], shape: every('shape') });
});

/**
 * 置き場所のテストの測り方: 実装（fit.ts の reachOf・base.ts の jawY）とは別に、絵の図形からふちを細かく取って測る。
 *   曲線は 96 等分・丸は 360 等分（距離を測る点は 24 等分・72 等分）。測り方の差は TOL まで許す
 */
const TOL = 0.02;
const outline = (shapes, curve, round) =>
  shapes.flatMap((s) => {
    const pad = s.s && s.s !== 'none' ? (s.w ?? 1) / 2 : 0;
    // まっすぐな辺の途中も測る（点と点の間を 0.1 以下にする）
    if (s.k === 'p') {
      return pathPoints(s.d, curve).flatMap((line) =>
        line.flatMap(([x, y], i) => {
          const [bx, by] = line[i + 1] ?? (/z/i.test(s.d) ? line[0] : [x, y]);
          const k = Math.max(1, Math.ceil(Math.hypot(bx - x, by - y) / 0.1));
          return Array.from({ length: k }, (_, j) => [x + ((bx - x) * j) / k, y + ((by - y) * j) / k, pad]);
        }),
      );
    }
    const [rx, ry] = s.k === 'c' ? [s.r, s.r] : [s.rx, s.ry];
    const rot = s.k === 'e' ? ((s.rot ?? 0) * Math.PI) / 180 : 0;
    return Array.from({ length: round }, (_, k) => {
      const a = (k / round) * Math.PI * 2;
      const [dx, dy] = [rx * Math.cos(a), ry * Math.sin(a)];
      return [s.x + dx * Math.cos(rot) - dy * Math.sin(rot), s.y + dx * Math.sin(rot) + dy * Math.cos(rot), pad];
    });
  });
const measure = (shapes) => {
  const fine = outline(shapes, 96, 360);
  let [up, down] = [0, 0];
  for (const [, y, pad] of fine) [up, down] = [Math.min(up, y - pad), Math.max(down, y + pad)];
  return { up, down, fine, pts: outline(shapes, 24, 72) };
};
const MOUTHS = every('mouth').map((kind) => measure(mouthOf(kind, '#000000')));
const NOSES = every('nose').map((kind) => measure(noseOf(kind, '#000000')));
const LIPS = every('beard').map((kind) => measure(beard(kind, '#000000', 0, 0, 0, 0).lip));
const RIMS = every('glasses').map((kind) => measure(glassesOf(kind, '#000000').frame).down);
/** 輪郭の下のふちの高さ（頭の座標）: 顔の中心から 0.01 きざみの表 */
const JAW_STEP = 0.01;
const JAWS = every('shape').map((shape) => {
  const poly = pathPoints(headPath(shape), 256)[0];
  return Float64Array.from({ length: 2501 }, (_, i) => {
    const x = 50 + i * JAW_STEP;
    let y = -Infinity;
    for (let k = 0; k < poly.length; k++) {
      const [ax, ay] = poly[k];
      const [bx, by] = poly[(k + 1) % poly.length];
      if (ax !== bx && (ax - x) * (bx - x) <= 0) y = Math.max(y, ay + ((by - ay) * (x - ax)) / (bx - ax));
    }
    return y;
  });
});
const jawAt = (shape, dx) => {
  const i = Math.abs(dx) / JAW_STEP;
  const [a, b] = [JAWS[shape][Math.floor(i)] ?? -Infinity, JAWS[shape][Math.ceil(i)] ?? -Infinity];
  return a + (b - a) * (i - Math.floor(i));
};
/** 口・口ひげのふちから、輪郭のふちまでの、いちばん小さい余白 */
const jawRoom = (shape, m, scale, y0) => {
  let room = Infinity;
  for (const [px, py, pad] of m.fine) room = Math.min(room, jawAt(shape, (Math.abs(px) + pad) * scale) - (y0 + (py + pad) * scale));
  return room;
};
const LIP_KINDS = [0, ...LIP_BEARDS];
/** 顔に付ける物の置き場所の決まりの数字。テストは、実装の値ではなくこの数字と比べる */
const WANT = { FACE_MARGIN: 0.8, GLASS_GAP: 0.6, FEATURE_GAP: 1.2, LIP_UNDER_NOSE: 1.2, MOLE_GAP: 0.6, EYE_TOP: 51.3, NOSE_TOP: 57.4, NOSE_CLEAR: 1.6 };
/** めがねの片方のふちが、レンズの中心から顔の中心の側へ届く長さ（線の太さをふくむ。レンズの座標。絵の図形から測る） */
const INNERS = every('glasses').map((kind) => Math.max(0, ...measure(glassesOf(kind, '#000000').frame).fine.map(([x, , pad]) => pad - x)));

test('口の中の紙（舌・歯）は、口の紙の上のふちより上に出ない: 口20種のどの列でも、いちばん上に見えるのは口の色', () => {
  const C = '#a55f4a';
  const RES = 16;
  const view = { x: -10, y: -10, span: 20 };
  const size = view.span * RES;
  let tongues = 0;
  for (const kind of every('mouth')) {
    const shapes = mouthOf(kind, C);
    // 画素ごとに、上から見えている色（下の紙から順に、塗り → 線の順で重ねる）
    const top = new Array(size * size).fill(null);
    for (const sh of shapes) {
      for (const [color, part] of [[sh.f, { ...sh, s: undefined }], [sh.s, { ...sh, f: undefined }]]) {
        if (!color || color === 'none') continue;
        raster([part], undefined, RES, view).forEach((v, q) => {
          if (v) top[q] = color;
        });
      }
    }
    for (let x = 0; x < size; x++) {
      let y = 0;
      while (y < size && top[y * size + x] === null) y++;
      if (y === size) continue;
      const color = top[y * size + x];
      assert.ok(color !== TONGUE && color !== WHITE, `口 ${kind}: x = ${(view.x + (x + 0.5) / RES).toFixed(2)} で、口の上のふちより上に 舌・歯の紙が出ている`);
    }
    if (top.includes(TONGUE)) tongues++;
  }
  assert.ok(tongues >= 2, '舌のある口が、このテストに入っていない');
});

test('置き場所の決まりの数字が、文書の値のまま（実装の値を変えると落ちる）', () => {
  const got = { FACE_MARGIN, GLASS_GAP, FEATURE_GAP, LIP_UNDER_NOSE, MOLE_GAP, EYE_TOP, NOSE_TOP, NOSE_CLEAR };
  for (const [name, want] of Object.entries(WANT)) assert.ok(Math.abs(got[name] - want) < 1e-9, `${name} が ${got[name]}（決まりは ${want}）`);
});

test('置き場所の決まり ①: 口と口ひげは、どの輪郭・どの微調整でも、あごのふちより FACE_MARGIN 以上内側', () => {
  let n = 0;
  for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of every('mouthSize')) for (const mouthY of every('mouthY')) for (const b of LIP_KINDS) for (const mole of [0, 7]) {
    const L = layout({ ...BASE, shape, mouth, mouthSize, mouthY, beard: b, mole });
    const room = Math.min(jawRoom(shape, MOUTHS[mouth], L.mouthS, L.mouthY), jawRoom(shape, LIPS[b], 1, L.lipY));
    assert.ok(room >= WANT.FACE_MARGIN - TOL, `口・口ひげと あごのふちの間が ${room}: shape ${shape} mouth ${mouth} size ${mouthSize} y ${mouthY} beard ${b} mole ${mole}`);
    n++;
  }
  assert.equal(n, countOf('shape') * countOf('mouth') * 7 * 7 * LIP_KINDS.length * 2);
});

test('置き場所の決まり ②: めがねは、どの輪郭・どの微調整でも、口・口ひげにかからない（間 GLASS_GAP 以上）。口はあごの中のまま', () => {
  let n = 0;
  for (const glasses of every('glasses').slice(1)) for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of every('mouthSize')) for (const mouthY of every('mouthY')) for (const eyeY of every('eyeY')) for (const b of [0, 3]) {
    const L = layout({ ...BASE, glasses, shape, mouth, mouthSize, mouthY, eyeY, beard: b });
    const rim = L.eyeY + GLASS_DY + (RIMS[glasses] * GLASS_S) / HEAD_SY;
    const top = Math.min(L.mouthY + MOUTHS[mouth].up * L.mouthS, L.lipY + LIPS[b].up);
    assert.ok(top - rim >= WANT.GLASS_GAP - TOL, `めがねと口の間が ${top - rim}: glasses ${glasses} shape ${shape} mouth ${mouth} ${mouthSize} ${mouthY} eyeY ${eyeY} beard ${b}`);
    assert.ok(Math.abs(L.rimY - rim) <= TOL, `めがねの下のふちの高さが、絵と合わない: ${L.rimY} と ${rim}`);
    if (mouthSize % 3 === 0 && mouthY % 3 === 0) assert.ok(jawRoom(shape, MOUTHS[mouth], L.mouthS, L.mouthY) >= WANT.FACE_MARGIN - TOL, `口があごの外: glasses ${glasses} shape ${shape} mouth ${mouth}`);
    n++;
  }
  assert.equal(n, (countOf('glasses') - 1) * countOf('shape') * countOf('mouth') * 7 * 7 * 7 * 2);
});

test('置き場所の決まり ③: 鼻と口の間は FEATURE_GAP 以上。口ひげの上のはしは、鼻の下のはしより LIP_UNDER_NOSE より深く入らない', () => {
  let n = 0;
  for (const nose of every('nose').slice(1)) for (const noseSize of every('noseSize')) for (const noseY of every('noseY')) for (const mouth of every('mouth')) for (const mouthSize of every('mouthSize')) for (const mouthY of every('mouthY')) for (const b of LIP_KINDS) {
    const L = layout({ ...BASE, nose, noseSize, noseY, mouth, mouthSize, mouthY, beard: b });
    const bottom = L.noseY + NOSES[nose].down * L.noseS;
    const gap = L.mouthY + MOUTHS[mouth].up * L.mouthS - bottom;
    assert.ok(gap >= WANT.FEATURE_GAP - TOL, `鼻と口の間が ${gap}: nose ${nose} ${noseSize} ${noseY} mouth ${mouth} ${mouthSize} ${mouthY} beard ${b}`);
    if (b) assert.ok(bottom - (L.lipY + LIPS[b].up) <= WANT.LIP_UNDER_NOSE + TOL, `口ひげが 鼻の下に ${bottom - (L.lipY + LIPS[b].up)} 入る: nose ${nose} ${noseSize} ${noseY} mouthY ${mouthY} beard ${b}`);
    n++;
  }
  assert.equal(n, (countOf('nose') - 1) * 7 * 7 * countOf('mouth') * 7 * 7 * LIP_KINDS.length);
});

/** ほくろを（顔の中心から dx・高さ y。side は右 1・左 -1）に置いたときの余白（絵の図形から測る）: あごのふちまで・めがねの下のふちから・口のふちから（かからない物は Infinity） */
const moleRoom = (side, dx, y, L, shape, mouth, glasses) => {
  const jaw = jawAt(shape, dx + MOLE_R) - (y + MOLE_R);
  const rim = glasses ? y - MOLE_R - (L.eyeY + GLASS_DY + (RIMS[glasses] * GLASS_S) / HEAD_SY) : Infinity;
  const my = y - L.mouthY;
  const m = MOUTHS[mouth];
  let gap = Infinity;
  // 口のふちは、ほくろのある側で測る（左右で形のちがう口でも）
  if (my > m.up * L.mouthS - 2 && my < m.down * L.mouthS + 2) for (const [px, py, pad] of m.pts) gap = Math.min(gap, Math.hypot(dx - side * px * L.mouthS, my - py * L.mouthS) - pad * L.mouthS - MOLE_R);
  return { jaw, rim, gap };
};
/** ほくろが、顔の紙の中・めがねの下のふちより下・口のふちからはなれた所にあるか（絵の図形から測る）。置いた所を返す */
const moleFits = (kind, L, shape, mouth, glasses, who) => {
  const [dot] = moleOf(kind, L);
  const dx = Math.abs(dot.x - 50);
  const room = moleRoom(dot.x < 50 ? -1 : 1, dx, dot.y, L, shape, mouth, glasses);
  assert.ok(room.jaw >= WANT.FACE_MARGIN - TOL, `ほくろが あごのふちに近い: ${who}`);
  assert.ok(room.rim >= WANT.MOLE_GAP - TOL, `ほくろが めがねのふちに近い: ${who}`);
  assert.ok(room.gap >= WANT.MOLE_GAP - TOL, `ほくろと口の間が ${room.gap}: ${who}`);
  return [dx, dot.y];
};

test('置き場所の決まり ④: ほくろは、顔の紙の中・口のふちから MOLE_GAP 以上・めがねの下のふちより MOLE_GAP 以上下（どの輪郭・口・めがね・微調整の端でも、置ける所が見つかる）', () => {
  const ends = [0, 3, 6];
  // めがねは、下のふちの高さがちがう物だけ（同じ高さなら、ほくろの置き場所も同じ）
  const rims = [...new Map(every('glasses').map((kind) => [RIMS[kind].toFixed(3), kind])).values()];
  let n = 0;
  for (const kind of every('mole').slice(1)) for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of ends) for (const mouthY of ends) for (const glasses of rims) for (const eyeY of ends) for (const eyeGap of ends) {
    const L = layout({ ...BASE, mole: kind, shape, mouth, mouthSize, mouthY, glasses, eyeY, eyeGap });
    moleFits(kind, L, shape, mouth, glasses, `mole ${kind} shape ${shape} mouth ${mouth} ${mouthSize} ${mouthY} glasses ${glasses} eyeY ${eyeY} eyeGap ${eyeGap}`);
    n++;
  }
  assert.equal(n, (countOf('mole') - 1) * countOf('shape') * countOf('mouth') * 3 * 3 * rims.length * 3 * 3);
});

test('置き場所の決まり ④: 口のよこのほくろは、置ける所を通りすぎない（左右で形のちがう口でも、ほくろのある側のふちで測る）', () => {
  // のぞむ所は、口の中心から 6.8 外・2.6 下。そこから外へ 0.2 きざみで探す。口のふちは点の列で測るので、0.25 だけ余分にはなす（details.ts）。測り方の差は 0.06 まで
  const [X0, DY, STEP, SLACK, LOOSE] = [6.8, 2.6, 0.2, 0.25, 0.06];
  let [n, moved] = [0, 0];
  for (const kind of [5, 6]) for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of [0, 3, 6]) {
    const L = layout({ ...BASE, mole: kind, shape, mouth, mouthSize });
    const [dot] = moleOf(kind, L);
    const [dx, side] = [Math.abs(dot.x - 50), dot.x < 50 ? -1 : 1];
    n++;
    // 上下へ動いた顔は、ここでは見ない
    if (Math.abs(dot.y - (L.mouthY + DY)) > 1e-6) continue;
    if (dx > X0 + 1e-6) moved++;
    for (let x = X0; x < dx - STEP / 2; x += STEP) {
      const room = moleRoom(side, x, dot.y, L, shape, mouth, 0);
      assert.ok(room.gap < WANT.MOLE_GAP + SLACK + LOOSE || room.jaw < WANT.FACE_MARGIN + LOOSE, `口のよこの ほくろが、置ける所（口の中心から ${x.toFixed(1)}。口との間 ${room.gap.toFixed(3)}）を通りすぎて、${dx.toFixed(1)} に置かれた: mole ${kind} shape ${shape} mouth ${mouth} ${mouthSize}`);
    }
  }
  assert.equal(n, 2 * countOf('shape') * countOf('mouth') * 3);
  assert.ok(moved > 20, `外へ動いた顔が少ない（${moved}）。このテストが 何も確かめていない`);
});

test('置き場所の決まり ⑤: 押し合う物を全部つけても、目・鼻をつまみの限りより上へ押し出さない。①〜④ も成り立つ（めがね×口ひげ×ほくろ×鼻×輪郭×口×微調整の端）', () => {
  const ends = [0, 6];
  // 鼻なし・大きい鼻（いちばん上・いちばん下）・小さい鼻
  const noses = [[0, 3, 3], [8, 6, 0], [8, 6, 6], [5, 0, 0]];
  let [n, moved, apart] = [0, 0, Infinity];
  for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of ends) for (const mouthY of ends) for (const b of [0, ...LIP_BEARDS]) for (const glasses of every('glasses')) for (const eyeY of ends) for (const mole of [0, 3, 5, 7]) for (const [nose, noseSize, noseY] of noses) {
    const L = layout({ ...BASE, shape, mouth, mouthSize, mouthY, beard: b, glasses, eyeY, mole, nose, noseSize, noseY });
    const who = `shape ${shape} mouth ${mouth} ${mouthSize} ${mouthY} beard ${b} glasses ${glasses} eyeY ${eyeY} mole ${mole} nose ${nose} ${noseSize} ${noseY}`;
    assert.ok(L.eyeY >= WANT.EYE_TOP - 1e-9, `目が、つまみのいちばん上より上（${L.eyeY}）: ${who}`);
    assert.ok(L.noseY >= WANT.NOSE_TOP - 1e-9, `鼻が、限りより上（${L.noseY}）: ${who}`);
    const top = Math.min(L.mouthY + MOUTHS[mouth].up * L.mouthS, L.lipY + LIPS[b].up);
    if (glasses) assert.ok(top - (L.eyeY + GLASS_DY + (RIMS[glasses] * GLASS_S) / HEAD_SY) >= WANT.GLASS_GAP - TOL, `めがねと口の間が足りない: ${who}`);
    if (nose) {
      const bottom = L.noseY + NOSES[nose].down * L.noseS;
      assert.ok(L.mouthY + MOUTHS[mouth].up * L.mouthS - bottom >= WANT.FEATURE_GAP - TOL, `鼻と口の間が足りない: ${who}`);
      if (LIPS[b].up < 0) assert.ok(bottom - (L.lipY + LIPS[b].up) <= WANT.LIP_UNDER_NOSE + TOL, `口ひげが 鼻の下に深く入る: ${who}`);
    }
    if (mole) {
      const at = moleFits(mole, L, shape, mouth, glasses, who);
      // あごのほくろが口の下に入らず、よこへ動いた顔: 口のよこのほくろとは、別の所にある
      if (mole === 7 && at[1] - L.mouthY < MOUTHS[mouth].down * L.mouthS + MOLE_R + WANT.MOLE_GAP - TOL) {
        moved++;
        const side = moleFits(5, L, shape, mouth, glasses, who);
        apart = Math.min(apart, Math.hypot(at[0] - side[0], at[1] - side[1]));
      }
    }
    n++;
  }
  assert.equal(n, countOf('shape') * countOf('mouth') * 2 * 2 * (1 + LIP_BEARDS.length) * countOf('glasses') * 2 * 4 * 4);
  // 口とあごの間は、輪郭ごとにいちばん下がった口で測る（上の総なめの中で、口がいちばん低い顔）
  for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of every('mouthSize')) for (const b of [0, ...LIP_BEARDS]) for (const mole of [0, 7]) {
    const L = layout({ ...BASE, shape, mouth, mouthSize, mouthY: 6, beard: b, glasses: 7, eyeY: 6, mole, nose: 8, noseSize: 6, noseY: 6 });
    const room = Math.min(jawRoom(shape, MOUTHS[mouth], L.mouthS, L.mouthY), jawRoom(shape, LIPS[b], 1, L.lipY));
    assert.ok(room >= WANT.FACE_MARGIN - TOL, `口・口ひげと あごのふちの間が ${room}: shape ${shape} mouth ${mouth} ${mouthSize} beard ${b} mole ${mole}`);
  }
  // 輪郭を直してから（まんまるのあごを下げた。shape.test.mjs の輪郭⑥）、この総なめの中にあごのほくろがよこへゆずる顔は無い（いつも口の下に入る）。ゆずる道は残してあるので、起きたときは口のよこのほくろと重ならないことを確かめる
  assert.equal(moved, 0, `あごのほくろが よこへゆずる顔が ${moved} 人（輪郭⑥ が ゆるんでいないか）`);
  if (moved > 0) assert.ok(apart >= 1, `よこへ動いた あごのほくろが、口のよこのほくろと重なる（間 ${apart}）`);
});

test('置き場所の決まり ⑥: 鼻が口を押し下げ、口がほくろを押しても、①③④ が成り立つ（輪郭×鼻×口×口のよこ・あごのほくろ×微調整の両端）', () => {
  const ends = [0, 6];
  let [n, pushed] = [0, 0];
  for (const shape of every('shape')) for (const nose of every('nose').slice(1)) for (const noseSize of ends) for (const noseY of ends) for (const mouth of every('mouth')) for (const mouthSize of ends) for (const mouthY of ends) for (const mole of [5, 6, 7]) {
    const face = { ...BASE, shape, nose, noseSize, noseY, mouth, mouthSize, mouthY, mole };
    const L = layout(face);
    const who = `shape ${shape} nose ${nose} ${noseSize} ${noseY} mouth ${mouth} ${mouthSize} ${mouthY} mole ${mole}`;
    assert.ok(jawRoom(shape, MOUTHS[mouth], L.mouthS, L.mouthY) >= WANT.FACE_MARGIN - TOL, `口が あごのふちに近い: ${who}`);
    assert.ok(L.mouthY + MOUTHS[mouth].up * L.mouthS - (L.noseY + NOSES[nose].down * L.noseS) >= WANT.FEATURE_GAP - TOL, `鼻と口の間が足りない: ${who}`);
    assert.ok(L.noseY >= WANT.NOSE_TOP - 1e-9, `鼻が、限りより上（${L.noseY}）: ${who}`);
    moleFits(mole, L, shape, mouth, 0, who);
    // 鼻を外した顔より口が下がった顔（鼻が口を押した）
    if (L.mouthY > layout({ ...face, nose: 0 }).mouthY + 0.05) pushed++;
    n++;
  }
  assert.equal(n, countOf('shape') * (countOf('nose') - 1) * 2 * 2 * countOf('mouth') * 2 * 2 * 3);
  assert.ok(pushed > 100, `鼻が口を押した顔が少ない（${pushed}）。このテストが 何も確かめていない`);
});

test('目の芯: 点の目（丸・だ円1つの黒目だけの目。光がのっていてもよい。いちばん小さい物も）は、めがねと眉（いちばん下・いちばん傾けた）をいっしょに付けても、9割以上見える', () => {
  // 点の目は、図形から選ぶ（番号を決め打ちにしない）。同じ半径の目は、1つだけ見る
  const radius = (kind) => eyeOf(kind).r[0].r ?? eyeOf(kind).r[0].ry;
  const dots = every('eye').filter((kind) => {
    const [core, ...lights] = eyeOf(kind).r;
    return core.k !== 'p' && core.f && !core.s && lights.every((s) => s.k === 'c' && s.f !== core.f && s.r < 1.5);
  });
  const kinds = [...new Map(dots.map((kind) => [radius(kind), kind])).values()];
  assert.ok(kinds.length >= 5 && Math.min(...kinds.map(radius)) <= 2, `点の目の顔ぶれ: ${kinds.map((k) => `${k}（半径 ${radius(k)}）`).join('・')}`);
  // 目のまわりだけを、細かい格子で塗る（目より下の層は、塗らない）
  const view = { x: 28, y: 36, span: 44 };
  let n = 0;
  for (const eye of kinds) for (const glasses of every('glasses')) for (const eyeGap of [0, 6]) for (const brow of every('brow')) for (const browTilt of [0, 6]) {
    const face = { eye, eyeSize: 0, glasses, eyeGap, brow, browTilt, browY: 6 };
    const made = faceArt({ ...BASE, ...face });
    const keys = made.groups.map((g) => g.key);
    const p = paint(made, 8, view, keys.indexOf('eyeR'));
    for (const key of ['eyeR', 'eyeL']) {
      const i = keys.indexOf(key);
      let [all, seen] = [0, 0];
      p.masks[i].forEach((v, q) => {
        if (!v) return;
        all++;
        if (p.top[q] === i) seen++;
      });
      assert.ok(all > 60 && seen / all >= 0.9, `${key} の芯が ${((seen / all) * 100).toFixed(1)}% しか見えない（${all} 画素）: ${JSON.stringify(face)}`);
    }
    n++;
  }
  assert.equal(n, kinds.length * countOf('glasses') * 2 * countOf('brow') * 2);
});

test('見つかった破綻の顔が、いまは違反なし（めがねと鼻・ひげとえり・おさげとヘッドホン・めがねと口・ほくろ）', () => {
  const faces = [
    // 口ひげが、鼻とめがねの下に消える・めがねを避けた目が上がる・口のよこのほくろが口に近い
    { beard: 2, glasses: 8, eyeGap: 0, eyeY: 6, mouthY: 0, nose: 5, noseSize: 6 },
    { beard: 2, glasses: 2, eyeGap: 1, eyeY: 6, nose: 5, noseSize: 6, noseY: 5, mouth: 16, mouthY: 0 },
    { beard: 3, glasses: 8, eyeY: 6, mouthY: 0 },
    { shape: 8, mouth: 5, mouthSize: 6, mouthY: 6, mole: 5 },
    { nose: 3, noseY: 5, mouth: 14, mouthSize: 6, mouthY: 1 },
    { nose: 2, noseSize: 6, eyeGap: 0, eyeY: 6, glasses: 8, mouth: 19, mouthSize: 6, mouthY: 0 },
    { shape: 5, beard: 7, wear: 3 },
    { shape: 1, beard: 7, wear: 9 },
    { shape: 0, beard: 7, wear: 13 },
    { front: 3, back: 13, hat: 11 },
    { glasses: 7, mouth: 19, mouthSize: 6, mouthY: 0, eyeY: 6 },
    { glasses: 1, mouth: 19, mouthSize: 6, mouthY: 0, eyeY: 6, eyeGap: 0, nose: 2 },
    { mole: 7, mouth: 9 },
    { mole: 1, glasses: 1 },
    // 耳たぶにのる耳かざり（真珠）を、耳をかくす物に数えると「耳が半端」と出てしまう（耳かざりは耳に付ける物）
    { front: 12, back: 15, hat: 16, shape: 3, ear: 0, earring: 5, beard: 11, glasses: 9 },
    { front: 13, back: 0, hat: 14, shape: 9, ear: 1, earring: 5, beard: 7, glasses: 5 },
    { mole: 3, glasses: 7, shape: 2, eyeY: 6, eyeGap: 6 },
    { mole: 5, mouth: 19, mouthSize: 6 },
    // あごのほくろ＋口ひげ＋めがねで、目が前髪の下へ押し上げられる
    { shape: 8, mole: 7, mouth: 9, mouthSize: 6, glasses: 7, beard: 3, front: 20, eyeGap: 6, eye: 22, eyeSize: 0 },
    { shape: 8, beard: 3, mole: 7, glasses: 7, mouth: 9, mouthSize: 6, front: 11, eye: 18, eyeSize: 6 },
    // 目をいちばん上・いちばん外・いちばん大きくすると、流し前髪・コンマヘアの下で6割を割る
    { front: 20, eye: 18, eyeSize: 6, eyeGap: 6, eyeY: 0 },
    { front: 20, eye: 8, eyeSize: 6, eyeGap: 6, eyeY: 0, eyeTilt: 6 },
    { front: 32, eye: 18, eyeSize: 6, eyeGap: 6, eyeY: 0 },
    // 前髪＋めがねのふち＋眉が、目のふちにかかる（埋める紙が隠すのは4割まで・全部数えて3割以上）
    { front: 20, eye: 18, eyeY: 0, eyeGap: 6, eyeSize: 6, eyeTilt: 0, glasses: 6 },
    { shape: 8, front: 20, eye: 18, eyeY: 6, eyeGap: 6, eyeSize: 6, eyeTilt: 0, glasses: 6, mouth: 9, mouthSize: 6, mouthY: 0, beard: 2, mole: 7 },
    { front: 32, eye: 18, eyeY: 0, eyeGap: 6, eyeSize: 6, eyeTilt: 3, glasses: 12, brow: 7, browY: 6, browTilt: 6 },
    // 口ひげがめがねを・めがねがほおのほくろを押し上げる
    { shape: 8, mouth: 9, mouthSize: 6, mouthY: 0, eyeGap: 0, eyeY: 6, mole: 3, beard: 8, glasses: 1 },
    // 左右で形のちがう口（にやり）の、よこのほくろ
    { mouth: 7, mouthSize: 6, mole: 5 },
    { mouth: 7, mouthSize: 6, mole: 6 },
  ];
  for (const face of faces) {
    const found = check(faceArt({ ...BASE, ...face })).filter((v) => ENFORCED.includes(v.rule));
    assert.equal(found.length, 0, `${JSON.stringify(face)}: ${found.map((v) => `${v.rule} ${v.detail}`).join(' / ')}`);
  }
});

test('検査が効いている V9: 口をあごひげの上へ下げると出る。口ひげ（口のすぐ上に付く）では出ない', () => {
  assert.ok(!rules(broken({ beard: 4 }, (g) => g)).includes('V9'));
  const lowered = (face) => broken(face, (g) => g.map((x) => (x.key === 'mouth' ? { ...x, t: `translate(0 6) ${x.t}` } : x)));
  const on = lowered({ beard: 4 }).filter((v) => v.rule === 'V9');
  assert.equal(on.length, 1);
  assert.ok(on[0].where[1] > 70, `違反の場所は あごの上: ${on[0].where}`);
  // 口のまわりの穴から、口を横へ出す
  assert.ok(rules(broken({ beard: 6 }, (g) => g.map((x) => (x.key === 'mouth' ? { ...x, t: `translate(9 0) ${x.t}` } : x)))).includes('V9'));
  // 口ひげだけの顔は、口を下げても出ない（あご・ほおに紙が無い）
  assert.ok(!rules(lowered({ beard: 3 })).includes('V9'));
});

/**
 * 反例の小道具: ふちに山の無い丸い大きな髪（半径 35.5 の丸1枚＝雲の形にする前のアフロ）。うしろ髪の紙をこれに置きかえる。
 * 反例は「帽子より横へ広い丸い髪」で作ってある。いまのアフロ（ふちが山の連なり・帽子の下では山を数え直す）の形によらないようにする
 */
const roundHair = (art) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairBehind' ? { ...g, shapes: [{ k: 'c', x: 50, y: 39.5, r: 35.5, f: g.shapes[0].f }] } : g)) });

test('検査が効いている V12: 帽子の横の丸い切り抜きを外すと出る（アフロ × キャップ・角帽）。丸く収めた絵では出ない。つばの広い帽子・ベレー帽でも出ない', () => {
  for (const hat of [1, 2, 13, 14, 17, 18]) for (const back of [8, 18, 19, 35]) for (const front of [3, 14]) {
    assert.ok(!rules(check(faceArt({ ...BASE, front, back, hat }))).includes('V12'), `front ${front} back ${back} hat ${hat}`);
  }
  for (const hat of [1, 14]) {
    const a = faceArt({ ...BASE, back: 18, hat });
    assert.ok(a.hatClip, `丸い切り抜きが付いていない: hat ${hat}`);
    // 切り抜きを外した絵は、ふちに山の無い丸い髪で作る（いまのアフロは、帽子の下では山を帽子の高さから数え直すので、髪の上のふちがもともと帽子の高さにある）
    const cut = check({ ...roundHair(a), hatClip: undefined }).filter((v) => v.rule === 'V12');
    assert.equal(cut.length, 2, `左右の切り口が出ない: hat ${hat}`);
  }
  for (const hat of [4, 5, 6, 16]) assert.ok(!rules(check(faceArt({ ...BASE, back: 18, hat }))).includes('V12'), `hat ${hat}`);
  // 髪が帽子より横へ出ない顔では、切り抜きは今までどおりの横線
  for (const hat of [1, 2, 13, 18]) assert.equal(faceArt({ ...BASE, front: 3, back: 3, hat }).hatClip, undefined, `hat ${hat}`);
});

test('検査が効いている V12: 水平な切り口と傾いた切り口がまじる絵・帽子の張り出しの下で髪を丸く下げた絵は出る。角帽の板と房の下のあきは出ない', () => {
  // 帽子の外に、幅 4 の水平な切り口が残る（切り口の全体では高さの差が大きいので、全体の高低差だけを見る点検は見のがす）。
  // 切り口は、つばのはし（82）より 4 外まで取る（つばを山のはしまで広げても、反例がつばにかくれない）
  const cap = faceArt({ ...BASE, hat: 1, back: 18 });
  const mixed = { ...cap, hatClip: 'M-40 38.1 H12.07 L13.8 31.6 H86.2 L87.93 38.1 H140 V260 H-40 Z' };
  for (const res of [2, 4, 8]) assert.equal(check(mixed, paint(mixed, res)).filter((v) => v.rule === 'V12' && /水平/.test(v.detail)).length, 2, `res ${res}`);
  // 直す前のキャスケット: 山が帯より外へふくらむのに、帯の角（77.8・高さ 35。枠の座標で 77.66・29.4）から髪を丸く下げていた。山のすぐ下にすき間が見える
  for (const face of [{ front: 0, back: 18 }]) {
    const now = faceArt({ ...BASE, hat: 17, ...face });
    assert.ok(!rules(check(now)).includes('V12'), JSON.stringify(face));
    const prop = face.back === 18 ? roundHair(now) : now;
    const old = { ...prop, hatY: 35, hatClip: hatSide(prop.groups, 1.1 * 35 - 9.1, 77.66) };
    assert.ok(old.hatClip);
    for (const res of [2, 8]) assert.ok(check(old, paint(old, res)).some((v) => v.rule === 'V12' && /すき間/.test(v.detail)), `${JSON.stringify(face)} res ${res}`);
  }
  // 角帽: 板は山より大きく張り出し、房の玉は山の横に下がる。その下のあきは、丸く削った所が帽子にじかにふれないので、すき間ではない
  for (const back of [8, 18, 19, 35]) for (const front of [0, 14]) assert.ok(!rules(check(faceArt({ ...BASE, front, back, hat: 14 }))).includes('V12'), `角帽 front ${front} back ${back}`);
});

test('検査が効いている V10・V11・V12: 肩だけ無い絵の短い首・あごから下へ離れたひげ・高さの差 0.3 の切り口・細いすき間は、2・4・8倍の格子のどれでも出る', () => {
  // V10: 服を 3 上げて、肩の紙だけを外す（首の紙は残る）。肩が無くても、首の長さを見る
  const BODY = ['wearBehind', 'wearUnder', 'torso', 'wearOn', 'wear'];
  const blazer = faceArt({ ...BASE, wear: 9 });
  const lift = (g) => (BODY.includes(g.key) ? { ...g, t: `translate(0 -3)${g.t ? ` ${g.t}` : ''}` } : g);
  const raised = { ...blazer, groups: blazer.groups.map(lift).filter((g) => g.key !== 'torso') };
  for (const res of [2, 4, 8]) assert.ok(check(raised, paint(raised, res)).some((v) => v.rule === 'V10'), `V10 res ${res}`);
  // V11: あごひげ（beard 4）のあごの紙を外し、あごの下の紙を 3 下げる（紙はあるが、あごのふちから下へ離れている）
  const b4 = faceArt({ ...BASE, beard: 4 });
  assert.ok(!rules(check(b4)).includes('V11'));
  const away = { ...b4, groups: b4.groups.filter((g) => g.key !== 'beard').map((g) => (g.key === 'beardOut' ? { ...g, t: `translate(0 3)${g.t ? ` ${g.t}` : ''}` } : g)) };
  for (const res of [2, 4, 8]) assert.ok(check(away, paint(away, res)).some((v) => v.rule === 'V11'), `V11 res ${res}`);
  // V12 (a): 切り口の高さの差が 0.3（粗い格子では 1画素 = 0.5 に丸まり、水平な区間が途中で切れていた）
  const cap = faceArt({ ...BASE, hat: 1, back: 18 });
  const tilt = { ...cap, hatClip: 'M-40 38.1 H12.07 L13.8 31.9 L17 31.6 H83 L86.2 31.9 L87.93 38.1 H140 V260 H-40 Z' };
  for (const res of [2, 4, 8]) assert.equal(check(tilt, paint(tilt, res)).filter((v) => v.rule === 'V12' && /水平/.test(v.detail)).length, 2, `V12 (a) res ${res}`);
  // V12 (b): キャスケットをすその角（78）から丸く下げる。細いすき間（面積 0.36）は、4倍の格子では 2画素にしか見えない。8倍の格子で決める
  const cas = roundHair(faceArt({ ...BASE, hat: 17, back: 18 }));
  const thin = { ...cas, hatY: 35, hatClip: hatSide(cas.groups, 29.4, 78) };
  for (const res of [2, 4, 8]) assert.ok(check(thin, paint(thin, res)).some((v) => v.rule === 'V12' && /すき間/.test(v.detail)), `V12 (b) res ${res}`);
  // いまの絵のベレー帽 × アフロ・パーマ（弧のはじまりの細いあき。面積 0.1）は、どの格子でも出ない（しきい値を下げると、本物の絵を違反と数える）
  for (const back of [18, 19]) {
    const beret = faceArt({ ...BASE, hat: 6, front: 3, back });
    for (const res of [2, 4, 8]) assert.ok(!rules(check(beret, paint(beret, res))).includes('V12'), `ベレー帽 back ${back} res ${res}`);
  }
});

test('検査が効いている V11: あごのひげの紙を外すと出る（選んだのに消えた絵）。あごの紙があごのふちに届かないと出る。口ひげだけ・ひげなしでは出ない', () => {
  for (const beard of [1, 4, 5, 6, 7, 8, 9, 10, 11, 12]) assert.ok(!rules(broken({ beard }, (g) => g)).includes('V11'), `beard ${beard}`);
  const gone = broken({ beard: 8 }, (g) => g.filter((x) => x.key !== 'beard' && x.key !== 'beardOut'));
  assert.ok(gone.some((v) => v.rule === 'V11' && /紙が無い/.test(v.detail)));
  for (const beard of [4, 6, 9, 10]) {
    // あごの下へ出る厚みを外し、あごの紙を、鼻の下の小さな紙に置きかえる（ひげの紙はあるのに、あごのふちに届かない絵）
    const up = broken({ beard }, (g) => g.filter((x) => x.key !== 'beardOut').map((x) => (x.key === 'beard' ? { ...x, shapes: [{ k: 'e', x: 50, y: 63, rx: 4, ry: 1.2, f: '#333333' }] } : x)));
    assert.ok(up.some((v) => v.rule === 'V11' && /届いていない/.test(v.detail)), `上へずらした beard ${beard}`);
  }
  for (const beard of [0, 2, 3]) assert.ok(!rules(broken({ beard }, (g) => g.filter((x) => x.key !== 'beard'))).includes('V11'), `beard ${beard}`);
  // 反例: 長いひげ（首にかかる紙 beardNeck がある）の、あごの紙だけが消えた絵。首の紙はあごのひげに数えない
  const long = faceArt({ ...BASE, beard: 7 });
  assert.ok(long.groups.some((g) => g.key === 'beardNeck'));
  const noChin = { ...long, groups: long.groups.filter((g) => g.key !== 'beard' && g.key !== 'beardOut') };
  for (const res of [2, 4, 8]) assert.ok(rules(check(noChin, paint(noChin, res))).includes('V11'), `res ${res}`);
  // 反例: めがねに押されて口が下がり、あごひげの場所が無くなった顔・大きい口で穴があごを越えた顔
  for (const face of [{ shape: 8, beard: 8, mouth: 9, mouthY: 3, mouthSize: 3, glasses: 7 }, { shape: 3, beard: 9, mouth: 10, mouthY: 4, mouthSize: 6 }, { shape: 8, beard: 1, mouth: 10, mouthY: 0, mouthSize: 6 }]) {
    assert.ok(!rules(broken(face, (g) => g)).includes('V11'), JSON.stringify(face));
  }
});

test('検査が効いている V10: 服を上げてあごの下の首を短くすると出る。肩の紙があごにかかると出る。首の紙が消えると出る。首を包む服（タートル）では、えりがあごの下まで上がっても出ない', () => {
  const BODY = ['wearBehind', 'wearUnder', 'torso', 'wearOn', 'wear'];
  const raised = (face, dy) => broken(face, (g) => g.map((x) => (BODY.includes(x.key) ? { ...x, t: `translate(0 ${-dy})${x.t ? ` ${x.t}` : ''}` } : x)));
  for (const wear of [0, 4, 9, 11]) assert.ok(!rules(broken({ wear }, (g) => g)).includes('V10'), `wear ${wear}`);
  // えりのある服: えりを 3 上げると、あごの下の首が下限より短くなる
  const short = raised({ wear: 9 }, 3).filter((v) => v.rule === 'V10');
  assert.equal(short.length, 1);
  assert.match(short[0].detail, /首が .* 続けて見えない/);
  // Tシャツ: 肩の紙を、あごにかかるまで上げる
  assert.ok(raised({ wear: 0 }, 13).some((v) => v.rule === 'V10' && /肩の紙にのっている/.test(v.detail)));
  // タートルネック・マフラー: えりはあごの下まで上がっている。首は見えなくてよい
  for (const wear of [6, 17]) for (const shape of [0, 4, 7]) assert.ok(!rules(broken({ wear, shape }, (g) => g)).includes('V10'), `wear ${wear} × shape ${shape}`);
  // 長いひげが首をかくすのは、首が見えているのと同じに数える
  assert.ok(!rules(broken({ beard: 7, wear: 9 }, (g) => g)).includes('V10'));
  // 反例: 首と肩の紙が両方とも消えた絵（肩が無いと首を見ずに終わらない）
  assert.ok(rules(broken({}, (g) => g.filter((x) => x.key !== 'neck' && x.key !== 'torso'))).includes('V10'));
  // 首の紙そのものが消えた絵: 首を包まない服（Tシャツ・パーカー・ブレザー）では出る。首を包む服（タートル）では出ない
  const noNeck = (face) => broken(face, (g) => g.filter((x) => x.key !== 'neck'));
  for (const wear of [0, 5, 9]) assert.ok(noNeck({ wear }).some((v) => v.rule === 'V10' && /首の紙が無い/.test(v.detail)), `首の紙を外した wear ${wear}`);
  assert.ok(!rules(noNeck({ wear: 6 })).includes('V10'));
});

test('点検する組み合わせを全部流す。ENFORCED の決まりは、違反 0 件。描いた位置は、layout のとおり', async () => {
  const list = combos();
  // 手分けして同時に流す（1人ずつ、担当の番号を飛ばし飛ばしに見る。結果は、1人で順に流したときと同じ）
  const hands = Math.max(1, Math.min(8, availableParallelism() - 2));
  const parts = await Promise.all(Array.from({ length: hands }, (_, at) => sweep(at, hands)));
  assert.equal(parts.reduce((sum, r) => sum + r.seen, 0), list.length, '点検した人数が、組み合わせの数とちがう');
  const names = Object.keys(RULES);
  const sets = [...new Set(list.map((c) => c.set))];
  const bad = parts.flatMap((r) => r.bad);
  console.log(`違反のある顔の数（全部で ${list.length} 人。集合 ${sets.map((s) => `${s}=${list.filter((c) => c.set === s).length}`).join(' ')}）`);
  for (const r of names) console.log(`${r} ${sets.map((s) => `${s} ${parts.reduce((sum, p) => sum + (p.faces[`${r}/${s}`] ?? 0), 0)}`).join(' / ')} … ${RULES[r]}`);
  assert.equal(bad.length, 0, `決まりの違反が ${bad.length} 件:\n${bad.slice(0, 10).join('\n')}`);
});

test('控えとの比べ方: 前からある種類の分は、種類が増えても ぴったり同じ。1人でも入れ替わったら落ちる', () => {
  const kept = { A: '10:ab', I: '3000人 3000:cd' };
  assert.deepEqual(compare(kept, kept), []);
  assert.equal(compare(kept, { ...kept, A: '10:ac' }).length, 1, '同じ人数の、別の顔');
  assert.equal(compare(kept, { I: kept.I }).length, 1, '集合が消えた');
  assert.equal(compare(kept, { ...kept, B: '1:ab' }).length, 1, '控えに無い集合');
  assert.equal(compare(kept, { ...kept, I: '3000人 3000' }).length, 1, '合い印の無い値は、同じと見なさない');
  // 乱数の集合は、種類が増えると別の顔になる。控えを取った時の数で作り直せば、同じ列に戻る
  const kinds = Object.fromEntries(Object.keys(BASE).map((part) => [part, countOf(part)]));
  assert.deepEqual(diceFaces(kinds), combos().filter((c) => c.set === 'I').map((c) => c.face));
  assert.notDeepEqual(diceFaces({ ...kinds, hat: kinds.hat + 1 }), diceFaces(kinds));
});
