// 役割: 肩にかかる髪のすそのすき間・おだんごの大きさ・毛束の線
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-shoulder.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { BACK_NAMES, back as backOf } from '../../src/core/hairBack.ts';
import { frontFlow } from '../../src/core/hairFlow.ts';
import { RES, SIZE, every, rehair } from './lib/hairBase.mjs';
import { BACK9_ballOf } from './lib/hairTied.mjs';

const [H, D] = ['#674835', '#54392a'];
const loopsOf = (d) => pathPoints(d, 24);
/** 高さ y で、右半分の 紙のふちが 通る x の ぜんぶ */
const cross = (d, y) => loopsOf(d).flatMap((pts) => pts.flatMap(([ax, ay], i) => {
  const [bx, by] = pts[(i + 1) % pts.length];
  const x = ax + ((bx - ax) * (y - ay)) / (by - ay);
  return ay !== by && Math.min(ay, by) <= y && y < Math.max(ay, by) && x > 50 ? [x] : [];
}));
const rightAt = (d, y) => Math.max(-Infinity, ...cross(d, y));
const leftAt = (d, y) => Math.min(Infinity, ...cross(d, y));
const steps = (a, b, by = 1) => Array.from({ length: Math.round((b - a) / by) + 1 }, (_, i) => a + i * by);
/** 線 x(y) の、となりの区間（長さ span）との 向きの差の いちばん大きい物（度） */
const bend = (at, a, b, span) => {
  const dir = (y) => (Math.atan2(at(y + span) - at(y), span) * 180) / Math.PI;
  return Math.max(...steps(a, b - 2 * span, 0.25).map((y) => Math.abs(dir(y + span) - dir(y))));
};
const joinOf = (k) => frontFlow(3, H, D, true, k, false, 0, 0).free.find((s) => s.d.startsWith('M79.2 36'));
test('F101｜うしろ髪 38: 1 つに まとめた おだんごは、2 つに 分けた おだんごの 1 つより 小さくない', () => {
  const ball = (k) => { const e = backOf(k, H, D).behind.find((s) => s.k === 'e'); return e.rx * e.ry; };
  for (const k of [15, 25]) assert.ok(ball(k) >= ball(16) * 0.9, `${BACK_NAMES[k]}: ${ball(k).toFixed(1)}（2つの 1つは ${ball(16).toFixed(1)}）`);
  assert.ok(7.7 * 4.4 < 8.4 * 6.9 * 0.9 * 0.9, '反例: 小さい玉');
});

/** 玉の 画面での 幅 ÷ 高さ */
const flatness = (d) => { const pts = loopsOf(d).flat(); const span = (i) => Math.max(...pts.map((p) => p[i])) - Math.min(...pts.map((p) => p[i])); return (span(0) * 0.995) / (span(1) * 1.166); };
test('F98｜うしろ髪 39: ゆるおだんごの 玉は 平たくない（画面での 幅が 高さの 1.8 倍まで。鳥の巣・パンに 見えない）', () => {
  const { d } = BACK9_ballOf(backOf(34, H, D).behind);
  assert.ok(flatness(d) < 1.8, flatness(d).toFixed(2));
  assert.ok(flatness('M39.2 7.6 A10.5 4.2 0 0 1 60.2 7.6 A10.5 4.2 0 0 1 39.2 7.6 Z') > 1.8 * 1.1, '反例: 平たい玉');
});

/** 低めのおだんごの 玉 ball の うち、あご・耳の 紙の うしろに かくれる 割合（輪郭ごと） */
const BACK10_tucked = (ball, shape) => {
  const art = rehair(faceArt({ ...BASE, front: 3, back: 17, shape }), { hairShoulder: [ball] });
  const p = paint(art, RES);
  const i = art.groups.findIndex((g) => g.key === 'hairShoulder');
  let [all, hid] = [0, 0];
  for (let q = 0; q < SIZE * SIZE; q++) if (p.masks[i][q]) { all++; if (p.top[q] !== i) hid++; }
  return hid / all;
};
const BACK10_tuckFaults = (ball) => {
  const each = every('shape').map((shape) => BACK10_tucked(ball, shape));
  const mean = each.reduce((a, b) => a + b, 0) / each.length;
  return [(mean < 0.2 || mean > 0.4) && `かくれるのは 平均 ${mean.toFixed(2)}`, Math.max(...each) > 0.6 && `いちばん かくれる 輪郭で ${Math.max(...each).toFixed(2)}`, ball.y + ball.ry > 80 && '服の 肩まで 下りる'].filter(Boolean);
};
test('F127｜うしろ髪 40: 低めのおだんごの 玉は、内がわが あごの 紙の うしろへ 入る（輪郭の 平均で 2〜4 割。あごの横に 貼った つまみに 見えない）・どの輪郭でも 4 割より 多くが 見える・服の肩まで 下りない', () => {
  const ball = BACK9_ballOf(backOf(17, H, D).shoulder);
  assert.deepEqual(BACK10_tuckFaults(ball), []);
  assert.match(BACK10_tuckFaults({ ...ball, x: 75.4, y: 70.6, ry: 6 }).join(), /平均/, '反例: 直す前（あごの 外に 出きった 玉）');
  assert.match(BACK10_tuckFaults({ ...ball, x: 64, y: 69 }).join(), /いちばん かくれる/, '反例: 顔の うしろに しずむ 玉');
  assert.match(BACK10_tuckFaults({ ...ball, y: 78 }).join(), /肩まで/, '反例: 服まで 下りた 玉');
});

