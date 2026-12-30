// 役割: 型紙の約束「前髪 × 深くかぶる帽子」の点検（src/core/pattern/）。
//   1段目（単体）: 前髪1つずつ・帽子1つずつで合否が出る。相手は使わないか、代表の帽子2つ（下のふちがいちばん低い・いちばん高い）だけ。数は、パーツの数に比例する
//   2段目（約束そのもの）: どの帽子 × どの前髪でも、おさめ方は「しまう」か「目標の長さまで見せる」。寸法だけの計算
//   それぞれの検査に、わざと壊した形で落ちる反例を付ける
// 使い方: node --test tests/pattern-hat.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { faceArt, tuckOf } = await import('../src/core/draw.ts');
const { BASE, countOf } = await import('../src/core/code.ts');
const { matOf } = await import('../src/core/bounds.ts');
const { pathPoints } = await import('../src/core/geom.ts');
const { front: frontShapes, FRONT_NAMES } = await import('../src/core/hairFront.ts');
const { frontFlow } = await import('../src/core/hairFlow.ts');
const { hat: hatShapes, HAT_NAMES } = await import('../src/core/hats.ts');
const { DROP_MAX, DROP_STEP, dropFor, seenOf, shows, SHOW_TALL, SHOW_XS } = await import('../src/core/pattern/worn.ts');
const { HAT_SITS, WORN_FRONTS } = await import('../src/core/pattern/wornData.ts');
const { edgeLine, turnsOf } = await import('../src/core/pattern/wornLine.ts');
const { paint } = await import('../src/audit/auditPaint.ts');

const INK = '#000000';
const every = (part) => Array.from({ length: countOf(part) }, (_, v) => v);
const DEEP = every('hat').filter((h) => HAT_SITS[h] === 'deep');
const mean = (line) => line.reduce((a, b) => a + b, 0) / line.length;
/** 代表の帽子: 下のふちがいちばん低い（前髪をいちばんかくす）・いちばん高い */
const byDepth = [...DEEP].sort((a, b) => mean(tuckOf.hemLine(b)) - mean(tuckOf.hemLine(a)));
const [DEEPEST, SHALLOWEST] = [byDepth[0], byDepth[byDepth.length - 1]];

// ---- 絵から測る（決まりの計算とは別の道すじ） ----
const RES = 6;
const VIEW = { x: 30, y: 20, span: 40 };
const SIZE = VIEW.span * RES;
/** 層を絞って塗った1枚の、x の列でのいちばん下の高さ（枠の座標。無ければ null） */
const lowest = (art, keys) => {
  const p = paint({ ...art, groups: art.groups.filter((g) => keys.includes(g.key)) }, RES, VIEW);
  const all = [...p.masks, ...p.marks];
  return SHOW_XS.map((x) => {
    const i = Math.floor((x - VIEW.x) * RES);
    for (let j = SIZE - 1; j >= 0; j--) if (all.some((m) => m[j * SIZE + i])) return VIEW.y + (j + 1) / RES;
    return null;
  });
};
/** 描いた絵で、帽子のふちから下に見える前髪 */
const drawnSeen = (hat, front) => {
  const art = faceArt({ ...BASE, back: 0, hat, front });
  return seenOf(lowest(art, ['hat']), lowest(art, ['hairFront', 'hairFrontFlow', 'hairFrontFree']).map((y) => y ?? -Infinity));
};

