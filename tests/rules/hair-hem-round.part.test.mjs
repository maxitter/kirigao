// 役割: おろした髪のすその奥と手前・ショートボブの弧・おだんごの丸さ
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-hem-round.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { flip, pathPoints } from '../../src/core/geom.ts';
import { BACK_NAMES, back as backOf, coversEars } from '../../src/core/hairBack.ts';
import { every, isHair, paper, rehair } from './lib/hairBase.mjs';
import { tagged } from './lib/hairTags.mjs';
import { BACK9_ballOf } from './lib/hairTied.mjs';

const [H, D] = ['#674835', '#54392a'];
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
/** 点の列に 当てはめた 直線 y = at0 + slope * x */
const fitLine = (pts) => {
  const [mx, my] = [mean(pts.map((p) => p[0])), mean(pts.map((p) => p[1]))];
  const slope = mean(pts.map(([x, y]) => (x - mx) * (y - my))) / mean(pts.map(([x]) => (x - mx) ** 2));
  return { at0: my - slope * mx, slope };
};
const [EDGE_RES, EDGE_BOX] = [8, { x: 46, y: 50, span: 44 }];
/**
 * 右がわの、奥の髪の すそと 横の髪の すその さかい（背景の上に 見える すそだけ。枠の座標）。さかいの 見えない 顔は null。
 *   drop ＝ 奥の すそが、横の髪の いちばん低い所より 下へ 出る 長さ / jump ＝ さかいでの 2 つの線の 高さの差 / turn ＝ 向きの差（度）。角の丸みの分（0.8）は のぞく
 */
