// 役割: アフロ・パーマの形（丸い・山の連なり）と、耳のうしろで終わる所
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-cloud.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { applyT } from './lib/hairBase.mjs';
import { lowStraights } from './lib/hairCloud.mjs';

/**
 * 点の集まりに、たて・よこの だ円（x² + p·y² + q·x + r·y + t = 0）を 最小二乗で合わせる → { cx, cy, a（よこの半径）, b（たての半径） }
 */
const fitEllipse = (pts) => {
  // 未知数 p・q・r・t の 4 元の連立（正規方程式）を 掃き出しで解く
  const m = Array.from({ length: 4 }, () => new Array(5).fill(0));
  for (const [x, y] of pts) {
    const row = [y * y, x, y, 1];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) m[i][j] += row[i] * row[j];
      m[i][4] += row[i] * -x * x;
    }
  }
  for (let i = 0; i < 4; i++) {
    let best = i;
    for (let k = i + 1; k < 4; k++) if (Math.abs(m[k][i]) > Math.abs(m[best][i])) best = k;
    [m[i], m[best]] = [m[best], m[i]];
    for (let k = 0; k < 4; k++) {
      if (k === i) continue;
      const f = m[k][i] / m[i][i];
      for (let j = i; j < 5; j++) m[k][j] -= f * m[i][j];
    }
  }
  const [p, q, r, t0] = m.map((row, i) => row[4] / row[i]);
  const [cx, cy] = [-q / 2, -r / (2 * p)];
  const a = Math.sqrt(cx * cx + p * cy * cy - t0);
  return { cx, cy, a, b: a / Math.sqrt(p) };
};
const cornersOf = (d) => [...d.matchAll(/([MLA])([^MLAZ]*)/g)].map(([, op, rest]) => {
  const n = rest.trim().split(/[ ,]+/).filter(Boolean).map(Number);
  return op === 'A' ? [n[5], n[6]] : [n[0], n[1]];
});
/** アフロの紙（奥から順）と 層の変換から、決まりを破っている所を 文で返す（無ければ 空） */
const afroFaults = (shapes, t) => {
  const out = [];
  // 同じ形の紙を 同じ所に重ねても、ふくらみの段は できない。形の ちがう紙だけを 数える
  const sheets = new Set(shapes.map((s) => (s.k === 'p' ? s.d : `${s.x} ${s.y} ${s.r}`))).size;
  if (sheets < 2) out.push(`紙が ${sheets} 枚（2枚以上を重ねて、ふくらみの段を作る）`);
  const outer = shapes[0];
  if (outer.k !== 'p') return [...out, 'いちばん奥の紙の ふちが、山の連なりではない（丸 1つ）'];
  // ふちの だ円を 合わせる: 山のある形は、谷の点（山と山の つなぎ目。どれも 同じ だ円の上）に。つなぎ目が 8 より少ない形（山の無い形）は、ふちを細かく取った点に。
  // 下が 耳のうしろで終わる形でも 測れる: 顔の うしろへ入る はしの点（下の まっすぐな辺の 両はし。だ円より ずっと内）は、先に外す。
  // そのうえで、1回 合わせてから 離れた点を外して、もう1回 合わせる
  const tucked = lowStraights(outer.d).flatMap((e) => [e.a, e.b]);
  const joints = cornersOf(outer.d).filter(([x, y]) => !tucked.some(([hx, hy]) => hx === x && hy === y)).map((pt) => applyT(t, pt));
  const rim = joints.length >= 8 ? joints : pathPoints(outer.d, 12).flat().map((pt) => applyT(t, pt));
  const first = fitEllipse(rim);
  const reach = rim.map(([x, y]) => Math.hypot((x - first.cx) / first.a, (y - first.cy) / first.b));
  const mid = [...reach].sort((p, q) => p - q)[Math.floor(reach.length / 2)];
  const fit = fitEllipse(rim.filter((_, i) => Math.abs(reach[i] - mid) < 0.06));
  // 画面で ほぼ まん丸（たて長の卵形にしない）
  if (fit.a / fit.b < 0.93 || fit.a / fit.b > 1.07) out.push(`画面での 幅 ÷ 高さ ${(fit.a / fit.b).toFixed(3)}（0.93〜1.07）`);
  // ふちの谷（山と山の間）を数える: 中心からの距離（だ円にならした値）が、両どなりより小さく、山のてっぺんより 4% 以上 低い所。
  // 見るのは、だ円の そば（0.92 より外）の点だけ。顔の うしろへ入る所（内へ深く入る点）と、その となりの点は 谷に数えない
  // （耳のうしろで終わる形は ふちが開いている。両はしを つないで数えると、はしの点が 谷に 1つ 多く数えられる）
  const rad = pathPoints(outer.d, 12).flat().map((pt) => applyT(t, pt)).map(([x, y]) => Math.hypot((x - fit.cx) / fit.a, (y - fit.cy) / fit.b));
  const near = rad.map((v) => v > 0.92);
  const peak = Math.max(...rad.filter((_, i) => near[i]));
  const n = rad.length;
  let valleys = 0;
  for (let i = 0; i < n; i++) {
    const [before, after] = [(i + n - 1) % n, (i + 1) % n];
    if (near[i] && near[before] && near[after] && rad[i] < 0.96 * peak && rad[i] < rad[before] && rad[i] <= rad[after]) valleys++;
  }
  if (valleys < 10) out.push(`ふちの谷が ${valleys} 個（10 個以上）`);
  return out;
};
test('F120｜⑫アフロは、画面で ほぼ まん丸・ふちは 山の連なり・紙を 2枚以上 重ねる（つるんとした卵形の 1枚にしない）', () => {
  const g = faceArt({ ...BASE, front: 0, back: 18, hat: 0 }).groups.find((x) => x.key === 'hairBehind');
  assert.deepEqual(afroFaults(g.shapes, g.t), []);
});