test('F132｜うしろ髪 41: ロングの 横の髪の 明るい所と 濃い所の 境の線は、上から下まで なだらか（つなぎの紙の 終わりで 折れない）', () => {
  const seam = (join, side) => (y) => Math.min(leftAt(join, y), leftAt(side, y));
  const now = bend(seam(joinOf(7).d, backOf(7, H, D).over[1].d), 60, 96, 2);
  assert.ok(now < 6, `${now.toFixed(1)} 度`);
  const old = bend(seam('M79.2 43 L79.6 68 L77.4 67 C75 67 72.9 66 71.9 56 L72 43 Z', 'M79.2 43 L80.8 101 L76 101 C76.4 80 74.6 60 73.5 57 L79 43 Z'), 60, 96, 2);
  assert.ok(old > 6 * 1.5, `反例: くの字 ${old.toFixed(1)} 度`);
});

test('F134｜うしろ髪 42: 外ハネの 外の線は、少しずつ 外へ 曲がる（1 点で 向きを 変えない）', () => {
  const now = bend((y) => rightAt(backOf(5, H, D).over[1].d, y), 50, 73, 1.5);
  assert.ok(now < 24, `${now.toFixed(1)} 度`);
  const old = bend((y) => rightAt('M79.2 43 L79 68 L84 74 L60 74 L60 43 Z', y), 50, 73, 1.5);
  assert.ok(old > 24 * 1.3, `反例: 角 ${old.toFixed(1)} 度`);
});

test('F135｜うしろ髪 43: ソバージュの 波の谷は、つなぎの紙の まっすぐな ふちで 切れない', () => {
  // つなぎの紙が 波の外へ 出ている 広さ
  const cut = (join, side) => steps(43.5, 66, 0.25).filter((y) => rightAt(join, y) > 0).reduce((n, y) => n + Math.max(0, rightAt(join, y) - rightAt(side, y)) / 4, 0);
  const wave = backOf(35, H, D).over[1].d;
  assert.ok(cut(joinOf(35).d, wave) < 0.1, cut(joinOf(35).d, wave).toFixed(2));
  assert.ok(cut('M79.2 43 L79.4 53 L70 53 L70 43 Z', 'M79.2 43 Q75.6 47 79.6 49 Q75.4 52 79.6 55 L60 55 L60 43 Z') > 0.1 * 2, '反例: 平らに 切れた 谷');
});

test('F130｜うしろ髪 44: ハーフツインの 結んだ束と 横の髪の間に、濃い色の 内の束が 上から 毛先の近くまで 続く（途中から 始まる 切れこみに 見えない）', () => {
  // 内の束の 内がわの ふちが、横の髪の 外のふちから はなれる 高さの数（はなれると、同じ色の 外の束が 間に見えて、線だけが 残る）
  const [, side, , inner] = backOf(32, H, D).over;
  const away = (d) => steps(42, 62).filter((y) => leftAt(d, y) > rightAt(side.d, y) + 1).length;
  assert.equal(away(inner.d), 0, `${steps(42, 62, 4).map((y) => (leftAt(inner.d, y) - rightAt(side.d, y)).toFixed(2))}`);
  assert.ok(away('M82 27 L84 27 L85.4 38 L85.5 50 L83 62 L82.1 50 L81.8 38 Z') > 5, '反例: 束の まん中の 細い線');
});

test('F117｜うしろ髪 45: ハーフアップの 毛先の 外に、奥の髪が 細い三角で のぞかない', () => {
  const { behind, shoulder } = backOf(25, H, D);
  const peek = (d) => Math.max(...steps(50, 84).map((y) => rightAt(d, y) - rightAt(shoulder[0].d, y)));
  assert.ok(peek(behind[0].d) < 0, peek(behind[0].d).toFixed(2));
  assert.ok(peek('M50 43 L79.2 43 C79.2 58 80.4 73 79.2 88 L50 88 Z') > 0.3, '反例: 外へ のぞく 奥の面');
});
