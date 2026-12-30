// 役割: 「形の決まり」の契約テスト。鼻の形（中心・塗り・線の太さ・小鼻・鼻先）。鼻 1 種ずつで合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-nose.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nose as noseOf, NOSE_NAMES } from '../../src/core/features.ts';
import { fill as fillOf, line as lineOf } from '../../src/core/geom.ts';
import { colorsOf, edges, every, lumps, P_RES, P_SIZE, partArea } from './lib/face-paint.mjs';
import { FRONT_NOSES } from './lib/face-tags.mjs';

/** 鼻の形: { off: 左右対称の形なら 中心のずれ（対称でなければ 0）, tall: 高さ ÷ はば, mid: 半分の高さでの はば } */
function noseForm(shapes) {
  const on = colorsOf(shapes).map((c) => c !== null);
  const px = [];
  on.forEach((v, q) => { if (v) px.push([q % P_SIZE, Math.floor(q / P_SIZE)]); });
  const [x0, x1] = [Math.min(...px.map((p) => p[0])), Math.max(...px.map((p) => p[0]))];
  const [y0, y1] = [Math.min(...px.map((p) => p[1])), Math.max(...px.map((p) => p[1]))];
  const same = px.filter(([x, y]) => on[y * P_SIZE + (x0 + x1 - x)]).length / px.length;
  const mid = px.filter((p) => p[1] === (y0 + y1) >> 1).length / P_RES;
  return { off: same > 0.93 ? (x0 + x1 + 1) / 2 / P_RES - 10 : 0, tall: (y1 - y0 + 1) / (x1 - x0 + 1), mid };
}
const NOSE_OFF = 0.06;
const noseBad = ({ off, tall, mid }) => Math.abs(off) > NOSE_OFF || (tall > 1.7 && mid > 1.3);

test('顔⑤左右対称の鼻は 顔の中心にある・長くて太い 塗りの三角（にんじん）にしない［F262］', () => {
  for (const kind of every('nose').slice(1)) {
    const form = noseForm(noseOf(kind, '#aa6644'));
    assert.ok(!noseBad(form), `鼻 ${kind} ${NOSE_NAMES[kind]}: ${JSON.stringify(form)}`);
  }
  const carrot = (dx) => [{ k: 'p', d: `M${dx} -4.4 L${dx + 1.4} 1.5 Q${dx} 2.2 ${dx - 1.4} 1.5 Z`, f: '#aa6644', s: '#aa6644', w: 0.5 }];
  assert.ok(noseBad(noseForm(carrot(0))), '検査が効いている: 長い三角は出る');
  assert.ok(Math.abs(noseForm(carrot(0.2)).off) > NOSE_OFF, '検査が効いている: 中心のずれは出る');
});

test('顔⑪鼻は、濃い べた塗りにしない（塗る鼻は すける）・鼻先の弧だけの鼻には 両わきの小鼻がある（口に見えない）［F263］', () => {
  const flaws = (shapes) => {
    const found = [];
    if (shapes.some((sh) => sh.f && sh.f !== 'none' && sh.o === undefined && partArea([sh]) > 4)) found.push('濃い べた塗り');
    // 左右対称の線の鼻: 口と同じ 1本の U・弧だけに しない（いちばん外の はしが、まん中の弧より 上で 別に ふくらむ＝下のふちに 谷が 2つ以上）
    const top = colorsOf(shapes);
    if (shapes.every((sh) => !sh.f || sh.f === 'none')) {
      const low = Array.from({ length: P_SIZE }, (_, x) => { for (let y = P_SIZE - 1; y >= 0; y--) if (top[y * P_SIZE + x]) return y; return -1; });
      const mirror = low.every((y, x) => Math.abs(y - low[P_SIZE - 1 - x]) <= 2);
      const steps = low.filter((y) => y >= 0).map((y, i, a) => Math.sign(a[Math.min(a.length - 1, i + 3)] - y)).filter((v) => v);
      const turns = steps.filter((v, i) => i && v !== steps[i - 1]).length;
      if (mirror && turns < 3) found.push('口に見える 1本の弧');
    }
    return found;
  };
  for (const kind of every('nose').slice(1)) assert.deepEqual(flaws(noseOf(kind, '#C98')), [], `鼻 ${kind} ${NOSE_NAMES[kind]}`);
  assert.deepEqual(flaws([fillOf('M0 -2.4 L2 1.4 Q0 2.4 -2 1.4 Z', '#C98')]), ['濃い べた塗り']);
  assert.deepEqual(flaws([lineOf('M-1.7 -0.4 C-1.7 1.9 1.7 1.9 1.7 -0.4', '#C98', 0.9)]), ['口に見える 1本の弧']);
});

