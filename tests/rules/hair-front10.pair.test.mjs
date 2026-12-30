// 役割: 前髪の見え方（シースルー・アシメ・センターパート）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front10.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { RES, every } from './lib/hairBase.mjs';
import { FRONT10_EYES, FRONT10_RES, FRONT10_WAS31, FRONT10_art, FRONT10_hem, FRONT10_isHair, FRONT10_over, FRONT10_was, FRONT10_with } from './lib/hairFront10.mjs';

/**
 * センターパート: 左右の 束の 先は 目の 下〜ほお骨。目と、まゆの 内がわ 半分は 見える。分け目の 左右の 根もとは センター分けより 高い。束は 顔と 髪の 上だけに ある。
 *   測った数（直す前 → 今）: 先の 高さ 46.9（横の髪） → 56.3（目の 下のふちは 52.7）／分け目の 左右の 高さ（センター分けとの 差）0 → 0.9〜1・くぼみ 0 → 0.6
 */
const [FRONT10_CHEEK, FRONT10_LIFT, FRONT10_BROW] = [54.5, 0.8, 11.5];
/** 横をおろした うしろ髪では、束の 先が うしろ髪の 手前に 重なって 分からないので、目じりの 外（x 70 まで）で 目の 高さより 下まで 下りる ことを 見る（直す前 42・センター分け 40.3 → 今 52.6） */
const FRONT10_BESIDE = 50.4;
/** 束の 先の 高さ: 顔の 上（x 28〜72）で いちばん 低い 前髪 */
const FRONT10_low = (art, to = 72) => { const p = paint(art, FRONT10_RES); return Math.max(...Array.from({ length: (to - 61) * 4 }, (_, i) => FRONT10_hem(p, 61 + i / 4))); };
/** 頭の上の ふちの 高さ（分け目の 左右 14 と まん中。左右を もっと 高く すると、頭の上の おだんごの 根もとが かくれる〔うしろ髪 22・31・64〕） */
const FRONT10_crown = (art) => { const p = paint(art, FRONT10_RES); return [36, 64, 50].map((x) => { let y = 0; while (!FRONT10_isHair(p.keys[p.top[y * p.size + x * FRONT10_RES]])) y++; return y / FRONT10_RES; }); };
test('F54｜FRONT10 センターパート: 束は 目の下〜ほお骨まで 下りる・目と まゆの 内がわ 半分は 見える・分け目は くぼみ、左右は センター分けより 高い（頭の線から 3 まで）', () => {
  for (const back of [0, 3, 6]) for (const shape of every('shape')) {
    const low = FRONT10_low(FRONT10_art(31, { back, shape }), back ? 70 : 72);
    assert.ok(low >= (back ? FRONT10_BESIDE : FRONT10_CHEEK) && low <= 60, `うしろ髪 ${back} × 輪郭 ${shape}: 先 ${low}`);
  }
  for (const more of [...every('eye').map((eye) => ({ eye })), { eyeSize: 6 }, { eyeGap: 6 }]) assert.ok(FRONT10_over(FRONT10_art(31, more), FRONT10_EYES) < 0.1, JSON.stringify(more));
  for (const brow of every('brow')) assert.ok(FRONT10_over(FRONT10_art(31, { brow }), ['browR', 'browL'], FRONT10_BROW) < 0.1, `まゆ ${brow}`);
  const [plain, risen] = [8, 31].map((front) => FRONT10_crown(FRONT10_art(front)));
  risen.slice(0, 2).forEach((y, i) => assert.ok(plain[i] - y >= FRONT10_LIFT && plain[i] - y <= 3, `${plain[i]} → ${y}`));
  assert.ok(risen[2] - plain[2] >= FRONT10_LIFT / 2, `分け目の くぼみ ${plain[2]} → ${risen[2]}`);
});

test('F52｜FRONT10 センターパート: 束は 顔の 外・耳の 上に 浮かない（センター分けの 絵で 背景・耳・服だった 所に 出ない。束の 先は 顔か うしろ髪の 上）。うしろ髪の全部 × 輪郭の全部', () => {
  const bad = [];
  for (const back of every('back')) for (const shape of every('shape')) {
    const [p, q] = [8, 31].map((front) => paint(FRONT10_art(front, { back, shape }), RES));
    let off = 0;
    for (let i = 47 * RES * p.size; i < 62 * RES * p.size; i++) {
      const was = p.keys[p.top[i]];
      if ((q.keys[q.top[i]] ?? '').startsWith('hairF') && was !== 'head' && !FRONT10_isHair(was)) off++;
    }
    if (off / RES ** 2 > 0.5) bad.push(`うしろ髪 ${back} × 輪郭 ${shape}: ${off / RES ** 2}`);
  }
  assert.deepEqual(bad, []);
});

test('F52・F54｜検査が効いている FRONT10 センターパート: 直す前の 形・センター分けは 先が 高い。目の上に 下りる 束・まゆの 内がわに 下りる 束は 出る', () => {
  for (const art of [FRONT10_was(8, FRONT10_WAS31), FRONT10_art(8)]) assert.ok(FRONT10_low(art) < FRONT10_CHEEK - 3, `${FRONT10_low(art)}`);
  for (const back of [3, 6]) assert.ok(FRONT10_low(FRONT10_art(8, { back }), 70) < FRONT10_BESIDE - 3, `${FRONT10_low(FRONT10_art(8, { back }), 70)}`);
  const low = FRONT10_with(8, 'M52 20 L55 44 L62 58 L74 50 L74 20 Z');
  assert.ok(FRONT10_over(low, FRONT10_EYES) > 3);
  const art = FRONT10_art(8, { brow: 1 });
  assert.ok(FRONT10_over({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, mask: undefined, shapes: [{ k: 'p', d: 'M50 20 L50 52 L64 52 L64 20 Z', f: '#333333' }] } : g)) }, ['browR', 'browL'], FRONT10_BROW) > 1);
});
