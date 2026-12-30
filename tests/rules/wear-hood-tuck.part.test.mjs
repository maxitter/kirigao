// 役割: 「形の決まり」の契約テスト。パーカーの うしろの布を しまった形。髪の無い後ろ × 標準の台（輪郭の全部）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-hood-tuck.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, regions } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { CLOTH } from '../../src/core/palette.ts';
import { wear } from '../../src/core/wear.ts';
import { every } from './lib/face-paint.mjs';
import { TUCK_BOX, TUCK_RES, tuckPlain, withBehind } from './lib/face-tuck.mjs';

/** 見えている うしろの布の 形: 画素ごとに、いちばん上に 見える 布の 紙の 番号（1 = 布・2 = 折り目。布が 見えない 画素は 0・背景は -1） */
const clothShown = (art) => {
  // 布の 紙を 1 枚ずつ 層に 分けて 塗る（層に まとめると、折り目だけが 消えたのを 見のがす）
  const nth = [];
  const groups = art.groups.flatMap((g) => {
    if (g.key !== 'wearBehind') { nth.push(0); return [g]; }
    return g.shapes.map((s, i) => { nth.push(i + 1); return { ...g, shapes: [s] }; });
  });
  return Int16Array.from(paint({ ...art, groups }, TUCK_RES, TUCK_BOX).top, (t) => (t < 0 ? -1 : nth[t]));
};

/** しまう 前の 見える 形 plain から、fit で しまった あとに 見えるはずの 形: しまった 側は、輪の 外の 布（背景まで つながって 見える かたまり）が 消える。輪の 開きの 中と、しまわない 側は そのまま */
const clothExpect = (plain, fit) => {
  const n = TUCK_BOX.span * TUCK_RES;
  const out = Int16Array.from(plain, (v) => Math.max(v, 0));
  const cloth = Int16Array.from(plain, (v) => (v > 0 ? 1 : 0));
  for (const region of regions(cloth, n, false, (id) => id > 0)) {
    const list = region.pixels();
    if (!list.some((q) => [1, -1, n, -n].some((d) => plain[q + d] === -1))) continue;
    for (const q of list) if (fit & (TUCK_BOX.x + (q % n) / TUCK_RES < 50 ? 2 : 1)) out[q] = 0;
  }
  return out;
};

/** しまった 絵の 見える 形が、見えるはずの 形と ちがう 画素の 数（behindOf(fit) = うしろの布の 紙） */
const tuckGap = (shape, fit, behindOf) => {
  const art = tuckPlain(3, 0, shape);
  const want = clothExpect(clothShown(art), fit);
  return clothShown(withBehind(art, behindOf(fit))).reduce((sum, v, q) => sum + (Math.max(v, 0) !== want[q] ? 1 : 0), 0);
};

test('服㊳しまった 布は、輪の 外に 見えない: しまった 側では、輪の 外の 布が 全部 消える。輪の 開きの 中と、しまわない 側の 見える 形は、そのままの 形と 1 画素も ちがわない（折り目も。うしろ髪なし・輪郭の全部）［F345］', () => {
  const n = TUCK_BOX.span * TUCK_RES;
  for (const shape of every('shape')) {
    const plain = clothShown(tuckPlain(3, 0, shape));
    const gone = [1, 2].map((fit) => clothExpect(plain, fit).reduce((sum, v, q) => sum + (plain[q] > 0 && !v ? 1 : 0), 0));
    assert.ok(Math.min(...gone) > n / 4, `${SHAPE_NAMES[shape]}: そのままの 布が 輪の 外に 見えていない（${gone}）`);
    for (const fit of [0, 1, 2, 3]) assert.equal(tuckGap(shape, fit, (f) => wear(5, CLOTH[BASE.wearColor], shape, f).behind), 0, `${SHAPE_NAMES[shape]}・しまい方 ${fit}: 見える 形が ちがう`);
  }
});

test('検査が効いている 服㊳: 右だけ しまった 時に、左の 布の ふちが 少し 動く・左の 折り目が 消える のは 出る（背景に 接する 画素の「数」は 変わらない 直し方）［F345］', () => {
  const made = (f) => wear(5, CLOTH[BASE.wearColor], 0, f).behind;
  const moved = made(1).map((s) => ({ ...s, d: s.d.replace('24.8 80.8', '25.6 80.8') }));
  assert.notEqual(moved[0].d, made(1)[0].d, '反例の 点が 布の 形に 無い');
  assert.ok(tuckGap(0, 1, () => moved) > 0, 'ふち');
  assert.ok(tuckGap(0, 1, () => made(1).slice(0, 1)) > 0, '折り目');
});
