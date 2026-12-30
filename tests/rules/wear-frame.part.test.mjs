// 役割: 「形の決まり」の契約テスト。服の目じるし・ボタンが、体を下げる輪郭でも 枠の中に見える。服 1 種 × 標準の台（輪郭の全部）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-frame.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { bodyDrop, SHAPE_NAMES } from '../../src/core/base.ts';
import { pathTop } from '../../src/core/extent.ts';
import { lowerPath } from '../../src/core/geom.ts';
import { wear, WEAR_NAMES } from '../../src/core/wear.ts';
import { every, RES, SIZE } from './lib/face-paint.mjs';
import { BUTTONED } from './lib/face-tags.mjs';
import { buttonRow } from './lib/face-wear.mjs';

/** 目じるしが見えている、と言える高さ（枠の下のはしから上に、これだけ見える）。これより低い紙（ボタン など）は、SEEN_SHARE 以上が見えていること */
const MARK_SEEN = 2.5;

/** 小さい紙（ボタン など）は、「まる」の輪郭で見えている面積の、この割合より多くが 見えていること */
const SEEN_SHARE = 0.7;

/**
 * 服の紙を 1枚ずつ塗って、枠の中で、あとに描く紙（手前の紙）に かくれていない所を測る → [見えている画素の数, 見えている高さ（枠の座標）] の列。
 * edit(紙の列, 輪郭) で、紙を差し替えられる（わざと壊した絵を作る）
 */
const seenMarks = (kind, shape, edit = (list) => list) => {
  const w = wear(kind, '#3b5b8c', shape);
  const list = edit([...w.under, ...w.on, ...w.front], shape);
  const later = new Uint8Array(SIZE * SIZE);
  const out = [];
  for (let i = list.length - 1; i >= 0; i--) {
    const mask = raster([list[i]], undefined, RES);
    let [n, lo, hi] = [0, SIZE, -1];
    for (let p = 0; p < mask.length; p++) {
      if (!mask[p] || later[p]) continue;
      n++;
      const y = Math.floor(p / SIZE);
      [lo, hi] = [Math.min(lo, y), Math.max(hi, y)];
    }
    out[i] = [n, n ? (hi - lo + 1) / RES : 0];
    for (let p = 0; p < mask.length; p++) if (mask[p]) later[p] = 1;
  }
  return out;
};

/** 見えなくなった紙の一覧。1枚ずつ見る（同じ色の ほかの紙に まぎれさせない）。「まる」で見えていない紙（もともと ほかの紙の下・枠の外）は、数えない */
/**
 * 枠の下へ 出てよい 紙（うしろから 数えた 枚数）: パーカーの ひもの 穴と ひも。
 *   利用者が 見本から 選んだ形（D）は、輪が 胸の まん中（高さ 93.6 〜 100.2）まで たれる。穴は その 輪の上（96.8）に あるので、体を 下げる 輪郭では 枠の下に 出る。
 *   アイコンでは 輪と 暗い 内がわで パーカーと 分かる（⑩b）。ひもを 枠の中に 入れるには 輪を 上げる ＝ 形を 変えることに なるので、利用者に 決めてもらう
 */
const MARK_BELOW = { 5: 2 };

const hiddenMarks = (kind, edit, below = MARK_BELOW[kind] ?? 0) => {
  const base = seenMarks(kind, 0, edit);
  const bad = [];
  for (const shape of every('shape').slice(1)) {
    seenMarks(kind, shape, edit).forEach(([n, tall], i) => {
      const [n0, tall0] = base[i];
      if (!n0 || i >= base.length - below) return;
      const ok = tall0 < MARK_SEEN ? n >= n0 * SEEN_SHARE : tall >= Math.min(MARK_SEEN, tall0) - 1 / RES;
      if (!ok) bad.push(`${WEAR_NAMES[kind]} × ${SHAPE_NAMES[shape]}: ${i} 枚目の紙が、高さ ${tall}・画素 ${n} しか見えない（まる では 高さ ${tall0}・画素 ${n0}）`);
    });
  }
  return bad;
};

test('⑩服の目じるし（色のちがう飾り）は、体を下げる輪郭でも、枠の中に見える（1枚ずつ）［F315］', () => {
  assert.deepEqual(every('wear').flatMap((kind) => hiddenMarks(kind)), []);
});

