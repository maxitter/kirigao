// 役割: 短い髪のもみあげ・すそ・刈った面のふち
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-cropped-side.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { RES, dressFront, every } from './lib/hairBase.mjs';

/** 前髪P: 短い髪の 横の先（いちばん低い髪の画素）の すぐ下が 顔の紙で なければ Infinity（先が 顔の外に ぶら下がっている）。顔の紙の上なら 0。先が 顔のふちから どれだけ 内か は 短い髪① が 見る */
const tipInAir = (art) => {
  const p = paint(art, RES);
  for (const flipX of [false, true]) {
    let [low, at] = [-1, -1];
    for (let y = 40 * RES; y < 62 * RES; y++) for (let x = 66 * RES; x < 84 * RES; x++) {
      const q = y * p.size + (flipX ? p.size - 1 - x : x);
      if (p.top[q] >= 0 && p.keys[p.top[q]].startsWith('hairFront') && y > low) [low, at] = [y, q];
    }
    if (at < 0) continue;
    const under = p.top[at + p.size];
    if (under < 0 || p.keys[under] !== 'head') return Infinity;
  }
  return 0;
};
test('F14｜前髪P: ベリーショートの 横の先は、顔の紙の上で 終わる（顔の外に ぶら下がらない。輪郭の全部 × 耳の全部 × 頭の上に髪の無い うしろ髪）', () => {
  const bad = [];
  for (const back of [0, 1, 24]) for (const shape of every('shape')) for (const ear of every('ear')) {
    const n = tipInAir(faceArt({ ...BASE, front: 26, back, shape, ear }));
    if (n) bad.push(`うしろ髪 ${back} × ${SHAPE_NAMES[shape]} × 耳 ${ear}: ${n}`);
  }
  assert.deepEqual(bad, []);
});

test('F14｜検査が効いている 前髪P: 顔のふちの 外で とがる 横の髪は 出る', () => {
  const out = { k: 'p', d: 'M50 16.5 C67 16.5 79.5 28 79.2 43 C79 46 78 49 76.6 50.4 L73 41 C72 32 62 27 50 27 C38 27 28 32 27 41 L23.4 50.4 C22 49 21 46 20.8 43 C20.5 28 33 16.5 50 16.5 Z', f: '#333333' };
  assert.ok(tipInAir(dressFront([out], { fillToo: false })) > 0);
});

// ───────── 短い髪（再点検 12 回目）: ベリーショートの もみあげ・ツーブロックの 左の すそ と 刈った面 ─────────
/**
 * 短い髪① ベリーショートの もみあげ（枠の座標。大きく 塗って 測る）:
 *   BURN_BACK_MAX: 外の線は、こめかみから 先まで、下へ 行くほど 内へ 寄るだけ（いちど 内へ 入ってから これより 大きく 外へ 戻らない ＝ 段）
 *   BURN_DROP_MAX: 高さ 0.5 の間に、これより 大きく 内へ 動かない（こめかみで 内へ 折れると、頭の髪と もみあげが 2 つの部品に 分かれて 見える）
 *   BURN_GAP_MAX: 先から 上 2 の間で、髪の 外に 見える 肌の はば（先が 顔の内に 入ると、外に 肌の 細い すき間が 見える）
 *   BURN_OFF: 先の x − 顔のふちの x（先は 顔のふちの すぐ内で 終わる。外へ 出ると、先が 顔の外に ぶら下がる）
 */
