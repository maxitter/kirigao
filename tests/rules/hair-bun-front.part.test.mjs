// 役割: 頭の上の玉と前髪・はね毛・長さの順・ひとつ結び
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bun-front.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { BACK_NAMES, back as BACK10_of } from '../../src/core/hairBack.ts';
import { CAP, RES, STAGE_BOX, STAGE_SIZE, backFace, every, flipX, isHair, isTie, paper, rehair } from './lib/hairBase.mjs';
import { BACK10_C, BACK10_D, BACK10_OLD_BUN, BACK10_OLD_LOOSE, BACK10_ball } from './lib/hairBun.mjs';
import { BACK9_isCurl } from './lib/hairTied.mjs';

const BACK10_both = (d) => paper(`${d} ${flipX(d)}`);
const BACK10_TOPLINE = 'M50 16.5 C67 16.5 79.5 28 79.2 43';
const BACK10_OLD_INWARD = { hairBehind: [BACK10_both(`${BACK10_TOPLINE} C79 54 80.8 66 77 73.4 C72 75.6 62 75.6 50 75.6 Z`)], hairOver: [BACK10_both('M77.2 33 C78.6 36.4 79.2 40 79.2 43 C79.5 52 82.6 68 76.2 76.8 C72.6 79.8 68 78.2 66.6 75 C70.8 72.5 69.4 62 69.4 44 Z')] };
const BACK10_OLD_LAYER = {
  hairBehind: [BACK10_both(`${BACK10_TOPLINE} C79.2 58 81.4 80 80.4 101 L50 101 Z`)],
  hairOver: ['M77 58 C79.8 66 81 84 80.6 101 L80.6 122.1 L71 122.1 L71 101 C71 84 69.4 62 69.4 44 Z', 'M76.4 46 C79 54 81.4 68 81.4 78 C81.2 84 81.4 88 82 92 C78 90.6 75 87 73.4 81 C71.6 74 70 58 69.8 44 Z', 'M77.2 33 C78.6 36.4 79.2 40 79.2 43 C79.4 50 81 55 81.4 62 C81.4 67 81.6 71 82.2 75 C78.2 73.6 75 70 73.2 64.6 C71.6 59 70.2 51 70 43 Z'].map(BACK10_both),
};
const BACK10_NAPE = BACK10_both('M50 56 L67.4 56 C67.8 63 66.8 69.4 64.4 74.4 C63 77.4 62.4 80 62.2 84 L50 84 Z');
const BACK10_OLD_LOW_TAIL = { hairBehind: [CAP, BACK10_NAPE], hairShoulder: [paper('M63.54 77.65 C64.18 80.41 64.75 86.64 64.98 88.88 L66.05 106.08 L68.49 103.05 L69.78 109.37 L72.14 104.33 L73.88 107.67 C75.21 102.34 77 92 74.22 86.32 C73.12 83.76 69 79 66.46 76.35 Z')] };
const BACK10_OLD_SIDE_TAIL = { hairBehind: [CAP, BACK10_NAPE], hairShoulder: [paper('M65.54 74.65 C68.11 79.23 70 82 72.02 90.32 L73.74 86.96 L75.87 93 L77.21 87.66 L79.28 90.69 C79.66 85.71 80.4 83 79.73 81.42 C78 78 72 75.4 68.46 72.55 Z')] };
const BACK10_OLD_MEDIUM = { hairBehind: [BACK10_both(`${BACK10_TOPLINE} C79.2 58 80.4 73 79.2 88 L50 88 Z`)], hairOver: [BACK10_both('M77.2 33 C78.6 36.4 79.2 40 79.2 43 C79.4 57 81.4 72 80 84 C79.6 88 78 90.6 75.4 91.6 C74.6 89 74 86 73.6 82 C73 74 71.6 66 70.6 60 C69.8 55 69.4 50 69.4 44 Z')] };
/** 頭に沿う髪の面・うなじ（おだんごの無い 結ぶ髪型にも ある、いちばん奥の 紙） */
const BACK10_SHEETS = [10, 11].flatMap((k) => BACK10_of(k, BACK10_C, BACK10_D).behind.filter((s) => s.f === BACK10_D));
/** おだんごの 紙の列の きず: ゴム・玉でも すじでも 面でもない 紙（細い 首）・玉が 面から はなれている */
const BACK10_bunFaults = (shapes, want) => {
  const balls = shapes.filter((s, i) => !BACK9_isCurl(s) && shapes[i + 1] && BACK9_isCurl(shapes[i + 1]));
  const known = (s) => balls.includes(s) || BACK9_isCurl(s) || (s.f === BACK10_D && s.lift === undefined);
  const sheet = raster(shapes.filter((s) => s.f === BACK10_D), undefined, RES, STAGE_BOX);
  const lap = (b) => raster([b], undefined, RES, STAGE_BOX).reduce((n, v, q) => n + (v && sheet[q] ? 1 : 0), 0) / RES ** 2;
  return [
    balls.length !== want && `玉が ${balls.length} 枚`,
    shapes.some(isTie) && 'ゴムの 細い棒',
    shapes.some((s) => !isTie(s) && !known(s)) && '玉と 頭を つなぐ 細い 首',
    balls.some((b) => lap(b) < 2) && `玉が はなれている（重なり ${balls.map((b) => lap(b).toFixed(1)).join('・')}□）`,
  ].filter(Boolean);
};
test('F91・F100｜うしろ髪 63: おだんご2つ・低めのおだんごは、玉 1 枚 ＋ すじ 2 本だけ（ゴムの 棒・細い 首が 無い）。玉は 頭・うなじの 髪に じかに 重なる（すき間 0）', () => {
  for (const [kind, want] of [[15, 1], [16, 2], [17, 1]]) {
    const { behind, shoulder } = BACK10_of(kind, BACK10_C, BACK10_D);
    assert.deepEqual(BACK10_bunFaults([...behind, ...shoulder], want), [], BACK_NAMES[kind]);
  }
  // 反例: 直す前の おだんご2つ・低めのおだんご
  const [sheet, nape] = [BACK10_SHEETS[0], BACK10_SHEETS.at(-1)];
  const curl = { k: 'p', d: 'M77 19 L79 17 L81 19 Z', f: '#7b5f4d', lift: 0 };
  const band = (d) => ({ k: 'p', d, s: '#888888', w: 2 });
  const pairs = [sheet, { ...paper('M71.5 37.1 L77 23.8 L74.6 21 L60.5 22.9 Z'), f: '#5a3d2c' }, BACK10_ball(79.7, 19.6, 7, 5.8), curl, BACK10_ball(20.3, 19.6, 7, 5.8), curl, band('M73.48 21.54 Q74.27 23.7 76.12 25.06')];
  assert.match(BACK10_bunFaults(pairs, 2).join(), /ゴム.*細い 首.*はなれている/);
  const low = [nape, { ...paper('M50 57 L61 56 C62.4 62 64.8 69.4 68.2 68.4 L69.8 72 C66 73.4 58 72 50 68 Z'), f: '#5a3d2c' }, BACK10_ball(75.4, 70.6, 7.4, 6), curl, band('M68.06 68.1 Q68.37 70.48 69.94 72.3')];
  assert.match(BACK10_bunFaults(low, 1).join(), /ゴム.*細い 首.*はなれている/);
});

