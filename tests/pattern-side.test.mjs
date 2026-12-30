// 役割: 型紙の約束「前髪 × 横をおろしたうしろ髪（つなぎの紙）」の点検（src/core/pattern/side*.ts・src/core/hairFlow/join.ts）。
//   1段目（単体）: うしろ髪1つずつ × 標準の前髪2種・前髪1つずつ × 標準のうしろ髪2種を、いちばん細い・いちばん広い輪郭で。数は、パーツの数に比例する
//   2段目（約束そのもの）: 横の面のデータの型と、終わり方の標準の形どうし。絵を塗らない計算だけ
//   それぞれの検査に、わざと壊した形で落ちる反例を付ける。測り方は sideMeasure.mjs
// 使い方: node --test tests/pattern-side.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bulge, open, peek, pinch, sideAt, slit, turn, waist, worstTurn } from './sideMeasure.mjs';

const { SHAPE_NAMES } = await import('../src/core/base.ts');
const { BASE } = await import('../src/core/code.ts');
const { faceArt } = await import('../src/core/draw.ts');
const { flip } = await import('../src/core/geom.ts');
const { back: backShapes, BACK_NAMES, coversEars } = await import('../src/core/hairBack.ts');
const { faceX, JOIN_PAD } = await import('../src/core/hairFlow/faceEdge.ts');
const { join, plankFloor } = await import('../src/core/hairFlow/join.ts');
const { FRONT_NAMES } = await import('../src/core/hairFront.ts');
const { wornFace } = await import('../src/core/pairs.ts');
const { SHOULDER } = await import('../src/core/pattern/side.ts');
const { BACK_SIDES, FRONT_ENDS } = await import('../src/core/pattern/sideData.ts');

const INK = '#333333';
const every = (names) => names.map((_, v) => v);
const steps = (a, b, by) => Array.from({ length: Math.round((b - a) / by) + 1 }, (_, i) => a + i * by);
const ENDS = ['curl', 'lock', 'comb', 'arc'];
const LOOSE = every(BACK_NAMES).filter((k) => BACK_SIDES[k].panel);
/** 標準の相手: 横の毛束で終わる前髪・とかし上げる前髪 / 毛先の丸いボブ・まっすぐ切ったボブ */
const [LOCKED, SLICK] = [FRONT_NAMES.indexOf('ぱっつん'), FRONT_NAMES.indexOf('オールバック')];
const [BOB, BLUNT] = [BACK_NAMES.indexOf('ボブ'), BACK_NAMES.indexOf('切りっぱなしボブ')];
/** いちばん細い・いちばん広い輪郭（ほおの高さでの、顔のはばの平均） */
const cheek = (shape) => steps(50, 66, 1).reduce((n, y) => n + faceX(shape, y), 0);
const byWidth = every(SHAPE_NAMES).sort((a, b) => cheek(a) - cheek(b));
const [NARROW, WIDE] = [byWidth[0], byWidth[byWidth.length - 1]];

/** しきい値 */
const MAX = { gap: 0.25, wave: 1.3, peek: 0.12, slit: 2, pinch: 0.45, turn: 20, waist: 0.13, open: 0.13, bulge: 0.3 };

// ---- 絵のつなぎの紙 ----
const free = (art) => art.groups.find((g) => g.key === 'hairFrontFree');
const withFree = (art, change) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: change(g.shapes) } : g)) });
/** つなぎの紙の番号（影なし・ふちどり 1.2 の、いちばん手前） */
const joinAt = (shapes) => shapes.map((s) => s.lift === 0 && s.w === 1.2).lastIndexOf(true);
/** つなぎの紙（と、その下のほおをおおう紙）を、sheets に差しかえる */
const rejoin = (art, sheets) => withFree(art, (shapes) => {
  const at = joinAt(shapes);
  const from = shapes[at - 1]?.w === 0 ? at - 1 : at;
  return [...shapes.slice(0, from), ...sheets.map(({ d, w, lift }) => ({ k: 'p', d, f: INK, s: INK, w, lift })), ...shapes.slice(at + 1)];
});
const uncovered = (art) => withFree(art, (shapes) => shapes.filter((s) => s.w !== 0));
/**
 * ほおへ下りる自分の束を持つ前髪（もみあげ・つなぎのほかの紙が、ほおの高さまで届く。形から測る）は、前髪の土台と束を外して、もみあげとつなぎだけで見る（束の形はその前髪の形。ここで見るのは、束の下のつなぎ）
 */
