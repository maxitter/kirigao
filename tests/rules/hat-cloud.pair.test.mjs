// 役割: 帽子の横で、雲のふちの髪がとがらない
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-cloud.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { hy } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { fitsHat } from '../../src/core/hairBack.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { hatSide } from '../../src/core/hatSide.ts';
import { applyT, every } from './lib/hairBase.mjs';
import { fullCloudHair } from './lib/hairCloud.mjs';
import { SIDE_RES, sideFaces } from './lib/hairHatSide.mjs';
import { endsAtEar } from './lib/hairTags.mjs';

// ⑬帽子の横の 雲のふちの髪（アフロ）: 丸く収めた弧が、山を ななめに切って とがった角を作らない
/**
 * とがりを測る円の半径（枠の座標）と、とがりとする割合。
 * 髪のふちの画素（となりが背景）を中心にした円の中で、「背景でない」画素の割合を出す。まっすぐなふちは 0.5・丸い山は 0.41 以上・内角 θ の角は θ/360。
 * 帽子なしの雲を そのまま かぶせた絵（弧が 山を ななめに切る）は 0.34〜0.40
 */
const TIP_R = 2.4;
const TIP_MIN = 0.4;
const TIP_DISC = [];
for (let dy = -Math.round(TIP_R * SIDE_RES); dy <= Math.round(TIP_R * SIDE_RES); dy++) {
  for (let dx = -Math.round(TIP_R * SIDE_RES); dx <= Math.round(TIP_R * SIDE_RES); dx++) if (dx * dx + dy * dy <= Math.round(TIP_R * SIDE_RES) ** 2) TIP_DISC.push([dx, dy]);
}
/** 丸く収めた切り抜きの形を読む: { top（切る高さ）, bottom（弧の終わりの高さ）, l・r（弧のはじまり＝帽子の角の少し内）, leftEnd・rightEnd（弧の終わり） } */
const clipOf = (art) => {
  const m = art.hatClip.match(/^M-40 (-?[\d.]+) H(-?[\d.]+) C\S+ \S+ \S+ (-?[\d.]+) (-?[\d.]+) \3 H(-?[\d.]+) .* (-?[\d.]+) \1 H140/);
  assert.ok(m, `読めない切り抜き: ${art.hatClip}`);
  const [bottom, leftEnd, top, l, r, rightEnd] = m.slice(1).map(Number);
  return { bottom, leftEnd, top, l, r, rightEnd };
};
/**
 * 帽子の横（弧のはじまりから 終わりの少し外・切る高さから 弧の終わりの少し下）で、見えている髪のふちの、いちばん とがった所の割合。弧の無い顔は null。
 * 帽子・顔・服も「背景でない」に数える（帽子の角と 髪の つなぎ目は、とがりではない）
 */
const sideTip = (art) => {
  if (!art.hatClip) return null;
  const c = clipOf(art);
  const p = paint(art, SIDE_RES);
  const hair = new Set(art.groups.flatMap((g, i) => (g.clip === 'hair' ? [i] : [])));
  const N = p.size;
  let least = 1;
  for (const [x0, x1] of [[c.r - 0.5, c.rightEnd + 1.5], [c.leftEnd - 1.5, c.l + 0.5]]) {
    for (let y = Math.max(1, Math.floor((c.top - 0.5) * SIDE_RES)); y <= Math.min(N - 2, Math.ceil((c.bottom + 2.5) * SIDE_RES)); y++) {
      for (let x = Math.max(1, Math.floor(x0 * SIDE_RES)); x <= Math.min(N - 2, Math.ceil(x1 * SIDE_RES)); x++) {
        const i = y * N + x;
        if (!hair.has(p.top[i])) continue;
        if (p.top[i - 1] !== -1 && p.top[i + 1] !== -1 && p.top[i - N] !== -1 && p.top[i + N] !== -1) continue;
        let [solid, all] = [0, 0];
        for (const [dx, dy] of TIP_DISC) {
          const [xx, yy] = [x + dx, y + dy];
          if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
          all++;
          if (p.top[yy * N + xx] !== -1) solid++;
        }
        least = Math.min(least, solid / all);
      }
    }
  }
  return least;
};
test('F185｜⑬雲のふちの髪（アフロ）は、帽子の横で とがらない（丸く収めた弧が、山を ななめに切らない）', () => {
  const bad = [];
  let seen = 0;
  // 雲のふちの髪だけ（帽子の下で 結ぶ位置を変える ポニーテール・ハーフツインも fitsHat だが、山は 無い）× 前髪の全部
  for (const [kind, back, bangs, art] of sideFaces().filter(([, k]) => fitsHat(k) && endsAtEar(k))) {
    const tip = sideTip(art);
    if (tip === null) continue;
    seen++;
    if (tip < TIP_MIN) bad.push(`${HAT_NAMES[kind]}（hat ${kind}）× back ${back} × front ${bangs}: ${tip.toFixed(3)}`);
  }
  assert.deepEqual(bad, []);
  // 相手が 空になっていない（アフロ × 弧のある帽子 9 種 × 少なくとも 巻いた前髪 3 種）
  assert.ok(seen >= 20, `見た顔 ${seen}`);
});

