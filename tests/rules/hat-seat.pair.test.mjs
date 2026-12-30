// 役割: 帯・王冠と、髪の外のふち
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-seat.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { PHONES } from '../../src/audit/hatRules.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { HAIR_KEY, SEAT_RES, reseat, seatHeads, unseat } from './lib/hairPins.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 帯の はしの高さで、帯より 外に見える髪のはば（左・右）。はちまきは 帯だけを 見る（右のはしは 結び目が かくす） */
const pastBand = (art, kind) => {
  const g = art.groups.find((x) => x.key === 'hat');
  const wrap = kind === 12;
  const p = paint(art, SEAT_RES);
  const only = paint({ ...art, groups: art.groups.map((x) => (x === g ? { ...g, shapes: [g.shapes[wrap ? 1 : 0]] } : x)) }, SEAT_RES);
  const [mask, size] = [only.masks[only.keys.indexOf('hat')], p.size];
  return [1, -1].map((step) => {
    const rows = [];
    for (let y = 0; y < size; y++) { let x = step > 0 ? 0 : size - 1; while (x >= 0 && x < size && !mask[y * size + x]) x += step; if (step > 0 ? x < size / 2 : x > size / 2 && x < size) rows.push([y, x]); }
    const low = Math.max(...rows.map(([y]) => y));
    const wide = Math.max(...rows.map(([, x]) => Math.abs(x - size / 2)));
    const ends = rows.filter(([y, x]) => (wrap ? Math.abs(x - size / 2) > wide - 0.5 * SEAT_RES : y > low - 2 * SEAT_RES));
    return Math.max(...ends.map(([y, x]) => { let n = 0; for (let k = x - step; k >= 0 && k < size; k -= step) if (p.top[y * size + k] >= 0 && HAIR_KEY.test(p.keys[p.top[y * size + k]])) n++; return n / SEAT_RES; }));
  });
};
const PAST_MAX = 0.5;
test('F163｜かざり②カチューシャ・はちまき・ヘアバンドの はしは、どの前髪でも 髪の外のふちまで 届く（髪の内がわで とがって 終わらない）', () => {
  for (const kind of tagged('hat', 'wrap').filter((k) => k !== PHONES)) for (const face of seatHeads(kind)) {
    const past = pastBand(faceArt(face), kind);
    assert.ok(Math.max(...past) <= PAST_MAX, `${HAT_NAMES[kind]} × ${FRONT_NAMES[face.front]} × うしろ髪 ${face.back}: 左 ${past[0].toFixed(2)}・右 ${past[1].toFixed(2)}`);
  }
  // 検査が効いている: くるくる・マッシュに、広げずに 置いた帯
  for (const [kind, front, least] of [[7, 18, 3], [12, 18, 1.5], [19, 18, 2], [7, 11, 0.6]]) {
    const past = pastBand(reseat(faceArt({ ...BASE, hat: kind, front, back: 0 }), (t) => t.replace(/ translate\([^)]*\) scale\([^)]*\)$/, '')), kind);
    assert.ok(Math.max(...past) > least, `反例: ${HAT_NAMES[kind]} × ${FRONT_NAMES[front]} ${past}`);
  }
});

/** 王冠の 上のはし（先の玉は のぞく）より 上に見える髪の かたまりの 高さ。左の かたまりから 順に */
const overCrown = (art) => {
  const beads = hat(15, '#888888').front[3].d;
  const p = paint({ ...art, groups: art.groups.map((g) => (g.key === 'hat' ? { ...g, shapes: g.shapes.filter((s) => s.d !== beads) } : g)) }, SEAT_RES);
  const [mask, size] = [p.masks[p.keys.indexOf('hat')], p.size];
  const on = new Uint8Array(size * size);
  for (let x = 0; x < size; x++) {
    let top = 0;
    while (top < size && !mask[top * size + x]) top++;
    if (top < size) for (let y = 0; y < top; y++) if (p.top[y * size + x] >= 0 && HAIR_KEY.test(p.keys[p.top[y * size + x]])) on[y * size + x] = 1;
  }
  const list = [];
  for (let q = 0; q < on.length; q++) if (on[q]) {
    let [n, hi, lo] = [0, size, 0];
    const stack = [q];
    on[q] = 0;
    while (stack.length) { const v = stack.pop(); n++; const y = Math.floor(v / size); [hi, lo] = [Math.min(hi, y), Math.max(lo, y)]; for (const d of [1, -1, size, -size]) if (on[v + d]) { on[v + d] = 0; stack.push(v + d); } }
    if (n > 0.1 * SEAT_RES ** 2) list.push((lo - hi + 1) / SEAT_RES);
  }
  return list;
};
const HILL_MIN = 3;
const oneHill = (list) => list.length === 0 || (list.length === 1 && list[0] >= HILL_MIN);
/** 髪の側で 直す前髪（つんつんの 横の毛束・くるくる・はね毛・かきあげ）。帽子の下の髪の直し（hatFringe.ts）と 合わせたら 空にする */
const HAIR_SIDE = [];
test('F149｜かざり③王冠の上に 見える髪は、ひと続きの 山か、何も無いか（薄い切れはしが のぞかない・額に 貼りつかない）', () => {
  for (const face of seatHeads(15).filter((f) => !HAIR_SIDE.includes(f.front))) { const list = overCrown(faceArt(face)); assert.ok(oneHill(list), `王冠 × ${FRONT_NAMES[face.front]} × うしろ髪 ${face.back}: ${list}`); }
  // つんつんの 上に立つ毛束は ひと続きの 山（横の毛束は 髪の側）
  const spikes = (art) => overCrown(art).filter((h) => h > 7.5).length;
  assert.equal(spikes(faceArt({ ...BASE, hat: 15, front: 14, back: 0 })), 1);
  assert.ok(!oneHill(overCrown(unseat(faceArt({ ...BASE, hat: 15, front: 14, back: 0 }), 15, 14))), '反例: 毛束が いくつもに 分かれる高さ');
  // ツーブロックの 王冠は 頭の てっぺんに のる（上の髪が 王冠の上に 広く 残らない）
  assert.deepEqual(overCrown(faceArt({ ...BASE, hat: 15, front: 25, back: 0 })), []);
  // 検査が効いている: 薄い切れはしが 残る・いくつもの山に 分かれる・額まで 下げた 王冠
  assert.ok(!oneHill([1.8]) && !oneHill([4, 5]) && oneHill([6.6]));
  assert.ok(overCrown(reseat(faceArt({ ...BASE, hat: 15, front: 25, back: 0 }), (t) => `${t} translate(0 9)`)).some((h) => h > 5), '反例: 額に 貼りつく');
});
