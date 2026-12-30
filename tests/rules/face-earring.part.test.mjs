// 役割: 「形の決まり」の契約テスト。耳かざりの付き方と形。耳かざり 1 種 × 標準の台（耳・輪郭の全部、肌・背景の色）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-earring.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { EAR_NAMES, ears as earsOf, HEAD_T, headPath, lobe, SHAPE_NAMES } from '../../src/core/base.ts';
import { earring, EARRING_NAMES } from '../../src/core/details.ts';
import { dot as dotOf, fill as fillOf, line as lineOf, mix, pathPoints } from '../../src/core/geom.ts';
import { BGS, INK, SKINS, WHITE } from '../../src/core/palette.ts';
import { every, lumaOf } from './lib/face-paint.mjs';
import { HOOPS } from './lib/face-tags.mjs';

/** 粒の耳かざりが、ほおの紙に かかってよい割合（小さい耳 × ほおの広い輪郭では、見えている耳たぶが 粒と同じ はばしか無い） */
const STUD_ON_CHEEK = 0.25;

/** 粒のまわりに残す 耳たぶ（枠の座標） */
const LOBE_LEFT = 0.15;
const EAR_BOX = { x: 62, y: 40, span: 30 };
const EAR_RES = 16;
const earPaint = (shapes) => raster(shapes, HEAD_T, EAR_RES, EAR_BOX);

/** 右の耳の耳かざり shapes の悪い所。hang = 耳たぶから下がる物（輪） */
function earringFlaws(shapes, earKind, shape, hang) {
  const size = EAR_BOX.span * EAR_RES;
  const [own, ear, head] = [earPaint(shapes), earPaint(earsOf(earKind, '#fff', '#fff')), earPaint([fillOf(headPath(shape), '#fff')])];
  const skin = (q) => ear[q] || head[q];
  const pad = Math.round(LOBE_LEFT * EAR_RES);
  let [all, cheekOn, out, off] = [0, 0, 0, 0];
  own.forEach((v, q) => {
    if (!v) return;
    all++;
    if (head[q]) cheekOn++;
    if (!skin(q)) out++;
    if (!(skin(q + pad) && skin(q - pad) && skin(q + pad * size) && skin(q - pad * size))) off++;
  });
  const found = [];
  if (hang) {
    const share = out / all;
    // 輪の上のはし（穴の所。高さ 0.5）は おおかた 耳たぶの上・残りの多くは 耳たぶの下へ出る
    const topRow = Math.floor(own.findIndex((v) => v) / size);
    let [near, float] = [0, 0];
    own.forEach((v, q) => { if (v && q < (topRow + EAR_RES / 2) * size) { near++; if (!skin(q)) float++; } });
    if (float / near > 0.25 || share < 0.25) found.push(`輪が、耳たぶを通って 下がっていない（穴の所で 耳の外 ${(float / near).toFixed(2)}・全体で ${share.toFixed(2)}）`);
    return found;
  }
  if (off) found.push('耳たぶから はみ出す・ふちに ふれる');
  if (cheekOn / all > STUD_ON_CHEEK) found.push(`ほおに かかる（${(cheekOn / all).toFixed(2)}）`);
  return found;
}

test('耳かざり①粒と真珠は 耳たぶの中に おさまり、輪は 耳たぶを通って 下がる（耳かざりの全部 × 耳 × 輪郭）［F281］', () => {
  for (const kind of every('earring').slice(1)) for (const ear of every('ear')) for (const shape of every('shape')) {
    const right = earring(kind, ...lobe(ear, shape));
    assert.deepEqual(earringFlaws(right, ear, shape, EARRING_NAMES[kind].includes('リング')), [], `${EARRING_NAMES[kind]}・耳 ${EAR_NAMES[ear]}・輪郭 ${SHAPE_NAMES[shape]}`);
  }
});

test('検査が効いている 耳かざり①: 耳の 外の下の角に置いた粒・耳の下に浮く玉・耳の前に貼った輪・耳の下に浮く輪は出る［F281］', () => {
  assert.match(earringFlaws([dotOf(76.7, 61.2, 1.3, '#dd0')], 0, 0, false).join(), /はみ出す/);
  assert.match(earringFlaws([dotOf(76.7, 63.4, 1.6, '#dd0')], 0, 0, false).join(), /はみ出す/);
  assert.match(earringFlaws([{ k: 'c', x: 76.5, y: 57.5, r: 1.8, s: '#dd0', w: 0.9 }], 0, 0, true).join(), /通って/);
  assert.match(earringFlaws([{ k: 'c', x: 77, y: 65, r: 1.8, s: '#dd0', w: 0.9 }], 0, 0, true).join(), /通って/);
});