test('F120｜検査が効いている ⑫: 直す前のアフロ（半径 35.5 の丸 1枚。画面では たて長の卵形）・山の無い だ円 1枚 は出る', () => {
  const g = faceArt({ ...BASE, front: 0, back: 18, hat: 0 }).groups.find((x) => x.key === 'hairBehind');
  assert.ok(afroFaults([{ k: 'c', x: 50, y: 39.5, r: 35.5, f: '#000' }], g.t).length >= 2);
  // 丸をパスで書いた 1枚（半径 35.5）: たて長・谷が無い・1枚
  const disc = { k: 'p', d: 'M14.5 39.5 A35.5 35.5 0 0 1 85.5 39.5 A35.5 35.5 0 0 1 14.5 39.5 Z', f: '#000' };
  const faults = afroFaults([disc], g.t).join(' / ');
  assert.ok(/幅 ÷ 高さ 0\.85/.test(faults) && /谷が 0 個/.test(faults) && /1 枚/.test(faults), faults);
  // 耳のうしろで終わる雲で、谷が 9 個（山が大きすぎる）: 開いた ふちの 両はしを つないで 10 個と数えない。谷が 10 個の雲は通る
  const few = afroFaults([{ k: 'p', d: openCloud(8), f: '#000' }, { k: 'p', d: openCloud(9), f: '#000' }], g.t).join(' / ');
  assert.ok(/谷が 9 個/.test(few), few);
  assert.deepEqual(afroFaults([{ k: 'p', d: openCloud(9), f: '#000' }, { k: 'p', d: openCloud(10), f: '#000' }], g.t), []);
  // いまの雲の 奥の紙を、同じ所に 2枚 重ねただけの形: 1枚と数える
  assert.ok(/紙が 1 枚/.test(afroFaults([g.shapes[0], g.shapes[0]], g.t).join(' / ')));
});

/** 反例の小道具: 耳のうしろで終わる雲（いまのアフロの奥の紙と同じ だ円・同じ終わり方）で、谷を count + 1 個にした形 */
function openCloud(count) {
  const tuck = 0.4;
  const valleys = Array.from({ length: count + 1 }, (_, k) => {
    const a = Math.PI - tuck + ((Math.PI + 2 * tuck) * k) / count;
    return [50 + 33.9 * Math.cos(a), 38.5 + 27.9 * Math.sin(a)];
  });
  const all = [[30.4, 54.8], ...valleys, [69.6, 54.8]];
  let d = `M${all[0][0]} ${all[0][1]}`;
  for (let i = 1; i < all.length; i++) {
    const r = (Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]) / 2) * 1.2;
    d += ` A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${all[i][0].toFixed(2)} ${all[i][1].toFixed(2)}`;
  }
  return `${d} Z`;
}
