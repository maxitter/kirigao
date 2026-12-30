// 役割: 「形の決まり」の契約テスト。ひげの毛束（紙ぺらに見えない・根もと・先）。ひげ 1 種 × 標準の台（髪の色・肌・輪郭）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-strands.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BEARD_NAMES } from '../../src/core/details.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { BEARD_KEYS, beardFace, withBeard } from './lib/face-beard.mjs';
import { every, lumaOf, RES } from './lib/face-paint.mjs';
import { STRAND_BEARDS, STUBBLES } from './lib/face-tags.mjs';

/** 見えている ひげの面積のうち、いちばん広い色のほかの色（毛束・短い毛）が占める割合の下限・その色と土台の明るさの差の下限・毛束の図形の数の上限（1つのパスに まとめる） */
const STRAND_SHARE = 0.12;
const STRAND_SHARE_STUBBLE = 0.06;
const STRAND_DIFF = 8;
const PAPERS_MAX = 10;

/** ひげの輪郭のデータの長さの合計（文字数）の上限。ひげのページは タイル 13 枚を 同時に描く（いちばん重い髪と 同じくらいまで） */
const DATA_MAX = 16000;

/** ひげの毛束の見え方の不具合。art の ひげの紙を 1図形ずつに分けて塗り、見えている色の面積を数える */
function strandFaults(art, share) {
  const groups = art.groups.flatMap((g) => (BEARD_KEYS.includes(g.key) ? g.shapes.map((s) => ({ ...g, shapes: [s] })) : [g]));
  const p = paint({ ...art, groups }, RES);
  const area = new Map();
  for (const i of p.top) if (i >= 0 && BEARD_KEYS.includes(groups[i].key)) {
    const f = groups[i].shapes[0].f ?? groups[i].shapes[0].s;
    area.set(f, (area.get(f) ?? 0) + 1);
  }
  const all = [...area.values()].reduce((a, b) => a + b, 0);
  const [[base, most] = ['', 0]] = [...area].sort((a, b) => b[1] - a[1]);
  const bad = [];
  if (!all) return ['ひげが見えない'];
  const seen = [...area].filter(([f]) => f !== base && Math.abs(lumaOf(f) - lumaOf(base)) >= STRAND_DIFF).reduce((sum, [, n]) => sum + n, 0);
  if (seen < all * share) bad.push(`土台と色のちがう 毛束が ${Math.round((seen / all) * 100)}% しか見えない（いちばん広い色 ${Math.round((most / all) * 100)}%）`);
  const papers = art.groups.filter((g) => BEARD_KEYS.includes(g.key)).flatMap((g) => g.shapes);
  if (papers.length > PAPERS_MAX) bad.push(`ひげの図形が ${papers.length} 個（毛束は 色ごとに 1つのパスに まとめる）`);
  const data = papers.reduce((sum, s) => sum + (s.d?.length ?? 0), 0);
  if (data > DATA_MAX) bad.push(`輪郭のデータが ${data} 文字（毛束・毛の点を減らす）`);
  if (papers.some((s) => s.o !== undefined && s.o < 1)) bad.push('半透明の紙がある（肌と混ぜた 不透明の色を使う）');
  return bad;
}

