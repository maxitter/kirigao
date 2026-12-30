// 役割: 「形の決まり」の契約テスト。パーカーの輪（フードの口）の形・開き・高さ。パーカー × 標準の台（輪郭・服の色の全部）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-hood-ring.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { HEAD_T, headPath, SHAPE_NAMES, shoulders } from '../../src/core/base.ts';
import { lowerPath, sym } from '../../src/core/geom.ts';
import { CLOTH, CLOTH_NAMES } from '../../src/core/palette.ts';
import { wear } from '../../src/core/wear.ts';
import { colorGap, every, flipX, lumaOf } from './lib/face-paint.mjs';
import { cutPaper } from './lib/face-wear.mjs';

const RING_RES = 16;
const RING_VIEW = { x: 18, y: 56, span: 64 };
const RING_SIZE = RING_VIEW.span * RING_RES;

/** 首から 胸までを 紙ごとに塗り、画素ごとに いちばん上の紙の名前を返す: at(x, y) → 'bg'・'mound'（うしろの布。折り目を ふくむ）・'neck'・'cloth'（肩の紙）・'in'（内がわ。肩の紙に 刷るので、肩の紙の 上だけ）・'ring'（輪）・'cord'（穴と ひも）・'head' */
const ringLook = (w, shape) => {
  const seen = new Array(RING_SIZE * RING_SIZE).fill('bg');
  const draw = (shapes, t) => raster(shapes, t, RING_RES, RING_VIEW);
  const lay = (name, shapes, t, clip) => { if (shapes.length) draw(shapes, t).forEach((v, p) => { if (v && (!clip || clip[p])) seen[p] = name; }); };
  const body = [cutPaper(shoulders(w.neckline, w.drop), w.body)];
  lay('mound', w.behind);
  lay('neck', [cutPaper(`M40 56 H60 V${96 + w.drop} H40 Z`, '#fff')]);
  lay('in', w.under);
  lay('cloth', body);
  lay('in', w.on, undefined, draw(body));
  lay('ring', w.front.slice(0, 2));
  lay('cord', w.front.slice(2));
  lay('head', [cutPaper(headPath(shape), '#fff')], HEAD_T);
  return (x, y) => seen[Math.floor((y - RING_VIEW.y) * RING_RES) * RING_SIZE + Math.floor((x - RING_VIEW.x) * RING_RES)];
};
const RING_STEP = 1 / RING_RES;

/** 高さ y の行で、紙 name が 見える はば（x0 〜 x1 の間） */
const ringSpan = (at, name, y, x0, x1) => { let n = 0; for (let x = x0 + RING_STEP / 2; x < x1; x += RING_STEP) if (at(x, y) === name) n++; return n * RING_STEP; };

/** 輪が 首から はなれている はば: 首と 輪の間（左右）に 見える うしろの布・暗い 内がわの はば。[いちばん広い行（左右の 小さいほう）・鎖骨の 高さ 78] */
const ringGap = (w, shape) => {
  const at = ringLook(w, shape);
  const open = (y, x0, x1) => ringSpan(at, 'in', y, x0, x1) + ringSpan(at, 'mound', y, x0, x1);
  const row = (y) => Math.min(open(y + w.drop, 34, 50), open(y + w.drop, 50, 66));
  let wide = 0;
  for (let y = 76; y < 90; y += 0.25) wide = Math.max(wide, row(y));
  return [wide, row(78)];
};

/** 下限。直す前の 首に ぴったり沿う 帯は どちらも 1 より 小さい */
const [RING_GAP, RING_GAP_LOW] = [5, 3.5];

test('服㉘パーカーの 輪は 首から はなれて 開く: 首の両わきに、フードの うしろの布・暗い 内がわが 見える（首に ぴったり沿う 立ちえり・胸当てに 見えない。輪郭の全部）［F339］', () => {
  for (const shape of every('shape')) {
    const [wide, low] = ringGap(wear(5, '#3b5b8c', shape), shape);
    assert.ok(wide >= RING_GAP && low >= RING_GAP_LOW, `${SHAPE_NAMES[shape]}: いちばん広い所 ${wide}・鎖骨の高さ ${low}`);
  }
});

/** 直す前の形。変わらない形として ここに書く: band・rim = 首に ぴったり沿う 帯と その ふち（2 回目）・mound = 低く 寝て 反り返る 山（3 回目）／
 *   highBand・highMound = あごの 高さまで 上がる 輪と 布（4 回目に 利用者が「そんなに 上がること ある？」と 言った 形）・collar = 胸まで たれない 首輪・apart = まん中で 合わさらない 輪 */
