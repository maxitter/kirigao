// 役割: 「タイルを見て選べる」ことの点検（auditTiles.ts）の契約テスト。いまのページで違反が無いこと・点検した量が減っていないこと・色だけのちがいも見分けること・
//   外して見せるパーツを減らすと違反が出ること（微調整と組にしたときだけの違反も）・理由つきの例外が全部使われていることを確かめる。
//   タイルが選ぶ物を主役に写していること: ①ほかのパーツにかくれない・②タイルの外へ切れない・③大きくまん中に余白を残して写る・④関係ない物が写らない・目がふちで半分に切れない・真珠が肌にとけない（どちらも、直す前の範囲と外すパーツに戻すと違反が出る）。
// 使い方: node --test tests/auditTiles.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tally } from './tally.mjs';

const { COVERS, CUT_MAX, cutFaults, HIDE_MAX, hideFaults, SCENES, thinSides, TILE_DIFF, tileAudit, tileCuts, tileDiff, tileEdges, tileFrame, tileHides, tileLayers, tileLookMark, tileFaults, tilePages, tileStrays, tileSwaps, tileWide, TRIMS, WIDE_MIN } = await import('../src/audit/auditTiles.ts');
const { ADJUST_PARTS, BASE, countOf, faceId } = await import('../src/core/code.ts');
const { earring } = await import('../src/core/details.ts');
const { PINNED_HATS, shownOf, wornFace } = await import('../src/core/pairs.ts');
const { SKINS } = await import('../src/core/palette.ts');
const { randomFace } = await import('../src/core/random.ts');
const { tileView } = await import('../src/core/spec.ts');

const show = (f) => `${f.page} のページで ${f.swaps.map(([part, v]) => `${part} ${v}`).join(' と ')} にすると、タイル ${f.pair[0]} と ${f.pair[1]} が同じ絵（ちがう画素 ${f.diff}）`;
const page = (part) => tilePages().find((p) => p.part === part);
/** その値に替えたことが、違反に入っているか */
const has = (f, part, kind) => f.swaps.some(([p, v]) => p === part && (kind === undefined || v === kind));
/** 全ページの点検（1回だけ流して、使い回す） */
let made;
const audit = () => (made ??= tileAudit());

test('ページ: タイルで選ぶパーツが全部そろっている（はいけいも）', () => {
  const parts = tilePages().map((p) => p.part);
  assert.deepEqual([...parts].sort(), ['back', 'beard', 'bg', 'brow', 'cheek', 'ear', 'earring', 'eye', 'front', 'glasses', 'hat', 'line', 'mole', 'mouth', 'nose', 'shape', 'wear']);
  for (const p of tilePages()) assert.ok(countOf(p.part) >= 2, `${p.part} は2種類以上`);
});

test('色: 同じ層の中で、形の合計が同じでも、色のちがう図形を見分ける', () => {
  const pairs = [
    ['eye', 20, 21, '黒目の位置'],
    ['cheek', 1, 6, 'そばかすの有無'],
    ['wear', 9, 11, '蝶ネクタイとネクタイ'],
    ['mouth', 14, 15, '口の中の色'],
    ['cheek', 1, 2, '半透明の印の濃さ'],
  ];
  for (const [part, v, w, why] of pairs) {
    const diff = tileDiff(page(part), v, w);
    assert.ok(diff >= TILE_DIFF, `${part} の ${v} と ${w}（${why}）: ちがう画素 ${diff}`);
  }
  assert.equal(tileDiff(page('eye'), 20, 20), 0, '同じタイルは、ちがう画素が無い');
});

test('はいけい: 背景の、どの2つも見分けられる（紙の無い所を、背景の色で比べる）', () => {
  const n = countOf('bg');
  for (let v = 0; v < n; v++) for (let w = v + 1; w < n; w++) assert.ok(tileDiff(page('bg'), v, w) > 1000, `はいけい ${v} と ${w}: ちがう画素 ${tileDiff(page('bg'), v, w)}`);
});

test('比べる顔: ほかのパーツを1つだけ替えた顔が、タイルで選ぶ全パーツの全種類そろっている（既定の顔と、外して見せるパーツは除く）', () => {
  const PARTS = ['back', 'beard', 'bg', 'brow', 'cheek', 'ear', 'earring', 'eye', 'front', 'glasses', 'hat', 'line', 'mole', 'mouth', 'nose', 'shape', 'wear'];
  for (const p of tilePages()) {
    const got = tileSwaps(p).filter((swaps) => swaps.length === 1 && PARTS.includes(swaps[0][0])).map(([s]) => s.join(' '));
    const want = PARTS.filter((part) => part !== p.part && !(p.hide ?? []).includes(part)).flatMap((part) => Array.from({ length: countOf(part) }, (_, v) => v).filter((v) => v !== BASE[part]).map((v) => `${part} ${v}`));
    assert.deepEqual(got.sort(), want.sort(), `${p.part} のページ`);
  }
});