test('ひげ①どのひげも、1枚の紙ぺらでない（髪の色の全部 × 肌の明るい・ふつう・暗い で、土台と色のちがう 毛束・短い毛が見える。図形・データは増やしすぎない・半透明にしない）［F293］', () => {
  const bad = [];
  for (const kind of every('beard').slice(1)) for (const hairColor of every('hairColor')) for (const skin of [0, 4, 9]) {
    const faults = strandFaults(beardFace({ beard: kind, hairColor, skin }), STUBBLES.includes(kind) ? STRAND_SHARE_STUBBLE : STRAND_SHARE);
    if (faults.length) bad.push(`${BEARD_NAMES[kind]} × 髪の色 ${hairColor} × 肌 ${skin}: ${faults.join(' / ')}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ①: 1枚の紙だけの ひげ・半透明の紙・毛束を 1本ずつ別の図形にした ひげは 出る［F293］', () => {
  const plain = { k: 'e', x: 50, y: 72, rx: 9, ry: 5, f: '#48352b' };
  assert.match(strandFaults(withBeard([['beard', [plain]]]), STRAND_SHARE).join(), /毛束が 0%/);
  assert.match(strandFaults(withBeard([['beard', [plain, { k: 'e', x: 50, y: 72, rx: 4, ry: 4, f: '#4a372d' }]]]), STRAND_SHARE).join(), /毛束が 0%/, '色の差が弱い');
  assert.match(strandFaults(withBeard([['beard', [{ ...plain, o: 0.4 }]]]), STRAND_SHARE).join(), /ひげが見えない|半透明/);
  const many = Array.from({ length: 12 }, (_, i) => ({ k: 'e', x: 43 + i * 1.2, y: 72, rx: 0.4, ry: 4, f: '#8a6547' }));
  assert.match(strandFaults(withBeard([['beard', [plain, ...many]]]), STRAND_SHARE).join(), /図形が 13 個/);
  const long = { k: 'p', d: 'M50 70l0.1 0.45'.repeat(1200), s: '#8a6547', w: 0.4 };
  assert.match(strandFaults(withBeard([['beard', [plain, long]]]), STRAND_SHARE).join(), /データが 18000 文字/);
});

/** 1つの層に置いてよい毛束の数（左右の合計。長いひげは 1つの層に全部のる） */
const LOCKS_MAX = 10;
const lockCount = (art) => Math.max(0, ...art.groups.filter((g) => /^beard.*Flow$/.test(g.key)).map((g) => g.shapes.reduce((n, s) => n + (s.d?.match(/M/g) ?? []).length, 0)));

test('ひげ㉖毛束は、大きく少なく（細い毛束を何本も並べると、ひげだけ細かい絵に見える。毛束のある ひげの全部 × 輪郭の全部）', () => {
  const bad = [];
  for (const kind of STRAND_BEARDS) for (const shape of every('shape')) {
    const n = lockCount(beardFace({ beard: kind, shape }));
    if (n > LOCKS_MAX) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]}: 毛束が ${n} 本`);
  }
  assert.deepEqual(bad, []);
});

test('検査が効いている ひげ㉖: 細い毛束を 12 本並べた ひげは 出る', () => {
  const d = Array.from({ length: 12 }, (_, i) => `M${43 + i} 68L${43.4 + i} 72L${43 + i} 76Z`).join('');
  assert.ok(lockCount(withBeard([['beardFlow', [{ k: 'p', d, f: '#8a6547' }]]])) > LOCKS_MAX);
});

/** 毛束の はしに 残ってよい、平らな切り口の長さの上限（頭の座標）・切り口と見る角の大きさ（度） */
const CUT_MAX = 0.25;
const CUT_TURN = 45;

