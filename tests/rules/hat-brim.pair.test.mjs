// 役割: つばのある帽子の下の前髪と耳・小さな背景の穴
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-brim.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check as auditFace } from '../../src/audit/audit.ts';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt, tuckOf } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { hasCrown } from '../../src/core/hairBack.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { HAT_SITS } from '../../src/core/pattern/wornData.ts';
import { every } from './lib/hairBase.mjs';
import { SIDE_RES } from './lib/hairHatSide.mjs';
import { tagged } from './lib/hairTags.mjs';
import { hidesOf, squeezed, untucked } from './lib/hairUntuck.mjs';

const [BRIM_HATS, CUFF_HATS] = [tagged('hat', 'brim'), tagged('hat', 'cuff')];

// ---- 帽×髪: つばのある帽子の下の 前髪 ----
/** 切りそろえた毛先の紙か: いちばん下から 0.9 の間の幅が 2 以上（とがった毛束は 1.7 まで）。もみあげ（こめかみより 外）は 数えない */
const isBlunt = (s) => s.k === 'p' && pathPoints(s.d, 12).some((loop) => {
  const low = Math.max(...loop.map(([, y]) => y));
  const xs = loop.filter(([, y]) => y > low - 0.9).map(([x]) => x);
  return Math.max(...xs) - Math.min(...xs) >= 2;
});
/** 切りそろえた前髪とする、切りそろえた毛先の紙の数（1〜2 枚は、流した髪の 1 房・内へ巻いた先） */
const BLUNT_SHEETS = 3;
const isCutFront = (art) => (art.groups.find((g) => g.key === 'hairFrontFree')?.shapes ?? []).filter(isBlunt).length >= BLUNT_SHEETS;
/** 見る幅（まん中から。もみあげの 内がわまで）・まん中とする幅・見えている とする高さ（枠の座標） */
const BRIM_HALF = 19.5;
const BRIM_MID = 8;
const BRIM_NEAR = 14;
const BRIM_SEEN = 0.125;
/** 見せる帯の まん中の高さ・見せる毛束の長さ（まん中から BRIM_NEAR の間に、左右とも 1 本は ある）・流れる前髪の いちばん高い所・流れの かたむき（下がる高さ ÷ 幅） */
const BRIM_BAND = 3;
const BRIM_TUFT = 3;
const BRIM_FLOW = 3;
const BRIM_SLOPE = 0.15;
/**
 * つばのある帽子の下に見える前髪が、どの形か: 'しまう' | '見せる' | '流す' | '窓: …'（きず）。hats.ts の つばの下のふちから、続いて見える前髪の高さを 縦の線ごとに測る。
 *   切りそろえた前髪は、もみあげの上に のぞく はしの角も 見る（色のちがう 四角い切れはしが 横の髪に 残る）
 */