test('比べる顔: 服の色は全部のページで（服を外しても Tシャツの色は残る）、帽子・めがねの色はそのパーツのページで、全部の色を替える', () => {
  const others = (part) => Array.from({ length: countOf(part) }, (_, v) => v).filter((v) => v !== BASE[part]);
  let wears = 0;
  for (const p of tilePages()) {
    const got = (part) => tileSwaps(p).filter((swaps) => swaps.length === 1 && swaps[0][0] === part).map(([swap]) => swap[1]).sort((a, b) => a - b);
    assert.deepEqual(got('wearColor'), others('wearColor'), `${p.part} のページの 服の色`);
    assert.deepEqual(got('hatColor'), p.part === 'hat' ? others('hatColor') : [], `${p.part} のページの 帽子の色`);
    assert.deepEqual(got('glassesColor'), p.part === 'glasses' ? others('glassesColor') : [], `${p.part} のページの めがねの色`);
    wears++;
  }
  assert.ok(wears === 17 && others('wearColor').length === 15 && others('hatColor').length === 15 && others('glassesColor').length === 7);
});

test('点検が、決めた顔を実際に絵にしている: 絵にした顔の ID の並びが、tileSwaps と tileFace から作った並びと同じ（比べる相手を別の顔に置きかえると落ちる）', () => {
  const { used, looks } = audit();
  for (const p of tilePages()) {
    const want = [];
    // 比べる顔は、タイルの顔を作る関数（tileFace）を使わずに、ここで作る: 既定の顔に替える物を入れ、そのページのパーツを v に、隠すパーツを 0 に。tileFace がほかのパーツや色を書きかえたら落ちる
    // 書きかえてよいのは3つだけ（pairs.ts の pickFace）: うしろ髪サイドだけ（24）を選ぶと、前髪はなし（0）／巻いたうしろ髪（アフロ 18・パーマ 19）を選ぶと、前髪はくるくる（18。なし 0・くるくる 18・ツイストパーマ 34 はそのまま）／横を刈った前髪（坊主 1・ソフトモヒカン 30）のまま、ほかのうしろ髪（なしのほか）を選ぶと、前髪はオールバック（15）
    const faceOf = (swaps, v) => {
      const face = { ...BASE, ...Object.fromEntries(swaps), [p.part]: v };
      if (p.part === 'back' && v === 24) face.front = 0;
      else if (p.part === 'back' && [18, 19].includes(v)) face.front = [0, 18, 34].includes(face.front) ? face.front : 18;
      else if (p.part === 'back' && v !== 0 && [1, 30].includes(face.front)) face.front = 15;
      for (const part of p.hide ?? []) face[part] = 0;
      return face;
    };
    const made = (swaps, v) => faceId(faceOf(swaps, v));
    const n = countOf(p.part);
    for (const swaps of [[], ...tileSwaps(p)]) for (let v = 0; v < n; v++) want.push(made(swaps, v));
    assert.deepEqual(used[p.part], want, `${p.part} のページ`);
    // 絵そのものも、ここで作った顔の絵と同じ（ID を控えたあとで、別の顔を絵にしていない）
    const pics = [];
    for (const swaps of [[], ...tileSwaps(p)]) {
      for (let v = 0; v < n; v++) pics.push(tileLookMark(faceOf(swaps, v), tileView(p, v)));
    }
    assert.deepEqual(looks[p.part], pics, `${p.part} のページ: 絵にした顔が、決めた顔とちがう`);
    // 替えた顔のタイルは、どれも、同じ番号の既定の顔のタイルとちがう顔（替えていない顔を比べていない）
    // 例外は1つ: うしろ髪のページで前髪だけを替えた顔のサイドだけ（24）は、前髪がなしに戻るので、既定の顔のタイルと同じ顔（アフロ・パーマは、既定の顔が前髪なしのまま・替えた顔はくるくるなので、番号はちがう）
    const lists = [[], ...tileSwaps(p)];
    for (let k = n; k < want.length; k++) {
      const undone = p.part === 'back' && k % n === 24 && lists[Math.floor(k / n)].every(([part]) => part === 'front');
      if (undone) assert.equal(want[k], want[k % n], `${p.part} のページ: サイドだけ のタイルで 前髪が なし に戻っていない（${k} 番め）`);
      else assert.notEqual(want[k], want[k % n], `${p.part} のページ: 替えた顔が、既定の顔と同じ（${k} 番め）`);
    }
  }
});

/** 並びの合い印（数:16進） */
const markOf = (list) => {
  let h = 2166136261;
  for (const ch of list.join('|')) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  return `${list.length}:${h.toString(16)}`;
};
/** 替えた物の書き方（'front 3 + eyeY 0'）が、控えを取った時の種類だけか */
const old = (kinds, item) => item.split(' + ').every((swap) => { const [part, v] = swap.split(' '); return Number(v) < kinds[part]; });
/** n 枚から選ぶ、2つの組の数 */
const pairsIn = (n) => (n * (n - 1)) / 2;
/** 服（外して見せるページでは Tシャツ）の色が写るページ。顔に寄ったページ・頭の上に寄ったページでは、服は写らない */
const WEAR_SEEN = ['back', 'shape', 'beard', 'hat', 'wear', 'bg'];
test('替えた顔を、実際にその顔の絵で比べている: 色を替えた顔の絵は、既定の顔の絵とちがう（服の色は服の写るページで・帽子とめがねの色はそのページで）。替えても絵が変わらない組は、表のとおり', () => {
  const { same } = audit();
  for (const p of tilePages()) {
    const got = (part) => same[p.part].filter((item) => item.startsWith(`${part} `)).length;
    assert.equal(got('wearColor'), WEAR_SEEN.includes(p.part) ? 0 : countOf('wearColor') - 1, `${p.part} のページで、服の色を替えた顔の絵`);
    if (p.part === 'hat') assert.equal(got('hatColor'), 0, '帽子のページで、帽子の色を替えた顔の絵が 既定の顔と同じ');
    if (p.part === 'glasses') assert.equal(got('glassesColor'), 0, 'めがねのページで、めがねの色を替えた顔の絵が 既定の顔と同じ');
  }
  // 替えた物が、そのタイルに写っていない組（顔に寄ったページの服・付けていない眉や鼻の微調整など）の、数と合い印。絵を変えたら変わることがある
  //   種類を足しても、前からある種類の分は同じはず。足した物で「変わらない組」が増えた時は、写らなくてよい物かを見る
  tally('tiles', '替えても絵が変わらない組', (kinds) => Object.fromEntries(Object.keys(same).map((part) => [part, markOf(same[part].filter((item) => old(kinds, item)))])));
});

