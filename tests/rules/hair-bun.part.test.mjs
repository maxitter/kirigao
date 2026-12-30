// 役割: 頭の上のおだんごの大きさ・頭とのつながり
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bun.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { RES, STAGE_BOX, STAGE_SIZE, backFace, paper } from './lib/hairBase.mjs';
import { BACK9_SEAT_FRONTS, BACK9_SEAT_MAX, BACK9_seat } from './lib/hairSeat.mjs';
import { BACK9_TOPS, BACK9_ballOf } from './lib/hairTied.mjs';

const areaOf = (sh, t) => raster([sh], t, RES, STAGE_BOX).reduce((n, v) => n + v, 0) / RES ** 2;
/** 図形の 画面での 幅 ÷ 高さ */
const BACK9_wideOf = (sh, t) => {
  const m = raster([sh], t, RES, STAGE_BOX);
  let [x0, x1, y0, y1] = [STAGE_SIZE, -1, STAGE_SIZE, -1];
  m.forEach((v, q) => { if (v) { const [x, y] = [q % STAGE_SIZE, Math.floor(q / STAGE_SIZE)]; [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)]; } });
  return (x1 - x0 + 1) / (y1 - y0 + 1);
};
/** ゆるおだんごの 玉 ball が、おだんごの 玉 plain と 見分けられるか: 面積と 平たさの 比（下限） */
const BACK9_LOOSE_AREA = 1.25;
const BACK9_LOOSE_WIDE = 1.15;
const BACK9_looseFaults = (ball, plain, t) => {
  const [area, wide] = [areaOf(ball, t) / areaOf(plain, t), BACK9_wideOf(ball, t) / BACK9_wideOf(plain, t)];
  return [...(area < BACK9_LOOSE_AREA ? [`大きさが ${area.toFixed(2)} 倍`] : []), ...(wide < BACK9_LOOSE_WIDE ? [`平たさが ${wide.toFixed(2)} 倍`] : [])];
};
/** 玉の紙の 外へ はみ出した、ほかの紙の 面積（枠の座標の平方） */
const BACK9_outBall = (ball, rest, t) => {
  if (!rest.length) return 0;
  const [b, w] = [raster([ball], t, RES, STAGE_BOX), raster(rest, t, RES, STAGE_BOX)];
  return w.reduce((n, v, q) => n + (v && !b[q] ? 1 : 0), 0) / RES ** 2;
};
test('F140｜うしろ髪 20: ゆるおだんごは、おだんごより 大きく 平たい 玉で 見分ける（きっちり 結んだ 小さな 玉／ゆるく まとめた 大きな 玉）。はみ出す毛先を 足さない', () => {
  const { shapes, t } = backFace({ back: 34 }).groups.find((g) => g.key === 'hairBehind');
  const ball = BACK9_ballOf(shapes);
  assert.deepEqual(BACK9_looseFaults(ball, BACK9_ballOf(backFace({ back: 15 }).groups.find((g) => g.key === 'hairBehind').shapes), t), []);
  assert.equal(BACK9_outBall(ball, shapes.slice(1).filter((sh) => sh !== ball), t), 0);
});

test('F140｜検査が効いている うしろ髪 20: おだんごと 同じくらいの 丸い玉（直す前の ゆるおだんごの 大きさ）・玉から 出た毛先（角・くちばしに 見える）は 出る', () => {
  const { t } = backFace({ back: 34 }).groups.find((g) => g.key === 'hairBehind');
  const plain = { k: 'e', x: 50, y: 11.6, rx: 7.6, ry: 6.4, f: '#674835' };
  assert.equal(BACK9_looseFaults({ ...plain, rx: 8.2, ry: 6.6 }, plain, t).length, 2);
  assert.ok(BACK9_outBall({ ...plain, rx: 10, ry: 6.8 }, [paper('M54.9 5.5 L57.6 4.2 L62 3.4 L58 6.4 Z')], t) > 1);
});

test('F97｜うしろ髪 22: 頭の上の おだんご（おだんご・ハーフアップ・ゆるおだんご）は、頭の線の所で すぼまる（いちばん 広い所が 頭の線より 上に 見える。頭に めりこんだ 半分の 玉・ふたの つまみに 見えない）', () => {
  for (const back of BACK9_TOPS) for (const front of BACK9_SEAT_FRONTS) {
    const { seat } = BACK9_seat(faceArt({ ...BASE, back, front, hat: 0 }));
    assert.ok(seat < BACK9_SEAT_MAX, `${BACK_NAMES[back]} × 前髪 ${front}: ${seat.toFixed(2)}`);
  }
});