const BURN_BACK_MAX = 0.06;
const BURN_DROP_MAX = 0.27;
const BURN_GAP_MAX = 0.5;
const BURN_OFF = [-0.5, 0.15];
/** ベリーショートの もみあげを 大きく 塗って 測る（右がわ。枠の座標） */
const BURN_BOX = { x: 62, y: 30, span: 20 };
const BURN_RES = 40;
const burnLook = (art) => {
  const p = paint(art, BURN_RES, BURN_BOX);
  const head = p.masks[p.keys.indexOf('head')];
  const isHair = (q) => (p.keys[p.top[q]] ?? '').startsWith('hairFront');
  const rows = [];
  for (let y = Math.round((34 - BURN_BOX.y) * BURN_RES); y < p.size; y++) {
    let [hair, face] = [-1, -1];
    for (let x = p.size - 1; x >= 0 && (hair < 0 || face < 0); x--) {
      if (hair < 0 && isHair(y * p.size + x)) hair = x;
      if (face < 0 && head[y * p.size + x]) face = x;
    }
    if (hair < 0) break;
    rows.push({ y: BURN_BOX.y + y / BURN_RES, hair: BURN_BOX.x + hair / BURN_RES, face: BURN_BOX.x + face / BURN_RES });
  }
  const r = (v) => Math.round(v * 100) / 100;
  const step = Math.round(0.5 * BURN_RES);
  let [back, drop, low] = [0, 0, Infinity];
  rows.forEach((row, i) => {
    low = Math.min(low, row.hair);
    back = Math.max(back, row.hair - low);
    if (i >= step) drop = Math.max(drop, rows[i - step].hair - row.hair);
  });
  const tip = rows[rows.length - 1];
  const near = rows.filter((row) => tip.y - row.y <= 2);
  return { tipY: r(tip.y), off: r(tip.hair - tip.face), gap: r(Math.max(...near.map((row) => row.face - row.hair))), back: r(back), drop: r(drop) };
};
const burnBad = (look) => [
  ...(look.back > BURN_BACK_MAX ? [`外の線が ${look.back} 外へ 戻る（段）`] : []),
  ...(look.drop > BURN_DROP_MAX ? [`外の線が 高さ 0.5 の間に ${look.drop} 内へ 動く（こめかみで 折れる）`] : []),
  ...(look.gap > BURN_GAP_MAX ? [`先の 外に 肌が ${look.gap} 見える`] : []),
  ...(look.off < BURN_OFF[0] || look.off > BURN_OFF[1] ? [`先が 顔のふちから ${look.off} ずれている`] : []),
];
test('F14・F15｜短い髪①: ベリーショートの もみあげは、頭の てっぺんから 先まで 1 本の線で 細くなり、耳の前の 顔のふちの線の上で 終わる（外の線に 段が 無い・先の外に 肌の すき間が 無い）。輪郭の全部', () => {
  assert.deepEqual(every('shape').flatMap((shape) => burnBad(burnLook(faceArt({ ...BASE, front: 26, back: 0, shape }))).map((m) => `${SHAPE_NAMES[shape]}: ${m}`)), []);
});

test('F14・F15｜検査が効いている 短い髪①: こめかみで 内へ 折れて 顔の内で 終わる もみあげ・外の線の 段 は 出る。合う形は 通る', () => {
  // 反例は、ここで作った 変わらない形で組む（髪の座標。右がわだけ）
  const paper = (d) => [{ k: 'p', d, f: '#333333' }];
  const look = (d) => burnLook(dressFront(paper(d), { fillToo: false }));
  const top = 'M50 18.4 C64.4 18.4 73.9 28.2 73.7 40';
  const back = 'C70.5 44.6 70.1 43.2 70 42 C69.6 35 66 28 50 26.4 Z';
  const good = look(`${top} L73.7 47.6 C73.7 48.8 73.3 49.8 73.05 50.6 C72.5 49.7 71.5 48.2 70.95 46.4 ${back}`);
  // 先が 顔のふちの 外で 終わる（0.5 外）
  const hung = look(`${top} L73.7 47.6 C73.75 48.8 73.8 49.8 73.75 50.6 C72.5 49.7 71.5 48.2 70.95 46.4 ${back}`);
  assert.ok(hung.off > BURN_OFF[1], `顔の外で 終わる 先を 見のがす ${JSON.stringify(hung)}`);
  assert.deepEqual(burnBad(good), [], `合う もみあげが 落ちる ${JSON.stringify(good)}`);
  // 直す前の形: こめかみ（73, 43.6）で 内へ 折れ、先（71.7, 49.6）が 顔の内で 終わる
  const bent = look(`${top} C73.7 41.6 73.5 42.8 73 43.6 C72.95 46 72.5 48 71.7 49.6 C71.3 48.6 71.1 47.4 70.95 46.4 ${back}`);
  assert.ok(bent.gap > BURN_GAP_MAX && bent.off < BURN_OFF[0], `顔の内で 終わる 先を 見のがす ${JSON.stringify(bent)}`);
  // 外の線の 段: いちど 0.5 内へ 入って、すぐ 下で 外へ 戻る
  const stepped = look(`${top} L73.7 42 L73.2 42.4 L73.2 43 L73.7 43 L73.7 47.6 C73.7 48.8 73.55 49.8 73.3 50.6 C72.5 49.7 71.5 48.2 70.95 46.4 ${back}`);
  assert.ok(stepped.back > BURN_BACK_MAX, `外の線の 段を 見のがす ${JSON.stringify(stepped)}`);
});