test('比べる顔: 微調整の両端と、目・眉・鼻・口のページでは重なりうるパーツとの組が入る', () => {
  const keys = (part) => new Set(tileSwaps(page(part)).map((swaps) => swaps.map((s) => s.join(' ')).join(' + ')));
  for (const p of tilePages()) {
    const got = keys(p.part);
    assert.equal(got.size, tileSwaps(p).length, `${p.part}: 同じ顔を2回比べない`);
    for (const part of ADJUST_PARTS) for (const v of [0, countOf(part) - 1]) assert.equal(got.has(`${part} ${v}`), !(p.hide ?? []).includes(part), `${p.part}: ${part} ${v}`);
    for (const part of p.hide ?? []) assert.ok(!tileSwaps(p).some((swaps) => swaps.some((s) => s[0] === part)), `${p.part}: 外して見せる ${part} は替えない`);
  }
  const tunes = { eye: ['eyeY', 'eyeGap', 'eyeSize', 'eyeTilt'], brow: ['browY', 'browTilt', 'eyeY'], nose: ['noseY', 'noseSize'], mouth: ['mouthY', 'mouthSize'] };
  for (const [part, list] of Object.entries(tunes)) {
    const got = keys(part);
    for (const over of ['front', 'hat', 'glasses', 'beard'].filter((o) => !page(part).hide.includes(o))) {
      for (let kind = 1; kind < countOf(over); kind++) {
        for (const tune of list) for (const v of [0, countOf(tune) - 1]) assert.ok(got.has(`${over} ${kind} + ${tune} ${v}`), `${part}: ${over} ${kind} + ${tune} ${v}`);
      }
    }
  }
});

test('検査が効いている: 外して見せるパーツを減らすと、同じ絵になるタイルが出る', () => {
  // ほくろのページでひげを外さないと、あごのほくろがひげの下に隠れて「なし」と同じ絵になる
  const mole = tileFaults([{ ...page('mole'), hide: ['glasses', 'line'] }]);
  assert.ok(mole.some((f) => has(f, 'beard') && f.pair[0] === 0), 'ほくろ × ひげ');
  // 前髪のページで帽子を外さないと、帽子の下で前髪の違いが消える
  const front = tileFaults([{ ...page('front'), hide: [] }]);
  assert.ok(front.some((f) => has(f, 'hat')), '前髪 × 帽子');
  // しわのページで前髪を外さないと、おでこのしわが前髪の下に隠れる
  // （おでこのタイルは別の範囲なので、同じ範囲にそろえて比べる）
  const line = tileFaults([{ ...page('line'), view: '24 25 52 52', views: undefined, hide: ['glasses', 'hat', 'beard'] }]);
  assert.ok(line.some((f) => has(f, 'front') && f.pair[0] === 0 && f.pair[1] === 3), 'しわ × 前髪');
  // 眉のページで前髪を外さないと、眉をいちばん上に動かしたときだけ、長い前髪の下で同じ絵になる（前髪だけを替えた顔では見つからない）
  const brow = tileFaults([{ ...page('brow'), hide: ['glasses', 'hat'] }]);
  assert.ok(brow.some((f) => has(f, 'front', 9) && has(f, 'browY', 0)), '眉 × 前髪 × 眉の高さ');
  assert.ok(!brow.some((f) => f.swaps.length === 1 && has(f, 'front', 9)), '前髪だけでは 見つからない');
});

test('髪に留めるかざり（リボン・ヘアピン・花かざり）のタイルは、髪のある顔で、なしとも互いにも見分けられる（既定の顔は髪が無く、かざりを描かないので、ここで比べる）', () => {
  const haired = { ...BASE, front: 3 };
  const kinds = [0, 8, 9, 10];
  // 範囲のちがいを数えないように、同じ範囲（それぞれのかざりの範囲と、ページの範囲）にそろえて比べる
  const same = (view) => ({ ...page('hat'), view, views: undefined });
  for (const view of [page('hat').view, ...Object.values(page('hat').views)]) for (const v of kinds.filter((k) => k && (view === page('hat').view || tileView(page('hat'), k) === view))) for (const w of kinds) if (v !== w) assert.ok(tileDiff(same(view), v, w, haired) >= TILE_DIFF, `帽子 ${v} と ${w}（${view}）`);
  // 髪の無い顔では、かざりは描かない（3つともなしと同じ絵）
  for (const v of [8, 9, 10]) assert.equal(tileDiff(same(page('hat').view), 0, v, BASE), 0, `髪の無い顔の 帽子 ${v}`);
});

