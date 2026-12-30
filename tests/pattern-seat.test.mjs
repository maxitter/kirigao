// 役割: 型紙の約束「留めるかざり・帯・王冠 × 髪」の点検（src/core/pattern/seat*.ts）。
//   1段目（単体）: かざり1つずつ・帯や王冠1つずつ・前髪1つずつで合否が出る。相手は、ふつうの髪（みじかい）と、代表の丸いピン（半径 PROBE）だけ。数は、パーツの数に比例する
//   2段目（約束そのもの）: かざり・帯・王冠 × 前髪の全部で、置いたあとの寸法だけを見る
//   それぞれの検査に、わざと壊した形で落ちる反例を付ける
// 使い方: node --test tests/pattern-seat.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { faceArt } = await import('../src/core/draw.ts');
const { BASE, countOf } = await import('../src/core/code.ts');
const { matOf } = await import('../src/core/bounds.ts');
const { BACK_NAMES } = await import('../src/core/hairBack.ts');
const { pathPoints } = await import('../src/core/geom.ts');
const { BALLS } = await import('../src/core/hairBack/buns.ts');
const { FRONT_NAMES, hasTop, STAND_ROWS } = await import('../src/core/hairFront.ts');
const { BAND_ENDS, hat: hatShapes, HAT_NAMES } = await import('../src/core/hats.ts');
const { CORNER, cornerIn, DOME, faceOf, footSeen, hatPaper, HEAD, isLine, papersOf, pinIn, seatOf } = await import('../src/core/pattern/seat.ts');
const { gridOf, PIN_ROOM, PIN_SLACK, pinFace, pinFits, pinOf, pinRoom, pinShift } = await import('../src/core/pattern/seatFace.ts');
const { edgeSpan } = await import('../src/core/pattern/seatLine.ts');
const { rangeOf } = await import('../src/core/pattern/topSeat.ts');
const { BARE_M, bareT, HAIR_M, HAIR_T } = await import('../src/core/pattern/seatSpace.ts');
const { HAT_ON_TOP, HAT_SITS, WORN_BACKS } = await import('../src/core/pattern/wornData.ts');

const INK = '#000000';
const every = (part) => Array.from({ length: countOf(part) }, (_, v) => v);
const sitting = (...sits) => every('hat').filter((h) => sits.includes(HAT_SITS[h]));
const [PINS, OVER, WRAPS] = [sitting('pin'), sitting('arch', 'ring'), every('hat').filter((h) => BAND_ENDS[h])];
const TOPPED = every('front').filter(hasTop);
const PLAIN = { front: 2 };
const paper = (d) => ({ k: 'p', d, f: INK });

/** 描く絵での置き方: { h（前髪の形の条件）, bare, seat } */
const LOW_D = 'M50 22 C61.8 22';
const wornBy = (hat, front, back) => {
  const art = faceArt({ ...BASE, hat, front, back });
  const g = art.groups.find((x) => x.key === 'hat');
  if (!g) return undefined;
  const base = [HAIR_T, bareT()].find((t) => g.t.startsWith(t));
  assert.ok(base, `知らない置き方 ${g.t}`);
  const low = art.groups.some((x) => x.key === 'hairFront' && x.shapes.some((s) => s.d?.startsWith(LOW_D)));
  return { hat, front, back, low, bare: base !== HAIR_T, seat: g.t.slice(base.length).trim(), shapes: g.shapes };
};
/** うしろ髪は、置き方の条件が変わる代表: なし・ボブ（横をおろす）・ポニーテール（頭の面だけ） */
const BACKS = [0, 3, 10];
const joins = { 0: { joined: false, crown: false }, 3: { joined: true, crown: true }, 10: { joined: false, crown: true } };
const faces = (hats) => hats.flatMap((hat) => TOPPED.flatMap((front) => BACKS.map((back) => wornBy(hat, front, back)).filter(Boolean)));
/** 描いた髪の条件（ソフトモヒカンなど、うしろ髪を描かない前髪は 0 と同じ） */
const hairOf = ({ front, back, low }) => ({ front, ...(faceArt({ ...BASE, front, back }).groups.some((g) => /^hair(Behind|Over)$/.test(g.key)) ? joins[back] : joins[0]), low });
const nameOf = ({ hat, front, back }) => `${HAT_NAMES[hat]} × ${FRONT_NAMES[front]} × うしろ髪 ${back}`;
const moveOf = (seat) => { const m = seat ? matOf(seat) : [1, 0, 0, 1, 0, 0]; return { sx: m[0], sy: m[3], dx: m[4], dy: m[5] }; };

