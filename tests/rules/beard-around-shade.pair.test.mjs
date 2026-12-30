// 役割: 「形の決まり」の契約テスト。口を囲むひげ × 口の組。口のまわりの肌に 影が落ち、口角の外・口の下に 明るい玉を残さない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-around-shade.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { BEARD_NAMES } from '../../src/core/details.ts';
import { layout } from '../../src/core/draw.ts';
import { BEARD_KEYS, beardFace, LIP_SKIN_MAX, skinAround, withBeard } from './lib/face-beard.mjs';
import { every } from './lib/face-paint.mjs';
import { DARK_AROUND, FULL_BEARDS } from './lib/face-tags.mjs';

/** 影を落とす ひげの紙だけの絵（影の無い紙 lift: 0 を外す）。口のまわりの肌に 影が落ちるかを見る */
const casting = (art) => ({ ...art, groups: art.groups.map((g) => (BEARD_KEYS.includes(g.key) ? { ...g, shapes: g.shapes.filter((s) => s.lift !== 0) } : g)) });

test('ひげ⑩口を囲むひげ（フル・長い・口のまわり）は、口のまわりの肌の 全部に 影を落とす（影を落とす紙だけで 口を すぐ外から囲む。口の両はしに 明るい肌の玉が 残らない）［F297］', () => {
  const bad = [];
  for (const kind of FULL_BEARDS) for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of [0, 3, 6]) {
    const skin = skinAround(casting(beardFace({ beard: kind, shape, mouth, mouthSize })));
    if (skin > LIP_SKIN_MAX) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × mouth ${mouth} size ${mouthSize}: 影の無い肌が ${skin}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑩: 口の上だけに 影を落とす フルひげは 出る［F297］', () => {
  const art = beardFace({ beard: 6 });
  const roof = { k: 'p', d: 'M43 56 H57 V59.5 H43 Z', f: '#48352b' };
  const top = { ...art, groups: art.groups.map((g) => (g.key === 'beard' ? { ...g, shapes: [...g.shapes.map((s) => ({ ...s, lift: 0 })), roof] } : g)) };
  assert.ok(skinAround(top) <= LIP_SKIN_MAX);
  assert.ok(skinAround(casting(top)) > LIP_SKIN_MAX * 1.05);
});

/** 口の まわりの肌の太さ（枠の座標）を 細かく 測る: 口角の外と 口の下。ひげの紙と 口の紙を、画素 1/12 の細かさで 塗る */
const SKIN_FINE = { res: 12, box: { x: 40, y: 56, span: 20 } };

function skinFine(art) {
  const { res, box } = SKIN_FINE;
  const p = paint(art, res, box);
  const W = box.span * res;
  const pick = (ok) => { const ids = p.keys.flatMap((k, i) => (ok(k) ? [i] : [])); return (q) => ids.some((i) => p.masks[i][q]); };
  const [hair, lip] = [pick((k) => /^beard/.test(k)), pick((k) => k === 'mouth')];
  let [low, x1, tipY] = [0, -1, 0];
  for (let x = 0; x < W; x++) for (let y = 0; y < W; y++) if (lip(y * W + x) && x > x1) { x1 = x; tipY = y; }
  // 口の下: まん中の はば 4 の 各列で、口の下のふちから ひげまで
  for (let x = W / 2 - 2 * res; x < W / 2 + 2 * res; x++) { let y = W - 1; while (y >= 0 && !lip(y * W + x)) y--; let k = y + 1; while (k < W && !hair(k * W + x)) k++; low = Math.max(low, (k - y - 1) / res); }
  let side = x1 + 1; while (side < W && !hair(tipY * W + side)) side++;
  return { low, side: (side - x1 - 1) / res };
}

test('ひげ⑲口を囲む ひげは、口角の外と 口の下にも 明るいふちを 太く残さない（口の両はしの 白い玉・歯に見えない）［F297］', () => {
  for (const kind of DARK_AROUND) for (const mouth of [0, 1, 2, 10, 14]) { const s = skinFine(beardFace({ beard: kind, mouth })); assert.ok(s.low < 0.3 && s.side < 0.24, `${BEARD_NAMES[kind]} × 口 ${mouth}: 下 ${s.low.toFixed(2)}・口角 ${s.side.toFixed(2)}`); }
  // 反例: 口より ひとまわり大きい 丸い穴（口は にこ）
  const { mouthY } = layout({ ...BASE, front: 0, back: 0, nose: 0 });
  const ring = withBeard([['beard', [{ k: 'p', d: `M36 54 H64 V84 H36 Z M44 ${mouthY - 1.6} H56 Q55 ${mouthY + 3.4} 50 ${mouthY + 3.4} Q45 ${mouthY + 3.4} 44 ${mouthY - 1.6} Z`, f: '#48352b', rule: 'evenodd' }]]]);
  const s = skinFine(ring);
  assert.ok(s.low > 0.3 * 1.2 && s.side > 0.24 * 1.3, `反例: 太いふち 下 ${s.low.toFixed(2)}・口角 ${s.side.toFixed(2)}`);
});