const RING_OLD = {
  band: 'M60.2 70 L60.2 77.4 C59.6 83.4 54.8 87.2 50 88.8 L50 94.6 C58 92 64.4 86.8 66 79.6 C66 75 63.4 71.6 60.2 70 Z',
  rim: 'M59.9 73 C59 82.2 54.6 86.4 50 88 L50 88.6 C54.7 87 59.4 83.3 60 77.4 L59.9 73 Z',
  mound: 'M50 70.2 L60.2 70.2 C64.4 70.5 68.6 72 71 74.9 C72.5 76.7 73.2 78.4 73.8 79.8 C74.3 81.2 75 82.2 76 83.2 L78.8 86 L50 88',
  highBand: 'M57 57.6 C62.6 60.8 64.4 65.8 64.2 71 C63.9 78.4 57.6 86 50 89.2 L50 94.4 C60.2 91.2 68 82.4 68.2 71.6 C68.3 66 66.2 61 60.8 57.6 Z',
  highMound: 'M50 61.6 L65.6 61.6 C72.9 61.6 75.55 67.4 75.65 73.6 C75.75 78.2 74.9 80.8 72.6 82.6 L50 88',
  collar: 'M60 71.6 C67 72.2 71.2 76 71 80 C70.4 85.6 61 89.4 50 91 L50 85.4 C58 84.4 65 82.6 66 79.6 C66.4 77.4 64 75.8 60 75.6 Z',
  apart: 'M60 71.6 C67 72.2 71.2 77 71 82.6 C70.4 91.4 63 97 54 99.4 L52.6 93 C58.6 91.4 65 87.6 66 82.4 C66.4 78.6 64 75.8 60 75.6 Z',
};
const bothSides = (d) => `${d} ${flipX(d)}`;
const clothPaper = (d) => ({ k: 'p', d, f: '#667788', s: '#667788', w: 0.6 });

/** 輪・内がわ・うしろの布 を 替えた パーカー（どれも 体を下げる前の 右半分） */
const ringSwap = (shape, { band, inside, mound }) => {
  const w = wear(5, '#3b5b8c', shape);
  const down = (d) => lowerPath(d, w.drop);
  return {
    ...w,
    ...(band ? { front: [clothPaper(down(bothSides(band))), clothPaper(down(bothSides(band))), ...w.front.slice(2)] } : {}),
    ...(inside ? { on: [cutPaper(down(bothSides(inside)), '#334455')] } : {}),
    ...(mound ? { behind: [clothPaper(down(sym(mound)))] } : {}),
  };
};

test('検査が効いている 服㉘: 首に ぴったり沿う 帯（直す前の形）は 出る［F339］', () => {
  for (const shape of every('shape')) {
    const [wide, low] = ringGap(ringSwap(shape, { band: RING_OLD.band, inside: RING_OLD.rim }), shape);
    assert.ok(wide < RING_GAP / 2 && low < RING_GAP_LOW / 2, `${SHAPE_NAMES[shape]}: ${wide}・${low}`);
  }
});

/** 輪の開き（左右の 内のふちの間）の はばの列（体の座標の 高さ 76 〜 92 を 2 きざみ）・合わさる高さ・肩の上（高さ 80 〜 88）の 輪の 横の太さの [細い所, 太い所] */
const ringDrop = (w) => {
  const mask = raster([w.front[1]], undefined, RING_RES, RING_VIEW);
  const on = (x, y) => mask[Math.floor((y + w.drop - RING_VIEW.y) * RING_RES) * RING_SIZE + Math.floor((x - RING_VIEW.x) * RING_RES)];
  const inner = (y) => { for (let x = 50 + RING_STEP / 2; x < 80; x += RING_STEP) if (on(x, y)) return x; return Infinity; };
  const widths = Array.from({ length: 9 }, (_, i) => (inner(76 + 2 * i) - 50) * 2);
  let meet = 72;
  while (meet < 104 && !on(50, meet)) meet += RING_STEP;
  const thick = Array.from({ length: 5 }, (_, i) => { const a = inner(80 + 2 * i); let b = a; while (on(b, 80 + 2 * i)) b += RING_STEP; return b - a; });
  return { widths, meet, thick: [Math.min(...thick), Math.max(...thick)] };
};

/** 輪の紙の、左右に 返して 重ならない 画素の 割合（0 = 左右が 同じ） */
const ringLopsided = (w) => {
  const mask = raster([w.front[1]], undefined, RING_RES, RING_VIEW);
  let [all, off] = [0, 0];
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    all++;
    if (!mask[p - (p % RING_SIZE) + (RING_SIZE - 1 - (p % RING_SIZE))]) off++;
  }
  return all ? off / all : 1;
};

