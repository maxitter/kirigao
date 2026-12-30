// 役割: 「形の決まり」の契約テスト。無精ひげの面（口のまわり）× 口の組。おにぎり・2つの山・八の字に見えない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-stubble-face.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chinY, SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { layout } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { beardFace, stubbleOf } from './lib/face-beard.mjs';
import { corners, every } from './lib/face-paint.mjs';

/** 口のまわりの 無精ひげの あごの面: あごの先から 上のはしまでの 高さの上限・高さの半分の所の はば ÷ すその はば の下限（だ円の肩は 0.87・斜めに広がる山は 0.6 前後） */
const CHIN_STUBBLE_MAX = 5.7;
const CHIN_FULL_MIN = 0.8;

/** 土台の紙のうち、あごの先まで届く ひとつ（あごの面）の { high = あごの先から 上のはしまで, full = 高さの半分の所の はば ÷ すその はば } */
function chinPatch(shapes, shape) {
  const c = chinY(shape);
  const loop = pathPoints(shapes[0].d, 24).find((line) => Math.max(...line.map(([, y]) => y)) >= c);
  const top = Math.min(...loop.filter(([x]) => Math.abs(x - 50) < 0.05).map(([, y]) => y));
  const wide = Math.max(...loop.map(([x]) => x - 50));
  const footY = Math.min(...loop.filter(([x]) => x - 50 >= wide - 0.02).map(([, y]) => y));
  const mid = (top + footY) / 2;
  let half = 0;
  loop.forEach((b, i) => {
    const a = loop.at(i - 1);
    if (a[1] <= mid !== b[1] <= mid) half = Math.max(half, a[0] + ((b[0] - a[0]) * (mid - a[1])) / (b[1] - a[1]) - 50);
  });
  return { high: c - top, full: half / wide };
}

test('ひげ⑭口のまわりの 無精ひげの あごの面は、あごの先に沿った 低い丸み（高さは あごの先から CHIN_STUBBLE_MAX まで・上は 平らめで 肩が 丸い。すその広い 高い山＝おにぎりを 貼ったように 見えない。輪郭の全部 × 口の大きさ・高さの端）［F307］', () => {
  const bad = [];
  for (const shape of every('shape')) for (const mouth of [0, 2, 5, 10, 14, 16, 19]) for (const mouthSize of [0, 3, 6]) for (const mouthY of [0, 3, 6]) {
    const { high, full } = chinPatch(stubbleOf({ beard: 10, shape, mouth, mouthSize, mouthY }), shape);
    if (!(high <= CHIN_STUBBLE_MAX && full >= CHIN_FULL_MIN)) bad.push(`${SHAPE_NAMES[shape]} × mouth ${mouth} size ${mouthSize} 高さ ${mouthY}: 高さ ${high.toFixed(2)}・ふくらみ ${full.toFixed(2)}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑭: 口の下から 斜めに広がる 高い山（直す前の形）は 出る［F307］', () => {
  const c = chinY(4);
  const hill = [{ k: 'p', d: `M50 ${c - 8.2} L52 ${c - 6.5} L54 ${c - 4} L56.5 ${c - 0.6} L56.5 ${c + 6} L43.5 ${c + 6} L43.5 ${c - 0.6} L46 ${c - 4} L48 ${c - 6.5} Z`, f: '#ccbbaa' }];
  const { high, full } = chinPatch(hill, 4);
  assert.ok(high > CHIN_STUBBLE_MAX * 1.2 && full < CHIN_FULL_MIN * 0.9, `${high} ${full}`);
});

test('ひげ⑱口のまわりの 無精ひげの 鼻の下の面は、上のふちが なだらか（2つの山に 見えない）・左右の はしが 丸い［F307］', () => {
  const flaws = (d) => {
    const pts = pathPoints(d, 24)[0];
    const top = (from, to) => Math.min(...pts.filter(([x]) => x >= from && x <= to).map((p) => p[1]));
    const [x0, x1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
    const w = x1 - x0;
    return [top(50 - 0.02 * w, 50 + 0.02 * w) - top(50 + 0.1 * w, x1) > 0.6 && '2つの山', corners(d, ([x]) => x > x1 - 0.2 * w).tip > 60 && 'とがった はし'].filter(Boolean);
  };
  for (const shape of every('shape')) for (const mouth of every('mouth')) { const d = beardFace({ beard: 10, shape, mouth }).groups.find((g) => g.key === 'beard').shapes[0].d; assert.deepEqual(flaws(d), [], `輪郭 ${SHAPE_NAMES[shape]}・口 ${mouth}`); }
  assert.deepEqual(flaws('M50 66 Q53 63.6 58 68 Q54 67.4 50 69 Q46 67.4 42 68 Q47 63.6 50 66 Z'), ['2つの山', 'とがった はし']);
});

test('ひげ㉑口のまわりの 無精ひげは、はしへ うすくなる: こい面は うすい面の はしより 内で終わり、どちらも 口角の下へ 垂れない（形のある面・八の字の口ひげに見えない。輪郭の全部 × 口の全部）［F307］', () => {
  const read = (d) => { const pts = pathPoints(d, 24)[0]; const x1 = Math.max(...pts.map((p) => p[0])); return { x1, low: Math.max(...pts.filter(([x]) => x > 50 + (x1 - 50) * 0.8).map((p) => p[1])) }; };
  /** fade = こい面の はしが 内へ入る量 / drop = うすい面の はしの いちばん低い所（口の中心から。正 = 下） */
  const ends = ([soft, dense], mouthY) => { const [a, b] = [read(soft.d), read(dense.d)]; return { fade: a.x1 - b.x1, drop: Math.max(a.low, b.low) - mouthY }; };
  const flaws = ({ fade, drop }) => [fade < 1.6 && 'こい面が はしまである', drop > -0.4 && '口角の下へ 垂れる'].filter(Boolean);
  for (const shape of every('shape')) for (const mouth of every('mouth')) {
    const face = { ...BASE, front: 0, back: 0, nose: 0, beard: 10, shape, mouth };
    assert.deepEqual(flaws(ends(beardFace(face).groups.find((g) => g.key === 'beard').shapes, layout(face).mouthY)), [], `輪郭 ${SHAPE_NAMES[shape]}・口 ${mouth}`);
  }
  const drip = (w) => ({ d: `M50 64 L${50 + w * 0.7} 63.6 L${50 + w} 66 L${50 + w * 0.9} 70 L${50 + w * 0.7} 67 L50 67 Z` });
  assert.deepEqual(flaws(ends([drip(6.5), drip(5.6)], 69)), ['こい面が はしまである', '口角の下へ 垂れる'], '反例: はしが 垂れた 面');
});
