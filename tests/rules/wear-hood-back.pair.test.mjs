// 役割: 「形の決まり」の契約テスト。パーカー × うしろ髪の組。束・毛先の わきに、フードの布の 細い切れはしが 残らない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-hood-back.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { lowerPath, sym } from '../../src/core/geom.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { hasBackCloth, hoodFit } from '../../src/core/hoodFit.ts';
import { CLOTH } from '../../src/core/palette.ts';
import { wear } from '../../src/core/wear.ts';
import { every } from './lib/face-paint.mjs';
import { TUCK_BOX, TUCK_RES, tuckPlain, withBehind } from './lib/face-tuck.mjs';

const [SHRED_THIN, SHRED_MEAN] = [2, 0.85];

/**
 * 髪の わきに 残る フードの布の 切れはし: 背景に 接する かたまりごとに、いちばん 広い 行の はばが 2 より せまい（枠 100 を 100px で 描いた時の 2px）か、
 *   束の わき（braid）では 平均の はばが 0.85 より せまい（束の ふちどり・影に 見える）
 */
const tuckShreds = (art) => {
  const n = TUCK_BOX.span * TUCK_RES;
  const { top } = paint(art, TUCK_RES, TUCK_BOX);
  const hood = (q) => top[q] >= 0 && art.groups[top[q]].key === 'wearBehind';
  const seen = new Uint8Array(n * n);
  const bad = [];
  for (let q = 0; q < n * n; q++) {
    if (seen[q] || !hood(q)) continue;
    const [list, rows] = [[q], new Map()];
    let open = false;
    seen[q] = 1;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      rows.set(Math.floor(p / n), (rows.get(Math.floor(p / n)) ?? 0) + 1);
      for (const d of [1, -1, n, -n]) {
        const e = p + d;
        if (e < 0 || e >= n * n) continue;
        if (top[e] < 0) open = true;
        if (!seen[e] && hood(e)) { seen[e] = 1; list.push(e); }
      }
    }
    if (!open || list.length < 4) continue;
    const [wide, mean] = [Math.max(...rows.values()) / TUCK_RES, list.length / rows.size / TUCK_RES];
    if (wide < SHRED_THIN || mean < SHRED_MEAN) bad.push(`(${Math.round(TUCK_BOX.x + (q % n) / TUCK_RES)}, ${Math.round(TUCK_BOX.y + Math.floor(q / n) / TUCK_RES)}) 広い所 ${wide.toFixed(2)}・平均 ${mean.toFixed(2)}`);
  }
  return bad;
};

/** フードの 布を 見る 前髪（なし・ぱっつん・短いぱっつん・センター分け: 顔の 横の 毛の 有無で、肩の 上の 見え方が 変わる） */
const TUCK_FRONTS = [0, 3, 4, 8];

/** うしろの布を、fit の しまい方に 替えた 絵（fit 0 = 利用者が 選んだ 形の まま） */
const tuckFitted = (front, back, shape, fit) => withBehind(tuckPlain(front, back, shape), wear(5, CLOTH[BASE.wearColor], shape, fit).behind);
/** 決まり（hoodFit.ts。布を 束の 横で 測る）が しまうと 決めた 組の 全部 */
const TUCKED = every('back').flatMap((back) => every('shape').flatMap((shape) => (hoodFit(5, back, shape) ? [{ back, shape, fit: hoodFit(5, back, shape), name: `${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]}` }] : [])));
const tuckTorn = (back, shape, fit) => TUCK_FRONTS.some((front) => tuckShreds(tuckFitted(front, back, shape, fit)).length);

test('検査が効いている 服㉟・服㊲: 決まりが しまうと 決めた 組を、しまわずに 描く・片側だけ しまうと、切れはしが 出る［F345］', () => {
  // しまわなくても 切れはしの 出ない 組は あってよい（決まりは、いちばん 安全な 側に 倒す）
  assert.ok(TUCKED.some(({ back, shape }) => tuckTorn(back, shape, 0)));
  // 両側を しまう 組には、右だけ・左だけ では 足りない 物が ある
  assert.ok(TUCKED.some(({ back, shape, fit }) => fit === 3 && tuckTorn(back, shape, 1) && tuckTorn(back, shape, 2)));
});

test('服㊲うしろに 布の 無い 服・うしろ髪の 無い 顔では、布を しまわない［F345］', () => {
  for (const kind of every('wear')) if (!hasBackCloth(kind)) for (const back of every('back')) for (const shape of every('shape')) assert.equal(hoodFit(kind, back, shape), 0);
  for (const kind of every('wear')) assert.equal(hoodFit(kind, 0, 0), 0);
});

