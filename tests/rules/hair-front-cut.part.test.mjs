// 役割: 切りそろえた前髪・影の段・帽子の下の内の線
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-cut.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { RES, dressFront, every } from './lib/hairBase.mjs';
import { CUT_FRONTS, openEdges } from './lib/hairInner.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 顔の右半分・左半分で、その層の紙を 1枚ずつに分けて塗る（key = 層#何枚目）。どの紙が いちばん手前かを見る */
const splitFree = (art) => paint({ ...art, groups: art.groups.flatMap((g) => (g.key === 'hairFrontFree' ? g.shapes.map((s, i) => ({ ...g, key: `hairFrontFree#${i}`, shapes: [s] })) : [g])) }, RES);
/** 前髪S: 切りそろえた前髪で、横の髪の 所（まん中から CHIP_FROM より外）に見える 髪の色でない 紙の面積 */
const CHIP_FROM = 21.5;
const chipOf = (art, hair) => {
  const free = art.groups.find((g) => g.key === 'hairFrontFree');
  const p = splitFree(art);
  const flow = art.groups.find((g) => g.key === 'hairFrontFlow');
  const other = p.keys.map((k) => (k === 'hairFrontFlow' ? (flow?.shapes ?? []).some((s) => s.f !== hair) : k.startsWith('hairFrontFree#') && free.shapes[Number(k.split('#')[1])].f !== hair));
  return p.top.reduce((n, i, q) => n + (i >= 0 && other[i] && Math.abs(((q % p.size) + 0.5) / RES - 50) > CHIP_FROM ? 1 : 0), 0) / RES ** 2;
};
const baseHair = (art) => art.groups.find((g) => g.key === 'hairFront').shapes[0].f;
test('F30｜前髪S: 切りそろえた前髪の 頭の横に、明るい毛束の 上だけが 三角の 切れはしで 残らない（切りそろえた前髪の全部）', () => {
  const bad = CUT_FRONTS.map((front) => faceArt({ ...BASE, front, back: 0 })).map((art, i) => [CUT_FRONTS[i], chipOf(art, baseHair(art))]).filter(([, n]) => n > 0.3);
  assert.deepEqual(bad, []);
});

test('F30｜検査が効いている 前髪S: 頭の横に のる 明るい三角は 出る', () => {
  const art = faceArt({ ...BASE, front: 3, back: 0 });
  const chip = { k: 'p', d: 'M72 22 L78 32 L73 38 Z', f: '#999999' };
  const put = { ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: [...g.shapes, chip] } : g)) };
  assert.ok(chipOf(put, baseHair(art)) > 3);
});

/** 前髪T: こめかみの高さ（枠の座標）で、頭の いちばん外の ふちを作っているのが 影つきの紙である 行の数（影が 頭の外へ 横一線に切れた 短いすじで 出る） */
const TEMPLE_ROWS = [38.5, 41];
const streakRows = (art) => {
  const free = art.groups.find((g) => g.key === 'hairFrontFree')?.shapes ?? [];
  const p = splitFree(art);
  let n = 0;
  for (let y = TEMPLE_ROWS[0] * RES; y < TEMPLE_ROWS[1] * RES; y++) for (const step of [-1, 1]) {
    let x = step < 0 ? p.size - 1 : 0;
    while (p.top[y * p.size + x] < 0) x += step;
    const key = p.keys[p.top[y * p.size + x]];
    if (key.startsWith('hairFrontFree#') && free[Number(key.split('#')[1])].lift !== 0) n++;
  }
  return n;
};
test('F68｜前髪T: こめかみの 外のふちに、もみあげの影の 濃い短いすじが 出ない（外のふちは 影の無い紙か 土台。巻き毛のほかの 前髪の全部・うしろ髪なしと ボブ）', () => {
  const bad = every('front').filter((k) => k !== 18).flatMap((front) => [0, 3].map((back) => [front, back, streakRows(faceArt({ ...BASE, front, back }))])).filter(([, , n]) => n > 0);
  assert.deepEqual(bad, []);
});

test('F68｜検査が効いている 前髪T: 影つきの もみあげが 頭の外のふちに そろうと 出る', () => {
  const art = faceArt({ ...BASE, front: 3, back: 0 });
  const edge = { k: 'p', d: 'M70 26 L82 26 L82 50 L72 54 Z', f: '#333333' };
  const put = { ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, mask: undefined, shapes: [edge] } : g)) };
  assert.ok(streakRows(put) > 5);
});