test('札: かぶり物・うしろ髪の全部にあり、頭のてっぺんにのる札は、帯・王冠だけに付く', () => {
  assert.equal(HAT_ON_TOP.length, HAT_NAMES.length);
  assert.equal(WORN_BACKS.length, BACK_NAMES.length);
  for (const hat of every('hat')) if (HAT_ON_TOP[hat]) assert.ok(OVER.includes(hat), HAT_NAMES[hat]);
});

// ---- 1段目: 留めるかざり ----
/** かざり1つの合否: ふつうの髪の、いつもの場所で、まわりに髪が残り、半分より多くが髪の上にある */
const badPin = (shapes) => {
  const grid = gridOf([[shapes, HAIR_M]]);
  const pin = pinOf(grid);
  if (!pin.cells.length) return ['紙が無い'];
  const face = faceOf(PLAIN);
  const off = pin.cells.filter((i) => face.open[i]).length / pin.cells.length;
  return [...(pinRoom(pin, face).skin < PIN_ROOM ? ['まわりに髪が残らない'] : []), ...(off > 0.5 ? ['半分より多くが髪の外にある'] : [])];
};
test('1段目 かざり: ふつうの髪の いつもの場所で、紙が全部 留めてよい面にある', () => {
  for (const kind of PINS) assert.deepEqual(badPin(hatShapes(kind, INK).front), [], HAT_NAMES[kind]);
  assert.ok(PINS.length >= 3);
});
test('検査が効いている かざり: 額へ下げる・頭の外へ出すと、どのかざりでも落ちる', () => {
  for (const kind of PINS) {
    const moved = (dx, dy) => pinRoom(pinOf(gridOf([[hatShapes(kind, INK).front, [HAIR_M[0], 0, 0, HAIR_M[3], HAIR_M[4] + dx, HAIR_M[5] + dy]]])), faceOf(PLAIN));
    assert.ok(moved(0, 12).skin < PIN_ROOM, HAT_NAMES[kind]);
  }
  assert.deepEqual(badPin([paper('M66 34 L74 34 L74 46 L58 46 Z')]), ['まわりに髪が残らない']);
  assert.deepEqual(badPin([paper('M66 6 L74 6 L74 18 L66 18 Z')]), ['半分より多くが髪の外にある']);
  assert.deepEqual(badPin([]), ['紙が無い']);
});

// ---- 1段目: 帯・王冠 ----
/** 帯のはしの高さとはしの x（hats.ts の BAND_ENDS）が、形とどれだけちがってよいか（帽子の座標） */
const ENDS_OFF = 0.15;
const badBand = (shapes, ends) => {
  const out = [];
  const [l, r] = edgeSpan([[shapes, HAIR_M]], -Infinity, Infinity, HAIR_M);
  if (Math.abs(l - ends.x[0]) > ENDS_OFF || (!ends.knot && Math.abs(r - ends.x[1]) > ENDS_OFF)) out.push('はしの x が形とちがう');
  const [at] = edgeSpan([[shapes, HAIR_M]], ends.y[0], ends.y[1], HAIR_M);
  if (Math.abs(at - l) > 0.01) out.push('はしの高さが形とちがう');
  const [hl, hr] = edgeSpan([papersOf(PLAIN)[0]], ends.y[0], ends.y[1], HAIR_M);
  if (ends.x[0] - hl > 0.2 || (!ends.knot && hr - ends.x[1] > 0.2)) out.push('はしが髪の外のふちに届かない');
  return out;
};
test('1段目 帯・王冠: はしの寸法が形と合い、ふつうの髪の外のふちに届く。ふちの下に細い髪が残らない。王冠の角は髪に重なる', () => {
  for (const kind of WRAPS) assert.deepEqual(badBand(hatShapes(kind, INK).front, BAND_ENDS[kind]), [], HAT_NAMES[kind]);
  for (const kind of OVER) assert.ok(!isLine(footSeen(kind, PLAIN)), HAT_NAMES[kind]);
  assert.ok(cornerIn(PLAIN) >= 1, `${cornerIn(PLAIN)}`);
  assert.ok(WRAPS.length >= 3 && OVER.length >= 4);
});
test('検査が効いている 帯・王冠: はしの短い帯・寸法の書きまちがい・細い線・てっぺんから浮いた王冠は落ちる', () => {
  for (const kind of WRAPS) {
    const { y, x, knot } = BAND_ENDS[kind];
    assert.match(badBand(hatShapes(kind, INK).front, { y, x: [x[0] + 1, x[1] - 1], knot }).join(), /はしの x が形とちがう.*届かない/, HAT_NAMES[kind]);
    assert.match(badBand(hatShapes(kind, INK).front, { y: [y[0] - 12, y[0] - 8], x, knot }).join(), /はしの高さ/, HAT_NAMES[kind]);
  }
  assert.ok(isLine(Array(17).fill(1)) && isLine([2.5, 1.2, 2.5]) && !isLine([4, 0.5, 4]) && !isLine([2, -1, 2]) && !isLine([3, 3, 3]));
  assert.ok(cornerIn(PLAIN, false, { k: 1, drop: -4 }) < 0);
});