const [CHEEK_X, CHEEK_Y] = [14, 54];
const onCheek = (d) => (d.match(/-?[\d.]+ -?[\d.]+/g) ?? []).some((p) => { const [x, y] = p.split(' ').map(Number); return Math.abs(x - 50) > CHEEK_X && y > CHEEK_Y; });
const seamOf = (art) => {
  const { shapes } = free(art);
  const own = shapes.filter((s, i) => i > joinAt(shapes) || s.lift !== 0);
  if (!own.some((s) => onCheek(s.d))) return art;
  const bare = withFree(art, (all) => all.filter((s) => !own.includes(s)));
  return { ...bare, groups: bare.groups.filter((g) => !['hairFill', 'hairFront', 'hairFrontFlow'].includes(g.key)) };
};

// ---- 1段目 ----
/** 毛先がほおの高さで、ほおに沿って内へ入る短い髪（ほおの広い輪郭では、毛先の形が肌の輪郭になる） */
const TIP_Y = 66;
const short = (panel) => panel.low <= TIP_Y;
/** つなぎと髪の境目の合否（絵から）。combed = 生えぎわを見せる前髪 */
const badSeam = (art, { combed, panel, shape }) => {
  const out = [];
  const look = (name, value, max) => { if (value > max) out.push(`${name} ${value.toFixed(2)}`); };
  look('背景がのぞく', peek(art), MAX.peek);
  const seam = seamOf(art);
  look('肌のくさび', slit(seam), MAX.slit);
  look('角', turn(seam), MAX.turn);
  look('くびれ', pinch(seam, combed ? 32 : 43), MAX.pinch);
  if (!short(panel)) {
    look('外へ開く', open(seam), MAX.open);
    if (combed) look('目の横のくびれ', waist(seam), MAX.waist);
  } else if (combed && shape === NARROW) look('こめかみの下のふくらみ', bulge(seam), MAX.bulge);
  return out;
};
/** 外のふちの合否: つなぎの紙が、横の紙のふちから外へ出ない・内へはなれない */
const badEdge = (sheets, over) => {
  const paper = [sheets[sheets.length - 1]];
  const side = steps(44, 56, 0.5).map((y) => sideAt(over, y, 1));
  // 細かい波のふち（内と外へ折り返す）は、谷に合わせてあればよい
  const waves = side.filter((x, i) => i > 1 && (x - side[i - 1]) * (side[i - 1] - side[i - 2]) < 0).length > 2;
  const gaps = steps(44, 72, 0.5).map((y) => [y, sideAt(paper, y, 1) - sideAt(over, y, 1)]).filter(([, gap]) => Number.isFinite(gap));
  const out = [];
  if (gaps.some(([, gap]) => gap > MAX.gap)) out.push('横の紙のふちから外へ出る');
  if (gaps.some(([y, gap]) => y <= 50 && gap < -(waves ? MAX.wave : MAX.gap))) out.push('横の紙のふちから内へはなれる');
  return out;
};
/** 横の紙（手前の結んだ束をのぞく ＝ 外のふちが、頭の丸みの終わりの点から始まる紙）。水平に切る髪は、輪郭ごとの切り口で */
const overOf = (back, shape) => backShapes(back, INK, INK, null, -1, plankFloor(back, shape)).over.filter((s) => Math.abs(sideAt([s], SHOULDER[1] + 1, 1) - SHOULDER[0]) < 1);