test('並べないタイル（shownOf）は比べない: うしろ髪のある顔のオールバック・髪の無い頭の髪かざりは、並べると「なし」と同じ絵', () => {
  const twins = [
    ['front', 15, { ...BASE, back: 3 }],
    ['front', 18, { ...BASE, back: 18 }],
    ['hat', 8, BASE],
    ['hat', 10, { ...BASE, front: 1 }],
  ];
  for (const [part, v, face] of twins) {
    assert.ok(!shownOf(face, part, countOf(part)).includes(v), `${part} ${v} を 並べて いる`);
    assert.equal(tileDiff({ ...page(part), views: undefined }, 0, v, face), 0, `${part} の 0 と ${v}`);
  }
  // 並べる顔では比べている（反例: 何も写らない範囲にすると、髪のある顔で並べる髪かざりが「同じ絵」になる）
  const blind = tileAudit([{ ...page('hat'), view: '0 -60 10 10', views: undefined }]);
  assert.equal(blind.pairs.hat, 0);
  for (const v of [8, 9, 10]) assert.ok(blind.faults.some((f) => f.pair[0] === 0 && f.pair[1] === v && has(f, 'front', 3)), `髪かざり ${v} を 比べて いない`);
});

test('点検を飛ばしていない: ページごとの、見分けられる組の数と比べた顔の数が、表のとおり', () => {
  const { pairs, bases } = audit();
  for (const p of tilePages()) {
    assert.equal(pairs[p.part], pairsIn(shownOf(BASE, p.part, countOf(p.part)).length), `${p.part}: 並べるタイルの、どの2つも比べている`);
    assert.equal(bases[p.part], tileSwaps(p).length, `${p.part}: 比べる顔の全部を見ている`);
  }
  // [既定の顔で見分けられる組の数, 比べた顔の数と合い印]。控えを取った時の種類の分が、減っていない・入れ替わっていない
  tally('tiles', '点検した量', (kinds) => Object.fromEntries(tilePages().map((p) => [p.part, [pairsIn(shownOf(BASE, p.part, countOf(p.part)).filter((v) => v < kinds[p.part]).length), markOf(tileSwaps(p).map((swaps) => swaps.map((s) => s.join(' ')).join(' + ')).filter((item) => old(kinds, item)))]])));
});

test('どのページでも、ほかのパーツを1つ付けた顔・微調整を端にした顔で、見分けられるタイルが同じ絵にならない', () => {
  const { faults } = audit();
  assert.equal(faults.length, 0, `見分けられないタイルが ${faults.length} 組:\n${faults.slice(0, 12).map(show).join('\n')}`);
});

test('おまかせの顔は、選んだ番号のまま絵になる（組み合わせの決まり wornFace を通しても変わらない＝印の付いたタイルと絵が食いちがわない）', () => {
  let seed = 20261225;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 20000; i++) {
    const face = randomFace(rand);
    assert.equal(wornFace(face), face, `おまかせ ${i} 番目: ${faceId(face)} は、描く顔と 番号が ちがう`);
  }
  // 反例: 坊主にリボンは、描く顔でかざりが外れる（上の確かめが効く相手がある）
  const bare = { ...BASE, front: 1, hat: 8 };
  assert.equal(wornFace(bare).hat, 0);
});

// ---- タイルは、選ぶ物を主役に写す（タイル①・②） ----
const tile1Name = (part) => tilePages().find((p) => p.part === part).title;
let tile1Hides;
const hides = () => (tile1Hides ??= tileHides());
let tile1Cuts;
const cuts = () => (tile1Cuts ??= tileCuts());
const pct = (v) => `${(v * 100).toFixed(1)}%`;
const showHide = (h) => `${tile1Name(h.page)}のタイル ${h.tile} は、${h.part} ${h.kind} の顔で ${pct(h.lost)} かくれる`;
const showCut = (c) => `${tile1Name(c.page)}のタイル ${c.tile} は、${c.side} の外へ ${pct(c.cut)} 切れる`;
/** 真珠と肌の明るさの差（銀の輪の RING_STANDS と同じ） */
const TILE1_PEARL_STANDS = 28;
/** 「なし」のあるページ（なしは、測る物が無い） */
const WITH_NONE = ['front', 'back', 'brow', 'nose', 'cheek', 'mole', 'line', 'beard', 'glasses', 'hat', 'earring'];
/** 決まりに合わない、ひとつ前の範囲と外すパーツ。反例に使う */
const OLD_PAGES = {
  back: { view: '4 0 92 92', hide: ['hat'] },
  shape: { view: '18 20 64 64', hide: [] },
  earring: { view: '58 41 34 34', hide: ['glasses', 'hat'] },
  wear: { view: '24 50 52 52', hide: [] },
};
const oldPage = (part) => ({ ...page(part), views: undefined, ...OLD_PAGES[part] });

test('タイル①「かくれない」: 外していないほかのパーツをどの種類に替えても、選ぶ物がかくれない（理由つきの例外 COVERS のほか）', () => {
  const faults = hideFaults(hides());
  assert.equal(faults.length, 0, `選ぶ物が かくれるタイルが ${faults.length} 組:\n${faults.slice(0, 12).map(showHide).join('\n')}`);
});

test('タイル①: 全ページの全タイル × 外していない全パーツの全種類を測っている（測らないのは「なし」と、髪かざり × 前髪だけ）', () => {
  const PARTS = tilePages().map((p) => p.part);
  const got = new Map();
  for (const h of hides()) got.set(h.page, (got.get(h.page) ?? 0) + 1);
  for (const p of tilePages()) {
    const shown = PARTS.filter((part) => part !== p.part && !(p.hide ?? []).includes(part));
    const kinds = shown.reduce((sum, part) => sum + countOf(part) - 1, 0);
    const tiles = countOf(p.part) - (WITH_NONE.includes(p.part) ? 1 : 0);
    // 髪に留めるかざり3種は、前髪を替えた顔では測らない（留める場所が替わる）
    const pins = p.part === 'hat' ? 3 * (countOf('front') - 1) : 0;
    assert.equal(got.get(p.part), tiles * kinds - pins, `${p.part} のページ`);
  }
});

