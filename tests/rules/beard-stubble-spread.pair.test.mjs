// 役割: 「形の決まり」の契約テスト。無精ひげの短い毛 × 口の組。つながらない・むらなく散る・横 1 列に並ばない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-stubble-spread.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEAD_SX, HEAD_SY, HEAD_T, headPath, SHAPE_NAMES } from '../../src/core/base.ts';
import { BEARD_NAMES } from '../../src/core/details.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { beardFace, lipPixels, MOUTH_BOX, MOUTH_SIZE } from './lib/face-beard.mjs';
import { every, RES } from './lib/face-paint.mjs';
import { STUBBLES, WIDE_STUBBLES } from './lib/face-tags.mjs';

/** 短い毛（M x y l dx dy の列）どうしの、近すぎる組の数（横 0.55・たて 1.05 より 近い。つながって 1本に見える） */
const hairRoots = (d) => [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)l/g)].map((m) => [+m[1], +m[2]]);
const tooNear = (d) => { const at = hairRoots(d); let n = 0; at.forEach(([x, y], i) => { for (let k = 0; k < i; k++) if (Math.abs(at[k][0] - x) < 0.55 && Math.abs(at[k][1] - y) < 1.05) n++; }); return n; };

test('ひげ⑰無精ひげの 短い毛どうしは はなれている（つながって「人」「く」の字・2倍の長さに見えない）・左右で そろう（輪郭の全部 × 口の全部）［F305］', () => {
  const hairs = (face) => beardFace(face).groups.find((g) => g.key === 'beard').shapes.at(-1).d;
  for (const kind of STUBBLES) for (const shape of every('shape')) for (const mouth of every('mouth')) {
    const d = hairs({ beard: kind, shape, mouth });
    assert.ok(hairRoots(d).length > 8, `${BEARD_NAMES[kind]}・輪郭 ${shape}・口 ${mouth}: 毛が 少ない`);
    assert.equal(tooNear(d), 0, `${BEARD_NAMES[kind]}・輪郭 ${SHAPE_NAMES[shape]}・口 ${mouth}`);
    // 左右で 形のちがう口（にやり・もにょ）の まわりだけは、片側の毛が 口に かかって 減る
    if (![7, 13].includes(mouth)) { const at = hairRoots(d); assert.equal(at.filter(([x]) => x > 50.05).length, at.filter(([x]) => x < 49.95).length, `${BEARD_NAMES[kind]}・輪郭 ${shape}・口 ${mouth}: 左右の数`); }
  }
  assert.equal(tooNear('M49.8 70l-0.1 0.45M50.2 70l0.1 0.45M53 70l0.1 0.45M53.2 70.8l0.1 0.45'), 2, '反例: くっついた毛');
});

/** 短い毛の並びの むら: bare = 毛が生える面（こい土台・顔・口の外 の、ふちから 1.2 より中）の点から、いちばん近い毛までの 長さの最大 / middle = まん中の線の上に 立つ毛の数 */
function hairSpread(d, ground, shape, art) {
  const roots = hairRoots(d);
  const [on, face] = [pathPoints(ground, 12), pathPoints(headPath(shape), 12)];
  const inner = (loops, x, y) => { let n = 0; for (const line of loops) for (let i = 0; i < line.length; i++) { const [[ax, ay], [bx, by]] = [line[i], line[(i + 1) % line.length]]; if (ay <= y !== by <= y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) n += by > ay ? 1 : -1; } return n !== 0; };
  const { lip } = lipPixels(art);
  const down = +HEAD_T.match(/translate\(\S+ (\S+)\)/)[1];
  // 口の紙は 枠の座標・毛は 頭の座標
  const lipAt = (x, y) => { const [u, v] = [Math.round((x * HEAD_SX + 50 * (1 - HEAD_SX) - MOUTH_BOX.x) * RES), Math.round((y * HEAD_SY + down - MOUTH_BOX.y) * RES)]; return u >= 0 && v >= 0 && u < MOUTH_SIZE && v < MOUTH_SIZE && lip(v * MOUTH_SIZE + u); };
  const RING = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]];
  let bare = 0;
  for (let x = 34; x <= 66; x += 0.5) for (let y = 58; y <= 82; y += 0.5) {
    const far = Math.min(...roots.map(([a, b]) => Math.hypot(a - x, b + 0.22 - y)));
    if (far > bare && RING.every(([dx, dy]) => inner(on, x + dx, y + dy) && inner(face, x + dx, y + dy) && !lipAt(x + dx, y + dy))) bare = far;
  }
  return { bare, middle: roots.filter(([x]) => Math.abs(x - 50) < 0.12).length };
}

