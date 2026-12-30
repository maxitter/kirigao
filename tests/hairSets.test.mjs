// 役割: 「かみがた」の一覧（hairSets.ts）の契約テスト。どの髪型も選んだとおりに絵になる・同じ物が2つ無い・印（hairSetOf）がいまの絵と合う。
// 使い方: node --test tests/hairSets.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';


const { BASE, countOf, faceId } = await import('../src/core/code.ts');
const { HAIR_SETS, pickHairSet, withHairSet, hairSetOf } = await import('../src/core/hairSets.ts');
const { pickFace, wornFace } = await import('../src/core/pairs.ts');

const every = (part) => Array.from({ length: countOf(part) }, (_, v) => v);

test('一覧: 48種（4列で12段。最後の段に空きを作らない）・名前も組も重ならない・番号は種類の数の内', () => {
  assert.equal(HAIR_SETS.length, 48);
  assert.equal(HAIR_SETS.length % 4, 0);
  assert.equal(new Set(HAIR_SETS.map((s) => s.name)).size, HAIR_SETS.length);
  assert.equal(new Set(HAIR_SETS.map((s) => `${s.front}-${s.back}`)).size, HAIR_SETS.length);
  for (const s of HAIR_SETS) {
    assert.ok(Number.isInteger(s.front) && s.front >= 0 && s.front < countOf('front'), s.name);
    assert.ok(Number.isInteger(s.back) && s.back >= 0 && s.back < countOf('back'), s.name);
    assert.ok(s.name.length > 0 && s.name.length <= 9, `${s.name}: 名前は 9 文字まで`);
  }
});

test('どの髪型も、選んだとおりに絵になる: 組み合わせの決まり（wornFace）を通しても前髪・うしろ髪が変わらない（反例: 坊主 × ロングは変わる）', () => {
  const bad = [];
  HAIR_SETS.forEach((s, i) => {
    const worn = wornFace(withHairSet(BASE, i));
    if (worn.front !== s.front || worn.back !== s.back) bad.push(`${s.name}: 選んだ ${s.front}-${s.back}・絵 ${worn.front}-${worn.back}`);
  });
  assert.deepEqual(bad, []);
  const broken = wornFace({ ...BASE, front: 1, back: 7 });
  assert.notEqual(broken.back, 7);
});

test('選ぶと、前髪とうしろ髪だけが替わる（色・かぶり物・ほかのパーツはそのまま）。もとの顔は書きかえない', () => {
  const from = { ...BASE, front: 3, back: 7, hat: 9, eye: 4, hairColor: 5, wear: 5, glasses: 2, mouthY: 5 };
  const id = faceId(from);
  HAIR_SETS.forEach((s, i) => {
    assert.deepEqual(withHairSet(from, i), { ...from, front: s.front, back: s.back }, s.name);
  });
  assert.equal(faceId(from), id);
});

test('印: 選んだ髪型に印が付く（どの髪・どのかぶり物の顔から選んでも）', () => {
  const bad = [];
  for (const front of every('front')) {
    for (const back of every('back')) {
      for (const hat of [0, 1, 8]) {
        const from = { ...BASE, front, back, hat };
        HAIR_SETS.forEach((s, i) => {
          if (hairSetOf(withHairSet(from, i)) !== i) bad.push(`${front}-${back}-${hat} から ${s.name}`);
        });
      }
    }
  }
  assert.deepEqual(bad.slice(0, 8), []);
});