test('F185｜検査が効いている ⑬: ぐるりと 1周の雲（山を 帽子の高さから数え直さない）を そのまま かぶせると、キャップ・ニット帽の横で とがりとして出る', () => {
  for (const kind of [1, 2]) {
    const art = faceArt({ ...BASE, hat: kind, front: 18, back: 18 });
    assert.ok(sideTip(art) >= TIP_MIN, `hat ${kind}: ${sideTip(art)}`);
    // 弧は、帽子の角（弧のはじまりより 0.3 外）と 切る高さから 作り直せる（下の反例の弧が、本物と同じ作り方であること）
    const c = clipOf(art);
    assert.equal(hatSide(art.groups, c.top, c.r + 0.3), art.hatClip, `hat ${kind}: 弧を作り直せない`);
    // ぐるりと 1周の雲（山を 帽子の高さから数え直さない）に置きかえ、その髪で 弧を作り直す（直す前の絵）
    const { groups } = fullCloudHair(art);
    const old = { ...art, groups, hatClip: hatSide(groups, c.top, c.r + 0.3) };
    assert.ok(old.hatClip && old.hatClip !== art.hatClip, `hat ${kind}: 弧が変わらない`);
    assert.ok(sideTip(old) < TIP_MIN - 0.03, `hat ${kind}: ${sideTip(old)}`);
  }
});

test('F185｜⑬の相手: 帽子の下のアフロは、奥の紙が 切る高さに 谷を置く（山を 帽子の高さから数えている）。帽子なし・深くかぶらない かざりでは、上まで 山の続く雲', () => {
  const sheetOf = (hatKind) => {
    const g = faceArt({ ...BASE, hat: hatKind, front: 0, back: 18 }).groups.find((x) => x.key === 'hairBehind');
    return { g, loop: pathPoints(g.shapes[0].d)[0].map((pt) => applyT(g.t, pt)) };
  };
  for (const kind of every('hat')) {
    const { hatY } = hat(kind, '#333');
    const { g, loop } = sheetOf(kind);
    assert.equal(g.shapes.length, 2, `${HAT_NAMES[kind]}: 紙 ${g.shapes.length} 枚`);
    const top = Math.min(...loop.map(([, y]) => y));
    if (hatY === null) assert.ok(top < 0, `${HAT_NAMES[kind]}: 上まで続かない（上のはし ${top}）`);
    else {
      // はじめの点（右の谷）と 終わりの点（左の谷）が、切る高さ（頭の座標 hatY → 枠の座標）にある
      const [first, last] = [loop[0], loop[loop.length - 1]];
      assert.ok(Math.abs(first[1] - hy(hatY)) < 0.05 && Math.abs(last[1] - hy(hatY)) < 0.05, `${HAT_NAMES[kind]}: 谷の高さ ${first[1]}・${last[1]}（切る高さ ${hy(hatY)}）`);
      assert.ok(Math.abs(first[0] + last[0] - 100) < 0.05 && first[0] > 50, `${HAT_NAMES[kind]}: 左右が そろわない ${first[0]}・${last[0]}`);
      assert.ok(top > hy(hatY) - 0.05, `${HAT_NAMES[kind]}: 切る高さより上に 紙がある（上のはし ${top}）`);
    }
  }
});