test('1段目 うしろ髪: 横の面を持つ髪型だけが耳をかくし、つなぎの外のふちは、どの輪郭でも横の紙のふちとそろう', () => {
  assert.equal(BACK_SIDES.length, BACK_NAMES.length);
  const bad = [];
  for (const back of every(BACK_NAMES)) {
    const { panel } = BACK_SIDES[back];
    assert.equal(coversEars(back), !!panel, BACK_NAMES[back]);
    if (!panel) continue;
    if (!overOf(back, WIDE).length) bad.push(`${BACK_NAMES[back]}: 横の紙が無い`);
    for (const shape of [NARROW, WIDE]) for (const end of ENDS.slice(1)) bad.push(...badEdge(join(end, panel, 0, shape), overOf(back, shape)).map((why) => `${BACK_NAMES[back]} × ${end}: ${why}`));
  }
  assert.deepEqual(bad, []);
  assert.ok(LOOSE.length >= 16);
});
test('検査が効いている うしろ髪: 外のふちを外へ・内へずらしたつなぎは、どの髪型でも落ちる', () => {
  for (const back of LOOSE) {
    const { panel } = BACK_SIDES[back];
    const moved = (dx) => ({ ...panel, edge: panel.edge.map((v, i) => (i % 2 ? v : v + dx)) });
    assert.match(badEdge(join('lock', moved(2), 0, WIDE), overOf(back, WIDE)).join(), /外へ出る/, BACK_NAMES[back]);
    assert.match(badEdge(join('lock', moved(-6), 0, WIDE), overOf(back, WIDE)).join(), /内へはなれる/, BACK_NAMES[back]);
  }
});
test('1段目 うしろ髪: 標準の前髪2種 × いちばん細い・広い輪郭で、背景がのぞかない・角やくびれを作らない', () => {
  const bad = [];
  for (const back of LOOSE) for (const front of [LOCKED, SLICK]) for (const shape of [NARROW, WIDE]) {
    const why = badSeam(faceArt({ ...BASE, front, back, shape }), { combed: front === SLICK, panel: BACK_SIDES[back].panel, shape });
    bad.push(...why.map((w) => `${BACK_NAMES[back]} × ${FRONT_NAMES[front]} × ${SHAPE_NAMES[shape]}: ${w}`));
  }
  assert.deepEqual(bad, []);
});
test('1段目 前髪: 全部に終わり方の札があり、標準のうしろ髪2種 × いちばん細い・広い輪郭で、背景がのぞかない・角やくびれを作らない', () => {
  assert.equal(FRONT_ENDS.length, FRONT_NAMES.length);
  const bad = [];
  let seen = 0;
  for (const front of every(FRONT_NAMES)) {
    const { end } = FRONT_ENDS[front];
    assert.ok(ENDS.includes(end), FRONT_NAMES[front]);
    for (const back of [BOB, BLUNT]) for (const shape of [NARROW, WIDE]) {
      const face = { ...BASE, front, back, shape };
      // 着け替わって、おろした髪と組まない前髪（坊主など）・つなぎの紙が無い前髪（巻き毛）は、のぞく背景だけ
      const why = end === 'curl' || wornFace(face).back !== back ? (peek(faceArt(face)) > MAX.peek ? ['背景がのぞく'] : []) : badSeam(faceArt(face), { combed: end === 'comb', panel: BACK_SIDES[back].panel, shape });
      if (end !== 'curl') seen++;
      bad.push(...why.map((w) => `${FRONT_NAMES[front]} × ${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]}: ${w}`));
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(seen >= 120, `見た組 ${seen}`);
});

const seamWhy = (art, more = {}) => badSeam(art, { combed: false, panel: BACK_SIDES[BOB].panel, shape: WIDE, ...more }).join();
const both = (d) => `${d} ${flip(d)}`;
test('検査が効いている 境目: 顔のふちを追わない内のふち・ほおをおおう紙の無いつなぎ・合わない終わり方・とげ・頭の外の生えぎわは落ちる', () => {
  const plain = (shape, front = LOCKED, back = BOB) => faceArt({ ...BASE, front, back, shape });
  // 直す前のつなぎ: どの輪郭でも同じたての線で下りる
  const straight = { d: both('M79.2 36 L79.2 43 C80.38 53.92 80.42 64.49 78.39 72.63 C76.6 71.63 72.9 66 71.9 56 C71.9 53 71.9 50 71.55 46.6 C73 42 76 38 79.2 36 Z'), w: 1.2, lift: 0 };
  assert.match(seamWhy(rejoin(plain(WIDE), [straight])), /角/);
  // ほおをおおう紙を外す: 広い輪郭では外へ開き、短い髪 × 細い輪郭ではこめかみの下がふくらむ
  assert.match(seamWhy(uncovered(plain(WIDE))), /外へ開く/);
  const tiny = LOOSE.find((k) => short(BACK_SIDES[k].panel));
  assert.match(seamWhy(uncovered(plain(NARROW, SLICK, tiny)), { combed: true, panel: BACK_SIDES[tiny].panel, shape: NARROW }), /ふくらみ/);
  // とかし上げる前髪に、ふつうの毛束の終わり方の札を付ける
  const wrong = FRONT_NAMES.indexOf('おでこ出し');
  assert.match(seamWhy(rejoin(plain(0, wrong), join('lock', BACK_SIDES[BOB].panel, 0, 0)), { combed: true, shape: 0 }), /目の横のくびれ/);
  const front = (art, d) => ({ ...art, groups: art.groups.filter((g) => !['hairFill', 'hairFrontFlow', 'hairFrontFree'].includes(g.key)).map((g) => (g.key === 'hairFront' ? { ...g, shapes: [{ k: 'p', d, f: INK }] } : g)) });
  const lump = 'M50 16.5 C67 16.5 79.5 28 79.2 43 L80 66 L73 66 L68 52 L71 44 L70 40 L30 40 L29 44 L32 52 L27 66 L20 66 L20.8 43 C20.5 28 33 16.5 50 16.5 Z';
  assert.ok(pinch(front(plain(0), lump)) > MAX.pinch * 1.5);
  const thorn = 'M75.6 26 C78 31 79 37 78.9 43 C78.6 49.4 74 55.6 68.2 60 C70 56.4 71.2 52 71.4 47 C71.6 41 73.6 33 75.6 26 Z';
  assert.ok(slit(front(plain(0), thorn)) > MAX.slit * 1.5);
  const band = (x, y) => both(`M50 14 C70 14 81 27 80 50 L71 50 L71 41 C${x} 33 ${100 - (100 - x) * 1.12} ${y} 50 ${y} L50 14 Z`);
  const bald = faceArt({ ...BASE, front: LOCKED, back: 0, shape: 0 });
  assert.ok(peek(front(bald, band(76, 21))) > MAX.peek * 4);
  assert.equal(peek(front(bald, band(66, 30))), 0);
});

// ---- 2段目 ----
/** 横の面のデータ1つの合否（輪郭の全部で） */
const HAND = 1;
const bottomOf = (shapes) => Math.max(...shapes.flatMap((s) => (s.d.match(/-?[\d.]+ -?[\d.]+/g) ?? []).map((p) => Number(p.split(' ')[1]))));
/** all = うしろ髪の手前の紙の全部 / side = そのうち、横の紙（overOf） */
const badPanel = (panel, all, side) => {
  const out = [];
  const { edge, along, low, plank } = panel;
  if (!(along > 0 && along <= 1)) out.push('along が 0〜1 でない');
  if (low > bottomOf(all) + HAND) out.push('下のはしの値が、面より下');
  if (edge[1] < SHOULDER[1] || edge[3] < edge[1] || edge[5] < edge[3]) out.push('外のふちが上へもどる');
  for (const shape of every(SHAPE_NAMES)) {
    const paper = [join('lock', panel, 0, shape).pop()];
    const [outer, inner] = [1, -1].map((way) => (y) => sideAt(paper, y, way));
    const ys = steps(44, 90, 0.1).filter((y) => Number.isFinite(outer(y)));
    const end = ys[ys.length - 1];
    if (ys.some((y) => y < 60 && outer(y) < faceX(shape, y) + HAND)) out.push(`${SHAPE_NAMES[shape]}: 外のふちが頭の中`);
    // 下のはし: 外のふちが内へ寄って終わり、うしろ髪の面より下へ出ない（水平に切る板は、切り口が残る・ほおの広い輪郭では切り口が下がる）
    if (!plank && outer(end) - inner(end) > 2.5) out.push(`${SHAPE_NAMES[shape]}: 下のはしが閉じない`);
    if (end > bottomOf(side) + HAND + (plank ? plank.drop : 0)) out.push(`${SHAPE_NAMES[shape]}: 横の面より下へ出る`);
  }
  return [...new Set(out)];
};
/** 肌の右のふち（髪の座標。顔のふちと、つなぎの紙の内のふちの、内がわの方）の折れ */
const [FROM, TO, BY] = [46, 72, 0.1];
const kink = (end, panel, shape) => {
  const sheets = join(end, panel, 0, shape);
  const ys = steps(FROM, TO, BY);
  const bare = ys.map((y) => faceX(shape, y) / BY);
  const skin = ys.map((y, i) => Math.min(bare[i], ...sheets.map((s) => (sideAt([s], y, -1) - (s.w ? JOIN_PAD : 0)) / BY)));
  return worstTurn(skin, bare, Math.round(0.7 / BY), Math.round((51 - FROM) / BY), Math.round((68 - FROM) / BY));
};
test('2段目: どの横の面のデータも型どおり（外のふちは頭の外・下のはしは内へ閉じる）で、どの終わり方・どの輪郭とも、角を作らない', () => {
  const bad = [];
  for (const back of LOOSE) {
    const { panel } = BACK_SIDES[back];
    bad.push(...badPanel(panel, backShapes(back, INK, INK).over, overOf(back, 0)).map((why) => `${BACK_NAMES[back]}: ${why}`));
    // 水平に切る板は、切り口の角がその髪型の形（1段目が、標準の輪郭で見る）
    if (!panel.plank) for (const end of ENDS.slice(1)) for (const shape of every(SHAPE_NAMES)) {
      const n = kink(end, panel, shape);
      if (n > MAX.turn) bad.push(`${BACK_NAMES[back]} × ${end} × ${SHAPE_NAMES[shape]}: 角 ${n.toFixed(1)}`);
    }
  }
  assert.deepEqual(bad, []);
});
test('検査が効いている 2段目: 頭の中を通るふち・閉じない下のはし・面より下の値・上へもどるふちは落ちる', () => {
  const { panel } = BACK_SIDES[BOB];
  const why = (more) => badPanel({ ...panel, ...more }, overOf(BOB, 0), overOf(BOB, 0)).join();
  assert.equal(why({}), '');
  assert.match(why({ edge: [76, 48, 73, 56, 71, 70] }), /頭の中/);
  assert.match(why({ close: 'L77 77 L64 77 L71.9 56' }), /閉じない/);
  assert.match(why({ low: 100 }), /面より下/);
  assert.match(why({ edge: [79.4, 58, 80.8, 78, 77, 92], along: 1 }), /横の面より下へ出る/);
  assert.match(why({ edge: [79.4, 55, 80.8, 50, 77, 77] }), /上へもどる/);
  assert.match(why({ along: 1.2 }), /along/);
});