const underBrim = (art) => {
  const cut = isCutFront(art);
  // 毛先の紙を 1 枚ずつの層に分けて、切りそろえた紙だけを 数えられるようにする
  const p = paint({ ...art, groups: art.groups.flatMap((g) => (g.key === 'hairFrontFree' ? g.shapes.map((s) => ({ ...g, key: cut && isBlunt(s) ? 'hairFrontCut' : 'hairFrontFree', shapes: [s] })) : [g])) }, SIDE_RES);
  const at = p.keys.indexOf('hat');
  const bangs = p.keys.map((k) => /^hairF/.test(k));
  const sheet = p.keys.map((k) => k === 'hairFrontCut');
  /** まん中から u の 縦の線: [つばの すぐ下から続く前髪の高さ, その下のはし, 切りそろえた紙の画素の数] */
  const column = (side, i) => {
    const x = 50 * SIDE_RES + (side > 0 ? i : -1 - i);
    let y = p.size - 1;
    while (y > 0 && p.top[y * p.size + x] !== at) y--;
    let [h, n] = [0, 0];
    while (bangs[p.top[(y + 1 + h) * p.size + x]]) if (sheet[p.top[(y + 1 + h++) * p.size + x]]) n++;
    return [h / SIDE_RES, (y + 1 + h) / SIDE_RES, n];
  };
  const halves = [1, -1].map((side) => Array.from({ length: 26 * SIDE_RES }, (_, i) => column(side, i)));
  const seen = halves.map((cols) => cols.slice(0, BRIM_HALF * SIDE_RES));
  const mid = seen.flatMap((cols) => cols.slice(0, BRIM_MID * SIDE_RES));
  const hidden = mid.filter(([h]) => h < BRIM_SEEN).length / mid.length;
  if (cut) {
    const area = halves.flat().reduce((sum, [, , n]) => sum + n, 0) / SIDE_RES ** 2;
    if (area < 0.2) return 'しまう';
    const tall = mid.reduce((sum, [h]) => sum + h, 0) / mid.length;
    // 弧の前髪（マッシュ）は、まん中も かくれず、左右とも こめかみへ なだらかに下がれば、細くても 四角い はしは 残らない
    const arc = seen.every((cols) => (cols[cols.length - 1][1] - cols[0][1]) / BRIM_HALF >= BRIM_SLOPE);
    return hidden < 0.05 && (tall >= BRIM_BAND || arc) ? '見せる' : `窓: 切りそろえた毛先が 面積 ${area.toFixed(1)}・まん中の高さ ${tall.toFixed(1)}`;
  }
  if (seen.every((cols) => Math.max(...cols.slice(0, BRIM_NEAR * SIDE_RES).map(([h]) => h)) >= BRIM_TUFT)) return '見せる';
  const kinds = seen.map((cols) => {
    const from = cols.findIndex(([h]) => h >= BRIM_SEEN);
    if (from < 0) return 'しまう';
    const tall = Math.max(...cols.map(([h]) => h));
    const slope = (cols[cols.length - 1][1] - cols[from][1]) / ((cols.length - from) / SIDE_RES);
    // もみあげの 内がわの角の丸み（見え始めが もみあげの きわ）は、毛先ではない
    if (from >= (BRIM_HALF - 0.5) * SIDE_RES || (from >= (BRIM_HALF - 1.5) * SIDE_RES && slope >= BRIM_SLOPE)) return 'しまう';
    if (slope >= BRIM_SLOPE && tall >= BRIM_FLOW) return '流す';
    return `窓: 見え始め ${(from / SIDE_RES).toFixed(1)}・高さ ${tall.toFixed(1)}・かたむき ${slope.toFixed(2)}`;
  });
  // 片側だけの前髪（アシメ）: 反対側で流れている毛が、まん中から続いてつばの下へ入る細い先は、窓ではない（窓は、まん中がかくれて左右だけに残る物）
  const across = kinds.some((k) => k === '流す' || k === '見せる');
  if (across && kinds.every((k, i) => !k.startsWith('窓') || seen[i][0][0] >= BRIM_SEEN)) return '流す';
  return kinds.find((k) => k.startsWith('窓')) ?? kinds.find((k) => k !== 'しまう') ?? 'しまう';
};
/** 見る前髪: 髪の層のある前髪の全部（坊主・ソフトモヒカンは 帽子の下に 前髪が無い）。くるくるは、巻き毛の玉が つばの角から出る（玉は 丸く終わるので、窓の角にならない） */
const BRIM_FRONTS = every('front').filter((k) => ![0, 1, 18, 30].includes(k));
test('F190｜札の表: 深くかぶる帽子は、つばがある・折り返しがある・つばが無い の どれか 1 つ（書き忘れた帽子が、つばの検査から 黙って外れない）', () => {
  const deep = every('hat').filter((kind) => HAT_SITS[kind] === 'deep');
  assert.deepEqual([...BRIM_HATS, ...CUFF_HATS, ...tagged('hat', 'brimless')].sort((a, b) => a - b), deep);
});
test('F190｜帽×髪①つばのある帽子の下で、前髪は「まん中だけ かくれて、左右だけ 四角く残る」形にならない（しまう・見せる・流す の どれか。つばのある帽子の全部 × 前髪の全部・ニット帽 2 種 × 切りそろえた前髪）', () => {
  const bad = [];
  const kinds = new Set();
  for (const kind of [...BRIM_HATS, ...CUFF_HATS]) for (const front of BRIM_FRONTS) {
    const art = faceArt({ ...BASE, hat: kind, front, back: 0 });
    if (CUFF_HATS.includes(kind) && !isCutFront(art)) continue;
    const seen = underBrim(art);
    kinds.add(seen);
    if (seen.startsWith('窓')) bad.push(`${HAT_NAMES[kind]}（hat ${kind}）× ${FRONT_NAMES[front]}（front ${front}）: ${seen}`);
  }
  assert.deepEqual(bad, []);
  assert.ok(['しまう', '見せる'].every((k) => kinds.has(k)), [...kinds].join('・'));
});