test('印はいまの絵に合わせる: かくれたアフロ（マッシュ × アフロ）はマッシュ。まえがみ・うしろがみで細かく変えた髪は印なし（-1）', () => {
  const at = (name) => HAIR_SETS.findIndex((s) => s.name === name);
  // アフロを選んだあと前髪でマッシュを選ぶ → 絵はマッシュ（うしろ髪は描かれない）
  const hidden = pickFace(withHairSet(BASE, at('アフロ')), 'front', 11);
  assert.deepEqual([hidden.front, hidden.back], [11, 18]);
  assert.equal(hairSetOf(hidden), at('マッシュ'));
  // 一覧に無い組: マッシュ × ロング
  assert.equal(hairSetOf({ ...BASE, front: 11, back: 7 }), -1);
  // 前髪「なし」× ロングはオールバックの上の髪で描く。一覧にオールバック × ロングは無い
  assert.equal(hairSetOf({ ...BASE, front: 0, back: 7 }), -1);
  // 一覧にある組は、まえがみ・うしろがみのページで作っても印が付く
  assert.equal(hairSetOf(pickFace(pickFace(BASE, 'front', 3), 'back', 3)), at('ボブ'));
});

// ---- かみがたのページ（spec.ts の kind 'sets'）と、そのタイルの絵 ----
test('押したあとの顔（pickHairSet）: 印の付いた髪型を押しても顔は変わらない（同じ顔をそのまま返す。かくれたアフロの番号も残る）。ほかは withHairSet と同じ', () => {
  const at = (name) => HAIR_SETS.findIndex((s) => s.name === name);
  const hidden = pickFace(withHairSet(BASE, at('アフロ')), 'front', 11);
  assert.equal(hairSetOf(hidden), at('マッシュ'));
  assert.equal(pickHairSet(hidden, at('マッシュ')), hidden);
  assert.deepEqual([hidden.front, hidden.back], [11, 18]);
  // 反例: withHairSet はうしろ髪の番号を 0 に書きかえる（絵は同じなのに顔が変わる = 履歴が 1 件増える）
  assert.notEqual(faceId(withHairSet(hidden, at('マッシュ'))), faceId(hidden));
  assert.equal(faceId(wornFace(withHairSet(hidden, at('マッシュ')))), faceId(wornFace(hidden)));
  HAIR_SETS.forEach((s, i) => {
    const from = withHairSet(BASE, (i + 1) % HAIR_SETS.length);
    assert.deepEqual(pickHairSet(from, i), withHairSet(from, i), s.name);
    assert.equal(pickHairSet(withHairSet(BASE, i), i).front, s.front);
  });
});

