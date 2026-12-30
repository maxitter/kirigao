// 役割: 似顔絵を軽くする仕組み（使い回し memo.ts・draw.ts の控え・写らない図形を外す bounds.ts）の契約テスト。
//   「軽くしても結果は同じ」を守る: 違う引数を取り違えない・同じ中身には同じ物を返す・写る物を外さない。
// 使い方: node --test tests/reuse.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { memo } = await import('../src/core/memo.ts');
const { faceArt } = await import('../src/core/draw.ts');
const { matOf, seenArt } = await import('../src/core/bounds.ts');
const { BASE } = await import('../src/core/code.ts');
const { presetFace } = await import('../src/core/presets.ts');
const { CATEGORIES, tileFace, tileView, VIEW_SMALL, VIEW_WHOLE } = await import('../src/core/spec.ts');

test('memo: 同じ引数には同じ物を返し、違う引数は取り違えない（数と文字列・区切りの文字・undefined・オブジェクト）', () => {
  let calls = 0;
  const f = memo((...args) => ({ args, n: calls++ }));
  const o1 = {};
  const o2 = {};
  const cases = [[1], ['1'], [undefined], ['undefined'], [null], ['null'], [''], [], ['a|b', 'c'], ['a', 'b|c'], [o1], [o2], ['@1'], [1, 2], [12], [1, undefined]];
  const got = cases.map((args) => f(...args));
  assert.equal(new Set(got).size, cases.length, '違う引数に同じ結果を返した');
  cases.forEach((args, i) => assert.equal(f(...args), got[i], `同じ引数に別の物を返した: ${i}`));
  assert.equal(calls, cases.length);
});

test('memo: 上限を超えて捨てても、結果の中身は同じ', () => {
  const f = memo((a, b) => `${a}-${b}`, 4);
  for (let round = 0; round < 3; round++) for (let i = 0; i < 20; i++) assert.equal(f(i, 'x'), `${i}-x`);
});

test('faceArt: 同じ顔には同じ物を返す。中身は、使い回さずに作った物と同じ', () => {
  const a = faceArt(presetFace(3));
  assert.equal(faceArt({ ...presetFace(3) }), a);
  assert.notEqual(faceArt(presetFace(3), { blink: true }), a);
  // 範囲の外の番号でも、保存用の ID の桁のずれで別の顔と取り違えない（front 37 + back 2 と front 1 + back 38 は、ID の文字が同じ並びになる）
  const x = faceArt({ ...BASE, front: 37, back: 2 });
  const y = faceArt({ ...BASE, front: 1, back: 38 });
  assert.notEqual(x, y);
  assert.notDeepEqual(x.groups.map((g) => g.key), y.groups.map((g) => g.key));
});

test('faceArt: 1つのパーツだけ替えた顔は、関係のない層を使い回す（同じ Group を返す）', () => {
  const base = presetFace(5);
  const a = faceArt(base);
  const b = faceArt({ ...base, mouth: (base.mouth + 1) % 5 });
  const same = b.groups.filter((g) => a.groups.includes(g)).map((g) => g.key);
  const changed = b.groups.filter((g) => !a.groups.includes(g)).map((g) => g.key);
  assert.deepEqual(changed, ['mouth']);
  assert.ok(same.includes('head') && same.includes('hairFront') && same.includes('torso'));
});

test('seenArt: 全体を写すときは何も外さない。正方形でない・読めない view でも外さない', () => {
  for (let i = 0; i < 24; i++) {
    const art = faceArt(presetFace(i));
    for (const view of [' 33 34 34 40', '33 34 34 40', '33,34,34,34,1', 'a b c d', '0 0 0 0']) assert.equal(seenArt(art, view, 100).groups, art.groups, view);
    const whole = seenArt(art, VIEW_WHOLE, 320);
    assert.deepEqual(whole.groups.map((g) => g.shapes.length), art.groups.map((g) => g.shapes.length));
  }
});

