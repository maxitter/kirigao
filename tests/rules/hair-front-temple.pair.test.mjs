// 役割: ツーブロックのこめかみが、おろした髪までつながる
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-temple.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES, coversEars } from '../../src/core/hairBack.ts';
import { every } from './lib/hairBase.mjs';
import { CHEEK_TURN_SKIN } from './lib/hairInner.mjs';

const SEAM_RES = 24;
const SEAM_SPAN = 18;
const SEAM_Y = 34;
/** 測る 高さ（枠の座標）: 生えぎわの 下り坂の 終わりから、つなぎの紙の たての線に 乗りかえた 下まで */
const SEAM_ROWS = [37, 47];
/** 折れを 見る 前後の 長さ（枠の単位） */
const SEAM_ARM = 0.8;
/**
 * こめかみの つぎ目（side = 1 右・-1 左）: turn = 肌と 髪の 境の線が、前後 SEAM_ARM の間で 曲がる 角度の いちばん 大きい物（四角い 切れ・歯・肌の 欠けが あると 大きい）/
 *   band = 髪の 下敷き（hairFill。濃い帯）が 見えている 面積（枠の座標の平方。帯が あると、つなぎの紙の ふちで 断ち切られる）
 */
const seamOf = (art, side) => {
  const box = { x: side > 0 ? 60 : 40 - SEAM_SPAN, y: SEAM_Y, span: SEAM_SPAN };
  const p = paint(art, SEAM_RES, box);
  const skin = (q) => CHEEK_TURN_SKIN.includes(p.keys[p.top[q]]);
  const line = [];
  for (let y = (SEAM_ROWS[0] - SEAM_Y) * SEAM_RES; y < (SEAM_ROWS[1] - SEAM_Y) * SEAM_RES; y++) {
    let k = 0;
    while (k < p.size && skin(y * p.size + (side > 0 ? k : p.size - 1 - k))) k++;
    if (k > 0 && k < p.size) line.push([k / SEAM_RES, y / SEAM_RES]);
  }
  const far = line.reduce((all, q, i) => [...all, i ? all[i - 1] + Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) : 0], []);
  let turn = 0;
  for (let i = 0; i < line.length; i++) {
    const a = far.findLastIndex((v) => v <= far[i] - SEAM_ARM);
    const b = far.findIndex((v) => v >= far[i] + SEAM_ARM);
    if (a < 0 || b < 0) continue;
    const [u, v] = [[line[i][0] - line[a][0], line[i][1] - line[a][1]], [line[b][0] - line[i][0], line[b][1] - line[i][1]]];
    turn = Math.max(turn, Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) * 180 / Math.PI);
  }
  const fillAt = p.keys.indexOf('hairFill');
  return { turn, band: fillAt < 0 ? 0 : p.top.reduce((n, k) => n + (k === fillAt ? 1 : 0), 0) / SEAM_RES ** 2 };
};
const [SEAM_TURN, SEAM_BAND] = [18, 0.1];
test('F70｜前髪AG: ツーブロック × 横をおろした うしろ髪の こめかみは、生えぎわから 横の髪まで 1 本の なめらかな線（四角く 切れた 濃い帯・小さな 歯・肌の 欠けが 無い。うしろ髪の全部 × 輪郭の全部 × 左右）', () => {
  const bad = [];
  for (const back of every('back').filter((k) => coversEars(k))) for (const shape of every('shape')) {
    const art = faceArt({ ...BASE, front: 25, back, shape });
    for (const side of [1, -1]) {
      const { turn, band } = seamOf(art, side);
      if (turn > SEAM_TURN || band > SEAM_BAND) bad.push(`${BACK_NAMES[back]}・輪郭 ${shape}・${side > 0 ? '右' : '左'}: 折れ ${turn.toFixed(0)} 度・帯 ${band.toFixed(2)}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('F70｜検査が効いている 前髪AG: 生えぎわが つなぎの紙より 外で 終わり、下敷きの 帯が のぞく 土台（直す前の形）は、左右とも 折れも 帯も 出る', () => {
  const OLD_TWO = 'M50 16.4 C69 16.4 79.6 28 79.2 43 C79.1 45.2 78 47.4 76.2 49.2 C75 49.2 74.3 48.4 74 47 C73.6 45.8 72 44.8 70 44.2 C67 42.6 65.4 39.6 63.6 38.8 C60.6 37.9 58 38.3 55 37.6 C48.6 36.2 42.6 34.6 37.6 30.6 C33.4 33.4 28.4 38.4 27.2 43.6 C27 46 25.6 48 23.8 49.2 C22 47.4 20.9 45.2 20.8 43 C20.4 28 31 16.4 50 16.4 Z';
  const art = faceArt({ ...BASE, front: 25, back: 3 });
  const base = art.groups.find((g) => g.key === 'hairFront');
  const shapes = [{ k: 'p', d: OLD_TWO, f: base.shapes[0].f, s: base.shapes[0].s, w: base.shapes[0].w }];
  // 下敷きは、同じ形を 頭の大きさで 描いた 紙（draw.ts の hairFill）
  const fillT = faceArt({ ...BASE, front: 6, back: 3 }).groups.find((g) => g.key === 'hairFill').t;
  const was = { ...art, groups: art.groups.flatMap((g) => (g.key === 'hairFront' ? [{ ...g, key: 'hairFill', t: fillT, shapes }, { ...g, shapes }] : [g])) };
  for (const side of [1, -1]) {
    const { turn, band } = seamOf(was, side);
    assert.ok(turn > SEAM_TURN * 1.2 && band > SEAM_BAND * 2, `${side > 0 ? '右' : '左'}: 折れ ${turn.toFixed(0)} 度・帯 ${band.toFixed(2)}`);
  }
});