/** パーカーの ひも・穴が 枠の下へ 出る「輪郭・紙の番号」（番号は on → front の 通し: 3 = ひもの 穴・4 = ひも。体を 下げる量の 大きい 輪郭ほど 出る） */
const MARK_BELOW_SEEN = ['たまご・4', 'ほっそり・3', 'ほっそり・4', 'しかく・4', 'ベース型・4', '逆三角・3', '逆三角・4', 'おもなが・3', 'おもなが・4', 'しもぶくれ・4'];

test('⑩b パーカーは、ひもが 枠の下でも、輪と 暗い 内がわが どの輪郭でも 枠の中に 見える（輪は 高さ 20 以上・内がわは「まる」の 6 割 以上）。ひも・穴の 例外は、いま 実際に 枠の下へ 出る 輪郭が ある間だけ 置く［F349］', () => {
  const base = seenMarks(5, 0);
  for (const shape of every('shape')) {
    const seen = seenMarks(5, shape);
    const [inside, ring] = [seen[0], seen[seen.length - 3]];
    assert.ok(ring[1] >= 20, `${SHAPE_NAMES[shape]}: 輪の 見える高さ ${ring[1]}`);
    assert.ok(inside[0] >= base[0][0] * 0.6, `${SHAPE_NAMES[shape]}: 内がわ ${inside[0]} 画素（まる ${base[0][0]}）`);
    assert.equal(seen[seen.length - 4][0], 0, `${SHAPE_NAMES[shape]}: 影を落とす紙が、見える紙の 外に ${seen[seen.length - 4][0]} 画素 はみ出す`);
  }
  // 例外（MARK_BELOW）が かくす 物は、記録した 輪郭 × 紙 だけ（増えても 減っても 落ちる。1 つも 無くなったら 例外を 消す）
  assert.deepEqual(hiddenMarks(5, undefined, 0).map((line) => `${line.split(':')[0].split(' × ')[1]}・${line.match(/(\d+) 枚目/)[1]}`), MARK_BELOW_SEEN);
});

test('⑩c パーカーの 影を 落とす紙は、見える 輪の 紙から 1 画素も はみ出さない（枠の下 120 まで・穴や ひもに かくれた 所も 数える。輪郭の全部）［F349］', () => {
  const [res, box] = [8, { x: 10, y: 50, span: 80 }];
  for (const shape of every('shape')) {
    const w = wear(5, '#3b5b8c', shape);
    const [cast, ring] = [w.front[0], w.front[1]].map((sh) => raster([sh], undefined, res, box));
    assert.ok(ring.some(Boolean) && cast.some(Boolean));
    assert.equal(cast.reduce((n, v, p) => n + (v && !ring[p] ? 1 : 0), 0), 0, `${SHAPE_NAMES[shape]}: 影を落とす紙が 輪の 外に 出る`);
  }
  // 反例: 影を 落とす紙を 1 上へ ずらすと、輪の 上に はみ出す
  const w = wear(5, '#3b5b8c', 0);
  const [cast, ring] = [{ ...w.front[0], d: lowerPath(w.front[0].d, -1) }, w.front[1]].map((sh) => raster([sh], undefined, res, box));
  assert.ok(cast.reduce((n, v, p) => n + (v && !ring[p] ? 1 : 0), 0) > 0);
});

/** ボタンなどの小さい紙と、枠の下のはしの あき（枠の座標） */
const EDGE_ROOM = 1;

/** 服の紙（えり・飾り）を 1枚ずつ: [上のはし, 高さ]（枠の座標。式で出す。ほかの紙との重なりは見ない） */
const marksOf = (kind, shape, color = '#3b5b8c') => {
  const w = wear(kind, color, shape);
  return [...w.under, ...w.on, ...w.front].map((sh) => {
    if (sh.k !== 'p') {
      const r = sh.k === 'c' ? sh.r : sh.ry;
      return [sh.y - r, 2 * r];
    }
    const top = pathTop(sh.d, 0, 1);
    return [top, -pathTop(sh.d, 0, -1) - top];
  });
};