test('seenArt: そのページで選ぶパーツの層は、タイルの写す範囲で必ず残る。同じ入力には同じ物を返す', () => {
  // ページのパーツ → その絵が入る層（どれか1つでも残っていればよい）
  const layersOf = { eye: ['eyeR', 'eyeL'], brow: ['browR', 'browL'], nose: ['nose'], mouth: ['mouth'], shape: ['head'], ear: ['ears'], glasses: ['glassesR', 'glassesL'], wear: ['torso'] };
  for (const c of CATEGORIES) {
    for (const p of c.pages) {
      if (p.kind !== 'tiles' || !layersOf[p.part]) continue;
      for (let i = 0; i < 24; i++) {
        // タイルと同じ顔で確かめる（選ぶ物を隠すパーツは、ページの決まりで外す）
        const face = tileFace({ ...presetFace(i), hat: 0 }, p, 1);
        const art = faceArt(face);
        const seen = seenArt(art, tileView(p, 1), 78);
        assert.equal(seenArt(art, tileView(p, 1), 78), seen);
        const keys = seen.groups.map((g) => g.key);
        assert.ok(layersOf[p.part].some((k) => keys.includes(k)), `${p.part} の層が外れた（見本 ${i}）: ${keys.join(' ')}`);
        // 外した後の層は、元の層の図形だけでできている（足したり並べ替えたりしない）
        for (const g of seen.groups) {
          const from = art.groups.find((o) => o.key === g.key);
          let at = -1;
          for (const s of g.shapes) {
            const next = from.shapes.indexOf(s, at + 1);
            assert.ok(next > at, `${g.key} の図形の並びが変わった`);
            at = next;
          }
        }
      }
    }
  }
  // 小さい写真の写し方でも、顔の中の層は残る
  const small = seenArt(faceArt(presetFace(0)), VIEW_SMALL, 40).groups.map((g) => g.key);
  for (const k of ['head', 'mouth', 'eyeR', 'eyeL']) assert.ok(small.includes(k), k);
});

test('faceArt: 置き場所の控えは、layout が読むパーツを全部鍵にしている（めがね・ほくろ・ひげ・鼻を替えた顔で、口と目の高さが layout と合う）', async () => {
  const { layout } = await import('../src/core/draw.ts');
  const base = { ...BASE, shape: 8, mouth: 9, mouthSize: 6, eyeY: 6 };
  const edits = [{}, { glasses: 7 }, { glasses: 7, beard: 3 }, { glasses: 7, beard: 3, mole: 7 }, { beard: 3, nose: 8, noseSize: 6 }, { mole: 7 }, { glasses: 1 }, {}];
  const seen = new Set();
  for (const edit of edits) {
    const face = { ...base, ...edit };
    const L = layout(face);
    const art = faceArt(face);
    const at = (key) => art.groups.find((g) => g.key === key)?.t.match(/translate\(([-\d.]+) ([-\d.]+)\) rotate/).slice(1).map(Number);
    assert.ok(Math.abs(at('mouth')[1] - L.mouthY) < 0.006, `口の高さが layout と合わない: ${JSON.stringify(edit)}`);
    assert.ok(Math.abs(at('eyeR')[1] - L.eyeY) < 0.006, `目の高さが layout と合わない: ${JSON.stringify(edit)}`);
    if (face.nose) assert.ok(Math.abs(at('nose')[1] - L.noseY) < 0.006, `鼻の高さが layout と合わない: ${JSON.stringify(edit)}`);
    seen.add(`${L.mouthY} ${L.eyeY} ${L.noseY}`);
  }
  assert.ok(seen.size >= 4, 'このテストの顔ぶれで、置き場所が変わっていない（鍵の取りこぼしを見つけられない）');
});

// ---- 使い回さずに作った物と比べる（draw.ts を、控えが空の別の物として読み直す） ----
let colds = 0;
const cold = async (face, opt) => (await import(`../src/core/draw.ts?cold=${colds++}`)).faceArt(face, opt);

