// 役割: おだんごの玉の紙・つながり・巻いた毛のすじ
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bun-swirl.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceTop as BACK9_top, pathTop } from '../../src/core/extent.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { BACK_NAMES, back as BACK9_of } from '../../src/core/hairBack.ts';
import { HAIRS as BACK9_HAIRS, hairDeep as BACK9_deep } from '../../src/core/palette.ts';
import { CAP, every, isTie } from './lib/hairBase.mjs';
import { BACK9_C, BACK9_D, BACK9_OLD, BACK9_VIEW } from './lib/hairBun.mjs';
import { tint } from './lib/hairHatSide.mjs';
import { BACK9_TOPS, BACK9_ballOf, BACK9_isCurl } from './lib/hairTied.mjs';

/** 玉の おだんご 5 種と、玉の 数 */
const BACK9_BUNS = [[15, 1], [16, 2], [17, 1], [25, 1], [34, 1]];
const BACK9_old = [CAP, BACK9_OLD.neck, BACK9_OLD.wisps, BACK9_OLD.ball, ...BACK9_OLD.curls, BACK9_OLD.tie];
const BACK9_RES = 16;
/** 玉の まわりの 塗る 範囲（髪の座標。玉の まん中から） */
const BACK9_near = (ball) => {
  const [x, y] = ball.k === 'e' ? [ball.x, ball.y] : (() => { const pts = pathPoints(ball.d, 24).flat(); const mid = (i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2; return [mid(0), mid(1)]; })();
  return { x: x - 14, y: y - 14, span: 28 };
};
/** 玉の上に のる 紙（玉より あとに 描く、玉に 3 割より 多く 重なる 紙。ゴムは うしろ髪 53・54 が 見る）の きず: 影を 落とす・3 枚より 多い */
const BACK9_onBall = (behind, ball) => {
  const box = BACK9_near(ball);
  const own = raster([ball], undefined, BACK9_RES, box);
  const on = behind.slice(behind.indexOf(ball) + 1).filter((sh) => !isTie(sh)).filter((sh) => { const m = raster([sh], undefined, BACK9_RES, box); let [all, hit] = [0, 0]; m.forEach((v, q) => { if (v) { all++; hit += own[q]; } }); return all && hit / all > 0.3; });
  const cast = on.filter((sh) => sh.lift !== 0).length;
  return [...(cast ? [`影を 落とす 紙が ${cast} 枚`] : []), ...(on.length > 2 ? [`玉の中の 紙が ${on.length} 枚`] : []), ...(on.length ? [] : ['すじが 無い'])];
};
const BACK9_balls = (behind) => behind.filter((_, i) => i + 1 < behind.length && BACK9_isCurl(behind[i + 1]) && !BACK9_isCurl(behind[i]));
test('F99｜うしろ髪 55: おだんごの 玉の上に、影を 落とす 紙を 重ねない・玉の中の 紙は すじ 2 枚まで（小さな 玉の中で 影が 重なると、にごって よごれに 見える。おだんごの ある うしろ髪の 全部）', () => {
  for (const [kind, n] of BACK9_BUNS) {
    const { behind: back9Behind, shoulder } = BACK9_of(kind, BACK9_C, BACK9_D);
    const behind = [...back9Behind, ...shoulder];
    const balls = BACK9_balls(behind);
    assert.equal(balls.length, n, `${BACK_NAMES[kind]}: 玉の 数`);
    for (const ball of balls) assert.deepEqual(BACK9_onBall(behind, ball), [], BACK_NAMES[kind]);
  }
  assert.deepEqual(BACK9_onBall(BACK9_old, BACK9_OLD.ball), ['影を 落とす 紙が 2 枚'], '反例: 直す前の ゆるおだんご');
  const line3 = { ...BACK9_OLD.curls[1], lift: 0 };
  assert.deepEqual(BACK9_onBall([BACK9_OLD.ball, line3, line3, line3], BACK9_OLD.ball), ['玉の中の 紙が 3 枚'], '反例: すじ 3 枚');
});

/** 頭の上の 玉の きず: 玉・すじの ほかに、頭の いちばん 高い所（髪の座標 16.5）より 上へ 出る 紙（首・ゴム・毛先） */
const BACK9_HEAD_TOP = 16.5;
const BACK9_extra = (papers, ball) => papers.filter((sh) => sh !== ball && !(BACK9_isCurl(sh) && papers.includes(ball)))
  .filter((sh) => (sh.k === 'p' ? pathTop(sh.d, 0, 1) - (sh.w && sh.s ? sh.w / 2 : 0) : sh.y - sh.ry) < BACK9_HEAD_TOP - 0.7).length;
test('F99｜うしろ髪 56: 頭の上の おだんご（おだんご・ハーフアップ・ゆるおだんご）に、首・ゴム・はみ出す 毛先の 紙が 無い（頭より 上に 出る 紙は 玉と すじ だけ。角・札・口に 見えない）', () => {
  for (const kind of BACK9_TOPS) {
    const { behind, tail, shoulder, over } = BACK9_of(kind, BACK9_C, BACK9_D);
    assert.equal(BACK9_extra([...behind, ...tail, ...shoulder, ...over], BACK9_ballOf(behind)), 0, BACK_NAMES[kind]);
  }
  assert.equal(BACK9_extra([CAP, BACK9_OLD.neck, BACK9_OLD.wisps, BACK9_OLD.ball, BACK9_OLD.tie], BACK9_OLD.ball), 3, '反例: 直す前の 首・毛先・ゴム');
});

/** すじの、玉の ふちから 0.5 内がわより 外に 出ている 画素（髪の座標。1 単位 16 画素） */
const BACK9_RIM = 0.5;
const BACK9_spill = (ball, curls) => {
  const box = BACK9_near(ball);
  const size = box.span * BACK9_RES;
  const [own, on] = [raster([ball], undefined, BACK9_RES, box), raster(curls, undefined, BACK9_RES, box)];
  const r = Math.round(BACK9_RIM * BACK9_RES);
  const near = Array.from({ length: 16 }, (_, k) => [Math.round(r * Math.cos((k * Math.PI) / 8)), Math.round(r * Math.sin((k * Math.PI) / 8))]);
  let n = 0;
  on.forEach((v, q) => { if (v && !near.every(([dx, dy]) => own[q + dy * size + dx])) n++; });
  return n;
};
test('F99｜うしろ髪 58: 巻いた毛の すじは、玉の ふちの 内がわに おさまる（ふちから 0.5 より 内。はみ出す 画素 0。おだんごの ある うしろ髪の 全部・左右とも）', () => {
  for (const [kind] of BACK9_BUNS) {
    const { behind } = BACK9_of(kind, BACK9_C, BACK9_D);
    for (const ball of BACK9_balls(behind)) { const i = behind.indexOf(ball); assert.equal(BACK9_spill(ball, behind.slice(i + 1, i + 3)), 0, BACK_NAMES[kind]); }
  }
  const { behind } = BACK9_of(34, BACK9_C, BACK9_D);
  const small = { k: 'e', x: 50, y: 11.6, rx: 7.6, ry: 6.4, f: BACK9_C };
  assert.ok(BACK9_spill(small, behind.filter(BACK9_isCurl)) > 100, '反例: 小さい 玉に 大きな 玉の すじ');
});

/** タイルの 上のはし（枠の座標 -9）と 玉の 間の 空き */
test('F108｜うしろ髪 60: 頭の上の 玉は、タイルの 上のはしから 1 以上 あく（切れて 見えない。おだんご・ハーフアップ・ゆるおだんご × 輪郭の全部）', () => {
  const edge = Number(BACK9_VIEW.split(' ')[1]);
  for (const back of BACK9_TOPS) for (const shape of every('shape')) {
    const air = BACK9_top({ ...BASE, hat: 0, front: 3, back, shape }) - edge;
    assert.ok(air >= 1, `${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]}: ${air.toFixed(2)}`);
  }
  // 反例: 髪の座標 3.55 − 線の半分 0.6 から 始まる 直す前の 玉（枠の座標は Y = 1.166y − 12.4）
  assert.ok(1.166 * (3.55 - 0.6) - 12.4 - edge < 1);
});

/** すじ・玉の 色の差（RGB の いちばん 大きい差）の 下限と 上限: 見えないと 無地の 丸・強すぎると よごれや 模様に 見える。玉と 頭の髪は、明るい 髪で 差が 要る（黒は すじと 影で 分かれる） */
const [BACK9_FAINT, BACK9_HARSH] = [10, 34];
const BACK9_tones = (c, deep, kind) => {
  const { behind, shoulder } = BACK9_of(kind, c, deep);
  const papers = [...behind, ...shoulder];
  const [ball, curl] = [BACK9_ballOf(papers).f, papers.find(BACK9_isCurl).f];
  const d = tint(ball, curl);
  return d < BACK9_FAINT ? [`すじが うすい ${d}`] : d > BACK9_HARSH ? [`すじが 強い ${d}`] : [];
};
test('F96｜うしろ髪 61: 巻いた毛の すじは、どの 髪の色でも 見える・強すぎない（髪の色の全部 × おだんごの ある うしろ髪の 全部）', () => {
  const bad = [];
  BACK9_HAIRS.forEach((c, i) => { for (const [kind] of BACK9_BUNS) for (const f of BACK9_tones(c, BACK9_deep(i), kind)) bad.push(`髪の色 ${i} × ${BACK_NAMES[kind]}: ${f}`); });
  assert.deepEqual(bad, []);
  assert.ok(tint('#BBA181', '#5f4c3a') > BACK9_HARSH && tint('#BBA181', '#B79E7E') < BACK9_FAINT, '反例: 濃すぎる すじ・見えない すじ');
});

/** 玉の 紙の ふちの、内へ へこむ 向きの 曲がりの 合計（度）。0 = どこも 外へ ふくらむ */
const BACK9_dents = (d) => {
  const pts = pathPoints(d, 12).flat().map(([x, y]) => [x, y * 1.17]).filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
  const turns = pts.map((p, i) => { const [a, b] = [pts[(i + pts.length - 1) % pts.length], pts[(i + 1) % pts.length]]; const [ux, uy, vx, vy] = [p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1]]; return (Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy) * 180) / Math.PI; });
  const way = Math.sign(turns.reduce((n, v) => n + v, 0));
  return turns.reduce((n, v) => n + Math.max(0, -v * way), 0);
};
test('F98｜うしろ髪 62: ゆるおだんごの 玉の ふちは、どこも 外へ ふくらむ（ふぞろいでも、でこぼこ・いびつに 見えない）', () => {
  const dent = BACK9_dents(BACK9_ballOf(BACK9_of(34, BACK9_C, BACK9_D).behind).d);
  assert.ok(dent < 2, `へこみ ${dent.toFixed(1)} 度`);
  const lumpy = 'M50 4.6 C54 3.4 56 6 58.6 6.6 C62 7.6 60 11 60.6 13 C61 16 56 16.6 53 18.4 C49 19.4 46 17 43 17 C39 16 41 12 39.6 10 C39 6.6 46 5.8 50 4.6 Z';
  assert.ok(BACK9_dents(lumpy) > 20, `反例: でこぼこの 玉 ${BACK9_dents(lumpy).toFixed(0)}`);
});