// ---- 1段目: 前髪 ----
/** 細かい並びで測った、前髪の下のふち（髪の座標） */
const FINE = Array.from({ length: 121 }, (_, i) => 35 + i / 4);
/** これより小さいゆれは数えない / 面なら、上下の折り返しは 1 回まで（弧・分け目の山） */
const [LEAST, TURNS] = [0.8, 1];
/** となりの点（0.25 はなれた所）との高さの差の限り。これより大きければ、面が切れている */
const STEP = 0.6;
const WORNS = ['away', 'edge', 'own'];
/** 前髪1つの合否。card = 札・shapes = 描く紙（own は専用の形）・seen = 代表の帽子で描いた時のおさめ方と、見える長さ */
const badFront = (card, shapes, seen = []) => {
  if (!card || !WORNS.includes(card.worn)) return ['札 worn が無い'];
  if (card.worn === 'away') return card.own === undefined ? [] : ['away なのに 専用の形がある'];
  if ((card.worn === 'own') !== (card.own !== undefined)) return ['own の札と、専用の形の番号がそろわない'];
  const line = edgeLine(shapes, FINE, 'low');
  const out = [];
  if (line.some((y) => !Number.isFinite(y))) out.push('下のふちが途切れる');
  else {
    if (turnsOf(line, LEAST) > TURNS) out.push(`毛先に分かれている（折り返し ${turnsOf(line, LEAST)}）`);
    if (line.some((y, i) => i && Math.abs(y - line[i - 1]) > STEP)) out.push('下のふちに段がある');
  }
  // 絵は画素で測るので、線で測った目標より 1 画素だけ短くてもよい
  for (const { tuck, tall } of seen) if (card.worn === 'edge' && !tuck?.hide && tall < SHOW_TALL - 1 / RES) out.push(`中途半端に見える（${tall.toFixed(2)}）`);
  return out;
};
const papers = (kind) => [...frontShapes(kind, INK), ...frontFlow(kind, INK, INK).free];

test('1段目 前髪: 全部に札があり、「見せる」前髪は1つにつながった面で、代表の帽子では足りる長さまで見えるか、しまう', () => {
  assert.equal(WORN_FRONTS.length, FRONT_NAMES.length);
  const bad = [];
  let shown = 0;
  for (const front of every('front')) {
    const card = WORN_FRONTS[front];
    const seen = card.worn === 'away' ? [] : [DEEPEST, SHALLOWEST].map((hat) => ({ tuck: tuckOf(hat, front), tall: tuckOf(hat, front)?.hide ? 0 : drawnSeen(hat, front).tall }));
    shown += seen.filter((s) => !s.tuck?.hide).length;
    bad.push(...badFront(card, papers(card.own ?? front), seen).map((why) => `${FRONT_NAMES[front]}: ${why}`));
  }
  assert.deepEqual(bad, []);
  assert.ok(shown >= 5, `代表の帽子で見える前髪 ${shown}`);
});
test('検査が効いている 前髪: 札の無い前髪・毛先に分かれた形の edge・切れた面・中途半端な長さは落ちる', () => {
  const at = (name) => FRONT_NAMES.indexOf(name);
  const edge = { worn: 'edge' };
  assert.deepEqual(badFront(undefined, papers(3)), ['札 worn が無い']);
  assert.deepEqual(badFront({ worn: 'own' }, papers(20)), ['own の札と、専用の形の番号がそろわない']);
  for (const name of ['ギザギザ', '顔まわり', 'ツイストパーマ', 'シースルー']) assert.match(badFront(edge, papers(at(name))).join(), /毛先に分かれている/, name);
  // ぱっつんを左右2枚に切って、まん中をあける / 右半分だけ短くする
  const box = (x0, x1, y) => ({ k: 'p', d: `M${x0} 16 L${x1} 16 L${x1} ${y} L${x0} ${y} Z`, f: INK });
  assert.deepEqual(badFront(edge, [box(20, 46, 44), box(54, 80, 44)]), ['下のふちが途切れる']);
  assert.deepEqual(badFront(edge, [box(20, 50, 44), box(50, 80, 38)]), ['下のふちに段がある']);
  assert.deepEqual(badFront(edge, [box(20, 80, 44)]), []);
  assert.deepEqual(badFront(edge, [box(20, 80, 44)], [{ tuck: { lift: -1 }, tall: 2 }]), ['中途半端に見える（2.00）']);
});

