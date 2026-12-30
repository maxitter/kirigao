// 役割: 短い髪が、頭にのせた物（ふた・王冠・小さな帽子）に見えない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-cropped-cap.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { RES, dressFront, every } from './lib/hairBase.mjs';
import { lumaOf } from './lib/hairSeat.mjs';

/**
 * 短い髪の「かぶせた物・のせた物に見えない」決まり（枠の座標。絵を塗った画素で測る）。
 *   ソフトモヒカン: 上の髪は、頭の てっぺんを おおう かさ（頭に のせた 山・王冠に しない）。
 *     上の髪の 真上に、頭・刈った面が HAWK_BARE_MAX を こえて のぞかない（上の髪の 上のふちが、そのまま 頭の輪郭に なる。肩が 頭の中で 宙に 終わらない）。
 *     まん中（まん中から HAWK_MID まで）の 下のふちは、坊主の 生えぎわと 同じ線（下に 刈った面が HAWK_PEEK_MAX を こえて のぞかない）。
 *     横のはし（はしから HAWK_END まで）は、まん中の 生えぎわより HAWK_END_UP 以上 上で 終わる（下向きの角を 額・刈った面へ 出さない）。
 *     毛先（上のふちの 山。高さ HAWK_PEAK 以上）は 2〜HAWK_PEAKS_MAX 個で、まん中から HAWK_CREST の中だけ。左右で 形が ちがう（上のふちの 左右の差の 平均が HAWK_SKEW_MIN 以上。左右対称の 山の列は 王冠に見える）
 *   ベリーショート: 外の線は、こめかみより上（SHORT_ROWS）で 頭の紙のふちより SHORT_OVER_MAX を こえて 外へ 出ない（頭より 大きい かさ にしない）。
 *     もみあげの先は SHORT_TIP_MAX より 上で 終わる（太い もみあげが 目の高さまで 下りない）
 *   ツーブロック: 上の髪の 横の はしの 高さは、左右で TWO_UNEVEN_MIN 以上 ちがう（流す側が 長い。左右 同じ形に 切りそろえた はしは、切り抜いた かぶり物・きのこの かさ に見える）。
 *     刈った面は、上の髪の下に たてに TWO_CUT_TALL_MIN 以上 見える（こめかみから もみあげまで。小さな三角しか 見えないと、上の髪が かぶり物に見える）。
 *     刈った面は 耳の前へ 細くなる（見えている 下のはしから WEDGE_FOOT 上での はばが WEDGE_FOOT_MAX まで。四角い札に しない）
 */
const HAWK_BARE_MAX = 0.6;
const HAWK_MID = 8;
const HAWK_PEEK_MAX = 0.3;
const HAWK_END = 2;
const HAWK_END_DOWN = 6;
const HAWK_SIDE_TONE_MAX = 0.05;
const HAWK_PEAK = 0.8;
const HAWK_PEAKS_MAX = 4;
const HAWK_CREST = 9;
const HAWK_SKEW_MIN = 1;
const SHORT_ROWS = [30, 42];
const SHORT_OVER_MAX = 5.4;
const SHORT_TIP_MAX = 48.6;
const TWO_UNEVEN_MIN = 2;
const TWO_CUT_TALL_MIN = 9;
const WEDGE_FOOT = 1.5;
const WEDGE_FOOT_MAX = 3;
/** 行 y で、mask の 左右のはし [l, r]（画素。無ければ null） */
const rowSpan = (mask, size, y) => {
  let [l, r] = [-1, -1];
  for (let x = 0; x < size; x++) if (mask[y * size + x]) [l, r] = [l < 0 ? x : l, x];
  return l < 0 ? null : [l, r];
};
/**
 * ソフトモヒカンの顔を塗って測る →
 *   { bare: 上の髪の 真上に のぞく 頭・刈った面の いちばん 長い たての長さ, peek: まん中で 上の髪の 真下に のぞく 刈った面の 長さ,
 *     ends: 横のはしの 下のふち − まん中の 下のふち（負 = はしの方が 上）, peaks: 毛先の x の一覧, skew: 上のふちの 左右の差の 平均,
 *     tone: 刈った面の 明るさが 髪から 肌へ 寄っている 割合, cuts: 刈った面の 紙の数 }
 */