/** 肩から 胸へ たれる 輪か。だめなら わけを返す */
const ringFlaw = (w) => {
  const { widths, meet, thick } = ringDrop(w);
  const wide = Math.max(...widths);
  const note = `開き ${widths.map((v) => v.toFixed(1)).join(' ')}・合わさる高さ ${meet.toFixed(2)}・太さ ${thick.map((v) => v.toFixed(2)).join('〜')}`;
  if (wide < 30) return `開きが 首（20）の 1.5 倍に 足りない: ${note}`;
  if (widths[0] > wide - 4) return `上で すぼまらない（首の うしろへ 回って 見えない）: ${note}`;
  if (meet < 92) return `胸まで たれない: ${note}`;
  if (meet > 95) return `胸の まん中で 合わさらない: ${note}`;
  if (widths[8] > wide * 0.55) return `下が とがらない: ${note}`;
  // 輪の 無い 行（はば ∞）は、上の どの 比べ方も すり抜ける（∞ は「広い」に 数えられる）ので、ここで 止める。左右の ちがいも 同じ
  if (widths.some((v) => !Number.isFinite(v))) return `輪が 途中で 切れている（輪の 無い 行が ある）: ${note}`;
  const lop = ringLopsided(w);
  if (lop > 0.01) return `輪の 左右が ちがう（${(lop * 100).toFixed(1)}%）: ${note}`;
  if (thick[0] < 4.2 || thick[1] > 8.5) return `輪の 横の太さが 4.2 〜 8.5 に 入らない: ${note}`;
  return null;
};

test('服㉙パーカーの 輪は 肩から 胸へ たれる: 首の横で 首の 1.5 倍より 広く開き、上は 首の うしろへ すぼまり、下は 胸の まん中（高さ 92 〜 95）で 1 点に合わさる。肩の上の 横の太さは 4.2 〜 8.5（輪郭の全部）［F339］', () => {
  assert.deepEqual(every('shape').map((shape) => ringFlaw(wear(5, '#3b5b8c', shape))).filter(Boolean), []);
});

test('検査が効いている 服㉙: 首に ぴったり沿う 帯（直す前の形）・胸まで たれない 首輪・まん中で 合わさらない 輪 は 出る［F339］', () => {
  const why = (band) => ringFlaw(ringSwap(0, { band }));
  assert.match(why(RING_OLD.band), /開きが/);
  assert.match(why(RING_OLD.collar), /たれない/);
  assert.match(why(RING_OLD.apart), /合わさらない/);
});

/** 明るさの順: [輪 − うしろの布, うしろの布 − 内がわ, 肩の紙と うしろの布の 色の差] */
const ringTones = (w) => [lumaOf(w.front[1].f) - lumaOf(w.behind[0].f), lumaOf(w.behind[0].f) - lumaOf(w.on[0].f), colorGap(w.behind[0].f, w.body)];

/** 下限。いちばん近い色は 順に 緑 7.8・むらさき 29.3・オレンジ 16.2（うしろの布は 輪に 近づけ、内がわとは はっきり 離す） */
const RING_TONES = [7, 24, 14];

test('服㉛パーカーの 明るさの順は、どの服の色でも 輪 ＞ うしろの布 ＞ 暗い 内がわ。うしろの布は 肩の紙とも 見分けられる（黒・白・黄色で 1 枚に つながらない）［F342］', () => {
  const bad = CLOTH.flatMap((c, i) => { const t = ringTones(wear(5, c, 0)); return t.every((v, k) => v >= RING_TONES[k]) ? [] : [`${CLOTH_NAMES[i]}: ${t.map((v) => v.toFixed(1)).join('・')}`]; });
  assert.deepEqual(bad, []);
});

test('検査が効いている 服㉛: 内がわ・輪・肩の紙 と 同じ色の うしろの布 は 出る［F342］', () => {
  const w = wear(5, CLOTH[9], 0);
  [w.front[1].f, w.on[0].f, w.body].forEach((f, k) => assert.ok(ringTones({ ...w, behind: [{ ...w.behind[0], f }] })[k] < RING_TONES[k], `${k}`));
});

/** 輪の 開きの中に、あってはいけない紙が のぞく面積: 背景（首と 輪の間に うしろの布が 無い）・肩の紙（内がわに 服の色の 切れはし） */
const ringLeak = (w, shape) => {
  const at = ringLook(w, shape);
  const bad = {};
  for (let y = 58 + RING_STEP / 2; y < 102 + w.drop; y += RING_STEP) {
    const row = [];
    for (let x = 28 + RING_STEP / 2; x < 72; x += RING_STEP) row.push(at(x, y));
    const [a, b] = [row.indexOf('ring'), row.lastIndexOf('ring')];
    if (a < 0) continue;
    // 開きの中: 左の輪の 右のはし 〜 右の輪の 左のはし
    let [l, r] = [a, b];
    while (row[l] === 'ring' || row[l] === 'cord') l++;
    while (row[r] === 'ring' || row[r] === 'cord') r--;
    for (let k = l; k <= r; k++) if (row[k] === 'bg' || row[k] === 'cloth') bad[row[k]] = (bad[row[k]] ?? 0) + RING_STEP ** 2;
  }
  return Object.entries(bad).map(([k, v]) => `${SHAPE_NAMES[shape]}: ${k} ${v.toFixed(3)}`);
};