/** しまう 前の 絵 plain と、実際に 描く 絵 now の ちがい: papers = うしろの布で ない 層で 紙が ちがう 物・moved = 布が 見えなくなった 画素の 数・other = ほかの 見え方が 変わった 画素の 数 */
const tuckChanges = (plain, now) => {
  const rest = (art) => art.groups.filter((g) => g.key !== 'wearBehind');
  // 'art' = 層で ない 項目（切り抜く 体・頭の 形など）
  const keys = ['art', ...new Set([...rest(plain), ...rest(now)].map((g) => g.key))];
  const text = (art, key) => JSON.stringify(key === 'art' ? { ...art, groups: [] } : rest(art).filter((g) => g.key === key));
  const [a, b] = [plain, now].map((art) => ({ art, top: paint(art, TUCK_RES, TUCK_BOX).top }));
  let [moved, other] = [0, 0];
  for (let q = 0; q < a.top.length; q++) {
    const [ka, kb] = [a, b].map(({ art, top }) => (top[q] < 0 ? '' : art.groups[top[q]].key));
    if (ka === kb) continue;
    if (ka === 'wearBehind') moved++;
    else other++;
  }
  return { papers: keys.filter((key) => text(plain, key) !== text(now, key)), moved, other };
};

test('服㊴布を しまっても、変わるのは そのままの 形で うしろの布が 見えていた 所だけ（髪・肩・輪・ひも・首の 紙は 1 枚も 変わらず、見え方も 1 画素も 変わらない。しまう 組の全部 × 前髪 4 種。実際に 描く 絵を、しまう 前の 絵と 比べる）［F345］', () => {
  for (const { back, shape, name } of TUCKED) for (const front of TUCK_FRONTS) {
    const { papers, moved, other } = tuckChanges(tuckPlain(front, back, shape), faceArt({ ...BASE, front, back, shape, wear: 5 }));
    assert.deepEqual(papers, [], `${name}・前髪 ${front}: うしろの布で ない 紙が 変わる`);
    assert.ok(moved > 0, `${name}・前髪 ${front}: しまうと 決めたのに、絵が 変わらない`);
    assert.equal(other, 0, `${name}・前髪 ${front}: 布で ない 所が ${other} 画素 変わる`);
  }
});

test('検査が効いている 服㊴: しまった 絵から ひもが 消えると 出る［F345］', () => {
  const plaits = BACK_NAMES.indexOf('三つ編み');
  const now = faceArt({ ...BASE, front: 3, back: plaits, shape: 0, wear: 5 });
  const bare = { ...now, groups: now.groups.map((g) => (g.key === 'wear' ? { ...g, shapes: g.shapes.slice(0, -1) } : g)) };
  assert.deepEqual(tuckChanges(tuckPlain(3, plaits, 0), bare).papers, ['wear']);
});

test('服㉟パーカー × うしろ髪の全部: 束・毛先の 外に のぞく フードの布は、丸みが 分かる はばで 見える（束の ふちどり・影のような 細い 切れはしが 無い。輪郭の全部 × 前髪 4 種）。細く なる 組は、布を 輪の うしろに しまう（hoodFit.ts の 決まり）［F345］', () => {
  const bad = [];
  for (const back of every('back')) for (const shape of every('shape')) for (const front of TUCK_FRONTS) for (const why of tuckShreds(faceArt({ ...BASE, front, back, wear: 5, shape }))) bad.push(`${BACK_NAMES[back]}・${SHAPE_NAMES[shape]}・前髪 ${front}: ${why}`);
  assert.deepEqual(bad, []);
});

/** たまる布を 替えた パーカー（d = 体を下げる前の 右半分） */
const clothSwap = (w, d) => ({ ...w, behind: [{ ...w.behind[0], d: lowerPath(sym(d), w.drop) }] });
const braided = (back, shape) => faceArt({ ...BASE, front: 4, back, wear: 5, shape });

test('検査が効いている 服㉟: せまい 布（まん中から 22.4 までの 丸い 布）は、三つ編みの わきで 細い 切れはしに なる［F345］', () => {
  const swap = (art, shape, d) => ({ ...art, groups: art.groups.map((g) => (g.key === 'wearBehind' ? { ...g, shapes: clothSwap(wear(5, '#3b5b8c', shape), d).behind } : g)) });
  const plaits = BACK_NAMES.indexOf('三つ編み');
  assert.ok(tuckShreds(swap(braided(plaits, 0), 0, 'M50 62 L62.6 62 C69 62.2 72.3 68.6 72.4 75 C72.5 78.6 71.8 80.6 69.8 82 L50 88')).length);
});