// ---- 1段目: 前髪 ----
/** 代表のピン（枠の座標での半径） */
const PROBE = 3;
const probe = pinOf(gridOf([[[{ k: 'e', x: 66, y: 14, rx: PROBE, ry: PROBE, f: INK }], [1, 0, 0, 1, 0, 0]]]));
/** 帯のはしの高さ（枠の座標）で、髪の外のふちがこれより内なら、帯が頭に巻けない */
const EDGE_IN = 28;
const badHair = (face, mass) => {
  const [l, r] = edgeSpan([mass], ...[37, 41], HAIR_M);
  return [...(pinShift(probe, face, 0) ? [] : ['留める面が無い']), ...(l > EDGE_IN || r < 100 - EDGE_IN ? ['帯のはしの高さに、髪の外のふちが無い'] : [])];
};
test('1段目 前髪: 頭の上に髪のある前髪は、代表のピンを留める面と、帯のはしが届く外のふちを持つ', () => {
  for (const front of TOPPED) for (const low of [false, true]) assert.deepEqual(badHair(faceOf({ front, low }), papersOf({ front, low })[0]), [], FRONT_NAMES[front]);
});
test('検査が効いている 前髪: 細い帯だけの髪・上だけの小さな髪は落ちる', () => {
  const of = (d) => { const mass = [[paper(d)], HAIR_M]; return badHair(pinFace(gridOf([mass]), gridOf([HEAD])), mass); };
  assert.deepEqual(of('M20.8 28 L79.2 28 L79.2 43 L77 43 L77 31 L23 31 L23 43 L20.8 43 Z'), ['留める面が無い']);
  assert.deepEqual(of('M38 14 L62 14 L62 30 L38 30 Z'), ['帯のはしの高さに、髪の外のふちが無い']);
});

