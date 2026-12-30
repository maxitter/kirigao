// 役割: 帽子と頭の大きさ・すそのはば・枠・つばの色
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-size.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check as auditCheck } from '../../src/audit/audit.ts';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE, countOf } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { sym as symOf } from '../../src/core/geom.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { CLOTH, CLOTH_NAMES } from '../../src/core/palette.ts';
import { RES, SIZE, applyT, every, gray } from './lib/hairBase.mjs';
import { VISORED, tint, wearing, wrapSides } from './lib/hairHatSide.mjs';
import { tagged } from './lib/hairTags.mjs';

/** つばの無い・つばの小さい帽子（山のはばを 頭と比べられる物）: キャップ・ニット帽・ポンポンニット・学生帽・うしろ向きキャップ */
const SNUG_HATS = tagged('hat', 'snug');
/** 髪の無い頭で、帽子が 頭の紙より 片側に これより広いと、頭より大きく見える（枠の座標。髪のある頭では 8 前後） */
const HAT_OVER_MAX = 4;
/** 層 key の紙の、左右のはし（枠の座標）。紙が無ければ null */
const spanX = (art, key) => {
  const g = art.groups.find((x) => x.key === key);
  if (!g) return null;
  const mask = raster(g.shapes, g.t, RES);
  let [lo, hi] = [Infinity, -Infinity];
  for (let p = 0; p < mask.length; p++) if (mask[p]) [lo, hi] = [Math.min(lo, p % SIZE), Math.max(hi, p % SIZE)];
  return [lo / RES, (hi + 1) / RES];
};
test('F153｜⑦髪の無い頭では、かぶる帽子が 頭より大きくならない。髪のある頭では、髪の大きさのまま', () => {
  const over = (face) => {
    const art = faceArt({ ...BASE, ...face });
    const [h0, h1] = spanX(art, 'head');
    const [c0, c1] = spanX(art, 'hat');
    return Math.max(h0 - c0, c1 - h1);
  };
  for (const hatKind of SNUG_HATS) {
    // ソフトモヒカン（30）も 入れる: 深い帽子の下では、頭に貼った 髪の面（横の髪）だけを 見せる ＝ 帽子は 頭の大きさ（14 回目。ふつうの もみあげに 替えると、帽子を かぶった時だけ 髪が のびて 頭が 大きく 見えた）
    for (const frontKind of [0, 1, 30]) {
      for (const backKind of [0, 1, 29]) {
        // 前髪なし × うなじの髪（えりあし・えりあし長め）は、上の髪（オールバック）を描くので 髪のある頭（⑱）
        if (frontKind === 0 && backKind !== 0) continue;
        for (const shape of every('shape')) {
          const d = over({ front: frontKind, back: backKind, hat: hatKind, shape });
          assert.ok(d <= HAT_OVER_MAX, `${HAT_NAMES[hatKind]} × 前髪 ${frontKind} × うしろ髪 ${backKind} × ${SHAPE_NAMES[shape]}: 帽子が 頭より ${d} 広い`);
        }
      }
    }
    // 測り方が効いている: 髪のある頭（ぱっつん＋ボブ）・サイドだけ の髪では、帽子は 髪の大きさ（頭より ずっと広い）
    assert.ok(over({ front: 3, back: 3, hat: hatKind }) > HAT_OVER_MAX, `${HAT_NAMES[hatKind]}: 髪のある頭で、帽子が 髪の大きさになっていない`);
    assert.ok(over({ front: 0, back: 24, hat: hatKind }) > HAT_OVER_MAX, `${HAT_NAMES[hatKind]}: サイドだけ の髪で、帽子が 髪の大きさになっていない`);
    assert.ok(over({ front: 0, back: 1, hat: hatKind }) > HAT_OVER_MAX, `${HAT_NAMES[hatKind]}: 前髪なし × えりあし（上の髪を描く）で、帽子が 髪の大きさになっていない`);
  }
});