/**
 * 短い髪②③ ツーブロックの 左（上の髪が 短い がわ。枠の座標。大きく 塗って 測る）:
 *   TWO_FOOT_W_MAX: 左の すその、いちばん下から 1 上での はば（細い毛先で 終わる。丸い 袋の底は 2.7）
 *   TWO_KINK_MAX: 見えている 刈った面の 額がわの ふちの、高さ 1.5 ごとの 傾きの 変わり方（1 本の なだらかな線。たての線から 「く」の字に 折れると 0.27）
 */
const TWO_FOOT_W_MAX = 2.3;
const TWO_KINK_MAX = 0.17;
/** ツーブロックの 左がわを 大きく 塗って 測る（枠の座標） */
const TWO_BOX = { x: 18, y: 20, span: 26 };
const TWO_RES = 20;
const twoLeft = (art) => {
  const p = paint(art, TWO_RES, TWO_BOX);
  const [hair, cut] = [p.masks[p.keys.indexOf('hairFront')], p.keys.indexOf('hairShaved')];
  const mid = Math.round((36 - TWO_BOX.x) * TWO_RES);
  // 左の すそ: いちばん下の行から 1 上での、髪の はば
  let foot = -1;
  for (let y = 0; y < p.size; y++) for (let x = 0; x < mid; x++) if (hair[y * p.size + x]) foot = y;
  const row = foot - TWO_RES;
  let [l, r] = [-1, -1];
  for (let x = 0; x < p.size && r < 0; x++) {
    if (hair[row * p.size + x]) l = l < 0 ? x : l;
    else if (l >= 0) r = x;
  }
  // 見えている 刈った面の、額がわの ふち（行ごとの いちばん 内の x）
  const edge = [];
  for (let y = 0; y < Math.round((43 - TWO_BOX.y) * TWO_RES); y++) {
    let inner = -1;
    for (let x = 0; x < Math.round((50 - TWO_BOX.x) * TWO_RES); x++) if (p.top[y * p.size + x] === cut) inner = x;
    if (inner >= 0) edge.push([y / TWO_RES, inner / TWO_RES]);
  }
  const win = Math.round(1.5 * TWO_RES);
  const slope = (i) => (edge[i + win][1] - edge[i][1]) / (edge[i + win][0] - edge[i][0]);
  let kink = 0;
  for (let i = 0; i + 2 * win < edge.length; i++) kink = Math.max(kink, Math.abs(slope(i + win) - slope(i)));
  const rr = (v) => Math.round(v * 100) / 100;
  return { footY: rr(TWO_BOX.y + foot / TWO_RES), footW: rr((r - l) / TWO_RES), kink: rr(kink), rows: edge.length / TWO_RES };
};
const twoLeftBad = (look) => [
  ...(look.footW > TWO_FOOT_W_MAX ? [`左の すそが はば ${look.footW} で 丸く 終わる（袋の底）`] : []),
  ...(look.kink > TWO_KINK_MAX ? [`刈った面の 額がわの ふちが 折れている（傾きの 変わり ${look.kink}）`] : []),
];
test('F4・F5｜短い髪②③: ツーブロックの 左の すそは 細い毛先で 終わり、刈った面の 額がわの ふちは 上の髪の下から 耳の前へ 1 本の なだらかな線で 下りる。輪郭の全部', () => {
  assert.deepEqual(every('shape').flatMap((shape) => twoLeftBad(twoLeft(faceArt({ ...BASE, front: 25, back: 0, shape }))).map((m) => `${SHAPE_NAMES[shape]}: ${m}`)), []);
});

