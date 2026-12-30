// 役割: ソフトモヒカンの毛先の列の広さ・姫カットの切り口の下の肌・刈った横の髪の色（帽子の下でも同じ）
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-cropped-row.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { RES, every } from './lib/hairBase.mjs';

/**
 * 短い髪④ ソフトモヒカンの 頭の上の 広がり（枠の座標。絵を塗った画素で測る）:
 *   毛先の列 = 上のふちが、いちばん高い 毛先から M25_CREST_DROP の 中に ある所。その はば ÷ 頭の紙の はば が M25_CREST_MIN 以上。
 *   まん中の 細い かたまり（直す前 0.26〜0.28）だと、こめかみから 上の線が 1 点へ しぼられて、頭が とがって 玉ねぎ・栗に 見える（再点検 7 回目）。いまは 0.40〜0.43。しきい値は まん中
 */
const [M25_CREST_DROP, M25_CREST_MIN] = [4, 0.34];
const M25_crestOf = (art) => {
  const q = paint(art, RES);
  const [hair, head] = [q.masks[q.keys.indexOf('hairFront')], q.masks[q.keys.indexOf('head')]];
  const tops = [];
  for (let x = 0; x < q.size; x++) {
    let y = 0;
    while (y < q.size && !hair[y * q.size + x]) y++;
    if (y < q.size) tops.push([x / RES, y / RES]);
  }
  const peak = Math.min(...tops.map(([, y]) => y));
  const zone = tops.filter(([, y]) => y <= peak + M25_CREST_DROP);
  let [l, r] = [Infinity, -Infinity];
  for (let i = 0; i < head.length; i++) if (head[i]) [l, r] = [Math.min(l, i % q.size), Math.max(r, i % q.size)];
  return Math.round(((zone[zone.length - 1][0] - zone[0][0]) / ((r - l + 1) / RES)) * 1000) / 1000;
};
/** 直す前の 上のふち（頭の丸みの まま すぼめて、まん中に 毛先 3 つ）。土台の 図形の、こめかみより 上の 所だけを 入れかえる */
const M25_OLD_TOP = 'C68.4 30.6 67.9 30.2 67.5 29.82 C66.75 28.75 65.92 27.71 65.02 26.72 C64.11 25.73 63.12 24.77 62.05 23.90 C60.97 23.03 59.41 22.08 58.55 21.48 C57.69 20.88 57.18 20.50 56.90 20.30 Q56.9 18.8 56.2 17.7 Q55.4 19 53.6 19.9 Q53.2 17.8 51.8 16.2 Q50.6 18.2 48.4 19.7 Q48 18.6 46.8 18.1 Q45 18.9 43.2 20.4 C42.93 20.64 42.41 21.18 41.56 21.81 C40.71 22.44 39.17 23.32 38.10 24.16 C37.02 25.01 36.02 25.92 35.11 26.88 C34.19 27.84 33.37 28.87 32.61 29.93 C31.86 30.98 31 31 30.6 31.2';
const [M25_FROM, M25_TO] = ['C71.9 38.2 70.8 34.4 69.4 31.2 ', 'C29.2 34.4 28.1 38.2 27.75 41.6'];
const M25_oldHawk = (art) => {
  let swapped = 0;
  const groups = art.groups.map((g) => (g.key !== 'hairFront' ? g : { ...g, shapes: g.shapes.map((sh) => {
    if (sh.k !== 'p' || !sh.d.includes(M25_FROM) || !sh.d.includes(M25_TO)) return sh;
    swapped++;
    return { ...sh, d: `${sh.d.slice(0, sh.d.indexOf(M25_FROM) + M25_FROM.length)}${M25_OLD_TOP} ${sh.d.slice(sh.d.indexOf(M25_TO))}` };
  }) }));
  assert.equal(swapped, 1, '入れかえる 土台の 図形');
  return { ...art, groups };
};
test('F7｜短い髪④: ソフトモヒカンの 毛先の列は、頭のはばの 3.4 割 以上に 広がる（まん中の 細い かたまりに しない ＝ 頭が とがって 玉ねぎ・栗に 見えない）。輪郭の全部', () => {
  for (const shape of every('shape')) {
    const wide = M25_crestOf(faceArt({ ...BASE, front: 30, back: 0, shape }));
    assert.ok(wide >= M25_CREST_MIN, `輪郭 ${shape}: 毛先の列の はば ÷ 頭の はば ${wide}`);
  }
});