/** 毛束のパスの 平らな切り口（両はしで CUT_TURN より大きく折れる、まっすぐな辺）のうち、いちばん長い物。とがっていれば 0 */
function bluntest(d) {
  let most = 0;
  for (const raw of pathPoints(d, 24)) {
    const line = raw.filter(([x, y], i) => Math.hypot(x - raw[(i + 1) % raw.length][0], y - raw[(i + 1) % raw.length][1]) > 0.02);
    const n = line.length;
    const way = line.map(([x, y], i) => Math.atan2(line[(i + 1) % n][1] - y, line[(i + 1) % n][0] - x));
    const turn = (i) => Math.abs(Math.atan2(Math.sin(way[i % n] - way[(i + n - 1) % n]), Math.cos(way[i % n] - way[(i + n - 1) % n]))) * (180 / Math.PI);
    for (let i = 0; i < n; i++) {
      const [a, b] = [line[i], line[(i + 1) % n]];
      if (turn(i) > CUT_TURN && turn(i + 1) > CUT_TURN) most = Math.max(most, Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
  }
  return most;
}

test('ひげ⑨毛束は、根もと（生えぎわの側）も 毛先も とがる（平らに切れた 板・杭に見えない）［F302］', () => {
  const bad = [];
  for (const kind of STRAND_BEARDS) for (const shape of every('shape')) {
    for (const g of beardFace({ beard: kind, shape }).groups) if (/^beard.*Flow$/.test(g.key)) for (const s of g.shapes) if (s.f && s.f !== 'none') {
      const wide = bluntest(s.d);
      if (wide > CUT_MAX) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} ${g.key}: 切り口が ${wide.toFixed(2)}`);
    }
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑨: 根もとを 平らに切った毛束は 出る（とがった毛束は 出ない）［F302］', () => {
  assert.ok(bluntest('M49.8 70 L50.2 70 C51 73 51 76 50 80 C49 76 49 73 49.8 70 Z') > CUT_MAX * 1.05);
  assert.ok(bluntest('M50 70 C51 73 51 76 50 80 C49 76 49 73 50 70 Z') < CUT_MAX * 0.95);
});

/** とげと見る かたまりの大きさ（いちばん大きい かたまりとの比）・出てよい面積の上限（枠の座標の □。細い帯の中で 重なって走る毛束の 切れはしは 0.8 まで） */
const SPUR_SHARE = 0.5;
const SPUR_MAX = 1;

/**
 * ほかの毛束に かくされて、離れた先だけ見えている 毛束の面積の いちばん大きい物（枠の座標の □）。
 *   毛束を 1本ずつの紙に分けて塗り、ほかの毛束（同じ色の物・手前の物）に かくれない所の かたまりを数える。
 *   いちばん大きい かたまりのほかで、その SPUR_SHARE より小さい物 = とげ
 */
function spurs(art) {
  const W = 100 * RES;
  // あごの下へ出る分の毛束（beardOutFlow）は、あごの毛束の 続き。ひとつの紙の ひげ（長いひげ）だけ これを見る
  const keys = ['beardLipFlow', art.groups.some((g) => g.key === 'beardFlow' && g.shapes.length) ? 'beardFlow' : 'beardOutFlow'];
  const groups = art.groups.flatMap((g) =>
    keys.includes(g.key) ? g.shapes.flatMap((s, tone) => s.d.split(/(?=M)/).filter(Boolean).map((d) => ({ ...g, tone, shapes: [{ ...s, d }] }))) : [g],
  );
  const p = paint({ ...art, groups }, RES);
  const own = groups.map((g, i) => ({ g, m: p.masks[i] })).filter(({ g }) => g.tone !== undefined);
  let most = 0;
  for (const { g, m } of own) {
    const over = own.filter((o) => o.m !== m && o.g.key === g.key && o.g.tone >= g.tone).map((o) => o.m);
    const seen = m.map((v, q) => (v && !over.some((o) => o[q]) ? 1 : 0));
    const lumps = [];
    for (let q = 0; q < seen.length; q++) if (seen[q]) {
      let n = 0;
      const todo = [q];
      seen[q] = 0;
      while (todo.length) {
        const at = todo.pop();
        n++;
        for (const to of [at - 1, at + 1, at - W, at + W]) if (seen[to]) {
          seen[to] = 0;
          todo.push(to);
        }
      }
      lumps.push(n / RES ** 2);
    }
    const [big, ...rest] = lumps.sort((a, b) => b - a);
    for (const n of rest) if (n < big * SPUR_SHARE) most = Math.max(most, n);
  }
  return most;
}

test('ひげ⑫毛束は、ほかの毛束の裏を 通りぬけて 先だけ 反対側に出ない（小さな とげに 見えない。毛束のある ひげの全部 × 輪郭の全部）［F303］', () => {
  const bad = [];
  for (const kind of STRAND_BEARDS) for (const shape of every('shape')) for (const mouthSize of [0, 3, 6]) {
    const n = spurs(beardFace({ beard: kind, shape, mouthSize }));
    if (n > SPUR_MAX) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × size ${mouthSize}: 先だけ ${n.toFixed(2)}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑫: 手前の毛束の裏を 通りぬけた毛束は 出る（裏で終わる毛束は 出ない）［F303］', () => {
  const art = beardFace({ beard: 6 });
  const crossed = (end) => ({ ...art, groups: art.groups.map((g) => (g.key === 'beardFlow' ? { ...g, shapes: [{ k: 'p', d: `M40 71 H46 V73 H${end} V75 H40 Z`, f: '#332620' }, { k: 'p', d: 'M46 71 H50 V77 H46 Z', f: '#64544b' }] } : g)) });
  assert.ok(spurs(crossed(52)) > SPUR_MAX * 1.05, `${spurs(crossed(52))}`);
  assert.ok(spurs(crossed(48)) < SPUR_MAX * 0.5, `${spurs(crossed(48))}`);
});