const HEAD_KEYS = /^(hair|head|ears)/;
/** 王冠の左右のはばの中で、王冠より上に 頭・髪が のぞく幅（枠の座標） */
const headOverCrown = (art) => {
  const p = paint(art, RES);
  const at = p.keys.indexOf('hat');
  let n = 0;
  for (let x = 0; x < p.size; x++) {
    let first = -1;
    let hatIn = false;
    for (let y = 0; y < p.size; y++) {
      const v = p.top[y * p.size + x];
      if (first < 0 && v >= 0) first = v;
      if (v === at) hatIn = true;
    }
    if (hatIn && first !== at && HEAD_KEYS.test(p.keys[first])) n++;
  }
  return n / RES;
};
test('F148｜帽③王冠は、頭の てっぺんに のる輪（山の間・横に 頭が のぞかない）で、すその左右は 頭の輪郭まで届く', () => {
  for (const [front, back] of [[8, 0], [3, 3], [0, 0], [1, 0]]) {
    const art = faceArt({ ...BASE, hat: 15, front, back });
    assert.ok(headOverCrown(art) <= 0.5, `前髪 ${front} × うしろ髪 ${back}: 王冠の上に 頭が ${headOverCrown(art)} のぞく`);
    assert.ok(Math.min(...wrapSides(art)) >= 8, `前髪 ${front} × うしろ髪 ${back}: 王冠が 輪郭に届く高さ ${wrapSides(art)}`);
  }
  // 検査が効いている: おでこの前に貼った 頭より せまい王冠
  const paper = { k: 'p', d: 'M50 11.5 L60.5 22.5 L71 14.5 L69 31.5 Q50 34.7 31 31.5 L29 14.5 L39.5 22.5 Z', f: '#888888' };
  assert.ok(headOverCrown(wearing(faceArt({ ...BASE, hat: 15, front: 8, back: 0 }), [paper])) > 5);
});

/** 山のある帽子: [番号, 山の紙の番目, 山の すその高さ（帽子の座標。角の少し上）]。キャスケット（17）は、山が すそより外へ ふくらむ形なので、せまくないことだけを見る */
const CROWNS = [[1, 0, 36.6], [2, 2, 38], [3, 2, 38], [4, 2, 33.4], [5, 2, 33.6], [13, 1, 35], [14, 0, 36], [16, 1, 33.6], [17, 1, 34], [18, 0, 36]];
/** 山のすその 右のはしが、同じ高さの 頭（髪）の 右のはしより どれだけ外か（枠の座標）。shape = 山の紙 */
const crownOver = (face, shape, y) => {
  const art = faceArt({ ...BASE, ...face });
  const g = art.groups.find((x) => x.key === 'hat');
  const [, fy] = applyT(g.t, [0, y]);
  const row = Math.round(fy * RES);
  const end = (mask) => {
    for (let x = SIZE - 1; x >= 0; x--) if (mask[row * SIZE + x]) return (x + 1) / RES;
    return 50;
  };
  // 帽子で 切る前の 髪と、顔の紙
  const head = Math.max(...art.groups.filter((x) => x.key === 'head' || x.key === 'hairFront').map((x) => end(raster(x.shapes, x.t, RES))));
  return end(raster([shape], g.t, RES)) - head;
};
test('F151｜帽④帽子の山の すそは、頭（髪をふくむ）の幅より せまくない（小さな帽子を 上にのせたように見えない）。髪の無い頭では、頭より 大きくなりすぎない', () => {
  const bad = [];
  for (const [kind, at, y] of CROWNS) {
    const shape = hat(kind, '#888888').front[at];
    for (const front of [8, 3, 0, 1]) {
      const d = crownOver({ hat: kind, front, back: 0 }, shape, y);
      if (d < -0.25 || (kind !== 17 && d > HAT_OVER_MAX)) bad.push(`${HAT_NAMES[kind]} × 前髪 ${front}: 山のはしが 頭より ${d} 外`);
    }
  }
  assert.deepEqual(bad, []);
  // 検査が効いている: 頭より せまい山
  const small = { k: 'p', d: 'M50 12 C62 12 71.5 15.5 73 24 L74.6 35 H25.4 L27 24 C28.5 15.5 38 12 50 12 Z', f: '#888888', s: '#888888', w: 1.2 };
  for (const [front, most] of [[8, -2], [0, -0.5]]) assert.ok(crownOver({ hat: 5, front, back: 0 }, small, 33.6) < most, `前髪 ${front}: ${crownOver({ hat: 5, front, back: 0 }, small, 33.6)}`);
});

/** かぶり物の いちばん上（枠の座標）。アイコンは 枠の上のはし（0）で切れる */
const hatTop = (shapes, t) => {
  const box = { x: 0, y: -20, span: 100 };
  const mask = raster(shapes, t, RES, box);
  for (let p = 0; p < mask.length; p++) if (mask[p]) return Math.floor(p / SIZE) / RES + box.y;
  return SIZE;
};
test('F158｜帽⑧かぶり物は、アイコンの枠の上で切れない（王冠の玉・ポンポン・角帽の板が、枠の中に全部見える）', () => {
  const t = faceArt({ ...BASE, hat: 15, front: 8, back: 0 }).groups.find((g) => g.key === 'hat').t;
  const bad = every('hat').slice(1).map((kind) => [HAT_NAMES[kind], hatTop(hat(kind, '#888888').front, t)]).filter(([, y]) => y < -0.5);
  assert.deepEqual(bad, []);
  // 検査が効いている: 枠の上へ 出る玉
  assert.ok(hatTop([{ k: 'c', x: 50, y: 9.6, r: 5.4, f: '#888888' }], t) < -5);
});