test('タイル①の検査が効いている: 直す前の範囲と外すパーツに戻すと、服 × 長い髪・りんかく × うしろ髪・みみかざり × うしろ髪がかくれる', () => {
  const old = (part) => hideFaults(tileHides([oldPage(part)]));
  const wear = old('wear');
  const long = wear.filter((f) => f.part === 'back' && f.kind === 7);
  assert.equal(long.length, countOf('wear'), '長い髪（7）で、どの服も かくれる');
  const shape = old('shape');
  for (const [part, kind] of [['back', 7], ['front', 29], ['hat', 1], ['beard', 7], ['glasses', 8]]) assert.ok(shape.some((f) => f.part === part && f.kind === kind), `りんかく × ${part} ${kind}`);
  assert.ok(old('earring').some((f) => f.part === 'back' && f.kind === 7), 'みみかざり × うしろ髪（耳が かくれて、髪の上に 浮く）');
  // うしろ髪のページで、ひげ・服を外さないと、えりあしがかくれる
  const back = hideFaults(tileHides([{ ...page('back'), hide: ['hat'] }]));
  for (const [part, kind] of [['beard', 7], ['wear', 5]]) assert.ok(back.some((f) => f.part === part && f.kind === kind && f.tile === 1), `えりあし × ${part} ${kind}`);
  // 例外は、決めた割合をこえたら効かない
  const [cover] = COVERS;
  const at = (lost) => ({ page: cover.page, part: cover.part, kind: 1, tile: 1, lost });
  assert.deepEqual([at(HIDE_MAX), at(cover.max), at(cover.max + 0.01)].map((h) => hideFaults([h]).length), [0, 0, 1]);
});

test('タイル②「切れない」: 選ぶ物が、タイルのどの辺の外へも切れない（理由つきの例外 TRIMS のほか）', () => {
  const faults = cutFaults(cuts());
  assert.equal(faults.length, 0, `切れるタイルが ${faults.length} 組:\n${faults.slice(0, 12).map(showCut).join('\n')}`);
  const tiles = tilePages().reduce((sum, p) => sum + countOf(p.part) - (WITH_NONE.includes(p.part) ? 1 : 0), 0);
  assert.equal(cuts().length, tiles * 4, '全タイルの 4つの辺を 測っている（なし のほか）');
});

test('タイル②の検査が効いている: 直す前の範囲だと、おだんごの上・輪郭の頭の上・服の下が切れる。あごの先が切れる範囲も拾う', () => {
  const old = (part, over = OLD_PAGES[part]) => cutFaults(tileCuts([{ ...page(part), views: undefined, ...over }]));
  for (const tile of [15, 34]) assert.ok(old('back').some((f) => f.tile === tile && f.side === 'top' && f.cut > 0.2), `おだんご ${tile} の上`);
  assert.ok(old('front', { view: '10 0 80 80' }).some((f) => f.tile === 14 && f.side === 'top'), 'つんつん の上');
  assert.equal(old('shape').filter((f) => f.side === 'top').length, countOf('shape'), '頭の上');
  assert.equal(old('wear').filter((f) => f.side === 'bottom').length, countOf('wear'), '服の下');
  assert.ok(old('shape', { view: '15 6 70 70' }).some((f) => f.tile === 7 && f.side === 'bottom'), 'おもなが の あごの先');
  const [trim] = TRIMS;
  const at = (cut, side = trim.sides[0]) => ({ page: trim.page, tile: trim.tiles[0], side, cut });
  assert.deepEqual([at(CUT_MAX), at(trim.max), at(trim.max + 0.01), at(0.02, 'top')].map((c) => cutFaults([c]).length), [0, 0, 1, 1]);
});

test('タイル①②の理由つきの例外（COVERS・TRIMS）は、どれも実際に起きている（使われない行を残さない）', () => {
  const [hid, cut] = [hideFaults(hides(), []), cutFaults(cuts(), [])];
  for (const c of COVERS) assert.ok(hid.length > hideFaults(hides(), [c]).length, `使われていない例外: ${c.page} × ${c.part}（${c.why}）`);
  for (const t of TRIMS) assert.ok(cut.length > cutFaults(cuts(), [t]).length, `使われていない例外: ${t.page} の ${t.sides.join('・')}（${t.why}）`);
});

test('ふくのタイルに、口・ほくろが写らない（口の高さ・大きさ・輪郭をどう変えた顔でも。パーカーもほかの服と同じ範囲: フードは肩の上に低くのるので、範囲の中に入る）', () => {
  const seen = (over = {}, tile = 0) => {
    const out = [];
    const p = { ...page('wear'), ...over };
    for (let mouthY = 0; mouthY < countOf('mouthY'); mouthY++) {
      for (const mouthSize of [0, 3, countOf('mouthSize') - 1]) {
        for (let shape = 0; shape < countOf('shape'); shape++) {
          const face = { ...BASE, mouth: 3, mole: 7, mouthY, mouthSize, shape };
          const layers = tileLayers(p, tile, face);
          if (layers.has('mouth') || layers.has('mole')) out.push([mouthY, mouthSize, shape].join(' '));
        }
      }
    }
    return { out };
  };
  assert.deepEqual(seen().out, []);
  assert.deepEqual(seen({}, 5).out, []);
  // 反例: 口の高さを外さないと、口を下げた顔で口の下がタイルの上のはしに写る
  assert.ok(seen({ hide: page('wear').hide.filter((part) => part !== 'mouthY') }).out.some((face) => face.startsWith('6 ')));
});

