// 役割: 型紙の約束 3（うしろに布のある服 × 肩に下がる束）の点検。1段目 = 服1つずつ・束1つずつ / 2段目 = 服 × うしろ髪 × 輪郭の全部の組で、束の外に残る布の太さだけを見る
//   うしろに布のある服を足す時は、behind に布を描き、fit（しまう半分）で布を手前の紙のうしろにしまえるようにする（wear/wearHood.ts）。束のある髪型を足す時は、何も書かなくてよい（形から測る）
// 使い方: node --test tests/pattern-hood.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../src/core/base.ts';
import { matOf } from '../src/core/bounds.ts';
import { faceArt } from '../src/core/draw.ts';
import { fill } from '../src/core/geom.ts';
import { BACK_NAMES, back } from '../src/core/hairBack.ts';
import { clothLeft, clothOf, hairOn, hasBackCloth, hoodFit } from '../src/core/hoodFit.ts';
import { HAIR_MOVE, strandsOf, thinBeside, tucks } from '../src/core/pattern/strandCloth.ts';
import { FINE } from '../src/core/pattern/strandGrid.ts';
import { WEAR_NAMES } from '../src/core/wear.ts';
import { BASE } from '../src/index.ts';

const WEARS = WEAR_NAMES.map((_, w) => w).filter(hasBackCloth);
const SHAPES = SHAPE_NAMES.map((_, s) => s);
/** 肩に下がる束のある髪型 */
const STRANDS = BACK_NAMES.map((_, b) => b).filter((b) => { const h = back(b, '#333333', '#222222'); return h.shoulder.length + h.over.length > 0; });
/** しまい方 fit の服で、束の外に細く残る側があるか */
const thin = (wear, kind, shape, fit) => {
  const sheets = clothOf(wear, shape, fit);
  const hair = hairOn(kind, sheets[0].area);
  return sheets.some((s, i) => tucks(thinBeside(s, hair[i])));
};

test('測る座標は、描く座標と同じ', () => {
  const m = matOf(faceArt({ ...BASE, front: 3, back: 14, hat: 0 }).groups.find((g) => g.key === 'hairShoulder').t);
  [m[0], m[3], m[4], m[5]].forEach((v, i) => assert.ok(Math.abs(v - HAIR_MOVE[i]) < 1e-6, `${v} と ${HAIR_MOVE[i]}`));
});

test('1段目: うしろに布のある服は、しまった形で布が束の横に出ない（束1本を首の横に下げて見る）', () => {
  assert.ok(WEARS.length > 0);
  for (const wear of WEARS) for (const shape of SHAPES) assert.equal(thin(wear, 14, shape, 3), false, `${WEAR_NAMES[wear]} × ${SHAPE_NAMES[shape]}: しまっても布が細く残る`);
});

test('1段目: 束のある髪型1つずつ、標準の輪郭で、束の横に布が細く残らない', () => {
  for (const kind of STRANDS) for (const wear of WEARS) assert.equal(thin(wear, kind, BASE.shape, hoodFit(wear, kind, BASE.shape)), false, `${WEAR_NAMES[wear]} × ${BACK_NAMES[kind]}`);
});

test('2段目: 服 × うしろ髪 × 輪郭の全部の組で、束の外に残る布は、無いか 1.5 以上。残りの太い組は、しまわない（理由なく形を変えない）', () => {
  const bad = [];
  let [tucked, kept] = [0, 0];
  for (const wear of WEARS) {
    for (const shape of SHAPES) {
      for (let kind = 0; kind < BACK_NAMES.length; kind++) {
        const fit = hoodFit(wear, kind, shape);
        const name = `${WEAR_NAMES[wear]} × ${BACK_NAMES[kind]} × ${SHAPE_NAMES[shape]}`;
        if (fit) {
          tucked++;
          if (thin(wear, kind, shape, fit)) bad.push(`${name}: しまっても細く残る`);
        } else {
          kept++;
          if (clothLeft(wear, kind, shape).some(tucks)) bad.push(`${name}: 細く残る`);
        }
      }
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(tucked > 0 && kept > tucked);
  // うしろに布の無い服は、いつも 0
  assert.ok(WEAR_NAMES.every((_, w) => WEARS.includes(w) || hoodFit(w, 14, 0) === 0));
});

test('反例: しまわなければ細く残る組・布のすぐ内がわを通る束は、点検が落とす。太く残る束・布にかからない束は落とさない', () => {
  assert.equal(thin(WEARS[0], 14, 0, 0), true);
  // 布の外のふちから by 内がわまでをおおう、まっすぐな束（枠の座標で作り、髪の座標に直して渡す）
  const [sheet] = clothOf(WEARS[0], 0);
  const { area, whole } = sheet;
  let edge = 0;
  whole.forEach((v, p) => { if (v) edge = Math.max(edge, area.x + ((p % area.cols) + 1) / FINE); });
  const bar = (from, to) => {
    const [l, r] = [from, to].map((x) => (x - HAIR_MOVE[2]) / HAIR_MOVE[0]);
    return thinBeside(sheet, strandsOf([fill(`M${l} 40 L${r} 40 L${r} 100 L${l} 100 Z`, '#000000')], [], area)[0]);
  };
  assert.ok(tucks(bar(55, edge - 0.6)), '0.6 だけ残る布');
  assert.ok(!tucks(bar(55, edge - 5)), '5 残る布');
  assert.equal(bar(55, edge + 2), 0, 'すっかりかくれた布');
  assert.equal(bar(edge + 3, edge + 6), 0, '布にかからない束');
});