test('顔⑰鼻: 線の太さが そろう・小鼻のある鼻は 横に広すぎない（ひげ・いかりに見えない）・さんかくの 横の辺は 内へ へこまない［F263］', () => {
  const widths = (shapes) => shapes.filter((sh) => sh.s && (!sh.f || sh.f === 'none')).map((sh) => sh.w);
  for (const kind of every('nose')) for (const w of widths(noseOf(kind, '#C98'))) assert.ok(w >= 0.6 && w <= 0.75, `鼻 ${kind} ${NOSE_NAMES[kind]}: 線の太さ ${w}`);
  assert.ok(widths([lineOf('M0 -2 V1', '#C98', 0.85)])[0] > 0.75);
  const span = (shapes) => { const c = edges(colorsOf(shapes)); return c.at(-1)[0] - c[0][0]; };
  for (const kind of every('nose')) if (kind) assert.ok(span(noseOf(kind, '#C98')) < 5.8, `鼻 ${kind}: はば ${span(noseOf(kind, '#C98')).toFixed(2)}`);
  assert.ok(span([lineOf('M-2.5 -0.1 C-3.1 0.9 -2.3 1.4 -1.6 0.8 C-1.1 2.1 1.1 2.1 1.6 0.8 C2.3 1.4 3.1 0.9 2.5 -0.1', '#C98', 0.7)]) > 5.8, '反例: 横に広い だんご鼻');
  /** 塗りの、上から 35% の高さでの はば ÷ 80% の高さでの はば */
  const waist = (sh) => { const top = colorsOf([sh]); const rows = []; for (let y = 0; y < P_SIZE; y++) { let c = 0; for (let x = 0; x < P_SIZE; x++) if (top[y * P_SIZE + x]) c++; if (c) rows.push(c); } return rows[Math.floor(rows.length * 0.35)] / rows[Math.floor(rows.length * 0.8)]; };
  const cone = noseOf(6, '#C98').find((sh) => sh.f && sh.f !== 'none');
  assert.ok(waist(cone) > 0.52, waist(cone).toFixed(2));
  assert.ok(waist(fillOf('M0 -2.1 C0.8 -1.8 0.7 -0.4 1.8 0.3 C2.9 1.1 1.9 2 0.9 1.5 Q0 2.2 -0.9 1.5 C-1.9 2 -2.9 1.1 -1.8 0.3 C-0.7 -0.4 -0.8 -1.8 0 -2.1 Z', '#C98')) < 0.52 * 0.95, '反例: とんがり帽子');
});

/** 部品の座標の紙・線 */
/** 部品の座標の 点の色 */
const colorAt = (top, x, y) => top[Math.floor((y + 10) * P_RES) * P_SIZE + Math.floor((x + 10) * P_RES)];

