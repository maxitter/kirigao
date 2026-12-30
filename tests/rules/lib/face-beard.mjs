// 役割: ひげの「形の決まり」のテストで使う道具（ひげだけの顔・わざと壊した ひげの顔・口のまわりの肌の測り方）。
// 入出力: beardFace(選び方) → 絵 ／ withBeard([[層, 図形]]) → ひげを差しかえた絵 ／ lipPixels(絵) → 口のまわりの ひげ・口の画素 ／ skinAround(絵) → 口のまわりの肌の太さ ／ jawFaults(番号の列) → あごのひげの不具合。
import assert from 'node:assert/strict';
import { paint } from '../../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../../src/core/base.ts';
import { BASE } from '../../../src/core/code.ts';
import { BEARD_NAMES } from '../../../src/core/details.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { every, RES } from './face-paint.mjs';

/** あごのふちまで届いていること、と言える すき間（枠の座標） */
export const CHIN_GAP = 0.75;

/** 口のまわりだけを塗る（ひげ × 口の総当たりを速く流す） */
export const MOUTH_BOX = { x: 30, y: 52, span: 40 };
export const MOUTH_SIZE = MOUTH_BOX.span * RES;

/** めがね・鼻が、口を下へ押す組（めがねは 下のふちが いちばん低い物・鼻は いちばん大きく いちばん低く） */
export const PUSHES = [{}, { glasses: 7 }, { nose: 5, noseSize: 6, noseY: 6 }, { glasses: 7, nose: 5, noseSize: 6, noseY: 6 }];

export const layersAt = (face) => {
  const art = faceArt({ ...BASE, front: 0, back: 0, ...face });
  const p = paint(art, RES, MOUTH_BOX);
  const on = (key) => {
    const i = p.keys.indexOf(key);
    return i < 0 ? () => false : (q) => p.masks[i][q] > 0 || p.marks[i][q] > 0;
  };
  return { art, on };
};

/** あご・ほおのひげ kinds を、輪郭の全部 × 口の全部 × 口の大きさ・高さの端で描き、消える・途切れる・口にのる顔を返す: { bad = 不具合の一覧, n = 見た顔の数, spots = 口の置き方の数 } */
export function jawFaults(kinds) {
  const bad = [];
  let n = 0;
  const cx = Math.round((50 - MOUTH_BOX.x) * RES);
  // 口をいちばん大きく（上・下の端）／ふつうの大きさで いちばん下（めがね・鼻に押された組も）
  const spots = [
    { mouthSize: 6, mouthY: 0 },
    { mouthSize: 6, mouthY: 6 },
    { mouthSize: 3, mouthY: 3, ...PUSHES[1] },
    { mouthSize: 6, mouthY: 6, ...PUSHES[2] },
    { mouthSize: 6, mouthY: 6, ...PUSHES[3] },
  ];
  for (const kind of kinds) for (const shape of every('shape')) for (const mouth of every('mouth')) for (const spot of spots) {
    const who = `${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × mouth ${mouth} ${JSON.stringify(spot)}`;
    const { art, on } = layersAt({ beard: kind, shape, mouth, ...spot });
    n++;
    if (!art.groups.some((g) => g.key === 'beard' || g.key === 'beardOut')) {
      bad.push(`${who}: ひげの紙が無い`);
      continue;
    }
    const [head, jaw, out, neck, mouthAt] = [on('head'), on('beard'), on('beardOut'), on('beardNeck'), on('mouth')];
    let gap = -Infinity;
    for (let x = cx - 1; x <= cx + 1; x++) {
      let [low, hair] = [-1, -1];
      for (let y = MOUTH_SIZE - 1; y >= 0 && (low < 0 || hair < 0); y--) {
        const q = y * MOUTH_SIZE + x;
        if (low < 0 && head(q)) low = y;
        if (hair < 0 && (jaw(q) || out(q) || neck(q))) hair = y;
      }
      gap = Math.max(gap, hair < 0 ? Infinity : (low - hair) / RES);
    }
    if (gap > CHIN_GAP) bad.push(`${who}: あごのふちまで ${gap}`);
    let over = 0;
    for (let q = 0; q < MOUTH_SIZE * MOUTH_SIZE; q++) if (mouthAt(q) && (jaw(q) || out(q))) over++;
    if (over) bad.push(`${who}: 口が ひげに ${over} 画素のる`);
  }
  return { bad, n, spots: spots.length };
}