const hawkLook = (art) => {
  const p = paint(art, RES);
  const hair = p.masks[p.keys.indexOf('hairFront')];
  const [cut, head] = [p.keys.indexOf('hairShaved'), p.keys.indexOf('head')];
  const fills = (key) => (art.groups.find((g) => g.key === key)?.shapes ?? []).map((sh) => sh.f).filter(Boolean);
  // 髪と 同じ色の 刈った面（耳の前の もみあげ・上の髪の 下うめ）は、髪の つづき。色の ちがう 刈った面だけを「のぞく 面」に 数える
  const sameTone = fills('hairShaved').every((c) => Math.abs(lumaOf(c) - lumaOf(fills('hairFront')[0])) < 1);
  const cols = [];
  for (let x = 0; x < p.size; x++) {
    let [top, low] = [-1, -1];
    for (let y = 0; y < p.size; y++) if (hair[y * p.size + x]) [top, low] = [top < 0 ? y : top, y];
    if (top < 0) continue;
    let [bare, peek] = [0, 0];
    for (let y = 0; y < top; y++) if ((p.top[y * p.size + x] === cut && !sameTone) || p.top[y * p.size + x] === head) bare++;
    for (let y = low + 1; y < p.size; y++) if (p.top[y * p.size + x] === cut) peek++;
    cols.push({ x: x / RES, top: top / RES, low: low / RES, bare: bare / RES, peek: peek / RES });
  }
  const mid = cols.filter((c) => Math.abs(c.x - 50) <= HAWK_MID);
  const lowAt = (x) => cols.reduce((a, c) => (Math.abs(c.x - x) < Math.abs(a.x - x) ? c : a)).low;
  const [x0, x1] = [cols[0].x, cols[cols.length - 1].x];
  const side = cols.filter((c) => c.x - x0 <= HAWK_END || x1 - c.x <= HAWK_END);
  // 毛先 = 上のふちの 山（まわりより HAWK_PEAK 以上 高い所）
  const peaks = [];
  let [dir, ext] = [0, cols[0]];
  for (const c of cols) {
    if (dir <= 0) {
      if (c.top < ext.top) ext = c;
      else if (c.top - ext.top >= HAWK_PEAK) [dir, ext] = [peaks.push(ext.x) && 1, c];
    } else if (c.top > ext.top) ext = c;
    else if (ext.top - c.top >= HAWK_PEAK) [dir, ext] = [-1, c];
  }
  const topAt = (x) => cols.reduce((a, c) => (Math.abs(c.x - x) < Math.abs(a.x - x) ? c : a)).top;
  let skew = 0;
  for (let d = 1; d <= HAWK_CREST * RES; d++) skew += Math.abs(topAt(50 + d / RES) - topAt(50 - d / RES));
  const r = (v) => Math.round(v * 100) / 100;
  // 横の色 = 刈った面の 明るさが、髪から 肌へ どれだけ 寄っているか（0 = 髪と同じ・1 = 肌と同じ）。刈った面の 紙の数も 返す
  const [skin, hairTone, cuts] = [lumaOf(fills('head')[0]), lumaOf(fills('hairFront')[0]), fills('hairShaved')];
  const tone = cuts.length ? r(Math.max(...cuts.map((c) => Math.abs(lumaOf(c) - hairTone))) / Math.max(1, Math.abs(skin - hairTone))) : 0;
  return { bare: Math.max(...cols.map((c) => c.bare)), peek: Math.max(...mid.map((c) => c.peek)), ends: r(Math.max(...side.map((c) => c.low)) - lowAt(50)), peaks, skew: r(skew / (HAWK_CREST * RES)), tone, cuts: cuts.length };
};
/** ソフトモヒカンの 測った値 → 決まりに 反する所の 一覧 */
const hawkBad = (look) => [
  ...(look.bare > HAWK_BARE_MAX ? [`上の髪の 真上に 頭・刈った面が ${look.bare} のぞく（頭の上に のせた形）`] : []),
  ...(look.peek > HAWK_PEEK_MAX ? [`まん中の 生えぎわの下に 刈った面が ${look.peek} のぞく`] : []),
  ...(look.ends < HAWK_END_DOWN ? [`横の髪が こめかみの下まで 続かない（生えぎわの 高さで 切れる かさ・横で 上へ 反る おわん。横のはし − まん中 = ${look.ends}）`] : []),
  ...(look.tone > HAWK_SIDE_TONE_MAX ? [`横の面が 髪と ちがう色（肌へ ${look.tone} 寄っている ＝ 坊主に 髪を のせた 見え方）`] : []),
  ...(look.cuts > 1 ? [`刈った面に 色の ちがう 帯が 重なっている（${look.cuts} 枚）`] : []),
  ...(look.peaks.length < 2 || look.peaks.length > HAWK_PEAKS_MAX ? [`毛先の数が ${look.peaks.length}`] : []),
  ...(look.peaks.some((x) => Math.abs(x - 50) > HAWK_CREST) ? [`毛先が まん中から はなれている（${look.peaks.join('・')}）`] : []),
  ...(look.skew < HAWK_SKEW_MIN ? [`上のふちが 左右対称（左右の差の 平均 ${look.skew}）`] : []),
];
/** ベリーショートの顔を塗って測る → { over: こめかみより上で 髪が 頭の紙より 外へ出る幅, tip: もみあげの先の高さ } */
const shortLook = (art) => {
  const p = paint(art, RES);
  const hair = new Uint8Array(p.size * p.size);
  p.keys.forEach((key, i) => {
    if (key.startsWith('hairFront')) for (let q = 0; q < hair.length; q++) if (p.masks[i][q]) hair[q] = 1;
  });
  const head = p.masks[p.keys.indexOf('head')];
  let over = -Infinity;
  for (let y = SHORT_ROWS[0] * RES; y <= SHORT_ROWS[1] * RES; y++) {
    const [h, f] = [rowSpan(hair, p.size, y), rowSpan(head, p.size, y)];
    if (h && f) over = Math.max(over, (h[1] - f[1]) / RES, (f[0] - h[0]) / RES);
  }
  let tip = -1;
  for (let y = 0; y < p.size; y++) for (let x = 66 * RES; x < 84 * RES; x++) if (hair[y * p.size + x] || hair[y * p.size + p.size - 1 - x]) tip = y;
  return { over, tip: tip / RES };
};
/** ツーブロックの顔を塗って測る → { uneven: 上の髪の 横のはしの高さの 左右の ちがい, wedge: 見えている 刈った面（右）の、下のはしから WEDGE_FOOT 上での はば } */
const twoLook = (art) => {
  const p = paint(art, RES);
  const [hair, cut] = [p.masks[p.keys.indexOf('hairFront')], p.keys.indexOf('hairShaved')];
  const lowOf = (from, to) => {
    let low = -1;
    for (let y = 0; y < p.size; y++) for (let x = from * RES; x < to * RES; x++) if (hair[y * p.size + x]) low = y;
    return low / RES;
  };
  const wide = new Map();
  for (let q = 0; q < p.top.length; q++) {
    const [x, y] = [q % p.size, Math.floor(q / p.size)];
    if (p.top[q] === cut && x > p.size / 2) wide.set(y, (wide.get(y) ?? 0) + 1);
  }
  const foot = Math.max(...wide.keys());
  return { uneven: Math.abs(lowOf(66, 84) - lowOf(16, 34)), wedge: (wide.get(foot - WEDGE_FOOT * RES) ?? 0) / RES, tall: wide.size / RES };
};
const shortBad = (shape) => {
  const [name, bad] = [SHAPE_NAMES[shape], []];
  bad.push(...hawkBad(hawkLook(faceArt({ ...BASE, front: 30, back: 0, shape }))).map((m) => `ソフトモヒカン × ${name}: ${m}`));
  const short = shortLook(faceArt({ ...BASE, front: 26, back: 0, shape }));
  if (short.over > SHORT_OVER_MAX) bad.push(`ベリーショート × ${name}: 頭の紙より ${short.over} 外へ 張り出している`);
  if (short.tip > SHORT_TIP_MAX) bad.push(`ベリーショート × ${name}: もみあげの先が 高さ ${short.tip} まで 下りている`);
  const two = twoLook(faceArt({ ...BASE, front: 25, back: 0, shape }));
  if (two.uneven < TWO_UNEVEN_MIN) bad.push(`ツーブロック × ${name}: 横のはしの高さが 左右で 同じ（ちがい ${two.uneven}）`);
  if (two.wedge > WEDGE_FOOT_MAX) bad.push(`ツーブロック × ${name}: 刈った面が 下へ 細くなっていない（下のはしの上の はば ${two.wedge}）`);
  if (two.tall < TWO_CUT_TALL_MIN) bad.push(`ツーブロック × ${name}: 刈った面が たてに ${two.tall} しか 見えない`);
  return bad;
};
test('F2｜前髪Z: 短い髪は かぶせた物に見えない（ソフトモヒカンは 頭に沿って こめかみの下まで 続く 1 枚の 短い髪で、生えぎわは 坊主と 同じ線・横に 色の ちがう 面が 無い・生えぎわの 高さで 切れない・毛先は まん中だけで 左右 ちがう・ベリーショートは 頭に沿い もみあげは 目より上で終わる・ツーブロックは 横のはしが 左右で ちがい 刈った面は 耳の前へ 細くなる）。輪郭の全部', () => {
  assert.deepEqual(every('shape').flatMap(shortBad), []);
});