/** 耳たぶの 見えている所（ほおの ふち〜耳の外のふち）の中での、粒の中心の位置。0 = ほおの ふち・1 = 耳の外のふち */
function lobeSpot(shapes, ear, shape) {
  const n = EAR_BOX.span * EAR_RES;
  const [own, earOn, head] = [earPaint(shapes), earPaint(earsOf(ear, '#fff', '#fff')), earPaint([fillOf(headPath(shape), '#fff')])];
  let [sx, sy, c] = [0, 0, 0];
  own.forEach((v, q) => { if (v) { sx += q % n; sy += Math.floor(q / n); c++; } });
  const [cx, row] = [sx / c, Math.round(sy / c)];
  const free = Array.from({ length: n }, (_, x) => x).filter((x) => earOn[row * n + x] && !head[row * n + x]);
  return (cx - free[0]) / (free.at(-1) - free[0]);
}

test('耳かざり②粒と真珠は、耳たぶの まん中に付く（外のふちに寄らない。耳の全部 × 輪郭の全部）［F281］', () => {
  for (const kind of every('earring').slice(1)) if (!EARRING_NAMES[kind].includes('リング')) for (const ear of every('ear')) for (const shape of every('shape')) {
    const at = lobeSpot(earring(kind, ...lobe(ear, shape)), ear, shape);
    assert.ok(at > 0.2 && at < 0.69, `${EARRING_NAMES[kind]}・耳 ${EAR_NAMES[ear]}・輪郭 ${SHAPE_NAMES[shape]}: ${at.toFixed(2)}`);
  }
  assert.ok(lobeSpot([dotOf(77.45, 58.9, 1.05, '#dd0')], 0, 0) > 0.69 * 1.02, `反例: ふちに寄った粒 ${lobeSpot([dotOf(77.45, 58.9, 1.05, '#dd0')], 0, 0).toFixed(2)}`);
});

/** 輪の いちばん下は、穴（輪の上のはし）の 真下: 横のずれ（頭の座標） */
const hoopLean = (d) => { const pts = pathPoints(d, 60).flat(); const low = pts.reduce((a, b) => (b[1] > a[1] ? b : a)); return Math.abs(low[0] - pts[0][0]); };

test('耳かざり③輪は、耳たぶの まん中の穴から 真下へ ぶら下がる（外へ ずれない）・切れ目が見えない（C の形の金具に見えない）［F283］', () => {
  // 切れ目: 輪の内がわ（輪で囲まれた所）が、外と つながっていない
  const closed = (sh) => { const n = EAR_BOX.span * EAR_RES; const on = earPaint([sh]); const seen = new Uint8Array(on.length); const list = [0]; seen[0] = 1; for (let k = 0; k < list.length; k++) for (const d of [1, -1, n, -n]) { const q = list[k] + d; if (q >= 0 && q < on.length && !on[q] && !seen[q]) { seen[q] = 1; list.push(q); } } return on.some((v, q) => !v && !seen[q]); };
  for (const kind of HOOPS) assert.ok(closed(earring(kind, ...lobe(0, 0))[0]), `${EARRING_NAMES[kind]} に 切れ目がある`);
  assert.ok(!closed(lineOf('M76.5 59.7 A2.1 2 0 1 1 74.5 62.2', '#dd0', 0.8)), '反例: C の形');
  for (const kind of HOOPS) for (const ear of every('ear')) for (const shape of every('shape')) for (const sh of earring(kind, ...lobe(ear, shape))) assert.ok(hoopLean(sh.d) < 0.4, `${EARRING_NAMES[kind]}・${EAR_NAMES[ear]}: ${hoopLean(sh.d).toFixed(2)}`);
  for (const kind of HOOPS) for (const ear of every('ear')) for (const shape of every('shape')) {
    const [x, y] = pathPoints(earring(kind, ...lobe(ear, shape))[0].d).flat()[0];
    const at = lobeSpot([dotOf(x, y, 0.3, '#dd0')], ear, shape);
    assert.ok(at > 0.2 && at < 0.69, `穴の位置: ${EARRING_NAMES[kind]}・耳 ${EAR_NAMES[ear]}・輪郭 ${SHAPE_NAMES[shape]}: ${at.toFixed(2)}`);
  }
  assert.ok(hoopLean('M76 59 C79 59 80 62 78 63.4 C77 64 75.6 63.6 75 62.6') > 0.4 * 1.05, '反例: 外へ ずれた輪');
});