/** うしろがみの タイル（枠の座標の 範囲 -2 -9 104 104・96px）での 髪の形（色は 見ない＝黒い髪でも 見分けられるか） */
const BACK10_TILE = { x: -2, y: -9, span: 104 };
const BACK10_look = (art) => { const p = paint(art, 96 / 104, BACK10_TILE); return Array.from(p.top, (t) => t >= 0 && isHair(p.keys[t])); };
const BACK10_apart = (a, b) => { const [p, q] = [BACK10_look(a), BACK10_look(b)]; return p.reduce((n, v, i) => n + (v !== q[i] ? 1 : 0), 0); };
/** 見分けられる ちがい（髪の形が ちがう 画素の 数）。直す前は 56・68・216・72 */
const BACK10_PAIRS = [[15, 34, 70], [7, 30, 130], [11, 26, 450], [3, 4, 130]];
test('F141｜うしろ髪 66: タイルの 大きさ（96px）で、おだんごと ゆるおだんご・ロングと レイヤーロング・ひとつ結びと サイドポニー・ボブと 内巻きボブを、髪の形だけで 見分けられる（ぱっつん・センター分け）', () => {
  const now = (back, front) => faceArt({ ...BASE, front, back, hat: 0 });
  for (const front of [3, 8]) for (const [a, b, want] of BACK10_PAIRS) assert.ok(BACK10_apart(now(a, front), now(b, front)) >= want, `${BACK_NAMES[a]} × ${BACK_NAMES[b]}: ${BACK10_apart(now(a, front), now(b, front))}`);
  // 反例: 直す前の 形どうし（ロング・ボブは 形が 変わらない）
  const old = (back, layers) => rehair(now(back, 3), layers);
  const pairs = [
    [old(15, { hairBehind: [CAP, BACK10_OLD_BUN] }), old(34, { hairBehind: [CAP, BACK10_OLD_LOOSE] })],
    [now(7, 3), old(30, BACK10_OLD_LAYER)],
    [old(11, BACK10_OLD_LOW_TAIL), old(26, BACK10_OLD_SIDE_TAIL)],
    [now(3, 3), old(4, BACK10_OLD_INWARD)],
  ];
  pairs.forEach(([a, b], i) => assert.ok(BACK10_apart(a, b) < BACK10_PAIRS[i][2] * 0.95, `反例: ${BACK_NAMES[BACK10_PAIRS[i][0]]} ${BACK10_apart(a, b)}`));
});