test('F2｜検査が効いている 前髪Z: 頭の上に のせた 左右対称の 山（王冠）・下のふちが 横で 反る かさ（おわん）・生えぎわの 高さで 切れる かさ（どんぐり）・色の ちがう 横の面・頭より大きい かさで 目まで下りる もみあげ・左右 同じ はしと 四角い 刈った面 は 出る。合う形は 通る', () => {
  // 反例は、ここで作った 変わらない形で組む（本物の髪の形を 小道具にしない）。上の髪は 髪の座標・刈った面は 頭の座標
  const paper = (d) => [{ k: 'p', d, f: '#333333' }];
  // ソフトモヒカン: 刈った面は 坊主と 同じ形（頭の座標）を ここに 書く。上の髪だけを 差しかえる
  const bald = 'M50 12 C74 12 86 28 86 55 L78 55 C75.6 53.6 73.6 50.6 72.2 46.8 C71.2 43.8 70 41.2 68.2 39 C66.4 36.6 64.2 35.2 61 34.4 C57.4 33.7 53.8 33.4 50 33.4 C46.2 33.4 42.6 33.7 39 34.4 C35.8 35.2 33.6 36.6 31.8 39 C30 41.2 28.8 43.8 27.8 46.8 C26.4 50.6 24.4 53.6 22 55 L14 55 C14 28 26 12 50 12 Z';
  const hawkOf = (hairD, cutF = '#555555') => {
    const art = faceArt({ ...BASE, front: 30, back: 0, shape: 0 });
    return {
      ...art,
      groups: art.groups
        .filter((g) => !g.key.startsWith('hair') || g.key === 'hairFront' || g.key === 'hairShaved')
        .map((g) => (g.key === 'hairFront' ? { ...g, shapes: paper(hairD) } : g.key === 'hairShaved' ? { ...g, shapes: [{ k: 'p', d: bald, f: cutF }] } : g)),
    };
  };
  // 王冠（直す前の形）: 額の幅の 山が、頭の中で 宙に 終わる。5 つの山が 左右対称。下の両はしが 下向きの角
  const crown = hawkLook(hawkOf('M36.2 37 C35.9 36.2 35.7 35.2 35.7 34 C35.6 31.8 36.4 30.2 37.8 29.2 L40 26.4 L42.4 29 L44.8 20.6 L47.6 24.6 L50.3 18 L53 24.2 L55.6 20.2 L58 28.6 L60.2 26.2 L62.6 29 C63.8 30.2 64.4 31.8 64.3 34 C64.3 35.2 64.1 36.2 63.8 37 C60.4 35.5 55.4 34.9 50 34.9 C44.6 34.9 39.6 35.5 36.2 37 Z'));
  assert.ok(crown.bare > HAWK_BARE_MAX && crown.skew < HAWK_SKEW_MIN && crown.peaks.some((x) => Math.abs(x - 50) > HAWK_CREST), `王冠を 見のがす ${JSON.stringify(crown)}`);
  // 生えぎわより 上で 終わる 上の髪: 下に 刈った面が 帯で のぞく
  const lifted = hawkLook(hawkOf('M50 32.6 C56 32.6 62 33.6 67.2 30.7 C64 26 60 22.4 56.9 20.3 L56.2 17.7 L53.6 19.9 L51.8 16.2 L48.4 19.7 L46.8 18.1 L43.2 20.4 C40 22.4 36 26 32.8 30.7 C38 33.6 44 32.6 50 32.6 Z'));
  assert.ok(lifted.peek > HAWK_PEEK_MAX, `生えぎわの下に のぞく 刈った面を 見のがす ${JSON.stringify(lifted)}`);
  // おわん（直す前の形）: 頭に沿う かさ だが、下のふちが 横で 上へ 反って 角で 終わる（つば）
  const bowlD = 'M50 34.7 C54 34.7 57 35 60 35.6 C62 35.8 65 33.4 67.2 32.7 L67.8 31.3 C66 28 62 24 56.9 20.3 L56.2 17.7 L53.6 19.9 L51.8 16.2 L48.4 19.7 L46.8 18.1 L43.2 20.4 C38 24 34 28 32.2 31.3 L32.8 32.7 C35 33.4 38 35.8 40 35.6 C43 35 46 34.7 50 34.7 Z';
  const bowl = hawkLook(hawkOf(bowlD));
  assert.ok(bowl.ends < 0 && hawkBad(bowl).some((m) => m.includes('こめかみの下まで')), `下のふちが 横で 反る かさ を 見のがす ${JSON.stringify(bowl)}`);
  // どんぐりの かさ（直す前の形）: 頭の てっぺんを おおうが、横の すそが 生えぎわの 高さで 歯に なって 切れ、その下は 色の ちがう 刈った面
  const capD = 'M50 34.7 C54 34.7 57 35 60 35.6 L63 36.25 L64.6 38.6 L66 36.6 L67.2 36.7 L68.9 39.3 L69.9 36.8 L70.77 36.4 L69.49 32.26 L67.31 28.45 L64.45 25.12 L61.07 22.35 L57.33 20.29 L56.2 17.7 L53.6 19.9 L51.8 16.2 L48.4 19.7 L46.8 18.1 L42.9 20.6 L39.24 22.76 L35.92 25.44 L33.03 28.75 L30.51 32.26 L29.23 36.4 L30.3 36.85 L31.5 39.6 L32.9 36.75 L34.6 36.6 L35.9 38.3 L37 36.2 L40 35.6 C43 35 46 34.7 50 34.7 Z';
  const cap = hawkLook(hawkOf(capD));
  assert.ok(cap.ends < HAWK_END_DOWN && cap.tone > HAWK_SIDE_TONE_MAX, `生えぎわの 高さで 切れる かさ を 見のがす ${JSON.stringify(cap)}`);
  // 合う形: 頭に沿って こめかみの下の 細い先まで 続く 1 枚の髪 ＋ まん中の 毛先 3 つ（高さ・間が ちがう）。耳の前の もみあげ（刈った面）は 髪と 同じ色
  const domeD = 'M50 34.7 C54 34.7 57 35 60.3 35.6 L64.2 37.2 L67.2 39.6 L70.2 43.2 L72.5 47.2 L72.5 43.6 L72.2 41.6 L70.77 36.4 L69.49 32.26 L67.31 28.45 L64.45 25.12 L61.07 22.35 L57.33 20.29 L56.2 17.7 L53.6 19.9 L51.8 16.2 L48.4 19.7 L46.8 18.1 L42.9 20.6 L39.24 22.76 L35.92 25.44 L33.03 28.75 L30.51 32.26 L29.23 36.4 L27.8 41.6 L27.5 43.6 L27.5 47.2 L29.8 43.2 L32.8 39.6 L35.8 37.2 L39.7 35.6 C43 35 46 34.7 50 34.7 Z';
  const dome = hawkLook(hawkOf(domeD, '#333333'));
  assert.deepEqual(hawkBad(dome), [], `合う 短い髪が 落ちる ${JSON.stringify(dome)}`);
  // 色の ちがう 横の面（坊主と 同じ明るさ・髪に 近い色の どちらも）・色の ちがう 帯を 重ねた 面
  for (const f of ['#999999', '#555555']) {
    const pale = hawkLook(hawkOf(domeD, f));
    assert.ok(pale.tone > HAWK_SIDE_TONE_MAX && hawkBad(pale).some((m) => m.includes('ちがう色')), `色の ちがう 横の面（${f}）を 見のがす ${JSON.stringify(pale)}`);
  }
  const banded = hawkOf(domeD, '#333333');
  const stacked = hawkLook({ ...banded, groups: banded.groups.map((g) => (g.key === 'hairShaved' ? { ...g, shapes: [...g.shapes, { k: 'p', d: 'M68 34 H80 V44 H68 Z', f: '#333333' }] } : g)) });
  assert.ok(stacked.cuts === 2 && hawkBad(stacked).length === 1, `重ねた 帯を 見のがす ${JSON.stringify(stacked)}`);
  const helmet = shortLook(dressFront(paper('M50 18 C66.5 18 77.2 28.6 77 42 C77 46.4 74.6 50.6 71.6 54.4 C70.6 50.6 70.8 46 71.6 41.4 C71.2 33 65 27 50 26.5 C35 27 28.8 33 28.4 41.4 C29.2 46 29.4 50.6 28.4 54.4 C25.4 50.6 23 46.4 23 42 C22.8 28.6 33.5 18 50 18 Z'), { fillToo: false }));
  assert.ok(helmet.over > SHORT_OVER_MAX && helmet.tip > SHORT_TIP_MAX, `頭より大きい かさ・目まで下りる もみあげを 見のがす ${JSON.stringify(helmet)}`);
  const crop = shortLook(dressFront(paper('M50 18.4 C64.8 18.4 75.3 28.4 75 41 C74.9 45 73.4 48.8 71.2 51.2 C70.6 48.6 70.4 45 70.4 41.4 C70 33 65 27 50 26.5 C35 27 30 33 29.6 41.4 C29.6 45 29.4 48.6 28.8 51.2 C26.6 48.8 25.1 45 25 41 C24.7 28.4 35.2 18.4 50 18.4 Z'), { fillToo: false }));
  assert.ok(crop.over <= SHORT_OVER_MAX && crop.tip <= SHORT_TIP_MAX, `合う 短い髪が 落ちる ${JSON.stringify(crop)}`);
  const dress = (hairD, cutD) => {
    const art = faceArt({ ...BASE, front: 25, back: 0, shape: 0 });
    return {
      ...art,
      groups: art.groups
        .filter((g) => !g.key.startsWith('hair') || g.key === 'hairFront' || g.key === 'hairShaved')
        .map((g) => (g.key === 'hairFront' ? { ...g, shapes: paper(hairD) } : g.key === 'hairShaved' ? { ...g, shapes: [{ k: 'p', d: cutD, f: '#999999' }] } : g)),
    };
  };
  const top = (right, left) => `M50 16.4 C68 16.4 75 24 75 ${right} L66 ${right - 2} L66 34 L34 34 L34 ${left - 2} L25 ${left} C25 24 32 16.4 50 16.4 Z`;
  const tag = 'M68.2 28 H86 V55 H70 V52 L68.2 40.2 Z M31.8 28 H14 V55 H30 V52 L31.8 40.2 Z';
  const wedge = 'M68.2 28 H86 V55 H77 C74 53.6 71.6 51.6 70.4 49.6 L68.2 40.2 Z M31.8 28 H14 V55 H23 C26 53.6 28.4 51.6 29.6 49.6 L31.8 40.2 Z';
  const stamp = twoLook(dress(top(45, 45), tag));
  assert.ok(stamp.uneven < TWO_UNEVEN_MIN && stamp.wedge > WEDGE_FOOT_MAX, `左右 同じ はし・四角い 刈った面を 見のがす ${JSON.stringify(stamp)}`);
  const swept = twoLook(dress(top(44, 41), wedge));
  assert.ok(swept.uneven >= TWO_UNEVEN_MIN && swept.wedge <= WEDGE_FOOT_MAX && swept.tall >= TWO_CUT_TALL_MIN, `合う ツーブロックが 落ちる ${JSON.stringify(swept)}`);
  // 目の高さまで 下りる 上の髪: 刈った面が 小さな三角しか 見えない（直す前の形）
  const low = twoLook(dress(top(50, 47), wedge));
  assert.ok(low.tall < TWO_CUT_TALL_MIN, `刈った面が 小さくしか 見えない形を 見のがす ${JSON.stringify(low)}`);
});