test('F190｜検査が効いている 帽×髪①: 決まりが しまうと決めた組を、しまわずに描くと「窓」が残る帽子ばかり。しまわない絵の中に「流す」も ある（測り方の 3 つの答えが どれも 使えている）', () => {
  const seen = [...BRIM_HATS, ...CUFF_HATS].map((hat) => hidesOf(hat).filter((front) => BRIM_FRONTS.includes(front)).map((front) => [front, untucked({ hat, front })]).filter(([, art]) => BRIM_HATS.includes(hat) || isCutFront(art)).map(([front, art]) => [front, underBrim(art)]));
  assert.deepEqual(seen.map((row) => row.some(([, say]) => say.startsWith('窓'))), seen.map(() => true));
  assert.ok(seen.flat().some(([, say]) => say === '流す'));
});

test('F190｜検査が効いている 帽×髪①: つばの左右にだけ 四角いはしが残る前髪・つばの角の 小さな切れはしは 出る。長い帯・こめかみへ下がる前髪・全部しまった前髪は 出ない', () => {
  // 小道具: キャップ × みじかい（前髪は 全部 帽子の中）の絵の、毛先の紙だけを ここで作った 変わらない形に置きかえる（髪の座標）
  const base = faceArt({ ...BASE, hat: 1, front: 2, back: 0 });
  assert.ok(base.groups.some((g) => g.key === 'hairFrontFree'));
  const wear = (paths) => ({ ...base, groups: base.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: paths.map((d) => ({ k: 'p', d, f: '#674835' })) } : g)) });
  /** まっすぐ切りそろえた 5 枚の帯（下のはしの高さ low） */
  const bands = (low) => [28, 37, 46, 55, 64].map((x) => `M${x} 20 L${x + 8.6} 20 L${x + 8.6} ${low} L${x} ${low} Z`);
  assert.equal(underBrim(wear([])), 'しまう');
  assert.equal(underBrim(wear(bands(36))), 'しまう');
  assert.match(underBrim(wear(bands(45))), /^窓: 切りそろえた毛先/);
  assert.equal(underBrim(wear(bands(50.5))), '見せる');
  // もみあげの上に 角だけが のぞく（直す前の バケットハット × ぱっつん）
  assert.match(underBrim(wear([...bands(36), 'M70 20 L76 20 L76 46 L70 46 Z', 'M24 20 L30 20 L30 46 L24 46 Z'])), /^窓: 切りそろえた毛先/);
  // こめかみへ なだらかに下がる 分けた前髪（左右 1 枚ずつ）は よい・つばの角の下に 短く のぞく毛先は 出る
  const curtain = 'M50 24 L74 24 L76 52 C72 49 66 46 50 38 Z';
  assert.equal(underBrim(wear([curtain, 'M50 24 L26 24 L24 52 C28 49 34 46 50 38 Z'])), '流す');
  assert.match(underBrim(wear(['M64 24 L68 24 L66 46.4 Z', 'M36 24 L32 24 L34 46.4 Z'])), /^窓: 見え始め/);
});