test('服㉜パーカーの 輪と 首の間・輪と 体の間に、背景・服の色の 切れはしが のぞかない（輪郭の全部）［F344］', () => {
  assert.deepEqual(every('shape').flatMap((shape) => ringLeak(wear(5, '#3b5b8c', shape), shape)), []);
});

test('検査が効いている 服㉜: うしろの布が 無い フード（首の横に 背景が のぞく）・内がわの紙が 無い フード（輪の中に 服の色が のぞく） は 出る［F344］', () => {
  const w = wear(5, '#3b5b8c', 0);
  assert.ok(ringLeak({ ...w, behind: [] }, 0).some((s) => s.includes('bg')));
  assert.ok(ringLeak({ ...w, on: [] }, 0).some((s) => s.includes('cloth')));
});

/**
 * フードの 紙（輪・うしろの布）の、見えている いちばん上が、あごの先（まん中の 列で 頭の紙の いちばん下）より どれだけ 上に 出ているか。
 *   利用者の 指摘「そんなに 上がること ある？ 不自然。そんな 見え方 している フード 着ている人 いない」= 口の 高さまで 上がる 布と 輪（あごの先より 13 上）。
 *   利用者が 選んだ形（D）は、あごの先の すぐ わき（2 上）から 出る
 */
const ringAbove = (w, shape) => {
  const at = ringLook(w, shape);
  let [chin, top] = [0, Infinity];
  for (let y = RING_VIEW.y + RING_STEP / 2; y < 110; y += RING_STEP) {
    if (at(50, y) === 'head') chin = y;
    if (top < Infinity) continue;
    for (let x = 50 + RING_STEP / 2; x < 80; x += RING_STEP) if (['ring', 'mound'].includes(at(x, y))) { top = y; break; }
  }
  return chin - top;
};

/** 輪の紙が、首のふち（x 60・40）の すぐ 外（60.3・39.7）で、高さ 73.6 に あるか（輪の 上のはしが 左右とも 首に 付いている） */
const ringJoined = (w) => {
  const mask = raster([w.front[1]], undefined, RING_RES, RING_VIEW);
  return [60.3, 39.7].every((x) => !!mask[Math.floor((73.6 + w.drop - RING_VIEW.y) * RING_RES) * RING_SIZE + Math.floor((x - RING_VIEW.x) * RING_RES)]);
};

/** 上限。あごの先より 4 を こえて 上に 出ない（いまの形は 3 以下。指摘された形は 12 以上） */
const RING_ABOVE = 4;

test('服㊱パーカーの フードは、口の 高さまで 上がらない: 輪・うしろの布の 見えている いちばん上は、あごの先より 4 を こえて 上に 出ない（輪郭の全部）。輪の 上のはしは 首のふちに 付く（首の横に 輪の 切り口が 浮かない）［F341］', () => {
  for (const shape of every('shape')) {
    const w = wear(5, '#3b5b8c', shape);
    const above = ringAbove(w, shape);
    assert.ok(above <= RING_ABOVE, `${SHAPE_NAMES[shape]}: あごの先より ${above.toFixed(2)} 上`);
    assert.ok(ringJoined(w), `${SHAPE_NAMES[shape]}: 輪の 上のはしが 首から はなれている`);
  }
});

test('検査が効いている 服㊱: 利用者に 指摘された 形（口の 高さまで 上がる 輪・うしろの布）は、どの輪郭でも 出る。首から はなれて 始まる 輪も 出る［F341］', () => {
  for (const shape of every('shape')) {
    const [cloth, ring] = [ringAbove(ringSwap(shape, { mound: RING_OLD.highMound }), shape), ringAbove(ringSwap(shape, { band: RING_OLD.highBand, mound: RING_OLD.mound }), shape)];
    assert.ok(cloth > RING_ABOVE + 2 && ring > RING_ABOVE, `${SHAPE_NAMES[shape]}: 布 ${cloth.toFixed(2)}・輪 ${ring.toFixed(2)}`);
  }
  const far = 'M62.4 71.6 C68 72.4 71.2 77 71 82.6 C70.4 91.4 61 97.8 50 100.2 L50 93.6 C58 91.8 65 87.6 66 82.4 C66.4 78.6 64.6 76 62.4 75.6 Z';
  assert.equal(ringJoined(ringSwap(0, { band: far })), false);
});