// ---- 1段目: 帽子 ----
const art = faceArt({ ...BASE, back: 0, front: 2, hat: DEEP[0] });
const [HEAD, HAIR] = [matOf(art.headT), matOf(art.groups.find((g) => g.key === 'hairFront').t)];
/** ふつうの髪（みじかい）の、高さ y でのまん中からの幅（髪の座標） */
const hairHalf = (y) => {
  let half = 0;
  for (const s of frontShapes(2, INK)) for (const loop of pathPoints(s.d, 24)) loop.forEach(([ax, ay], i) => {
    const [bx, by] = loop[(i + 1) % loop.length];
    if ((ay - y) * (by - y) <= 0 && ay !== by) half = Math.max(half, Math.abs(ax + ((y - ay) * (bx - ax)) / (by - ay) - 50) + (s.w ?? 0) / 2);
  });
  return half;
};
/** 帽子1つの合否。h = hats.ts の hat() の形 */
const badHat = (h) => {
  const out = [];
  if (h.hatY === null) return ['深くかぶる帽子に、髪を切る高さが無い'];
  // 髪を切る高さ（頭の座標）を、帽子の座標へ
  const cut = (HEAD[3] * h.hatY + HEAD[5] - HAIR[5]) / HAIR[3];
  const half = Math.min(h.hemX === undefined ? Infinity : h.hemX - 50, hairHalf(cut));
  const xs = Array.from({ length: 121 }, (_, i) => 50 + ((i - 60) / 60) * (half - 0.2));
  const [low, top] = [edgeLine(h.front, xs, 'low'), edgeLine(h.front, xs, 'top')];
  if (low.some((y) => !Number.isFinite(y))) return ['下のふちが途切れる'];
  if (low.some((y, i) => i && Math.abs(y - low[i - 1]) > STEP)) out.push('下のふちに段がある');
  if (low.some((y) => y <= cut)) out.push('髪の切り口が、すそより下に出る');
  if (top.some((y) => y >= cut)) out.push('髪の切り口が、帽子の紙の上に出る');
  return out;
};

test('1段目 帽子: 全部にのり方の札があり、深くかぶる帽子は、下のふちが1本につながり、髪の切り口が紙の下にかくれる', () => {
  assert.equal(HAT_SITS.length, HAT_NAMES.length);
  const bad = [];
  for (const kind of every('hat')) {
    const h = hatShapes(kind, INK);
    if ((h.hatY !== null) !== (HAT_SITS[kind] === 'deep')) bad.push(`${HAT_NAMES[kind]}: 札 deep と hatY がそろわない`);
    if (HAT_SITS[kind] === 'deep') bad.push(...badHat(h).map((why) => `${HAT_NAMES[kind]}: ${why}`));
  }
  assert.deepEqual(bad, []);
  assert.ok(DEEP.length >= 11);
});
test('検査が効いている 帽子: 切り口をすその下へ下げる・山より上へ上げる・すそを切り欠くと、どの帽子でも落ちる', () => {
  for (const kind of DEEP) {
    const h = hatShapes(kind, INK);
    assert.match(badHat({ ...h, hatY: h.hatY + 12 }).join(), /すそより下/, HAT_NAMES[kind]);
    assert.match(badHat({ ...h, hatY: 8, hemX: 80 }).join(), /紙の上|途切れる|すそより下/, HAT_NAMES[kind]);
  }
  const box = (x0, x1, y) => ({ k: 'p', d: `M${x0} 12 L${x1} 12 L${x1} ${y} L${x0} ${y} Z`, f: INK });
  const plain = { behind: [], hatY: 35, hemX: 80 };
  assert.deepEqual(badHat({ ...plain, front: [box(18, 82, 42)] }), []);
  assert.deepEqual(badHat({ ...plain, front: [box(18, 48, 42), box(52, 82, 42)] }), ['下のふちが途切れる']);
  assert.deepEqual(badHat({ ...plain, front: [box(18, 50, 42), box(50, 82, 46)] }), ['下のふちに段がある']);
});