test('どのタイルでも、目がふちで半分に切れない（全ページ。目の種類の全部 × 間・大きさ・高さ・傾きの両はしと標準。目が丸ごと入るか、まったく入らない）', () => {
  const EYES = ['eyeR', 'eyeL'];
  const steps = (part) => [0, 3, countOf(part) - 1];
  const poses = [];
  for (const eyeGap of steps('eyeGap')) for (const eyeSize of steps('eyeSize')) for (const eyeY of steps('eyeY')) for (const eyeTilt of steps('eyeTilt')) poses.push({ eyeGap, eyeSize, eyeY, eyeTilt });
  /** 目の画素がタイルのふちに接する顔 */
  const cutBy = (p) => {
    const out = [];
    for (let eye = 0; eye < countOf('eye'); eye++) {
      // そのタイルだけ別の範囲で写すタイルも見る（髪かざりは、髪のある顔で）
      const tiles = p.part === 'eye' ? [eye] : [0, ...Object.keys(p.views ?? {}).map(Number)];
      for (const pose of poses) for (const tile of tiles) if (tileEdges(p, tile, EYES, { ...BASE, front: p.part === 'hat' ? 26 : 0, ...pose, eye })) out.push(`タイル ${tile} 目 ${eye} ${JSON.stringify(pose)}`);
    }
    return out;
  };
  for (const p of tilePages()) {
    const bad = cutBy(p);
    assert.equal(bad.length, 0, `${p.title}のタイルで 目が 切れる顔が ${bad.length}: ${bad.slice(0, 3).join(' / ')}`);
  }
  assert.ok(cutBy({ ...page('earring'), view: '61 44 26 26', hide: ['glasses', 'hat', 'back', 'front', 'beard'] }).length > 0, '反例: 目が 左の はしに かかる 範囲');
  assert.ok(cutBy({ ...page('mouth'), hide: ['glasses', 'back', 'beard'] }).length > 0, '反例: 口のページで 目の高さ・大きさを 外さない');
  // まゆも、目の間かくの両はしで切れない（反例: 間かくを外さない）
  const browCut = (p) => Array.from({ length: countOf('brow') }, (_, v) => v).filter((v) => steps('eyeGap').some((eyeGap) => tileEdges(p, v, ['browR', 'browL'], { ...BASE, eyeGap })));
  assert.deepEqual(browCut(page('brow')), []);
  assert.ok(browCut({ ...page('brow'), hide: ['glasses', 'hat', 'front', 'back', 'beard'] }).length > 0);
  // みみかざりは、目がまったく写らない
  for (const pose of poses) assert.ok(!EYES.some((key) => tileLayers(page('earring'), 1, { ...BASE, ...pose, eye: 8 }).has(key)));
});

test('真珠は玉の白さで見える: どの肌の上でも玉か右下の影がはっきり違う明るさ（明るい肌の耳にとけない）・影は玉より暗く、線で一周かこまない・影を落とす紙は玉1枚だけ', () => {
  const luma = (h) => [0.299, 0.587, 0.114].reduce((sum, k, i) => sum + k * parseInt(h.slice(1 + i * 2, 3 + i * 2), 16), 0);
  /** 肌の全部で見た、地との明るさの差（色のうちいちばん差の大きい物）のいちばん小さい値 */
  const stands = (colors) => Math.min(...SKINS.map((skin) => Math.max(...colors.map((c) => Math.abs(luma(c) - luma(skin))))));
  const right = earring(5, 76, 58).slice(0, 2);
  const [ball, shade] = right;
  assert.ok(shade.f && !shade.s && luma(shade.f) < luma(ball.f) - 40, `${ball.f} と ${shade.f}`);
  assert.ok(stands([ball.f, shade.f]) > TILE1_PEARL_STANDS, `${stands([ball.f, shade.f]).toFixed(0)}`);
  assert.ok(stands(['#ece5d5']) < TILE1_PEARL_STANDS / 2, `反例: ふちも 影も 無い、直す前の 玉の色 ${stands(['#ece5d5']).toFixed(0)}`);
  assert.deepEqual(right.map((s) => s.lift), [undefined, 0]);
});