test('F4・F5｜検査が効いている 短い髪②③: 丸い 袋の底の すそ・たての線から 折れる 刈った面 は 出る。合う形は 通る', () => {
  // 反例は、ここで作った 変わらない形で組む。上の髪は 髪の座標・刈った面は 頭の座標
  const dress = (hairD, cutD) => {
    const art = faceArt({ ...BASE, front: 25, back: 0, shape: 0 });
    return {
      ...art,
      groups: art.groups
        .filter((g) => !g.key.startsWith('hair') || g.key === 'hairFront' || g.key === 'hairShaved')
        .map((g) => (g.key === 'hairFront' ? { ...g, shapes: [{ k: 'p', d: hairD, f: '#333333' }] } : g.key === 'hairShaved' ? { ...g, shapes: [{ k: 'p', d: cutD, f: '#999999' }] } : g)),
    };
  };
  const right = 'M50 16.4 C62.6 16.4 72.2 22 74.4 31 C75 34.6 75 38 73.9 41.2 C73.4 42.4 72.4 43.4 71.2 44.2 C70.6 42.8 69.4 41.6 67.8 40.8 C60 38 44 36 37.6 30.6';
  const tipHair = `${right} C35.2 32.6 32.8 36 31 39.4 C29.4 39.9 28.2 40.6 27.4 41.6 C26.9 40.8 26.4 39.8 26 38.6 C25.3 36.4 25.1 33.6 25.6 31 C27.8 22 37.4 16.4 50 16.4 Z`;
  const bagHair = `${right} C35.2 32.6 32.8 36 31 39.4 C30.2 39.8 29.4 40.4 28.6 41.2 C27.4 40.6 26.6 39.8 26.1 38.8 C25 35.8 25 33.4 25.6 31 C27.8 22 37.4 16.4 50 16.4 Z`;
  const side = (inner) => `M86 28 L86 55.2 L77.4 55.2 ${inner} Z M14 28 L14 55.2 L22.6 55.2 ${inner.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${Math.round((100 - Number(x)) * 100) / 100} ${y}`)} Z`;
  const smooth = side('C74.6 53.8 72.2 51.6 70.6 48.6 C69.2 45.8 68.4 42 67.6 38 C67 35 66.6 31.6 66.4 28');
  const bent = side('C75 54 72.4 52.2 70.8 50 C70 48.2 69.6 44.4 68.2 40.2 L68.2 28');
  const good = twoLeft(dress(tipHair, smooth));
  assert.deepEqual(twoLeftBad(good), [], `合う形が 落ちる ${JSON.stringify(good)}`);
  const bag = twoLeft(dress(bagHair, smooth));
  assert.ok(bag.footW > TWO_FOOT_W_MAX && twoLeftBad(bag).length === 1, `丸い 袋の底を 見のがす ${JSON.stringify(bag)}`);
  const kinked = twoLeft(dress(tipHair, bent));
  assert.ok(kinked.kink > TWO_KINK_MAX && twoLeftBad(kinked).length === 1, `折れた ふちを 見のがす ${JSON.stringify(kinked)}`);
});