/** つばと 山の色の差（RGB の いちばん大きい差）の下限。これより近いと、黒い帽子で つばの形が消えて ヘルメットに見える */
const VISOR_TINT = 12;
test('F159｜帽⑨つばの色は、布の色の どれでも（黒・紺も）山と見分けられる', () => {
  const bad = [];
  for (const [kind, crownAt, visorAt] of VISORED) CLOTH.forEach((c, i) => {
    const list = hat(kind, c).front;
    if (tint(list[crownAt].f, list[visorAt].f) < VISOR_TINT) bad.push(`${HAT_NAMES[kind]} × ${CLOTH_NAMES[i]}`);
  });
  assert.deepEqual(bad, []);
  // 検査が効いている: 黒の布に INK を 2割 混ぜた色は、山と同じ色に見える
  assert.ok(tint('#2E2C2B', '#2D2B2A') < VISOR_TINT);
});

/** 髪の無い頭で、帽子の下のはし（頭の横 = まん中から 20）から 耳の上のはしまでの 高さ（枠の座標）の上限。つばのある帽子・ニット帽と 同じくらいまで 深くかぶる */
const BARE_GAP = 8.8;
const bareGap = (art) => {
  const p = paint(art, RES);
  const [cap, ears] = [p.masks[p.keys.indexOf('hat')], p.masks[p.keys.indexOf('ears')]];
  const top = Math.floor(ears.findIndex((v) => v) / p.size);
  return Math.max(...[30, 70].map((x) => { let y = p.size - 1; while (y > 0 && !cap[y * p.size + x * RES]) y--; return (top - y) / RES; }));
};
const HIGH_EYES = { eye: 14, eyeY: 0, eyeSize: countOf('eyeSize') - 1 };
const hidesGlasses = (art) => auditCheck(art).some((v) => v.rule === 'V5');
test('F151・F152｜帽⑯つばの無い帽子（ベレー帽・角帽・うしろ向きキャップ）は、髪の無い頭でも 深くかぶる（上に ちょこんと のせて見えない）・めがねを かくすほど 深くしない', () => {
  // 頭の大きさで かぶる頭: 前髪なし・坊主・ソフトモヒカン（うしろ髪なし。ソフトモヒカンは、深い帽子の下では 頭に貼った 髪の面だけ）
  for (const kind of tagged('hat', 'brimless')) for (const front of [0, 1, 30]) {
    const gap = bareGap(faceArt({ ...BASE, hat: kind, front, back: 0 }));
    assert.ok(gap < BARE_GAP, `${HAT_NAMES[kind]} × 前髪 ${front}: 耳まで ${gap}`);
    // 深くしすぎない: 目を いちばん上にした顔で、めがねが 帽子に かくれない（点検 V5）
    for (const glasses of [1, 7]) for (const eyeGap of every('eyeGap')) assert.ok(!hidesGlasses(faceArt({ ...BASE, ...HIGH_EYES, hat: kind, front, back: 0, glasses, eyeGap })), `${HAT_NAMES[kind]} × めがね ${glasses} × 間かく ${eyeGap}: めがねが かくれる`);
  }
  // 検査が効いている: すその角が 41.8 の 深すぎる山は、めがねを かくす
  const deepest = gray(symOf('M50 22 L74 22 C77.6 26 79.6 34 79.8 41.8 Q64.9 43.8 50 43.8'));
  assert.ok(hidesGlasses(wearing(faceArt({ ...BASE, ...HIGH_EYES, hat: 14, front: 0, back: 0, glasses: 1, eyeGap: countOf('eyeGap') - 1 }), [deepest])));
  // 検査が効いている: すその角が 36.8 の山（下のふちを 深くする前の 角帽）
  const shallow = gray(symOf('M50 22 L74 22 C77.6 26 79.6 31.4 79.8 36.8 Q64.9 38.8 50 38.8'));
  assert.ok(bareGap(wearing(faceArt({ ...BASE, hat: 14, front: 0, back: 0 }), [shallow])) > BARE_GAP);
});