test('顔⑲鼻: さんかくの 中は 塗らない（皿に のった山に見えない）。まるい・にっこりの 形は 顔㉚ が 見る（小鼻の間に 鼻先の弧が あって 1 つの鼻に まとまる 作りに 変えた。3 つ・2 つに 分けると かっこ・切れた輪に 見えた ＝ 再点検 12 回目）［F264］', () => {
  const cone = noseOf(6, '#C98');
  /** さんかくの 中（小鼻の間の 上半分）に 色がある・すける紙がある */
  const filled = (shapes) => shapes.some((sh) => sh.o !== undefined) || [-0.5, 0, 0.5].some((x) => [-1, -0.4, 0.4].some((y) => colorAt(colorsOf(shapes), x, y) !== null));
  assert.ok(!filled(cone));
  assert.ok(filled([{ k: 'p', d: 'M0 -2.1 C0.7 -2.1 1 -1.4 1.5 -0.4 C1.9 0.4 2.3 0.8 2.1 1.3 C1.9 1.7 1 1.7 0 1.7 C-1 1.7 -1.9 1.7 -2.1 1.3 C-2.3 0.8 -1.9 0.4 -1.5 -0.4 C-1 -1.4 -0.7 -2.1 0 -2.1 Z', f: '#C98', o: 0.25 }]), '反例: うすく塗った 山');
});
const noseSheet = (d) => ({ k: 'p', d, f: '#C98', s: '#C98', w: 0.3 });

/** 直す前の だんご鼻（鼻先の三日月と 左右の小鼻）・にっこり（左右の小鼻だけ） */
const OLD_ROUND = ['M-1.65 0.4 C-1.45 2.65 1.45 2.65 1.65 0.4 C1.2 1.65 -1.2 1.65 -1.65 0.4 Z', 'M-2.1 -1 C-2.85 -0.5 -2.85 0.2 -2.4 0.55 C-2.5 0 -2.45 -0.5 -2.1 -1 Z M2.1 -1 C2.85 -0.5 2.85 0.2 2.4 0.55 C2.5 0 2.45 -0.5 2.1 -1 Z'].map(noseSheet);
const OLD_SMILE = [lineOf('M-1.15 -0.7 C-1.75 -0.05 -1.68 0.95 -0.86 0.95 M1.15 -0.7 C1.75 -0.05 1.68 0.95 0.86 0.95', '#C98', 0.65)];

/** 高さ y の行で、色のある所の [左, 右] の列 */
const spansAt = (top, y) => { const row = Math.floor((y + 10) * P_RES) * P_SIZE; const out = []; for (let x = 0; x < P_SIZE; x++) if (top[row + x] !== null) { if (x && top[row + x - 1] !== null) out.at(-1)[1] = (x + 1) / P_RES - 10; else out.push([x / P_RES - 10, (x + 1) / P_RES - 10]); } return out; };

test('顔㉚正面の鼻（まるい・さんかく・にっこり）は、左右の鼻すじから 小鼻を回って 鼻先の下で つながる 1つの形（小さい口・鼻輪・かっこ・切れた輪に見えない）・3つは 見分けられる［F264］', () => {
  const flaws = (shapes) => {
    const top = colorsOf(shapes);
    const bridge = spansAt(top, -1.4);
    const wide = (y) => { const s = spansAt(top, y); return s.length ? s.at(-1)[1] - s[0][0] : 0; };
    const low = edges(top).filter(([x]) => Math.abs(x) < 0.5);
    return [
      lumps(top.map((c) => c !== null)).length > 1 && '切れている',
      !(bridge.length === 2 && bridge.every(([a, b]) => Math.max(Math.abs(a), Math.abs(b)) < 1.35)) && '鼻すじが 無い',
      wide(0.3) < wide(-1.4) * 1.4 && '小鼻が ふくらまない',
      !(low.length && low.every(([, , y]) => y > 0.9)) && '鼻先の下が 開いている',
    ].filter(Boolean);
  };
  for (const kind of FRONT_NOSES) assert.deepEqual(flaws(noseOf(kind, '#C98')), [], `鼻 ${kind} ${NOSE_NAMES[kind]}`);
  assert.deepEqual(flaws(OLD_ROUND), ['切れている', '鼻すじが 無い']);
  assert.deepEqual(flaws(OLD_SMILE), ['切れている', '鼻すじが 無い', '鼻先の下が 開いている']);
  /** 2つの形の 重なり ÷ 合わせた広さ */
  const same = (a, b) => { const [p, q] = [a, b].map((kind) => colorsOf(noseOf(kind, '#C98'))); let [and, or] = [0, 0]; p.forEach((c, i) => { if (c && q[i]) and++; if (c || q[i]) or++; }); return and / or; };
  for (const [a, b] of FRONT_NOSES.flatMap((a, i) => FRONT_NOSES.slice(i + 1).map((b) => [a, b]))) assert.ok(same(a, b) < 0.45, `${NOSE_NAMES[a]} と ${NOSE_NAMES[b]}: ${same(a, b).toFixed(2)}`);
});
const NOSE_NOTCH = 0.15; // 鼻先と 小鼻の間の くびれの 深さ
const thinNose = (d) => ({ k: 'p', d, f: '#C98', s: '#C98', w: 0.04 });

