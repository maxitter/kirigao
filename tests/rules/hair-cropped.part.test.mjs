// 役割: 刈った髪（ツーブロック・ソフトモヒカン）が、かぶせた物・別の髪型に見えない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-cropped.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { FRONT_NAMES, front } from '../../src/core/hairFront.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { RES, dressFront, every } from './lib/hairBase.mjs';

/** 髪の座標で、頭の横のはし（こめかみ）は 79.2。上の髪は、ここより外へ出ない。ツーブロックの横の毛先は、耳の上（髪の座標 47）より下へ垂れない */
const TEMPLE_X = 79.2;
const TWO_END_Y = 47;
/** ツーブロックの 上の髪の はば（髪の座標。まん中から）: 頭の いちばん 広い はば（こめかみの 頭のふち 23.4）より 外へ ふくらまない。上で 外へ ふくらんで こめかみで 内へ すぼむと、頭が ひょうたん形に 見える（利用者の 指摘 2026-12-26） */
const TWO_SIDE = 23.5;
/** ツーブロックの 上の髪の てっぺん（髪の座標）: うしろ髪の 頭の面も 深い 帽子も 無い 顔では、頭に 沿う 高さ（22）より 上へ 出ない。横に 髪が 無いので、ふつうの 髪の 高さ（16.4）だと 頭が たてに 長く 見える（利用者の 指摘 2026-12-26。案 D） */
const TWO_TOP = 21.9;
/** ソフトモヒカンの 上の髪（頭の てっぺんを 生えぎわまで おおう 短い髪 ＋ まん中に 立つ 毛先。前髪Z）: 立つ毛先は、ふつうの髪の高さ（髪の輪郭 TOP の てっぺん 16.5）より 0.5 までしか 上へ出ない。はばは、細い帯より広く・頭の横（こめかみの 頭のふち。まん中から 23.4）より 外へ 出ない（髪は 頭に沿って こめかみの下まで 続く） */
const MOHAWK_TOP = 16;
const MOHAWK_HALF_MIN = 11;
const MOHAWK_HALF_MAX = 23.4;
/**
 * 刈った髪の「のせた物に見えない」決まり（枠の座標。絵を塗った画素で測る）。
 *   FOOT_OVER_MAX: 上の髪の 下のはし（いちばん下から FOOT の高さ）で、頭の紙のふちより外へ出てよい幅。大きいと、頭の外で宙に終わる（きのこの かさ・かつら）
 *   BROW_HALF: まん中から この幅（額）には、刈った面を見せない（長い上の髪の下から 刈った色が のぞくと、坊主に 髪をのせたように見える）。
 *     ソフトモヒカンは、上の髪が 頭の まん中の せまい所だけに立つ髪なので、その根もとの幅だけを見る（その外に 刈った面が見えるのが 正しい形。前髪I）
 *   BAND_MIN〜BAND_MAX: ツーブロックで 耳の上に見える 刈った帯の高さ（消えると ふつうの短い髪・高すぎると 上の髪が のって見える。こめかみから もみあげまで たてに 9 以上 見せる 決まりは 前髪Z）
 */