test('検査が効いている ⑩: 直す前のセーラー服の結び目・直す前のブラウスの下のボタンは、おもなが で 見えない（同じ色の 上のボタンが見えていても 出る）［F315］', () => {
  // 体を下げる量が いちばん大きい輪郭（おもなが 4.5）では、95.6 + 4.5 = 100.1 で 枠の外
  const drop = Math.max(...every('shape').map((sh) => bodyDrop(sh)));
  assert.ok(100 - (95.6 + drop) < MARK_SEEN);
  // いまの結び目（えりの上に重ねる紙の いちばん手前）は、いちばん下げても見える
  const knot = pathTop(wear(8, '#3b5b8c', 7).front.at(-1).d, 0, 1);
  assert.ok(100 - knot >= MARK_SEEN, `結び目の上のはし ${knot}`);
  // 直す前のブラウス: 同じ色のボタンが 92.2 と 97（半径 0.85）。下のボタンだけが 枠の外へ出る（反例は、ここで作った 変わらない形で組む）
  const pair = (low) => (_, shape) => [92.2, low(shape)].map((y) => ({ k: 'c', x: 50, y: y + bodyDrop(shape), r: 0.85, f: '#ece5d7' }));
  const bad = hiddenMarks(20, pair(() => 97));
  assert.ok(bad.length >= 3 && bad.every((b) => /1 枚目/.test(b)), bad.join(' / '));
  // 枠の中にあっても、ほかの紙の下に すっかり入った紙は 見えていない（Codex の12回目の反例: おもなが で、下のボタンが 上のボタンに重なる）
  const stacked = hiddenMarks(20, pair((shape) => (shape === 7 ? 92.2 : 94)));
  assert.ok(stacked.length === 1 && /おもなが: 0 枚目/.test(stacked[0]), stacked.join(' / '));
  // どの服でも、いちばん下の ボタン（高さ 4 より小さい紙）は、いちばん下げても 枠のはしに ふれない
  for (const kind of every('wear')) {
    for (const [top, tall] of marksOf(kind, 7)) if (tall < 4 && top < 100) assert.ok(top + tall <= 100 - EDGE_ROOM, `${WEAR_NAMES[kind]}: 下のはし ${top + tall}`);
  }
});

/** ボタンの並びの きず（drop = 体を下げた量） */
const rowFaults = (row, drop) => {
  const bad = [];
  if (!row.length) return ['ボタンの並びが無い'];
  const steps = row.slice(1).map(([y], i) => y - row[i][0]);
  if (Math.max(...steps) - Math.min(...steps) > 0.2) bad.push(`間かくが そろわない ${steps.map((v) => v.toFixed(1))}`);
  if (row.at(-1)[0] - drop < 116) bad.push('胸の下（116）まで 続かない');
  // アイコンの下のはし（100）で 半分に切れない
  for (const [y, r] of row) if (y - r < 100 - 0.3 && y + r > 100 - EDGE_ROOM + 0.05) bad.push(`枠のはしに かかる ${y.toFixed(1)}`);
  return bad;
};

test('服④前のボタンは、紙の下のほうまで 等間隔に続き、どの輪郭でも 枠（アイコン）の下のはしで 半分に切れない［F316］', () => {
  const bad = [];
  for (const kind of BUTTONED) for (const shape of every('shape')) {
    const w = wear(kind, '#3b5b8c', shape);
    const row = [...w.on, ...w.front].map(buttonRow).find((list) => list.length) ?? [];
    for (const fault of rowFaults(row, w.drop)) bad.push(`${WEAR_NAMES[kind]} × ${SHAPE_NAMES[shape]}: ${fault}`);
  }
  assert.deepEqual(bad, []);
});

test('検査が効いている 服④: 上に 2つだけ・間かくの ふぞろい・枠のはしにかかる ボタンは 出る［F316］', () => {
  assert.equal(rowFaults([], 0).length, 1);
  assert.equal(rowFaults([[87.4, 1.5], [92.6, 1.5], [97, 1.5]], 0).length, 2);
  assert.equal(rowFaults([[89, 1.3], [99.5, 1.3], [110, 1.3], [120.5, 1.3]], 0).length, 1);
  assert.equal(rowFaults([[84.8, 1.3], [93.2, 1.3], [101.6, 1.3], [110, 1.3], [118.4, 1.3]], 0).length, 0);
});