/** 耳が いちばん かくれやすい顔: 広い輪郭 × 小さい耳 × 大きい耳かざり（輪郭 × 耳 × 耳かざりの全部を測って、先に 半分を切った顔） */
const EAR_TIGHT = [[3, 5], [4, 1], [4, 2], [4, 5], [5, 5], [9, 1], [9, 2], [9, 5]].map(([shape, earring]) => ({ shape, ear: 1, earring }));
const halfEars = (art) => auditFace(art).filter((v) => v.rule === 'V2').map((v) => v.detail);
test('F194｜帽×髪③つばの下で 下へ ずらして見せる前髪は、横の毛先が 耳を 半端に かくさない（つば・折り返しのある帽子の、下へ ずらす組の全部 × 耳が いちばん かくれやすい顔）', () => {
  const bad = [];
  let seen = 0;
  for (const hat of [...BRIM_HATS, ...CUFF_HATS]) for (const front of every('front')) {
    if (!((tuckOf(hat, front)?.lift ?? 0) < 0)) continue;
    for (const face of EAR_TIGHT) {
      seen++;
      for (const detail of halfEars(faceArt({ ...BASE, hat, front, ...face }))) bad.push(`${HAT_NAMES[hat]}（hat ${hat}）× ${FRONT_NAMES[front]}（front ${front}） × ${JSON.stringify(face)}: ${detail}`);
    }
  }
  // 下へ ずらす組は いま 3 つ（× 耳の きつい顔 8 ＝ 24）。学生帽 × アシメを「しまう」に 替えて 減った
  assert.ok(seen >= 24, `見た顔 ${seen}`);
  assert.deepEqual(bad, []);
});

test('F194｜検査が効いている 帽×髪③: 耳の まん中まで下りる髪は、耳を 半端に かくす。耳の上で終わる髪・耳を 全部かくす髪は 出ない', () => {
  const base = faceArt({ ...BASE, hat: 1, front: 2, back: 0 });
  // 小道具: 枠の幅いっぱいの 1 枚の髪（下のはしの高さ low。髪の座標）
  const wear = (low) => ({ ...base, groups: base.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: [{ k: 'p', d: `M0 30 L100 30 L100 ${low} L0 ${low} Z`, f: '#674835' }] } : g)) });
  assert.deepEqual(halfEars(wear(46)), []);
  assert.equal(halfEars(wear(59)).length, 2);
  assert.deepEqual(halfEars(wear(75)), []);
});

/** 頭の横に うしろ髪の無い顔（かぶり物と 前髪の間が、そのまま 背景に ぬける）: なし・えりあし・サイドだけ・えりあし長め */
const BARE_SIDE_BACKS = every('back').filter((k) => !hasCrown(k));
/** 髪・かぶり物に 囲まれた 背景の穴（点検の V3） */
const gapsIn = (art) => auditFace(art).filter((v) => v.rule === 'V3').map((v) => v.detail);
test('F196｜帽×髪④かぶり物と 前髪の間に、背景の 小さな穴が あかない（頭を はさむ・巻く かぶり物 × 前髪の全部 × 頭の横に うしろ髪の無い顔）', () => {
  const bad = [];
  let seen = 0;
  // 頭を はさむ・巻く物（カチューシャ・ヘッドホン・はちまき・ヘアバンド）は、髪の上に のるので、髪との間が ぬけやすい
  for (const hat of tagged('hat', 'wrap')) for (const front of every('front')) for (const back of BARE_SIDE_BACKS) {
    seen++;
    for (const detail of gapsIn(faceArt({ ...BASE, hat, front, back }))) bad.push(`${HAT_NAMES[hat]}（hat ${hat}）× ${FRONT_NAMES[front]}（front ${front}）× うしろ髪 ${back}: ${detail}`);
  }
  assert.deepEqual(bad, []);
  assert.ok(seen >= 4 * 36 * 4, `見た顔 ${seen}`);
});

test('F196｜検査が効いている 帽×髪④: ヘッドホンの間の くるくるを 内へ 寄せると 穴が 出る', () => {
  for (const back of BARE_SIDE_BACKS) assert.ok(gapsIn(squeezed(faceArt({ ...BASE, hat: 11, front: 18, back }), 0.9)).length > 0, `うしろ髪 ${back}`);
});