// ---- 2段目 ----
const badSeat = (w, { sx, sy, dx, dy }) => (sx !== 1 || sy !== 1 ? ['かざりの大きさを変えている'] : (({ cap, ...room }) => (pinFits(room, cap, PIN_ROOM - PIN_SLACK) ? [] : ['留めてよい面に無い']))(pinIn(w.hat, hairOf(w), w.bare, [dx, dy])));
test('2段目: どのかざり × どの前髪でも、紙が全部 留めてよい面にある', () => {
  const list = faces(PINS);
  assert.deepEqual(list.flatMap((w) => badSeat(w, moveOf(w.seat)).map((why) => `${nameOf(w)}: ${why}`)), []);
  assert.ok(list.length > 250, `${list.length}`);
  // 検査が効いている: 前髪に合わせたずらしを外すと、ずらした組は全部落ちる
  const moved = list.filter((w) => w.seat);
  assert.deepEqual(moved.filter((w) => !badSeat(w, moveOf('')).length).map(nameOf), []);
  assert.ok(moved.length >= 6, `${moved.length}`);
});
/** 帯・王冠1つの合否。m = 置き方 */
const badOver = (w, { sx, sy, dx, dy }) => {
  const h = hairOf(w);
  const out = [];
  if (HAT_SITS[w.hat] !== 'band' && isLine(footSeen(w.hat, h, w.bare, { k: sy, drop: dy }))) out.push('ふちの下に細い髪が残る');
  if (HAT_SITS[w.hat] === 'ring' && cornerIn(h, w.bare, { k: sy, drop: dy }) < (sy === 1 ? 0 : CORNER)) out.push('王冠の角が髪に重ならない');
  const ends = BAND_ENDS[w.hat];
  if (ends) {
    const [l, r] = edgeSpan([papersOf(h)[0], ...(h.crown ? [DOME] : [])], ends.y[0] + dy, ends.y[1] + dy, w.bare ? BARE_M : HAIR_M);
    if (ends.x[0] * sx + dx - l > 0.25 || (!ends.knot && r - (ends.x[1] * sx + dx) > 0.25)) out.push('はしが髪の外のふちに届かない');
  }
  return out;
};
test('2段目: どの帯・王冠 × どの前髪でも、はしが髪の外のふちに届き、ふちの下に細い髪が残らない', () => {
  const list = faces([...new Set([...OVER, ...WRAPS])]);
  assert.deepEqual(list.flatMap((w) => badOver(w, moveOf(w.seat)).map((why) => `${nameOf(w)}: ${why}`)), []);
  assert.ok(list.length > 450, `${list.length}`);
  // 検査が効いている: 前髪に合わせたずらしを外すと、届かない帯・細い線・浮いた王冠がどれも出る
  const raw = list.filter((w) => w.seat).flatMap((w) => badOver(w, moveOf('')));
  for (const why of ['ふちの下に細い髪が残る', '王冠の角が髪に重ならない', 'はしが髪の外のふちに届かない']) assert.ok(raw.includes(why), why);
});
/** 前髪の土台のうち、玉のある範囲（髪の座標の x）に立つ、とがった毛先の数: 左右へ TIP_STEP はなれた所より、どちらも TIP_DROP 以上高い所（玉をのせる台のゆるい弧は、これよりずっと平ら） */
const [TIP_STEP, TIP_DROP] = [2, 0.8];
const tipsIn = (art, ranges) => {
  const loops = pathPoints(art.groups.find((g) => g.key === 'hairFront').shapes[0].d, 24);
  const topAt = (x) => Math.min(...loops.flatMap((loop) => loop.flatMap(([bx, by], k) => { const [ax, ay] = loop[k - 1] ?? loop.at(-1); return ax !== bx && (ax - x) * (bx - x) <= 0 ? [ay + ((by - ay) * (x - ax)) / (bx - ax)] : []; })));
  const sharp = (x) => [-TIP_STEP, TIP_STEP].every((d) => topAt(x + d) - topAt(x) > TIP_DROP);
  return ranges.reduce((n, [l, r]) => n + Array.from({ length: Math.floor((r - l) * 4) + 1 }, (_, i) => l + i / 4).filter(sharp).length, 0);
};
test('2段目: はちまき・王冠の上に立つ毛も、頭の上の玉の手前には 1本も立たない', () => {
  let n = 0;
  for (const hat of sitting('band', 'ring')) for (const front of Object.keys(STAND_ROWS).map(Number)) for (const back of Object.keys(BALLS).map(Number)) {
    const ranges = BALLS[back].map(rangeOf);
    assert.equal(tipsIn(faceArt({ ...BASE, hat, front, back }), ranges), 0, nameOf({ hat, front, back }));
    // 検査が効いている: 玉の無い時の並び（いつもの立つ毛）を、同じ範囲で見ると落ちる
    assert.ok(tipsIn(faceArt({ ...BASE, hat, front, back: 0 }), ranges) > 0, `反例 ${nameOf({ hat, front, back })}`);
    n++;
  }
  assert.ok(n >= 8, `${n}`);
});
test('置き方は、番号ではなく形で決まる: 同じ条件なら同じ文字・髪の紙の無い前髪は、いつもの置き方のまま', () => {
  for (const hat of every('hat')) for (const front of every('front')) {
    const seat = seatOf(hat, front, false, false);
    assert.equal(seat, seatOf(hat, front, false, false));
    if (!hasTop(front) || HAT_SITS[hat] === 'deep' || HAT_SITS[hat] === 'none') assert.equal(seat, undefined, `${HAT_NAMES[hat]} × ${FRONT_NAMES[front]}`);
  }
  for (const hat of every('hat')) { const h = hatShapes(hat, INK); assert.equal(hatPaper(h, false, false), h.front); }
});