test('faceArt: 1パーツだけ替えた顔を続けて作っても、使い回さずに作った物と中身が同じ（全パーツ。2回取っても同じ）', async () => {
  const { countOf } = await import('../src/core/code.ts');
  let n = 0;
  // 4人目は、色を選べる物（帽子・めがね・耳かざり・ひげ・ほくろ）を全部つけた顔（色の鍵が抜けると、絵がちがってくる）
  const dressed = { ...BASE, hat: 3, hatColor: 2, glasses: 2, glassesColor: 1, earring: 2, beard: 2, mole: 5, cheek: 1, line: 1 };
  // 5人目は、長いひげ（服のえりの高さで長さが決まる。服を替えると、ひげの絵も変わる）
  const longBeard = { ...BASE, beard: 7 };
  // 6人目は、輪郭で形が変わる服（えりをあごの下まで上げる）
  const collar = { ...BASE, wear: 6 };
  const bases = [BASE, presetFace(3), presetFace(11), dressed, longBeard, collar];
  for (const base of bases) {
    const first = faceArt(base);
    const firstWas = JSON.stringify(first);
    const coldBase = JSON.stringify(await cold(base));
    assert.equal(firstWas, coldBase, '元の顔');
    for (const part of Object.keys(BASE)) {
      const face = { ...base, [part]: (base[part] + 1) % countOf(part) };
      const warm = JSON.stringify(faceArt(face));
      assert.equal(JSON.stringify(faceArt(face)), warm, `2回目に取った物が、1回目とちがう: ${part}`);
      assert.ok(!/NaN|undefined|Infinity/.test(warm), `置き方に、数でない値が入っている: ${part}`);
      assert.equal(warm, JSON.stringify(await cold(face)), `使い回して作った物が、使い回さずに作った物とちがう: ${part}`);
      // 色・種類を替えた顔は、元の顔と絵がちがう（つけている物の鍵が抜けて、元の顔の絵が返っていない）
      if (base === dressed && part !== 'bg' && !part.endsWith('Y') && !/Gap|Size|Tilt/.test(part)) assert.notEqual(warm, firstWas, `${part} を替えても、絵が変わらない`);
      n++;
    }
    assert.equal(JSON.stringify(faceArt(base, { blink: true })), JSON.stringify(await cold(base, { blink: true })), 'まばたき');
    // まばたきの絵は、目の層だけが元の顔とちがう（目を閉じている）
    const shut = faceArt(base, { blink: true });
    const eyes = (a) => JSON.stringify(a.groups.filter((g) => g.key === 'eyeR' || g.key === 'eyeL').map((g) => g.shapes));
    const rest = (a) => JSON.stringify(a.groups.filter((g) => g.key !== 'eyeR' && g.key !== 'eyeL'));
    assert.notEqual(eyes(shut), eyes(first), 'まばたきの絵で、目が開いたまま');
    assert.equal(rest(shut), rest(first), 'まばたきの絵で、目のほかの層が変わった');
    // ほかの顔を32人作ったあとも、前に返した物は書き換わっていない。同じ顔を作り直しても、同じ中身
    assert.equal(JSON.stringify(first), firstWas, '前に返した絵が、ほかの顔を作ったあとに 書き換わった');
    assert.equal(JSON.stringify(faceArt(base)), firstWas, '同じ顔を作り直したら、中身がちがう（A → B → A）');
  }
  assert.equal(n, bases.length * 32);
  // 長いひげは、えりの高さ（hem）とえりのくぼみ（dip）で長さが決まる。くぼみだけがちがう服（3 と 4）を行き来しても、取り違えない
  for (const wear of [3, 4, 3]) assert.equal(JSON.stringify(faceArt({ ...BASE, beard: 7, wear })), JSON.stringify(await cold({ ...BASE, beard: 7, wear })), `長いひげ × 服 ${wear}`);
  assert.notEqual(JSON.stringify(faceArt({ ...BASE, beard: 7, wear: 3 }).groups.find((g) => g.key === 'beardNeck')), JSON.stringify(faceArt({ ...BASE, beard: 7, wear: 4 }).groups.find((g) => g.key === 'beardNeck')), '服 3 と 4 で、長いひげの形が同じ（このテストが 何も確かめていない）');
  // 微調整は、どれを動かしても絵が変わる（鍵から抜けて、前の置き場所のままになっていない）
  const { ADJUST_PARTS } = await import('../src/core/code.ts');
  const full = { ...BASE, brow: 1, eye: 1, nose: 1, mouth: 1 };
  const still = JSON.stringify(faceArt(full));
  for (const part of ADJUST_PARTS) for (const v of [0, 6]) assert.notEqual(JSON.stringify(faceArt({ ...full, [part]: v })), still, `${part} を ${v} にしても、絵が変わらない`);
});