test('印と絵（前髪 × うしろ髪 × かぶり物の全部の組）: 印の付いた髪型のタイルを押した絵はいまの絵と同じ。印なしの顔では、どの髪型を押しても絵が変わる', () => {
  const bad = [];
  for (const front of every('front')) {
    for (const back of every('back')) {
      for (const hat of [0, 1, 8]) {
        const face = { ...BASE, front, back, hat };
        const now = faceId(wornFace(face));
        const i = hairSetOf(face);
        assert.ok(Number.isInteger(i) && i >= -1 && i < HAIR_SETS.length);
        if (i >= 0) {
          if (faceId(wornFace(withHairSet(face, i))) !== now) bad.push(`印 ${HAIR_SETS[i].name} の 絵が いまの絵と ちがう: ${front}-${back}-${hat}`);
        } else {
          const same = HAIR_SETS.findIndex((_, k) => faceId(wornFace(withHairSet(face, k))) === now);
          if (same >= 0) bad.push(`印なし なのに ${HAIR_SETS[same].name} が いまの絵と 同じ: ${front}-${back}-${hat}`);
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 8), []);
});

const { CATEGORIES, hairSetTileFace } = await import('../src/core/spec.ts');
const { cutFaults, SIDES, TILE_DIFF, TILE_PX, tileCuts, tileDiff, tilePages } = await import('../src/audit/auditTiles.ts');
const { isInk, paint } = await import('../src/audit/auditPaint.ts');
const { faceArt } = await import('../src/core/draw.ts');

const hairPages = CATEGORIES.find((c) => c.key === 'hair').pages;
const [page] = hairPages;
const at = (name) => HAIR_SETS.findIndex((s) => s.name === name);
const boxOf = (view) => {
  const [x, y, span] = view.split(' ').map(Number);
  return { x, y, span };
};

/** 範囲 box を 1単位 res 画素で塗り、画素ごとの「いちばん上の紙の層と色 ＋ その上の半透明の印」を番号にする。auditTiles.ts の look と同じ塗り方（下のテストで、同じ数が出ることを確かめる） */
const ids = new Map();
const idOf = (key) => ids.get(key) ?? (ids.set(key, ids.size), ids.get(key));
function look(face, box, res) {
  const art = faceArt(face);
  const sheets = [];
  for (const g of art.groups) {
    for (const s of g.shapes) {
      const [f, l] = [s.f, s.s].map((c) => (isInk(c) ? c : undefined));
      const mark = s.o !== undefined && s.o < 1;
      for (const [shape, color] of f && l && f !== l ? [[{ ...s, s: undefined }, f], [{ ...s, f: undefined }, l]] : f ?? l ? [[s, f ?? l]] : []) {
        sheets.push({ id: idOf(`${g.key} ${color} ${mark ? s.o : 1}`), mark, group: { ...g, shapes: [shape] } });
      }
    }
  }
  const p = paint({ ...art, groups: sheets.map((s) => s.group) }, res, box);
  const ground = idOf(`背景 ${art.bg}`);
  const out = Array.from(p.top, (k) => (k < 0 ? ground : sheets[k].id));
  sheets.forEach(({ id, mark }, k) => {
    if (!mark) return;
    for (let i = 0; i < out.length; i++) if (p.marks[k][i] && k > p.top[i]) out[i] = idOf(`${out[i]} + ${id}`);
  });
  return out;
}
const tileLook = (face, view) => look(face, boxOf(view), TILE_PX / boxOf(view).span);
const differ = (a, b) => a.reduce((n, v, i) => n + (v === b[i] ? 0 : 1), 0);

/** 比べる顔: 既定・輪郭と髪の色を替えた顔・髪のうしろや手前に重なる物を付けた顔 */
const FACES = {
  '既定の顔': BASE,
  '面長・髪 0': { ...BASE, shape: 7, hairColor: 0 },
  'ほおの広い輪郭・髪 5': { ...BASE, shape: 4, hairColor: 5 },
  '帽子・ひげ・めがね・服・大きい耳': { ...BASE, shape: 9, hairColor: 3, ear: 2, hat: 5, beard: 7, glasses: 8, wear: 5, earring: 1 },
};

test('かみのページはセット（かみがた）・まえがみ・うしろがみの3つ。セットは最初で、名前は HAIR_SETS と同じ並び', () => {
  assert.deepEqual(hairPages.map((p) => [p.kind, p.title]), [['sets', 'セット'], ['tiles', 'まえがみ'], ['tiles', 'うしろがみ']]);
  assert.deepEqual(page.names, HAIR_SETS.map((s) => s.name));
  assert.equal(page.names.length, 48);
  assert.equal(page.view, '-4.6 -13.9 109.2 109.2');
  assert.deepEqual(page.hide, ['hat', 'beard', 'wear']);
});

test('かみがたのタイルの顔: 選んだあとの顔（withHairSet）から、髪をかくすパーツだけを外した顔。もとの顔は書きかえない', () => {
  const from = FACES['帽子・ひげ・めがね・服・大きい耳'];
  const id = faceId(from);
  HAIR_SETS.forEach((s, i) => assert.deepEqual(hairSetTileFace(from, page, i), { ...from, front: s.front, back: s.back, hat: 0, beard: 0, wear: 0 }, s.name));
  assert.equal(faceId(from), id);
});

test('このテストの塗り方は、タイルの点検（auditTiles.ts）と同じ: うしろがみのタイルで、ちがう画素の数が tileDiff と同じ', () => {
  const back = tilePages().find((p) => p.part === 'back');
  const bare = (face, v) => ({ ...face, back: v, hat: 0, beard: 0, wear: 0, earring: 0 });
  // 前髪 3 は、どのうしろ髪を選んでも替わらない（巻いた髪・サイドだけのほか）
  for (const face of Object.values(FACES)) {
    for (const [v, w] of [[0, 1], [7, 8], [15, 34], [12, 32], [3, 4], [5, 5]]) {
      const base = { ...face, front: 3 };
      assert.equal(differ(tileLook(bare(base, v), back.view), tileLook(bare(base, w), back.view)), tileDiff(back, v, w, base), `うしろがみ ${v} と ${w}`);
    }
  }
});

test('かみがたのタイル48枚は、どの2枚も見分けられる（既定の顔と、輪郭・髪の色・付けている物を替えた顔）。反例: 同じ髪型2枚は差 0', () => {
  const bad = [];
  let pairs = 0;
  for (const [who, face] of Object.entries(FACES)) {
    const pics = HAIR_SETS.map((_, i) => tileLook(hairSetTileFace(face, page, i), page.view));
    for (let v = 0; v < pics.length; v++) {
      for (let w = v + 1; w < pics.length; w++) {
        pairs++;
        const diff = differ(pics[v], pics[w]);
        if (diff < TILE_DIFF) bad.push(`${who}: ${HAIR_SETS[v].name} と ${HAIR_SETS[w].name}（ちがう 画素 ${diff}）`);
      }
    }
    assert.equal(differ(pics[at('ボブ')], tileLook(hairSetTileFace(face, page, at('ボブ')), page.view)), 0);
  }
  assert.equal(pairs, (4 * 48 * 47) / 2);
  assert.deepEqual(bad, []);
});

/** 髪（同じ顔をスキンヘッドにした絵とちがう画素）のうち、タイルの外へ出る割合。辺ごと。auditTiles.ts の tileCuts と同じ測り方 */
const WIDE = { x: -16, y: -16, span: 150 };
function hairCuts(view, face, i) {
  const { x, y, span } = boxOf(view);
  const res = TILE_PX / span;
  const [left, top] = [Math.ceil((x - WIDE.x) * res), Math.ceil((y - WIDE.y) * res)];
  const size = Math.ceil(WIDE.span * res) + 1;
  const box = { x: x - left / res, y: y - top / res, span: size / res };
  const pic = look(hairSetTileFace(face, page, i), box, res);
  const none = look(hairSetTileFace(face, page, at('スキンヘッド')), box, res);
  const out = { top: 0, bottom: 0, left: 0, right: 0 };
  let all = 0;
  pic.forEach((v, k) => {
    if (v === none[k]) return;
    const [px, py] = [(k % size) - left, Math.floor(k / size) - top];
    all++;
    if (py < 0) out.top++;
    if (py >= TILE_PX) out.bottom++;
    if (px < 0) out.left++;
    if (px >= TILE_PX) out.right++;
  });
  return all ? SIDES.map((side) => ({ page: 'かみがた', tile: i, side, cut: out[side] / all })) : [];
}

test('かみがたのタイルで、髪が上・左右で切れない（タイル② と同じしきい値）。反例: 直す前のうしろがみの範囲だとおだんごの上が切れる', () => {
  const faults = (view, face, i) => cutFaults(hairCuts(view, face, i), []).filter((c) => c.side !== 'bottom');
  const bad = [];
  for (const [who, face] of Object.entries(FACES)) {
    HAIR_SETS.forEach((s, i) => {
      if (s.name !== 'スキンヘッド') assert.equal(hairCuts(page.view, face, i).length, 4, `${s.name}: 髪が 写っている`);
      for (const c of faults(page.view, face, i)) bad.push(`${who}: ${s.name} の ${c.side} が ${(c.cut * 100).toFixed(1)}% 切れる`);
    });
  }
  assert.deepEqual(bad, []);
  for (const name of ['おだんご', 'ゆるおだんご']) assert.ok(faults('4 0 92 92', BASE, at(name)).some((c) => c.side === 'top'), name);
  // 測り方の突き合わせ: うしろがみの点検（tileCuts）でも、同じ範囲で同じ結果（おだんご 15・34 の上は切れない）
  const back = tilePages().find((p) => p.part === 'back');
  assert.deepEqual(tileCuts([back]).filter((c) => [15, 34].includes(c.tile) && c.side === 'top').map((c) => c.cut > 0.015), [false, false]);
});
