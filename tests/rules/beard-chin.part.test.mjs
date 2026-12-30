// 役割: 「形の決まり」の契約テスト。あご・ほおの ひげの形（あごのふち・段・折れ・もみあげ）。ひげ 1 種 × 標準の台（輪郭の全部・口の高さの端）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-chin.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { jawY, SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE, countOf } from '../../src/core/code.ts';
import { beard, BEARD_NAMES, JAW_BEARDS, lipReach } from '../../src/core/details.ts';
import { faceArt } from '../../src/core/draw.ts';
import { mouthReach } from '../../src/core/fit.ts';
import { beardFace, CHIN_BOX, CHIN_GAP, CHIN_RES, withBeard } from './lib/face-beard.mjs';
import { every, RES, SIZE } from './lib/face-paint.mjs';
import { CHEEK_BEARDS, CHIN_BEARDS, HANG_BEARDS } from './lib/face-tags.mjs';

test('③あごのひげは、どの輪郭でも あごのふちまで届く［F288］', () => {
  const bad = [];
  for (const kind of CHIN_BEARDS) {
    for (const shape of every('shape')) {
      const art = faceArt({ ...BASE, front: 0, back: 0, shape, beard: kind });
      const { keys, masks, marks } = paint(art, RES);
      const head = masks[keys.indexOf('head')];
      const at = keys.indexOf('beard');
      const paper = (p) => at >= 0 && (masks[at][p] || marks[at][p]);
      // まん中の 3 列で、顔の紙の いちばん下と、ひげの紙の いちばん下の差
      let gap = Infinity;
      for (let x = 50 * RES - 1; x <= 50 * RES + 1; x++) {
        let [low, hair] = [-1, -1];
        for (let y = SIZE - 1; y >= 0 && (low < 0 || hair < 0); y--) {
          if (low < 0 && head[y * SIZE + x]) low = y;
          if (hair < 0 && paper(y * SIZE + x)) hair = y;
        }
        if (hair >= 0) gap = Math.min(gap, (low - hair) / RES);
      }
      if (!(gap <= CHIN_GAP)) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]}: あごのふちまで ${gap}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('④口ひげは、口の角より下へ垂れない・口のはばを大きく越えない・小さすぎない［F289］', () => {
  const mouthHalf = mouthReach(0).half;
  for (const kind of every('beard').slice(1)) {
    const lip = beard(kind, '#000000', 0, 0, 0, 0).lip;
    if (!lip.length) continue;
    const r = lipReach(kind);
    // 口の中心（原点）より 1 以上 上で終わる（下へ垂れて、口の横に 尾が出ない）
    const low = Math.max(...r.pts.map(([, y, pad]) => y + pad));
    assert.ok(low <= -1, `${BEARD_NAMES[kind]}: 下のはしが 口の中心から ${low}`);
    // 横は、ふつうの口のはば（半分 ${mouthHalf}）の 0.8〜1.5 倍
    assert.ok(r.half >= mouthHalf * 0.8 && r.half <= mouthHalf * 1.5, `${BEARD_NAMES[kind]}: 横の半分 ${r.half}（口は ${mouthHalf}）`);
  }
});

test('③④の相手: あご・ほおに紙のある ひげの一覧（JAW_BEARDS）は、実際に紙のある物と同じ［F288・F292］', () => {
  const real = every('beard').filter((kind) => {
    const b = beard(kind, '#000000', 67, 0, 80, 84);
    return b.jaw.length + b.out.length + b.neck.length > 0;
  });
  assert.deepEqual([...JAW_BEARDS].sort((a, b) => a - b), real);
  assert.equal(BEARD_NAMES.length, countOf('beard'));
});

/** あごの下へ出る紙の、あごの先からの長さの下限・あごの線での 紙のはばと、下へ出る紙のはばの ずれの上限・下のふちの 谷の数（枠の座標） */
const CHIN_OVER_MIN = 1.2;
const CHIN_STEP_MAX = 1.1;
const NOTCH = 0.35;
const NOTCH_MIN = 2;
const NOTCH_MAX = 12;

/** あごを包むひげの不具合: あごの下へ出ているか・あごの線で 左右に段が無いか・下のふちが まっすぐ／きれいな弧でないか */
function chinFaults(art) {
  const p = paint(art, RES);
  const mask = (k) => p.masks[p.keys.indexOf(k)] ?? new Uint8Array(SIZE * SIZE);
  const [head, on, out] = [mask('head'), mask('beard'), mask('beardOut')];
  const [touch, hang, low] = [[], [], []];
  for (let x = 0; x < SIZE; x++) {
    let foot = -1;
    let hair = -1;
    for (let y = SIZE - 1; y >= 0 && foot < 0; y--) {
      if (head[y * SIZE + x]) foot = y;
      else if (hair < 0 && out[y * SIZE + x]) hair = y;
    }
    if (foot < 0) continue;
    // あごの線で、ひげの紙が 顔のふちまで来ている列（SEAM の分だけ 上まで見る）
    if ([0, 1, 2].some((d) => on[(foot - d) * SIZE + x])) touch.push(x);
    if (hair >= 0) {
      hang.push(x);
      low.push(hair);
    }
  }
  const bad = [];
  if (!hang.length) return ['あごの線で切れている（下へ出ていない）'];
  const chin = Math.max(...Array.from(head.keys()).filter((q) => head[q] && q % SIZE === SIZE / 2).map((q) => Math.floor(q / SIZE)));
  const over = (Math.max(...low) - chin) / RES;
  if (over < CHIN_OVER_MIN) bad.push(`あごの先より 下へ ${over} しか出ていない`);
  const step = Math.max(Math.abs(touch[0] - hang[0]), Math.abs(touch[touch.length - 1] - hang[hang.length - 1])) / RES;
  if (step > CHIN_STEP_MAX) bad.push(`あごの線で、左右に ${step} の段がある`);
  // 谷: 左右のどちらにも NOTCH より深く 下がった所がある、へこみ
  let notches = 0;
  let [peak, dip] = [-Infinity, Infinity];
  for (const y of low) {
    if (y < dip) dip = y;
    if (y > peak && dip === Infinity) peak = y;
    if (dip < Infinity && peak - dip >= NOTCH * RES && y - dip >= NOTCH * RES) {
      notches++;
      [peak, dip] = [y, y];
    }
    if (y > peak) [peak, dip] = [y, y];
  }
  if (notches < NOTCH_MIN) bad.push(`下のふちが なめらかすぎる（毛先の谷が ${notches}）`);
  if (notches > NOTCH_MAX) bad.push(`下のふちが 細かすぎる（毛先の谷が ${notches}）`);
  return bad;
}

test('ひげ③あごのひげ（あごひげ・口ひげとあごひげ・口のまわり・あご先）は、あごを包んで下へ出る・あごの線で段にならない・下のふちは 毛先（輪郭の全部 × 口の高さの端）［F300］', () => {
  const bad = [];
  for (const kind of HANG_BEARDS) for (const shape of every('shape')) for (const mouthY of [0, 3, 6]) {
    const faults = chinFaults(beardFace({ beard: kind, shape, mouthY }));
    if (faults.length) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × 口の高さ ${mouthY}: ${faults.join(' / ')}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ③: あごの線で すぱっと切れた ドーム・ドームの下に はばのちがう紙を足した ひげ（段）・下のふちが きれいな弧の ひげは 出る［F300］', () => {
  const f = '#48352b';
  const dome = ['beard', [{ k: 'e', x: 50, y: 76, rx: 9, ry: 6, f }]];
  assert.match(chinFaults(withBeard([dome])).join(), /あごの線で切れている/);
  const slim = ['beardOut', [{ k: 'e', x: 50, y: 74, rx: 6, ry: 4, f }]];
  assert.match(chinFaults(withBeard([slim, dome])).join(), /段がある.*なめらかすぎる/);
});

/** もみあげ〜ほおのひげが、顔の横のふちから これより はなれない（枠の座標）・見る高さ（耳の上の半分 → ）・いちばん上のはしの はばの上限（髪の無い頭で、すぱっと切れて見えない） */
const BURN_GAP = 0.75;
const BURN_FROM = 45;
const BURN_TOP_MAX = 1.6;

/** ほおから続くひげの不具合: 顔の横のふちに沿って、耳の前の高さから あごまで 途切れない・上のはしは 細くなって終わる */
function burnFaults(art) {
  const p = paint(art, RES);
  const head = p.masks[p.keys.indexOf('head')];
  const hair = ['beard', 'beardOut'].map((k) => p.keys.indexOf(k)).filter((i) => i >= 0).map((i) => p.masks[i]);
  const is = (x, y) => hair.some((m) => m[y * SIZE + x]);
  const bad = [];
  let top = -1;
  const chin = Math.max(...Array.from({ length: SIZE }, (_, y) => (head[y * SIZE + SIZE / 2] ? y : 0)));
  for (let y = 0; y < chin - 2 * RES; y++) {
    let left = 0;
    while (left < SIZE && !head[y * SIZE + left]) left++;
    if (left >= SIZE / 2) continue;
    let near = 0;
    while (near <= BURN_GAP * RES && !is(left + near, y)) near++;
    const has = near <= BURN_GAP * RES;
    if (has && top < 0) {
      top = y;
      // 上のはしの 1 下での はば
      let wide = 0;
      for (let x = left; x < SIZE / 2; x++) if (is(x, y + RES / 2)) wide++;
      if (wide / RES > BURN_TOP_MAX) bad.push(`上のはしが はば ${wide / RES} で 切れている`);
    }
    if (!has && y >= BURN_FROM * RES) {
      bad.push(`高さ ${y / RES} で、顔の横のふちに ひげが無い`);
      break;
    }
  }
  return bad;
}

test('ひげ④ほおから続くひげ（無精ひげ・ライン・フル・長い）は、どの輪郭・口の高さでも、耳の前から あごまで 途切れない。上のはしは 細くなって終わる［F301］', () => {
  const bad = [];
  for (const kind of CHEEK_BEARDS) for (const shape of every('shape')) for (const mouthY of [0, 3, 6]) {
    const faults = burnFaults(beardFace({ beard: kind, shape, mouthY }));
    if (faults.length) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × 口の高さ ${mouthY}: ${faults.join(' / ')}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ④: 口の高さから始まる ひげ・上のはしを 水平に切った帯は 出る［F301］', () => {
  const f = '#48352b';
  assert.match(burnFaults(withBeard([['beard', [{ k: 'p', d: 'M18 64 H82 V100 H18 Z', f }]]])).join(), /ひげが無い/);
  const band = 'M18 48 H29 C31 62 40 71 50 71 C60 71 69 62 71 48 H82 V100 H18 Z';
  assert.match(burnFaults(withBeard([['beard', [{ k: 'p', d: band, f }]]])).join(), /切れている/);
});

/** あごのひげの 横のふちが、あごの線の前後で 折れてよい角度の上限（度）・横のふちの きざみ（いったん内へ入って また出る）の上限（枠の座標） */
const BEND_MAX = 45;
const NICK_MAX = 0.05;

/** 横のふち（左右）: あごの線の前後での 折れ（上下 0.75 ずつの向きの差）と、内へ入って また出る きざみ */
function sideFaults(art) {
  const W = CHIN_BOX.span * CHIN_RES;
  const p = paint(art, CHIN_RES, CHIN_BOX);
  const layer = (k) => p.masks[p.keys.indexOf(k)] ?? new Uint8Array(W * W);
  const [head, on, out] = [layer('head'), layer('beard'), layer('beardOut')];
  const hair = (x, y) => on[y * W + x] > 0 || out[y * W + x] > 0;
  let [bend, nick] = [0, 0];
  for (const side of [-1, 1]) {
    const rows = [];
    for (let y = 0; y < W; y++) {
      let x = side < 0 ? 0 : W - 1;
      while (x >= 0 && x < W && !hair(x, y)) x -= side;
      rows.push(x >= 0 && x < W ? Math.abs(x + 0.5 - W / 2) / CHIN_RES : NaN);
    }
    // あごの線: ひげの横のはしが 顔の紙の外へ出る 最初の行（頭の紙のふち）
    const jaw = rows.findIndex((x, y) => x > 0 && !head[y * W + Math.round(W / 2 + side * (x - 0.3) * CHIN_RES)]);
    const arm = 0.75 * CHIN_RES;
    for (let i = jaw - CHIN_RES; i <= jaw + CHIN_RES / 2; i++) {
      const turn = (Math.atan2(rows[i] - rows[i - arm], 0.75) - Math.atan2(rows[i + arm] - rows[i], 0.75)) * (180 / Math.PI);
      if (turn > bend) bend = turn;
      for (let k = 1; k <= CHIN_RES / 2; k++) nick = Math.max(nick, Math.min(rows[i - k], rows[i + k]) - rows[i] || 0);
    }
  }
  return { bend, nick };
}

test('ひげ⑦あごのひげの横のふちは、あごの線で 折れない・きざみが無い（あごの上から 毛先まで 1本の なめらかな線。輪郭の全部 × 口の高さの端）［F300］', () => {
  const bad = [];
  for (const kind of HANG_BEARDS) for (const shape of every('shape')) for (const mouthY of [0, 3, 6]) {
    const { bend, nick } = sideFaults(beardFace({ beard: kind, shape, mouthY }));
    if (bend > BEND_MAX) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × 口の高さ ${mouthY}: 横のふちが ${bend.toFixed(0)} 度 折れる`);
    if (nick > NICK_MAX) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × 口の高さ ${mouthY}: 横のふちに ${nick} の きざみ`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑦: あごの線で 横のふちが折れる はまぐり形・あごの下の紙が 少し内から始まる きざみは 出る［F300］', () => {
  const f = '#48352b';
  // ふつうの輪郭の あごの線（中心から 6 の所）
  const jaw = jawY(0, 6);
  const top = `L56 ${jaw} Q54 ${jaw - 5} 50 ${jaw - 5} Q46 ${jaw - 5} 44 ${jaw}`;
  const clam = { k: 'p', d: `M50 ${jaw + 5} ${top} Z`, f };
  assert.ok(sideFaults(withBeard([['beardOut', [clam]], ['beard', [clam]]])).bend > BEND_MAX * 1.05);
  const [upper, lower] = [{ k: 'p', d: `M44 ${jaw - 5} H56 V${jaw} H44 Z`, f }, { k: 'p', d: `M44.2 ${jaw} H55.8 V${jaw + 0.4} H56 V${jaw + 4} H44 V${jaw + 0.4} H44.2 Z`, f }];
  assert.ok(sideFaults(withBeard([['beardOut', [upper, lower]]])).nick > NICK_MAX * 1.05);
});