test('memo: 上限を超えた分は捨てる（捨てた引数は、作り直す）。関数が例外を投げても、次の呼び出しは正しい', () => {
  let calls = 0;
  const f = memo((x) => {
    calls++;
    if (x < 0) throw new Error('範囲の外');
    return [x];
  }, 3);
  for (let i = 0; i < 10; i++) f(i);
  const before = calls;
  f(0);
  assert.equal(calls, before + 1, '上限を超えても、古い引数を覚えたまま');
  for (let i = 1; i <= 50; i++) assert.throws(() => f(-i));
  assert.deepEqual(f(7), [7]);
  assert.equal(f(7), f(7));
});

test('変換の読み方: 読めた変換は SVG の決まりどおりの行列になる。あいまいな書き方は、読まない（＝外さない）', () => {
  for (const [t, want] of [['translate(3 4)', [1, 0, 0, 1, 3, 4]], ['scale(2)', [2, 0, 0, 2, 0, 0]], ['translate(10 5) scale(2 3)', [2, 0, 0, 3, 10, 5]], ['rotate(90)', [0, 1, -1, 0, 0, 0]]]) {
    const got = matOf(t);
    assert.ok(got, `読めるはずの書き方を読まない: ${t}`);
    want.forEach((v, i) => assert.ok(Math.abs(v - got[i]) < 1e-9, `${t} → ${got}`));
  }
  for (const t of ['translate(10e1 0)', 'translate(1e2 0)', 'translate(100\u00a00)', 'translate(100 0),', 'translate(5px 0)', 'translate(+100 0)', 'translate(100. 0)', 'translate(.5 0)', 'rotate(1000000020)', 'translate(10001 0)']) assert.equal(matOf(t), null, `食いちがう書き方を読んだ: ${JSON.stringify(t)}`);
  for (const t of ['translate(100 0)', ' translate(-100.0 , 0) ', 'scale(1)translate(100\t0)', 'translate(50,0) , translate(50 0)']) assert.ok(matOf(t), `読めるはずの書き方を読まない: ${JSON.stringify(t)}`);
});

test('seenArt: 読めない変換（カンマの続け書き・指数つきの数・半角でない空白）の層は、外さない。写す範囲と大きさの組を増やし続けても、結果は同じ', () => {
  const base = faceArt(BASE);
  const dot = { k: 'c', x: 5, y: 5, r: 1, f: '#000000' };
  const art = { ...base, groups: [{ key: 'mole', t: 'translate(100,,0)', shapes: [dot] }, { key: 'mole', t: 'translate(100, 0)', shapes: [dot] }] };
  const seen = seenArt(art, '0 0 10 10', 100);
  assert.equal(seen.groups.length, 1, '読めない変換の層を外した（または、読める変換で範囲の外の層を残した）');
  assert.equal(seen.groups[0].t, 'translate(100,,0)');
  // 描画側は 10e1 を 1 と読み（点は 6,5 に写る）、半角でない空白は読めずに変換なしで描く（点は 5,5 に写る）。どちらも、外してはいけない
  // 写す範囲（view）も同じ: 全角の空白・16進・指数つきの書き方は、分からない物として1枚も外さない。半角の同じ範囲（顔の右の外）なら、全部外す
  for (const view of ['200\u3000 0\u3000 100\u3000 100', '200\u30000\u3000100\u3000100', '0x100 0 100 100', '2e2 0 100 100', '200 0 100', '200 0 100 100 1', '200.0 , 0 +100 100.', '200. 0 100 100', '+200 0 100 100', '200 0 100 100.']) {
    assert.equal(seenArt(base, view, 100).groups.length, base.groups.length, `読めない view で、層を外した: ${JSON.stringify(view)}`);
  }
  for (const view of ['200 0 100 100', ' 200,0,100,100 ', '200.0 , 0 100 100.0']) assert.equal(seenArt(base, view, 100).groups.length, 0, `読める view で、範囲の外の層を残した: ${JSON.stringify(view)}`);
  for (const t of ['translate(10e1 0)', 'translate(100\u00a00)']) {
    assert.equal(seenArt({ ...base, groups: [{ key: 'mole', t, shapes: [dot] }] }, '0 0 10 10', 100).groups.length, 1, `写るはずの層を外した: ${JSON.stringify(t)}`);
  }
  const first = JSON.stringify(seenArt(base, '33 34 34 34', 96));
  for (let size = 1; size <= 300; size++) seenArt(base, '33 34 34 34', size);
  assert.equal(JSON.stringify(seenArt(base, '33 34 34 34', 96)), first);
});