/** ひげの層（下から上） */
export const BEARD_KEYS = ['beardOut', 'beardOutFlow', 'beard', 'beardFlow', 'beardLip', 'beardLipFlow'];
export const beardFace = (face) => faceArt({ ...BASE, front: 0, back: 0, nose: 0, ...face });

/** ひげの無い顔に、テストの中で作った紙（頭の座標）を ひげの層として足した絵（反例を組む） */
export const withBeard = (list, face = {}) => {
  const art = beardFace(face);
  const t = art.groups.find((g) => g.key === 'head').t;
  const at = art.groups.findIndex((g) => g.key === 'mouth');
  const made = list.map(([key, shapes]) => ({ key, t, clip: key === 'beard' ? 'face' : undefined, shapes }));
  return { ...art, chinBeard: true, groups: [...art.groups.slice(0, at), ...made, ...art.groups.slice(at)] };
};

/** ひげの紙（下から上の全部）の画素・口の画素。口のまわり（MOUTH_BOX）だけ */
export const lipPixels = (art) => {
  const p = paint(art, RES, MOUTH_BOX);
  const hairs = BEARD_KEYS.map((k) => p.keys.indexOf(k)).filter((i) => i >= 0).map((i) => p.masks[i]);
  const lips = p.masks[p.keys.indexOf('mouth')];
  return { hair: (q) => hairs.some((m) => m[q]), lip: (q) => lips[q] > 0 };
};

/** 口を囲むひげが、口のまわりに見せてよい 肌の太さの上限（枠の座標。口の紙から 肌だけを たどって ひげに当たるまで） */
export const LIP_SKIN_MAX = 1;

/** 口の紙から 肌だけを たどって届く、いちばん遠い所（枠の座標）。口が ひげに囲まれていなければ Infinity */
export function skinAround(art) {
  const { hair, lip } = lipPixels(art);
  const W = MOUTH_SIZE;
  const far = new Int16Array(W * W).fill(-1);
  let edge = [];
  for (let q = 0; q < W * W; q++) if (lip(q)) {
    far[q] = 0;
    edge.push(q);
  }
  for (let step = 0; ; step++) {
    const next = [];
    for (const q of edge) for (const to of [q - 1, q + 1, q - W, q + W]) {
      if (to < 0 || to >= W * W || far[to] >= 0 || hair(to)) continue;
      if (to % W === 0 || to % W === W - 1) return Infinity;
      far[to] = step + 1;
      next.push(to);
    }
    if (!next.length) return step / RES;
    edge = next;
  }
}

/** 横のふちを見る細かさ（あごのまわりだけ） */
export const CHIN_RES = 16;
export const CHIN_BOX = { x: 30, y: 62, span: 40 };

/** 短い毛 1本の 絵の具がのる所（根もとから。長さ 0.45・太さの半分 0.2・丸い はし） */
export const HAIR_INK = [[0, -0.2], [-0.2, 0], [0.2, 0], [-0.2, 0.45], [0.2, 0.45], [0, 0.65]];

export const stubbleOf = (face) => {
  const art = beardFace(face);
  const g = art.groups.find((x) => x.key === 'beard');
  // 毛と 頭の形を 同じ座標で 比べている（ひげの層は 頭と 同じ置き方）
  assert.equal(g.t, art.groups.find((x) => x.key === 'head').t);
  return g.shapes;
};