test('耳かざり④輪は、耳たぶの穴に 金具の粒がある（耳の角に はりつけたように 見えない）・真珠は 銀の粒より 大きく 白い［F284］', () => {
  /** 輪の いちばん上の 1 の間に見える はばが、輪の線だけのときより 広い所（粒のふくらみ） */
  const bead = (shapes) => shapes.length > 1 && shapes[1].w > shapes[0].w * 1.4 && Math.abs(pathPoints(shapes[1].d).flat()[0][0] - pathPoints(shapes[0].d).flat()[0][0]) < 0.05 && Math.abs(pathPoints(shapes[1].d).flat()[0][1] - pathPoints(shapes[0].d).flat()[0][1]) < 0.4;
  for (const kind of HOOPS) assert.ok(bead(earring(kind, ...lobe(0, 0)).slice(0, 2)), EARRING_NAMES[kind]);
  assert.ok(!bead([lineOf('M76 59 A2 2 0 1 1 76 63 A2 2 0 1 1 76 59 Z', '#dd0', 0.75)]), '反例: 輪だけ');
  const [stud, pearl] = [earring(2, ...lobe(0, 0))[0], earring(5, ...lobe(0, 0))[0]];
  assert.ok(pearl.rx > stud.rx * 1.2 && lumaOf(pearl.f) > lumaOf(stud.f) + 25, `${pearl.rx} / ${stud.rx}・${lumaOf(pearl.f).toFixed(0)} / ${lumaOf(stud.f).toFixed(0)}`);
});

test('耳かざり⑤輪は、粒の 少し下に ぶら下がる（粒が 輪に くっついて、石の付いた指輪・ドアの たたき輪に見えない。耳の全部 × 輪郭の全部）［F284］', () => {
  /** 粒の下のはしと 輪の上のはしの すき間 */
  const gap = ([ring, bead]) => { const ys = pathPoints(ring.d, 60).flat().slice(1).map((p) => p[1]); return Math.min(...ys) - ring.w / 2 - (pathPoints(bead.d).flat()[0][1] + bead.w / 2); };
  const all = HOOPS.flatMap((kind) => every('ear').flatMap((ear) => every('shape').map((shape) => earring(kind, ...lobe(ear, shape)))));
  for (const shapes of all) assert.ok(gap(shapes) > 0.15 && gap(shapes) < 0.6, `すき間 ${gap(shapes).toFixed(2)}`);
  const old = [{ k: 'p', d: 'M76.4 60 A2 2 0 1 1 76.4 64 A2 2 0 1 1 76.4 60 Z', s: '#dd0', w: 0.75 }, lineOf('M76.4 60 L76.4 60.02', '#dd0', 1.25)];
  assert.ok(gap(old) < 0, '反例: 輪の上に のった粒');
});
const RING_STANDS = 40; // 銀の輪と 地の 明るさの差

test('耳かざり⑧銀の輪は、どの肌・どの背景の上でも、ふちか 中の どちらかが はっきり違う明るさ（小さく見たとき 背景に とけない）［F285］', () => {
  /** 輪の線に見える色ごとの、地との 明るさの差の いちばん大きい物を、地の全部で見た いちばん小さい値 */
  const stands = (colors) => Math.min(...[...SKINS, ...BGS].map((ground) => Math.max(...colors.map((c) => Math.abs(lumaOf(c) - lumaOf(ground))))));
  const ring = earring(4, ...lobe(0, 0)).filter((sh) => sh.d.includes('A'));
  assert.ok(stands(ring.map((sh) => sh.s)) > RING_STANDS, `${stands(ring.map((sh) => sh.s)).toFixed(0)}`);
  assert.ok(stands(['#C4C9D0']) < RING_STANDS * 0.5, `反例: 銀 1色の輪 ${stands(['#C4C9D0']).toFixed(0)}`);
  // こい ふちは、中の明るい線の 両側に 同じ太さで 見える
  const widths = [...new Set(ring.map((sh) => sh.w))].sort((a, b) => b - a);
  assert.ok(widths.length === 2 && widths[0] - widths[1] >= 0.3 && widths[1] >= 0.5, `${widths}`);
});
const RIM_DARK = 105; // 銀の輪の 中と ふちの 明るさの差。これより うすい ふちは、96px で 中の銀と まざって 青・灰の背景と 同じ明るさになる（0.6 の こさで 測って、輪の下半分が 前より 弱くなった）