// ---- 2段目 ----
/** おさめ方1つの合否。ok = 下げる量 → 見せてよいか */
const badTuck = (tuck, ok, most = DROP_MAX) => {
  if (tuck?.hide) return ok(most) ? ['見せられるのに、しまっている'] : [];
  const drop = -(tuck?.lift ?? 0);
  const out = [];
  if (drop < 0 || drop > most) out.push(`下げる量 ${drop}`);
  if (!ok(drop)) out.push('中間（足りないのに見せている）');
  if (drop > 0 && ok(drop - DROP_STEP)) out.push('下げすぎ');
  return out;
};
test('2段目: どの深い帽子 × どの前髪でも、「しまう」か「目標まで見せる」のどちらか（中間が無い）', () => {
  const bad = [];
  let [shown, hidden] = [0, 0];
  for (const hat of DEEP) for (const front of every('front')) {
    // なし・坊主は、おさめる前髪が無い
    if (!frontShapes(front, INK).length) {
      assert.equal(tuckOf(hat, front), undefined);
      continue;
    }
    const [tuck, card] = [tuckOf(hat, front), WORN_FRONTS[front]];
    if (tuck?.hide) hidden++;
    else shown++;
    const why = badTuck(tuck, (drop) => shows(card, seenOf(tuckOf.hemLine(hat), tuckOf.frontLine(front), drop)), card.worn === 'own' ? 0 : DROP_MAX);
    if (!tuck?.hide && tuck?.as !== card.own) why.push('専用の形を使っていない');
    bad.push(...why.map((w) => `${HAT_NAMES[hat]} × ${FRONT_NAMES[front]}: ${w}`));
  }
  assert.deepEqual(bad, []);
  assert.ok(shown > 20 && hidden > 200, `見せる ${shown}・しまう ${hidden}`);
});
test('検査が効いている 2段目: 足りないまま見せる・下げすぎ・見せられるのにしまう組は落ちる', () => {
  const from = (least) => (drop) => drop >= least;
  assert.deepEqual(badTuck(undefined, from(1)), ['中間（足りないのに見せている）']);
  assert.deepEqual(badTuck({ lift: -3 }, from(3)), ['下げる量 3']);
  assert.deepEqual(badTuck({ lift: -1.5 }, from(0.5)), ['下げすぎ']);
  assert.deepEqual(badTuck({ hide: true }, from(1)), ['見せられるのに、しまっている']);
  assert.deepEqual([badTuck({ hide: true }, from(2)), badTuck({ lift: -1.5 }, from(1.5)), badTuck(undefined, from(0))], [[], [], []]);
});
test('検査が効いている 見せる決まり: 短い・せまい・2つに割れた・まん中だけ短い前髪は見せない。分け目のある札・流れる札は、その形なら見せる', () => {
  const hem = SHOW_XS.map(() => 40);
  const [edge, open, own] = [{ worn: 'edge' }, { worn: 'edge', open: true }, { worn: 'own', own: 1 }];
  const line = (tall) => SHOW_XS.map((x) => 40 + tall(Math.abs(x - 50), x));
  const ok = (card, tall) => shows(card, seenOf(hem, line(tall)));
  assert.ok(ok(edge, () => SHOW_TALL + 0.1));
  assert.ok(!ok(edge, () => SHOW_TALL - 0.1));
  assert.ok(!ok({ worn: 'away' }, () => 9));
  assert.ok(!ok(edge, (d, x) => (x > 56 ? 9 : -1)), 'せまい');
  assert.ok(!ok(open, (d) => (d < 1.5 ? -1 : 9)), '2つに割れている');
  assert.ok(ok(open, (d) => (d < 0.5 ? -1 : 9)), '細い分け目は、つながって見える');
  assert.ok(!ok(edge, (d) => (d < 8 ? 2 : 9)), 'まん中だけ短い');
  assert.ok(ok(open, (d) => (d < 8 ? 2 : 9)));
  assert.ok(ok(own, (d, x) => (x - 30) / 4), '流れる');
  assert.ok(!ok(edge, (d, x) => (x - 30) / 4));
  assert.equal(dropFor(own, hem, line(() => 4)), undefined);
  assert.equal(dropFor(edge, hem, line(() => 4)), 1.5);
});

// ---- 1段目: 頭の上を渡るバンド・輪 ----
const { check } = await import('../src/audit/audit.ts');
const OVER = every('hat').filter((h) => HAT_SITS[h] === 'arch' || HAT_SITS[h] === 'ring');
const holes = (art) => check(art).filter((v) => v.rule === 'V3').map((v) => v.detail);
test('1段目 前髪: 頭の上を渡るバンド・輪との間に、背景の穴があかない', () => {
  const bad = [];
  for (const front of every('front')) for (const hat of OVER) bad.push(...holes(faceArt({ ...BASE, back: 0, hat, front })).map((why) => `${HAT_NAMES[hat]} × ${FRONT_NAMES[front]}: ${why}`));
  assert.deepEqual(bad, []);
});
test('検査が効いている バンド: てっぺんの玉だけを消した巻き毛（直す前の形）は、穴として出る', () => {
  const art = faceArt({ ...BASE, back: 0, hat: HAT_NAMES.indexOf('ヘッドホン'), front: FRONT_NAMES.indexOf('くるくる') });
  const groups = art.groups.map((g) => (g.key === 'hairFront' || g.key === 'hairFill' ? { ...g, shapes: g.shapes.filter((s) => s.k === 'p' || s.y > 28) } : g));
  assert.ok(holes({ ...art, groups }).length > 0);
});