// ---- タイルは、選ぶ物を主役に写す（タイル③・④） ----
/** 決まりに合わない範囲・外すパーツ。反例に使う */
const TILE2_OLD = {
  front: { view: '8 -7 84 84', hide: ['hat'] },
  back: { view: '-2 -9 104 104', hide: ['hat', 'beard', 'wear'] },
  shape: { view: '15 11 70 70', hide: ['back', 'front', 'hat', 'glasses', 'beard'] },
  ear: { view: '56 33 30 30', hide: ['back', 'front', 'hat', 'glasses', 'earring', 'beard', 'eye', 'eyeSize', 'wear'] },
  eye: { view: '33 33.3 34 34', hide: ['glasses', 'hat', 'front', 'back', 'beard', 'eyeGap', 'wear'] },
  brow: { view: '32 28.5 36 36', hide: ['glasses', 'hat', 'front', 'back', 'beard', 'eyeGap', 'wear'] },
  nose: { view: '35 42.6 30 30', hide: ['glasses', 'hat', 'front', 'back', 'beard', 'eye', 'eyeSize', 'wear'] },
  mouth: { view: '37 51.6 26 26', hide: ['glasses', 'back', 'beard', 'eye', 'eyeSize', 'eyeY', 'wear'] },
  cheek: { view: '24 31 52 52', hide: ['glasses', 'hat', 'back', 'front', 'beard'] },
  mole: { view: '29 38 42 42', hide: ['glasses', 'hat', 'back', 'front', 'beard', 'line'] },
  line: { view: '24 25 52 52', hide: ['glasses', 'hat', 'back', 'front', 'beard'] },
  beard: { view: '26 41 48 48', hide: ['glasses', 'hat', 'back'] },
  glasses: { view: '27 27.6 46 46', hide: ['hat', 'front', 'back'] },
  hat: { view: '4 -9 92 92', hide: [] },
  earring: { view: '65 43 23 23', hide: ['glasses', 'hat', 'back', 'front', 'beard', 'eye', 'eyeSize', 'wear'] },
  wear: { view: '19 68 62 62', hide: ['back', 'front', 'beard', 'hat', 'glasses', 'earring', 'mouth', 'mouthY', 'mole'] },
};
const tile2Old = (part) => ({ ...page(part), views: undefined, ...TILE2_OLD[part] });
/** 付けている物の多い顔2人（ロング・ぱっつん・めがね・ひげ・パーカー／ツーブロック・キャップ・しかく・ひげ・耳かざり・スーツ）・あごの長い顔・微調整をはしにした顔2人 */
const TILE2_FACES = [
  { front: 3, back: 7, wear: 5, wearColor: 4, hairColor: 2, glasses: 1, beard: 2 },
  { front: 25, hat: 1, wear: 11, shape: 4, beard: 5, earring: 3 },
  { shape: 7, beard: 7, ear: 2, wear: 11, earring: 4, mole: 3, bg: 3 },
  { front: 14, back: 18, brow: 12, line: 5, cheek: 6, mole: 7, nose: 8, ear: 2, shape: 9, mouth: 9, eye: 8, wear: 17, browY: 0, eyeY: 0, eyeGap: 6, eyeSize: 6, eyeTilt: 6, noseY: 6, noseSize: 6, mouthY: 0, mouthSize: 6 },
  { front: 33, back: 12, brow: 8, line: 3, cheek: 3, nose: 5, ear: 1, shape: 8, mouth: 10, eye: 18, wear: 5, browY: 6, browTilt: 6, eyeY: 6, eyeGap: 0, eyeSize: 6, eyeTilt: 0, noseY: 0, noseSize: 6, mouthY: 6, mouthSize: 6 },
].map((face) => ({ ...BASE, ...face }));
const tile2Cross = (...lists) => lists.reduce((all, list) => all.flatMap((a) => list.map((b) => ({ ...a, ...b }))), [{}]);
const tile2Ends = (part) => [0, countOf(part) - 1].map((v) => ({ [part]: v }));
const tile2All = (part) => Array.from({ length: countOf(part) }, (_, v) => ({ [part]: v }));
/** 選ぶ物の大きさ・置き場所を変える物の、全部の組 */
const TILE2_POSES = {
  eye: tile2Cross(...['eyeSize', 'eyeTilt', 'eyeY', 'eyeGap'].map(tile2Ends)),
  brow: tile2Cross(...['browY', 'browTilt', 'eyeY', 'eyeGap'].map(tile2Ends)),
  nose: tile2Cross(...['noseY', 'noseSize'].map(tile2Ends)),
  mouth: tile2Cross(...['mouthY', 'mouthSize'].map(tile2Ends)),
  line: tile2Cross(...['eyeY', 'eyeGap'].map(tile2Ends)),
  cheek: tile2Ends('eyeY'),
  mole: tile2Cross(...['eyeY', 'mouthY'].map(tile2Ends)),
  glasses: tile2Cross(...['eyeY', 'eyeGap'].map(tile2Ends)),
  earring: tile2All('ear'),
  back: tile2All('front'),
  hat: [...tile2All('back').map((b) => ({ front: 3, ...b })), ...tile2All('front').slice(2)],
};
const tile2Shapes = tile2All('shape').map((s) => ({ front: 3, ...s }));

test('タイル③「主役」: 選ぶ物が大きく（はばの下限 WIDE_MIN）、まん中近くに写る', () => {
  const wide = (p) => tileWide(p);
  for (const [part, min] of Object.entries(WIDE_MIN)) assert.ok(wide(page(part)) >= min, `${tile1Name(part)}: はば ${pct(wide(page(part)))}（下限 ${pct(min)}）`);
  // 反例: 直す前の範囲では小さい
  for (const part of ['nose', 'ear', 'earring', 'eye', 'mouth', 'cheek']) assert.ok(wide(tile2Old(part)) < WIDE_MIN[part], `${part} の 直す前: ${pct(wide(tile2Old(part)))}`);
  // まん中近く: 全部の種類を囲む四角の中心（ほくろは、置き場所のちがいがそのまま種類のちがい）
  for (const part of Object.keys(WIDE_MIN)) {
    const frames = Array.from({ length: countOf(part) }, (_, v) => tileFrame(page(part), v)).filter(Boolean);
    const mid = (a, b) => (Math.min(...frames.map((f) => f[a])) + Math.max(...frames.map((f) => f[b]))) / 2;
    for (const [axis, at] of [['横', mid('left', 'right')], ['縦', mid('top', 'bottom')]]) assert.ok(at > 0.25 && at < 0.75, `${tile1Name(part)}の ${axis}の 中心 ${pct(at)}`);
  }
});