/** 見えている 髪の いちばん下の 高さ（枠の座標） */
const BACK10_lowest = (art) => { const p = paint(art, RES, STAGE_BOX); let q = p.top.length - 1; while (q >= 0 && !(p.top[q] >= 0 && isHair(p.keys[p.top[q]]))) q--; return Math.floor(q / STAGE_SIZE) / RES + STAGE_BOX.y; };
/** くびれミディより これだけ 短い・タイルの 下のはし（枠の座標 95）より これだけ 上で 終わる */
const BACK10_SHORTER = 2;
const BACK10_HEM = 95 - 5;
test('F142｜うしろ髪 67: 毛先の いちばん下の 高さは、ミディアム ＜ くびれミディ ＜ ロング の 順。ミディアムの 毛先の 下に 服が 見える（輪郭の 全部）', () => {
  const faults = (medium, shape) => {
    const [m, k, l] = [BACK10_lowest(medium), ...[27, 7].map((back) => BACK10_lowest(backFace({ back, shape })))];
    return [m > k - BACK10_SHORTER && `ミディアム ${m.toFixed(1)}・くびれミディ ${k.toFixed(1)}`, k > l - BACK10_SHORTER && `くびれミディ ${k.toFixed(1)}・ロング ${l.toFixed(1)}`, m > BACK10_HEM && `下に 服が 見えない（${m.toFixed(1)}）`].filter(Boolean);
  };
  for (const shape of every('shape')) assert.deepEqual(faults(backFace({ back: 6, shape }), shape), [], SHAPE_NAMES[shape]);
  assert.ok(faults(rehair(backFace({ back: 6 }), BACK10_OLD_MEDIUM), 0).length > 0, '反例: 直す前の ミディアム');
});

/** ひとつ結びの きず: 結び目が あごより 上・束が 太い・毛先が タイルの 下のはしで 切れる・束が 顔の はばより 外へ 出る */
const BACK10_lowTailFaults = (strand, tieY, chin) => {
  const m = raster([strand], undefined, RES, STAGE_BOX);
  const at = [...m.keys()].filter((q) => m[q]).map((q) => [(q % STAGE_SIZE) / RES + STAGE_BOX.x, (Math.floor(q / STAGE_SIZE) / RES + STAGE_BOX.y) * 1.166 - 12.4]);
  const [xs, low] = [at.map((p) => p[0]), Math.max(...at.map((p) => p[1]))];
  const wide = xs.reduce((a, b) => Math.max(a, b)) - xs.reduce((a, b) => Math.min(a, b));
  return [tieY * 1.166 - 12.4 < chin && '結び目が あごより 上', wide > 11 && `束の はば ${wide.toFixed(1)}`, low > 95 && `毛先が 切れる（${low.toFixed(1)}）`, Math.max(...xs) > 73 && '束が 顔より 外'].filter(Boolean);
};
test('F143｜うしろ髪 68: ひとつ結びは、あごより 下（標準の 輪郭）の うなじで 結び、首の 横から 細めの 束が のぞく。毛先は タイルの 下のはしに 切れない（耳の 高さで 結ぶ サイドポニーと 分ける）', () => {
  const { shoulder } = BACK10_of(11, BACK10_C, BACK10_D);
  const tieY = (sh) => pathPoints(sh.d, 24).flat().reduce((n, p, _, all) => n + p[1] / all.length, 0);
  const art = backFace({ back: 11 });
  const head = art.groups.find((g) => g.key === 'head');
  const chin = Math.floor(raster(head.shapes, head.t, RES, STAGE_BOX).lastIndexOf(1) / STAGE_SIZE) / RES + STAGE_BOX.y;
  assert.deepEqual(BACK10_lowTailFaults(shoulder[1], tieY(shoulder.find(isTie)), chin), []);
  assert.match(BACK10_lowTailFaults(BACK10_OLD_LOW_TAIL.hairShoulder[0], 77.5, chin).join(), /束の はば.*切れる.*顔より 外/, '反例: 直す前（太く 長く 肩の前へ 下りる）');
  assert.match(BACK10_lowTailFaults(shoulder[1], tieY(BACK10_of(26, BACK10_C, BACK10_D).shoulder.find(isTie)), chin).join(), /あごより 上/, '反例: 耳の 高さの 結び目');
});