/** 鼻の 下のふちが、両はしと いちばん下を 結ぶ まっすぐな線（下から 糸を 巻いた形）より 上へ くぼむ深さの いちばん大きい物と、その 横の位置（右がわ） */
const noseNotch = (shapes) => {
  const low = edges(colorsOf(shapes)).filter(([x]) => x >= 0).map(([x, , y]) => [x, y]);
  const hull = [];
  for (const p of low) { while (hull.length > 1) { const [a, b] = hull.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) hull.pop(); else break; } hull.push(p); }
  let best = [0, 0];
  for (const [x, y] of low) { const k = hull.findIndex((h) => h[0] >= x); if (k < 1) continue; const [a, b] = [hull[k - 1], hull[k]]; const gap = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) - y; if (gap > best[0]) best = [gap, x]; }
  return best;
};

test('顔㉝まるい鼻は、大きく丸い鼻先の 両わきに 小鼻がある（下のふちに くびれが 1つずつ。フラスコ・しずくに見えない）・小鼻は 低い所で いちばん広い（花・小さな輪に見えない）［F264］', () => {
  const flaws = (d) => {
    const shapes = [thinNose(d)];
    const [deep, at] = noseNotch(shapes);
    const top = colorsOf(shapes);
    const rows = Array.from({ length: P_SIZE }, (_, y) => { const on = []; for (let x = 0; x < P_SIZE; x++) if (top[y * P_SIZE + x] !== null) on.push(x); return on.length ? [y, on.at(-1) - on[0]] : null; }).filter(Boolean);
    const wide = rows.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    return [deep < NOSE_NOTCH && 'くびれが無い', deep >= NOSE_NOTCH && at < 1.15 && '鼻先が 小さい', (wide - rows[0][0]) / (rows.at(-1)[0] - rows[0][0]) < 0.55 && '広い所が 高い'].filter(Boolean);
  };
  assert.deepEqual(flaws(noseOf(5, '#C98')[0].d), []);
  assert.deepEqual(flaws('M-0.72 -2.1 C-0.95 -1.05 -2.22 -0.85 -2.2 0.35 C-2.18 1.3 -1.1 1.8 0 1.8 C1.1 1.8 2.18 1.3 2.2 0.35 C2.22 -0.85 0.95 -1.05 0.72 -2.1 C0.78 -0.8 1.82 -0.65 1.8 0.35 C1.78 1.05 0.9 1.42 0 1.42 C-0.9 1.42 -1.78 1.05 -1.8 0.35 C-1.82 -0.65 -0.78 -0.8 -0.72 -2.1 Z'), ['くびれが無い'], '反例: 直す前の フラスコ');
  assert.deepEqual(flaws('M-0.68 -1.98 C-0.8 -1.05 -2.5 -0.95 -2.5 0 C-2.5 0.56 -2.12 0.8 -1.76 0.74 C-1.45 1.45 -0.78 1.76 0 1.76 C0.78 1.76 1.45 1.45 1.76 0.74 C2.12 0.8 2.5 0.56 2.5 0 C2.5 -0.95 0.8 -1.05 0.68 -1.98 C0.75 -0.84 2.15 -0.71 2.15 0 C2.15 0.37 1.8 0.49 1.5 0.37 C1.24 1.16 0.62 1.41 0 1.41 C-0.62 1.41 -1.24 1.16 -1.5 0.37 C-1.8 0.49 -2.15 0.37 -2.15 0 C-2.15 -0.71 -0.75 -0.84 -0.68 -1.98 Z'), ['広い所が 高い'], '反例: 小鼻が 高くて 花の輪に見えた 試しの形');
});