/** 前髪U: まっすぐ切った前髪の 下のはし（まん中から HEM_HALF まで）を 8倍で たどったときの、となりの列との 段の いちばん大きい値（枠の座標） */
const HEM_HALF = 17;
const HEM_RES = 8;
const HEM_JUMP = 0.2;
const hemJump = (art) => {
  const p = paint(art, HEM_RES);
  const ys = Array.from({ length: 2 * HEM_HALF * HEM_RES }, (_, k) => {
    const x = (50 - HEM_HALF) * HEM_RES + k;
    let y = 60 * HEM_RES;
    while (y > 0 && !p.keys[p.top[y * p.size + x]]?.startsWith('hairFront')) y--;
    return y / HEM_RES;
  });
  return Math.max(...ys.slice(1).map((y, i) => Math.abs(y - ys[i])));
};
test('F31｜前髪U: 切りそろえた前髪の 下のはしは 1本の線（帯ごとに 段で ずれない。切りそろえた前髪の全部）', () => {
  assert.deepEqual(CUT_FRONTS.map((front) => [front, hemJump(faceArt({ ...BASE, front, back: 0 }))]).filter(([, n]) => n > HEM_JUMP), []);
});

test('F31｜検査が効いている 前髪U: 長さの ちがう帯が ならぶ 下のはしは 出る', () => {
  const step = { k: 'p', d: 'M50 16.5 C67 16.5 79.5 28 79.2 43 L60 43 L60 43.5 L46 43.5 L46 43 L20.8 43 C20.5 28 33 16.5 50 16.5 Z', f: '#333333' };
  assert.ok(hemJump(dressFront([step], { fillToo: false })) > HEM_JUMP * 1.5);
});

/** 前髪V: とかし上げた髪の 生えぎわ（まん中から 右の角の手前まで）で、おでこへ 影を落とす紙の数（つぎ目ごとに 影の段・濃い短いすじが 出る）。
 *   おでこへ落ちる ＝ 紙の むき出しの ふちの すぐ下（ROOT_SHADE）が 肌で、そこが 紙の描く範囲（within）の中。範囲を 生えぎわで 切った毛束の影は 髪の上だけに 落ちるので、数に入れない */
const ROOT_FROM = 42;
const ROOT_TO = 64;
const ROOT_SHADE = 0.75;
const rootShadows = (art) => {
  const p = paint(art, RES);
  const skin = p.keys.indexOf('head');
  const { t } = art.groups.find((g) => g.key === 'hairFrontFree');
  const down = ROOT_SHADE * RES * 100 * RES;
  return openEdges(art, 'hairFrontFree').filter(({ shape, px }) => {
    if (shape.lift === 0) return false;
    const area = shape.within && raster([{ k: 'p', d: shape.within, f: '#000' }], t, RES);
    return px.filter((q) => {
      const x = (q % (100 * RES)) / RES;
      return x > ROOT_FROM && x < ROOT_TO && Math.floor(q / (100 * RES)) / RES > 10 && p.top[q + down] === skin && (!area || area[q + down]);
    }).length > RES;
  }).length;
};
test('F28｜前髪V: とかし上げた髪の 生えぎわの つぎ目に、影の段が 出ない（毛束の影は 髪の上だけで、おでこへ 落ちない。アップバング・オールバック・M字・おでこ広め・かきあげ）', () => {
  assert.deepEqual(tagged('front', 'flatRoot').map((front) => [front, rootShadows(faceArt({ ...BASE, front, back: 0 }))]).filter(([, n]) => n > 0), []);
});

test('F28｜検査が効いている 前髪V: 影つきの毛束を 生えぎわに ならべると 出る', () => {
  const art = faceArt({ ...BASE, front: 15, back: 0 });
  const lock = (x) => ({ k: 'p', d: `M${x} 34 L${x + 6} 35 L${x + 8} 14 L${x} 14 Z`, f: '#555555' });
  const put = (shapes) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, mask: undefined, shapes } : g)) });
  assert.equal(rootShadows(put([lock(48), lock(55)])), 2);
  // 描く範囲が おでこまで ある紙も 影を落とす。毛束の 根もとの線で 切った紙は 落とさない
  const root = `${lock(48).d} ${lock(55).d}`;
  assert.equal(rootShadows(put([lock(48), lock(55)].map((s) => ({ ...s, within: 'M40 10 L70 10 L70 40 L40 40 Z' })))), 2);
  assert.equal(rootShadows(put([lock(48), lock(55)].map((s) => ({ ...s, within: root })))), 0);
  // 今の毛束から 範囲を外すと 出る
  assert.ok(rootShadows(put(art.groups.find((g) => g.key === 'hairFrontFree').shapes.map((s) => ({ ...s, within: undefined })))) > 0);
});