const FOOT = 2;
const FOOT_FROM = 60;
const FOOT_OVER_MAX = 3;
const BROW_HALF = { 25: 14, 30: 7 };
const BROW_MIN = 0.15;
const BAND_MIN = 5;
const BAND_MAX = 16;
/** 刈った髪型の顔を塗って測る → { over: 上の髪の下のはしが 頭より外へ出る幅, brow: 額に見える刈った面の面積, band: 耳の上に見える刈った帯の高さ } */
const shavedLook = (art, browHalf = BROW_HALF[25]) => {
  const p = paint(art, RES);
  const at = (key) => p.keys.indexOf(key);
  const [hair, cut, head] = [at('hairFront'), at('hairShaved'), at('head')];
  const right = (mask, y) => {
    for (let x = p.size - 1; x >= 0; x--) if (mask[y * p.size + x]) return x;
    return -1;
  };
  let foot = -1;
  for (let y = p.size - 1; y >= 0 && foot < 0; y--) {
    for (let x = FOOT_FROM * RES; x < p.size; x++) if (p.masks[hair][y * p.size + x]) foot = y;
  }
  let over = -Infinity;
  for (let y = foot - FOOT * RES; y <= foot; y++) over = Math.max(over, (right(p.masks[hair], y) - right(p.masks[head], y)) / RES);
  let brow = 0;
  const rows = new Set();
  for (let q = 0; q < p.top.length; q++) {
    if (p.top[q] !== cut) continue;
    const x = (q % p.size) / RES;
    if (Math.abs(x - 50) < browHalf) brow++;
    else if (x > 50) rows.add(Math.floor(q / p.size));
  }
  return { over, brow: brow / RES ** 2, band: rows.size / RES };
};
test('F2・F3｜⑤刈った髪の上の髪は、のせた物に見えない（下のはしが 頭より大きく外へ出ない・刈った面が 額に見えない・ツーブロックの刈った帯は 耳の上だけ）。輪郭の全部', () => {
  const pts = (kind) => front(kind, '#000000').flatMap((sh) => (sh.k === 'p' ? pathPoints(sh.d).flat() : []));
  const two = pts(25);
  assert.ok(two.length > 0, FRONT_NAMES[25]);
  for (const [x, y] of two) {
    assert.ok(x <= TEMPLE_X && x >= 100 - TEMPLE_X, `ツーブロックの上の髪が、頭の横へ出ている (${x}, ${y})`);
    assert.ok(y <= TWO_END_Y, `ツーブロックの上の髪のはしが、耳の上より下へ垂れている (${x}, ${y})`);
    assert.ok(Math.abs(x - 50) <= TWO_SIDE, `ツーブロックの上の髪が、頭の はばより 外へ ふくらんでいる（ひょうたん形） (${x}, ${y})`);
  }
  const twoLow = front(25, '#000000', '#000000', false, false, true).flatMap((sh) => (sh.k === 'p' ? pathPoints(sh.d).flat() : []));
  assert.ok(twoLow.length > 0, FRONT_NAMES[25]);
  for (const [x, y] of twoLow) {
    assert.ok(y <= TWO_END_Y, `ツーブロック（低い形）の上の髪のはしが、耳の上より下へ垂れている (${x}, ${y})`);
    assert.ok(Math.abs(x - 50) <= TWO_SIDE, `ツーブロック（低い形）の上の髪が、頭の はばより 外へ ふくらんでいる（ひょうたん形） (${x}, ${y})`);
    assert.ok(y >= TWO_TOP, `ツーブロックの上の髪が、頭に 沿う 高さより 上へ 出ている（頭が 長く 見える） (${x}, ${y})`);
  }
  // どの 顔で 低い 形に なるか: うしろ髪の 頭の面も 深い 帽子も 無い 顔（深く かぶらない かざり・帯は 付けて よい。組の 全部は「ツーブロック × かざり①」）。頭の面（結んだ髪）が あると、ふつうの 高さ（うしろ髪の 奥の色を 上に のぞかせない）。深い 帽子の 下は 頭に 貼った 髪の面だけ（どちらの 形も 描かない）
  const drawn = (face) => JSON.stringify(faceArt({ ...BASE, front: 25, hat: 0, ...face }).groups);
  const [LOW_D, TALL_D] = ['M50 22 C61.8 22 70.8 26.3', 'M50 16.4 C61.8 16.4 70.6 22.6'];
  for (const back of [0, 1, 29]) {
    const art = drawn({ back });
    assert.ok(art.includes(LOW_D) && !art.includes(TALL_D), `ツーブロック × うしろ髪 ${back}: 上の髪が 低い 形に なっていない`);
  }
  for (const face of [{ back: 10 }, { back: 15 }, { back: 22 }, { back: 10, hat: 8 }, { back: 15, hat: 7 }, { back: 22, hat: 11 }]) {
    const art = drawn(face);
    assert.ok(!art.includes(LOW_D) && art.includes(TALL_D), `ツーブロック × ${JSON.stringify(face)}: 頭の面が あるのに 低い 形に なっている`);
  }
  for (const kind of every('hat').filter((k) => hat(k, '#333333').hatY !== null)) assert.ok(!drawn({ back: 0, hat: kind }).includes(LOW_D), `ツーブロック × ${HAT_NAMES[kind]}: 深い 帽子の 下で 低い 形に なっている`);
  const mohawk = pts(30);
  assert.ok(mohawk.length > 0, FRONT_NAMES[30]);
  for (const [x, y] of mohawk) {
    assert.ok(y >= MOHAWK_TOP, `ソフトモヒカンが、ふつうの髪より高く突き出している (${x}, ${y})`);
    assert.ok(Math.abs(x - 50) <= MOHAWK_HALF_MAX, `ソフトモヒカンの 髪が、頭の横より 外へ 張り出している (${x}, ${y})`);
  }
  const half = Math.max(...mohawk.map(([x]) => Math.abs(x - 50)));
  assert.ok(half >= MOHAWK_HALF_MIN, `ソフトモヒカンの山が、細い帯になっている（はばの半分 ${half}）`);
  const bad = [];
  for (const shape of every('shape')) {
    for (const kind of [25, 30]) {
      const look = shavedLook(faceArt({ ...BASE, front: kind, back: 0, shape }), BROW_HALF[kind]);
      const name = `${FRONT_NAMES[kind]} × ${SHAPE_NAMES[shape]}`;
      if (look.over > FOOT_OVER_MAX) bad.push(`${name}: 上の髪の下のはしが、頭より ${look.over} 外へ出ている`);
      if (look.brow >= BROW_MIN) bad.push(`${name}: 刈った面が、額に ${look.brow} 見えている`);
      if (kind === 25 && (look.band < BAND_MIN || look.band > BAND_MAX)) bad.push(`${name}: 耳の上の刈った帯の高さ ${look.band}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('F2・F3｜検査が効いている ⑤: 頭の外で宙に終わる上の髪・額に のぞく刈った面・高すぎる帯・消えた帯を 見つける', () => {
  // 反例は、ここで作った 変わらない形で組む（本物の髪の形を 小道具にしない）。上の髪は 髪の座標・刈った面は 頭の座標
  const wig = (endX, endY, fringeY) => `M50 16.4 C68 16.4 ${endX} 24 ${endX} ${endY} L66 ${endY} L66 ${fringeY} L34 ${fringeY} L34 ${endY} L${100 - endX} ${endY} C${100 - endX} 24 32 16.4 50 16.4 Z`;
  const side = (top) => `M68.2 ${top} H86 V55 H70 V52 L68.2 40.2 Z M31.8 ${top} H14 V55 H30 V52 L31.8 40.2 Z`;
  const brow = 'M30 20 H70 V36 H30 Z';
  const dress = (hairD, cutD) => {
    const art = faceArt({ ...BASE, front: 25, back: 0, shape: 0 });
    return {
      ...art,
      groups: art.groups
        .filter((g) => !g.key.startsWith('hair') || g.key === 'hairFront' || g.key === 'hairShaved')
        .map((g) => (g.key === 'hairFront' ? { ...g, shapes: [{ k: 'p', d: hairD, f: '#333333' }] } : g.key === 'hairShaved' ? { ...g, shapes: [{ k: 'p', d: cutD, f: '#999999' }] } : g)),
    };
  };
  const good = shavedLook(dress(wig(75, 45, 34), side(28)));
  assert.ok(good.over <= FOOT_OVER_MAX && good.brow < BROW_MIN && good.band >= BAND_MIN && good.band <= BAND_MAX, `合う形が 落ちる ${JSON.stringify(good)}`);
  // 頭の外へ広がって、高い所（こめかみより上）で終わる上の髪
  const cap = shavedLook(dress(wig(79, 37, 34), side(28)));
  assert.ok(cap.over > FOOT_OVER_MAX, `頭の外で終わる上の髪を 見のがす ${JSON.stringify(cap)}`);
  assert.ok(cap.band > BAND_MAX, `高すぎる帯を 見のがす ${JSON.stringify(cap)}`);
  // 前髪が短くて、額に 刈った面が のぞく
  const peek = shavedLook(dress(wig(75, 45, 26), `${side(28)} ${brow}`));
  assert.ok(peek.brow >= BROW_MIN, `額の刈った面を 見のがす ${JSON.stringify(peek)}`);
  // 上の髪が 耳まで下りて、刈った帯が消える
  const gone = shavedLook(dress(wig(75, 52, 34), side(28)));
  assert.ok(gone.band < BAND_MIN, `消えた帯を 見のがす ${JSON.stringify(gone)}`);
});

/** 前髪I: ソフトモヒカン。立つ毛先の数の下限・毛先と谷の高さの差（枠の座標）。かさの はば・毛先の数の上限と 場所は 前髪Z が 見る */
const SPIKE_COUNT = 2;
const SPIKE_DEEP = 0.4;
const spikesOf = (art) => {
  const p = paint(art, RES);
  const [hair, head] = [p.masks[p.keys.indexOf('hairFront')], p.masks[p.keys.indexOf('head')]];
  const width = (mask) => {
    let [l, r] = [Infinity, -Infinity];
    for (let q = 0; q < mask.length; q++) if (mask[q]) [l, r] = [Math.min(l, q % p.size), Math.max(r, q % p.size)];
    return r - l + 1;
  };
  const tops = [];
  for (let x = 0; x < p.size; x++) {
    let y = 0;
    while (y < p.size && !hair[y * p.size + x]) y++;
    if (y < p.size) tops.push(y / RES);
  }
  // 山を数える: 谷から SPIKE_DEEP 以上 上がって、また SPIKE_DEEP 以上 下がる所（両はしの外は 下がっている物とする）
  let [tips, up, turn] = [0, true, tops[0]];
  for (const y of [...tops, Infinity]) {
    if (up) {
      if (y < turn) turn = y;
      else if (y - turn >= SPIKE_DEEP) { tips++; up = false; turn = y; }
    } else if (y > turn) turn = y;
    else if (turn - y >= SPIKE_DEEP) { up = true; turn = y; }
  }
  return { tips, wide: width(hair) / width(head) };
};
test('F2｜前髪I: ソフトモヒカンは、上のふちに 短い毛先が 2 つ以上 立つ（なめらかな 山 1つ＝小さな帽子に しない。かさの はば・毛先の 数の上限と 場所は 前髪Z）。輪郭の全部', () => {
  for (const shape of every('shape')) {
    const s = spikesOf(faceArt({ ...BASE, front: 30, back: 0, shape }));
    assert.ok(s.tips >= SPIKE_COUNT, `${SHAPE_NAMES[shape]}: 毛先が ${s.tips} 本`);
  }
});

test('F2｜検査が効いている 前髪I: なめらかな 山 1つは 出る。毛先が 3 つ 立つ かさは 通る', () => {
  const smooth = spikesOf(dressFront([{ k: 'p', d: 'M32 34 C32 22 41 17 50 17 C59 17 68 22 68 34 Z', f: '#333333' }], { fillToo: false }));
  assert.ok(smooth.tips < SPIKE_COUNT, JSON.stringify(smooth));
  const tipped = spikesOf(dressFront([{ k: 'p', d: 'M32 34 C32 26 38 21 43.2 20.4 L46.8 18.1 L48.4 19.7 L51.8 16.2 L53.6 19.9 L56.2 17.7 L56.9 20.3 C62 21 68 26 68 34 Z', f: '#333333' }], { fillToo: false }));
  assert.ok(tipped.tips >= SPIKE_COUNT, JSON.stringify(tipped));
});