test('耳かざり⑨銀のリングの 粒は ふちの無い 1つの玉（小さな輪・鎖に見えない）・銀の色は 銀のピアスと 同じ・輪の ふちは 中より はっきり こい（小さい表示で 背景に とけない）［F284］', () => {
  const flaws = (shapes, stud) => {
    const right = shapes.filter((sh) => pathPoints(sh.d).flat()[0][0] > 50);
    const [rings, beads] = [right.filter((sh) => sh.d.includes('A')), right.filter((sh) => !sh.d.includes('A'))];
    const [outer, inner] = [...rings].sort((a, b) => b.w - a.w);
    return [beads.length !== 1 && '粒に ふち', [...beads, inner].some((sh) => sh.s !== stud) && 'ちがう銀', lumaOf(inner.s) - lumaOf(outer.s) < RIM_DARK && 'ふちが うすい'].filter(Boolean);
  };
  const stud = earring(2, ...lobe(0, 0))[0].f;
  assert.deepEqual(flaws(earring(4, ...lobe(0, 0)), stud), []);
  const now = earring(4, ...lobe(0, 0));
  const [edge, light] = [mix(stud, INK, 0.5), mix(stud, WHITE, 0.3)];
  const ring = now.filter((sh) => sh.d.includes('A'));
  const bead = now.filter((sh) => !sh.d.includes('A'));
  const old = [...ring.map((sh) => ({ ...sh, s: sh.w > 0.9 ? edge : light, w: sh.w > 0.9 ? 1 : 0.6 })), ...bead.map((sh) => ({ ...sh, s: edge })), ...bead.map((sh) => ({ ...sh, s: light, w: sh.w - 0.4 }))];
  assert.deepEqual(flaws(old, stud), ['粒に ふち', 'ちがう銀', 'ふちが うすい'], '反例: 直す前');
});

/** 真珠の 玉の中の 暗い 画素（玉より 明るさが 20 より 暗い）の 数: [右下の 4 分の 1・それより ほか]（片方の耳の 紙の 列） */
const pearlShade = ([ball, ...rest]) => {
  const box = { x: ball.x - 2, y: ball.y - 2, span: 4 };
  const res = 64;
  const n = box.span * res;
  const tone = new Float64Array(n * n).fill(lumaOf(ball.f));
  const on = raster([ball], undefined, res, box);
  for (const sh of rest) raster([sh], undefined, res, box).forEach((v, q) => { if (v) tone[q] = lumaOf(sh.f ?? sh.s); });
  const out = [0, 0];
  on.forEach((v, q) => { if (v && tone[q] < lumaOf(ball.f) - 20) out[q % n >= n / 2 && Math.floor(q / n) >= n / 2 ? 0 : 1]++; });
  return out;
};

/** 真珠が 肌から 見分けられる 明るさの差（玉か 影の どちらか。肌の全部で いちばん 小さい値） */
const pearlStands = (papers) => Math.min(...SKINS.map((skin) => Math.max(...papers.map((sh) => Math.abs(lumaOf(sh.f ?? sh.s) - lumaOf(skin))))));

test('耳かざり⑩真珠は 線で 一周 かこまれない: 影は 玉の 右下だけの 三日月（上半分・左半分に 暗い 画素が 無い）・玉は 白く、どの肌の 上でも 玉か 影が 見える（左右の 耳・耳の全部）［F286］', () => {
  for (const ear of every('ear')) {
    const papers = earring(EARRING_NAMES.indexOf('パール'), ...lobe(ear, 0));
    const half = papers.length / 2;
    for (const side of [papers.slice(0, half), papers.slice(half)]) {
      const [low, other] = pearlShade(side);
      assert.ok(low > 150 && other === 0, `右下 ${low}・ほか ${other}`);
      assert.ok(lumaOf(side[0].f) >= 245, `玉の 明るさ ${lumaOf(side[0].f).toFixed(0)}`);
      assert.ok(pearlStands(side) >= 28, `肌との 差 ${pearlStands(side).toFixed(0)}`);
    }
  }
});

test('検査が効いている 耳かざり⑩: 玉の まわりを 一周する 線（直す前）は 出る［F286］', () => {
  const [x, y] = lobe(0, 0);
  const old = [{ k: 'e', x, y, rx: 1.35, ry: 1.15, f: '#ece5d5' }, { k: 'e', x, y, rx: 1.21, ry: 1.01, s: '#9c8e7b', w: 0.28 }];
  assert.ok(pearlShade(old)[1] > 1000);
  assert.ok(lumaOf(old[0].f) < 245);
});