test('タイル③: 髪に留めるかざり（リボン・ヘアピン・花かざり）は寄って写す（はばがタイルの2割以上。直す前は 1〜2割）', () => {
  for (const v of [8, 9, 10]) {
    const wideOf = (p) => { const f = tileFrame(p, v); return f.right - f.left; };
    assert.ok(wideOf(page('hat')) >= 0.2, `かざり ${v}: ${pct(wideOf(page('hat')))}`);
    assert.ok(wideOf(page('hat')) > 1.8 * wideOf(tile2Old('hat')), `かざり ${v} は 直す前の 1.8 倍 より 大きい`);
  }
});

test('タイル③: いちばん大きい・長い種類でも、ふちまでの余白が 4% 残る（輪郭10種 × 微調整の両はし × 髪）', () => {
  const thin = (p, faces) => {
    const out = [];
    for (let v = 0; v < countOf(p.part); v++) for (const face of faces) for (const side of thinSides(p, v, face)) out.push(`${p.part} ${v} の ${side}（${faceId(face ?? BASE)}）`);
    return out;
  };
  for (const p of tilePages()) {
    if (p.part === 'bg') continue;
    const faces = [undefined, ...TILE2_FACES, ...[...tile2Shapes, ...(TILE2_POSES[p.part] ?? [])].map((face) => ({ ...BASE, ...face }))];
    const bad = thin(p, faces);
    assert.equal(bad.length, 0, `余白が 足りない タイルが ${bad.length}: ${bad.slice(0, 5).join(' / ')}`);
  }
  // 反例: 直す前の範囲
  const old = (part) => thin(tile2Old(part), [undefined, ...TILE2_FACES]).map((s) => s.split('（')[0]);
  for (const [part, want] of [['back', 'back 18 の top'], ['front', 'front 14 の top'], ['shape', 'shape 7 の bottom'], ['beard', 'beard 7 の bottom'], ['hat', 'hat 5 の left'], ['hat', 'hat 16 の right'], ['glasses', 'glasses 1 の left']]) assert.ok(old(part).includes(want), want);
});

test('タイル④「関係ない物を写さない」: 写ってよい層（SCENES）のほかは写らず、手がかりはふちで切れない（比べた全部の顔 ＋ いろいろ付けた顔）', () => {
  const show = (s) => `${tile1Name(s.page)}のタイル ${s.tile} に ${s.layer} が ${s.edge ? 'ふちで 切れて 写る' : '写る'}`;
  const { strays } = audit();
  assert.equal(strays.length, 0, strays.slice(0, 8).map(show).join('\n'));
  const over = (p) => TILE2_FACES.flatMap((face) => Array.from({ length: countOf(p.part) }, (_, v) => v).flatMap((v) => tileStrays(p, v, face)));
  for (const p of tilePages()) {
    const bad = over(p);
    assert.equal(bad.length, 0, bad.slice(0, 8).map(show).join('\n'));
    if (p.part !== 'bg') assert.ok(SCENES[p.part], `${p.part} の 表が 無い`);
  }
  // 反例: 直す前は、はいけい・うしろがみ・みみかざり・ふくのほかの全ページで、関係ない物が写る
  const old = (part) => new Set(over(tile2Old(part)).map((s) => `${s.layer}${s.edge ? ' 切れ' : ''}`));
  for (const [part, ...layers] of [
    ['front', 'beard', 'glassesR'],
    ['shape', 'wearBehind'],
    ['ear', 'eyeR'],
    ['eye', 'mouth'],
    ['brow', 'mouth'],
    ['nose', 'mouth', 'neck'],
    ['mouth', 'neck'],
    ['cheek', 'earring', 'ears', 'wearBehind'],
    ['mole', 'wearBehind'],
    ['line', 'earring', 'wearBehind'],
    ['beard', 'earring', 'wearUnder', 'hairShaved', 'ears 切れ'],
    ['glasses', 'beard'],
    ['hat', 'beard'],
  ]) for (const layer of layers) assert.ok(old(part).has(layer), `反例: ${part} に ${layer}`);
});

test('タイルごとの範囲（views）は、ページの範囲より広くしない。髪に留めるかざりには必ずあり、どれも実在する番号', () => {
  const got = Object.fromEntries(tilePages().filter((p) => p.views).map((p) => [p.part, Object.keys(p.views).map(Number)]));
  assert.deepEqual(Object.keys(got), ['line', 'hat']);
  assert.ok(got.line.includes(3));
  for (const hat of PINNED_HATS) assert.ok(got.hat.includes(hat), `髪に留めるかざり ${hat} に、寄った範囲が無い（src/core/spec.ts の views）`);
  for (const p of tilePages()) for (const [v, view] of Object.entries(p.views ?? {})) {
    assert.ok(Number(v) < countOf(p.part));
    assert.notEqual(view, p.view);
    assert.ok(Number(view.split(' ')[2]) <= Number(p.view.split(' ')[2]), `${p.part} ${v}: ページの範囲より広い（小さく写る）`);
    assert.equal(tileView(p, Number(v)), view);
  }
});