test('ひげ㉒無精ひげの 毛は むらなく 散る（毛の無い すじ・まん中の たて 1列が 無い。輪郭の全部）［F305］', () => {
  for (const kind of WIDE_STUBBLES) for (const shape of every('shape')) for (const mouth of [0, 6]) { // 口の くぼみの中（ねこ口・への字）は、口を よける分だけ 広く空くので 見ない
    const art = beardFace({ beard: kind, shape, mouth });
    const { shapes } = art.groups.find((g) => g.key === 'beard');
    const r = hairSpread(shapes.at(-1).d, shapes[1].d, shape, art);
    assert.ok(r.bare < (kind === 1 ? 1.45 : 1.2) && r.middle <= 1, `${BEARD_NAMES[kind]}・輪郭 ${SHAPE_NAMES[shape]}・口 ${mouth}: 毛の無い所 ${r.bare.toFixed(2)}・まん中の列 ${r.middle}`);
  }
  // 反例: たて 1列が まん中に並び、その となりが 空く
  const face = beardFace({ beard: 11, shape: 0, mouth: 0 });
  const rows = Array.from({ length: 12 }, (_, i) => 62 + i * 1.3).flatMap((v) => [50, ...[3, 4.4, 5.8, 7.2, 8.6, 10, 11.4, 12.8, 14.2].flatMap((x) => [50 + x, 50 - x])].map((x) => `M${x} ${v}l0 0.45`));
  const bad = hairSpread(rows.join(''), 'M34 58 H66 V84 H34 Z', 0, face);
  assert.ok(bad.bare > 1.2 * 1.15 && bad.middle > 1, `反例: すじと たて 1列 ${bad.bare.toFixed(2)}・${bad.middle}`);
});
const ROW_MAX = 5; // 横に 同じ高さで 続く 短い毛の数

test('ひげ㉕口のまわりの 無精ひげの 鼻の下の毛は、横1列に 同じ間かくで 並ばない（ぬい目・ばんそうこうに 見えない。輪郭の全部 × 口の全部）［F305］', () => {
  /** 横の となり（間 2.6 まで）と 高さが 0.3 も ちがわない毛が、左から右へ いくつ続くか */
  const longest = (roots) => Math.max(...roots.map((from) => { let [n, at] = [1, from]; for (;;) { const next = roots.filter(([x, y]) => x > at[0] + 0.3 && x < at[0] + 2.6 && Math.abs(y - at[1]) < 0.3).sort((a, b) => a[0] - b[0])[0]; if (!next) return n; n++; at = next; } }));
  const lipHairs = (face) => { const art = beardFace(face); const g = art.groups.find((v) => v.key === 'beard').shapes; const low = Math.max(...pathPoints(g[0].d, 24)[0].map((p) => p[1])); return hairRoots(g.at(-1).d).filter(([, y]) => y < low); };
  for (const shape of every('shape')) for (const mouth of every('mouth')) { const at = lipHairs({ beard: 10, shape, mouth }); assert.ok(at.length > 5 && longest(at) <= ROW_MAX, `輪郭 ${SHAPE_NAMES[shape]}・口 ${mouth}: 横に ${longest(at)} 本 続く（全部で ${at.length} 本）`); }
  // 反例: 直す前の 口（にこ）の上の 2列
  const old = [66.3, 67.9].flatMap((y, row) => [-3, -2, -1, 0, 1, 2, 3].map((k) => [50 + k * 1.75 + row * 0.6, y]));
  assert.ok(longest(old) > ROW_MAX * 1.2, `反例: 横1列の毛 ${longest(old)}`);
});