test('F7｜検査が効いている 短い髪④: 頭の丸みの まま すぼめて まん中に 毛先 3 つ（直す前の形）は 出る', () => {
  const was = M25_crestOf(M25_oldHawk(faceArt({ ...BASE, front: 30, back: 0 })));
  assert.ok(was < M25_CREST_MIN - 0.04, `直す前の形: ${was}`);
});

/**
 * つなぎ④ 姫カットの 切り口の下の ほお（枠の座標。絵を塗った画素で測る。右がわ）:
 *   板の 内のふち（切り口より 上の M25_REF_Y の高さで、いちばん外に 見える 肌）より、切り口から 下で 肌が 外へ 出る はば が M25_HORN_MAX まで。
 *   ほおが 切り口より 下で 広い輪郭（しもぶくれ）では、板の下から 肌が 横へ とがって 出ていた（四角い顔の下に 幅の広い 別の あごを 付けたように 見える。再点検 7 回目）。
 *   指摘された形（しもぶくれ 約 2.2）と 指摘の無い形（しかく 約 0.6）の まん中
 */
const [M25_REF_Y, M25_HORN_FROM, M25_HORN_TO, M25_HORN_MAX] = [60, 62, 82, 1.4];
const M25_hornOf = (art) => {
  const q = paint(art, RES);
  const head = q.keys.indexOf('head');
  const right = (y) => {
    let x = q.size - 1;
    while (x > q.size / 2 && q.top[Math.round(y * RES) * q.size + x] !== head) x--;
    return x / RES;
  };
  const ref = right(M25_REF_Y);
  let horn = -Infinity;
  for (let y = M25_HORN_FROM; y <= M25_HORN_TO; y += 1 / RES) horn = Math.max(horn, right(y) - ref);
  return Math.round(horn * 100) / 100;
};
/** 切り口を いつもの高さ（67.2）に もどした 板（直す前の形） */
const M25_flatPlank = (art) => {
  let swapped = 0;
  const cut = /L77\.6 ([\d.]+) L71\.7 \1 L71\.7 67\.2/;
  const groups = art.groups.map((g) => ({ ...g, shapes: g.shapes.map((sh) => {
    if (sh.k !== 'p' || !cut.test(sh.d)) return sh;
    swapped++;
    return { ...sh, d: sh.d.replace(cut, 'L77.6 67.2 L71.7 67.2') };
  }) }));
  assert.ok(swapped >= 1, '切り口を 下げた 板の 図形');
  return { ...art, groups };
};
test('F73｜つなぎ④: 姫カットの 切り口の下で、肌が 板の 内のふちより 外へ とがって 出ない（ほおが 切り口より 下で 広い輪郭は、顔のふちが 板の 内へ 入る 高さまで 切り口を 下げる）。前髪 ぱっつん・なし・オールバック × 輪郭の全部', () => {
  for (const front of [3, 0, 15]) for (const shape of every('shape')) {
    const horn = M25_hornOf(faceArt({ ...BASE, front, back: 23, shape }));
    assert.ok(horn <= M25_HORN_MAX, `前髪 ${front} × 輪郭 ${shape}: 板の 内のふちより 外へ 出る 肌 ${horn}`);
  }
});

test('F73｜検査が効いている つなぎ④: しもぶくれ で 切り口を いつもの高さに もどすと 出る', () => {
  const was = M25_hornOf(M25_flatPlank(faceArt({ ...BASE, front: 3, back: 23, shape: 9 })));
  assert.ok(was > M25_HORN_MAX + 0.4, `直す前の形: ${was}`);
});