const seamOf = (art) => {
  const size = EDGE_BOX.span * EDGE_RES;
  const p = paint(art, EDGE_RES, EDGE_BOX);
  const key = (q) => (p.top[q] < 0 ? '' : String(p.keys[p.top[q]]));
  const hem = Array.from({ length: size }, (_, x) => {
    let y = size - 1;
    while (y >= 0 && !isHair(key(y * size + x))) y--;
    if (y < 0 || y > size - 3 || key((y + 1) * size + x)) return null;
    return { behind: key(y * size + x).startsWith('hairBehind'), y: y / EDGE_RES };
  });
  const x = hem.findIndex((h, i) => h && !h.behind && hem[i - 1]?.behind);
  if (x < 1) return null;
  const run = (dir, from, to, behind) => Array.from({ length: Math.round((to - from) * EDGE_RES) }, (_, i) => Math.round(from * EDGE_RES) + i).flatMap((i) => (hem[x + dir * i]?.behind === behind ? [[(dir * i) / EDGE_RES, hem[x + dir * i].y]] : []));
  const [side, inner] = [run(1, 0.8, 4, false), run(-1, 0.1, 3, true)];
  if (side.length < 8 || inner.length < 4) return null;
  const [a, b] = [fitLine(side), fitLine(inner)];
  return { drop: Math.max(...inner.map((v) => v[1])) - Math.max(...hem.filter((h) => h && !h.behind).map((h) => h.y)), jump: Math.abs(a.at0 - b.at0), turn: (Math.abs(Math.atan(a.slope) - Math.atan(b.slope)) * 180) / Math.PI };
};
const [SEAM_DROP, SEAM_JUMP, SEAM_TURN] = [0.45, 0.4, 10];
/** 切りそろえる ボブ（すそが 横から うしろまで 1 本の線） */
const CUT_BOB = tagged('back', 'cutBob');
const seamFaults = (art, cut) => {
  const s = seamOf(art);
  if (!s) return [];
  return [
    ...(s.drop > SEAM_DROP ? [`奥の すそが ${s.drop.toFixed(2)} 下へ 出る`] : []),
    ...(cut && s.jump > SEAM_JUMP ? [`さかいの 段 ${s.jump.toFixed(2)}`] : []),
    ...(cut && s.turn > SEAM_TURN ? [`さかいの 折れ ${s.turn.toFixed(0)} 度`] : []),
  ];
};
test('F111｜うしろ髪 47: おろした髪の 奥の すそは、手前の 毛先より 下へ 出ない。切りそろえる ボブの すそは、横から うしろまで 1 本の線（段・折れが 無い。耳をかくす うしろ髪の全部 × 輪郭の全部 × 前髪なし・ぱっつん・マッシュ・アップバング）', () => {
  const bad = [];
  let seen = 0;
  for (const back of every('back').filter((k) => coversEars(k))) for (const shape of every('shape')) for (const front of [0, 3, 11, 13]) {
    const art = faceArt({ ...BASE, front, back, shape });
    if (CUT_BOB.includes(back) && seamOf(art)) seen++;
    for (const f of seamFaults(art, CUT_BOB.includes(back))) bad.push(`${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]} × 前髪 ${front}: ${f}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
  assert.ok(seen > 60, `すその さかいが 見えた 顔 ${seen}`);
  // 反例: うしろの すそが 水平の 直線で、手前の 毛先より 下に 出る ボブ
  const cut = (d) => `${d} ${flip(d)}`;
  const flatHem = {
    hairBehind: [paper('M50 16.5 C67 16.5 79.5 28 79.2 43 C79.2 55 79.8 67.6 76.4 76 C74.4 77.4 71 78.6 68.2 79 L68.1 80.1 L31.9 80.1 L31.8 79 C29 78.6 25.6 77.4 23.6 76 C20.2 67.6 20.8 55 20.8 43 C20.5 28 33 16.5 50 16.5 Z')],
    hairOver: [paper(cut('M77.2 33 C78.6 36.4 79.2 40 79.2 43 C79.4 55 80.8 68 77 77 C74.4 78.4 71.6 79.2 68.4 79.6 C70.6 70 69.4 56 69.4 44 Z'))],
  };
  const faults = seamFaults(rehair(faceArt({ ...BASE, front: 0, back: 3, shape: 6 }), flatHem), true).join();
  assert.match(faults, /下へ 出る.*段/);
  // 反例: 横は 水平・うしろは ななめに 上がる すそ
  const bent = { hairBehind: [paper('M50 16.5 C67 16.5 79.5 28 79.2 43 L78.8 72 L68.4 72.4 L50 65 L31.6 72.4 L21.2 72 L20.8 43 C20.5 28 33 16.5 50 16.5 Z')], hairOver: [paper(cut('M77.2 33 C78.6 36.4 79.2 40 79.2 43 L79.2 72.4 L68.4 72.4 C70.6 64 69.4 54 69.4 44 Z'))] };
  assert.match(seamFaults(rehair(faceArt({ ...BASE, front: 0, back: 28, shape: 6 }), bent), true).join(), /折れ/);
});

/** 横の髪の 紙の、下の線（x ごとの いちばん低い所）の 向きの差の 最大（度。x が a → b・2 ずつの 区間） */
const hemBend = (d, a, b) => {
  const loops = pathPoints(d, 24);
  const low = (x) => Math.max(...loops.flatMap((pts) => pts.flatMap(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length];
    return ax !== bx && Math.min(ax, bx) <= x && x < Math.max(ax, bx) ? [ay + ((by - ay) * (x - ax)) / (bx - ax)] : [];
  })));
  const dir = (x) => (Math.atan2(low(x + 1) - low(x), 1) * 180) / Math.PI;
  return Math.max(...Array.from({ length: Math.round((b - a - 2) / 0.2) }, (_, i) => a + i * 0.2).map((x) => Math.abs(dir(x + 1) - dir(x))));
};
test('F111｜うしろ髪 48: ショートボブの すそは、なめらかな 1 本の弧（毛先の とちゅうで 折れない）', () => {
  const now = hemBend(backOf(2, H, D).over[0].d, 64, 75.6);
  assert.ok(now < 6, `${now.toFixed(1)} 度`);
  const old = hemBend('M77.2 33 C78.6 36.4 79.2 40 79.2 43 C79.2 50.5 79.1 59 76.4 64.2 Q73 66 68.6 67 L62 67.4 C66 61 69.4 52 69.4 44 Z', 64, 75.6);
  assert.ok(old > 6 * 1.3, `反例: 折れた すそ ${old.toFixed(1)} 度`);
});

/** 画面での 大きさ（はば・高さ。線の太さを ふくむ） */
const sizeOf = (sh) => {
  if (sh.k === 'e') return [sh.rx * 2 * 0.995, sh.ry * 2 * 1.166];
  const pts = pathPoints(sh.d, 24).flat();
  const span = (i) => Math.max(...pts.map((p) => p[i])) - Math.min(...pts.map((p) => p[i])) + (sh.w ?? 0);
  return [span(0) * 0.995, span(1) * 1.166];
};
const BALLS = tagged('back', 'ball');
const BALL_ROUND = 1.2;
const LOOSE_ROUND = 1.5;
test('F98・F101｜うしろ髪 49: おだんごの 玉は ほぼ 丸い（画面での はば ÷ 高さ。おだんご 1.2・ゆるおだんご 1.5 まで。横長の玉だと、栗・ふたの つまみに 見える）・2 つに 分けた 玉は 1 つの 玉より 大きくない', () => {
  for (const kind of BALLS) {
    const { behind, shoulder = [] } = backOf(kind, H, D);
    const [w, h] = sizeOf(BACK9_ballOf([...behind, ...shoulder]));
    assert.ok(w / h < (kind === 34 ? LOOSE_ROUND : BALL_ROUND) && h / w < BALL_ROUND, `${BACK_NAMES[kind]}: 玉 ${(w / h).toFixed(2)}`);
  }
  const area = (kind) => { const e = backOf(kind, H, D).behind.find((s) => s.k === 'e'); return e.rx * e.ry; };
  for (const kind of [15, 25]) assert.ok(area(kind) >= area(16), `${BACK_NAMES[kind]}: 2 つに 分けた 1 つより 小さい`);
  // 反例: 直す前の おだんごの 玉
  const [w, h] = sizeOf({ k: 'e', rx: 8.4, ry: 5.1 });
  assert.ok(w / h > BALL_ROUND * 1.1, `反例: 横長の玉 ${(w / h).toFixed(2)}`);
});

/** 玉の 上の丸さ: いちばん上から 高さの 1 割 下りた所の はば ÷ 玉の はば（円は 0.6。上の辺が 平らだと 大きい） */
const topFlat = (d) => {
  const pts = pathPoints(d, 24).flat();
  const [ys, xs] = [pts.map((p) => p[1]), pts.map((p) => p[0])];
  const y = Math.min(...ys) + (Math.max(...ys) - Math.min(...ys)) * 0.1;
  const at = pts.flatMap(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; return ay !== by && Math.min(ay, by) <= y && y < Math.max(ay, by) ? [ax + ((bx - ax) * (y - ay)) / (by - ay)] : []; });
  return (Math.max(...at) - Math.min(...at)) / (Math.max(...xs) - Math.min(...xs));
};
const TOP_FLAT = 0.66;
test('F98｜うしろ髪 50: ゆるおだんごの 玉の 上は 丸い（上の辺が 平らで パン・座ぶとんに 見えない）', () => {
  const now = topFlat(BACK9_ballOf(backOf(34, H, D).behind).d);
  assert.ok(now < TOP_FLAT, now.toFixed(2));
  // 反例: 上の辺が 平らな 玉
  const old = topFlat('M41 10 C40 6 41 3 45 3 L56 3 C60 3 61 6 59 10 C58 12 54 13 50 13 C46 13 42 12 41 10 Z');
  assert.ok(old > TOP_FLAT * 1.1, `反例: 平らな 上 ${old.toFixed(2)}`);
});
