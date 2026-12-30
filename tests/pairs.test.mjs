// 役割: 選ぶ画面の「印」の契約テスト（pairs.ts の markOf）。印の付いたタイルの物は、いつも絵に出ている。
//   これが無いと: うしろ髪のページでアフロに印が付いているのに、絵はアフロでない（アフロを選んだあと、巻いていない前髪を選ぶと、アフロは描かれないが番号は残る）。
// 使い方: node --test tests/pairs.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';


const { BASE, countOf, faceId } = await import('../src/core/code.ts');
const { markOf, pickFace, shownOf, wornFace } = await import('../src/core/pairs.ts');

const every = (part) => Array.from({ length: countOf(part) }, (_, v) => v);
/** 髪とかぶり物の全部の組（前髪 × うしろ髪 × かぶり物） */
function* faces() {
  for (const front of every('front')) for (const back of every('back')) for (const hat of every('hat')) yield { ...BASE, front, back, hat };
}

test('印は、絵に出ている物に付く: うしろ髪・かぶり物の印は、描く顔（wornFace）の番号と同じ。描かれない間は「なし」(0)。前髪の印は選んだ番号（うしろ髪のある顔のオールバック・巻いたうしろ髪のくるくるは、同じ絵の「なし」）', () => {
  const bad = [];
  let hidden = 0;
  for (const face of faces()) {
    const worn = wornFace(face);
    for (const part of ['back', 'hat']) {
      if (markOf(face, part) !== worn[part]) bad.push(`${faceId(face)} の ${part}: 印 ${markOf(face, part)}・絵 ${worn[part]}`);
      if (worn[part] !== face[part]) hidden++;
    }
    // 前髪「なし」が上の髪（オールバック・くるくる）に描かれる顔で、その上の髪を選んでいる時だけ、印は「なし」（同じ絵。並んでいるほうのタイル）
    const slick = wornFace({ ...face, front: 0 }).front;
    const want = slick !== 0 && face.front === slick ? 0 : face.front;
    if (markOf(face, 'front') !== want) bad.push(`${faceId(face)} の 前髪: 印 ${markOf(face, 'front')}・あるべき ${want}`);
  }
  assert.deepEqual(bad.slice(0, 8), []);
  // 反例が空でない: 番号はあるのに描かれない組が、たくさんある（この数が 0 なら、上のくり返しは何も確かめていない）
  assert.ok(hidden > 1000, `描かれない組 ${hidden}`);
});

test('アフロを選んだあと巻いていない前髪（マッシュ）を選ぶと、うしろ髪の印は「なし」。巻いた前髪に戻すとアフロに印が戻る', () => {
  let face = pickFace({ ...BASE, front: 3, back: 0 }, 'back', 18);
  assert.deepEqual([face.front, face.back, markOf(face, 'back')], [18, 18, 18]);
  face = pickFace(face, 'front', 11);
  assert.deepEqual([face.front, face.back], [11, 18]);
  assert.equal(markOf(face, 'back'), 0);
  assert.equal(markOf(pickFace(face, 'front', 34), 'back'), 18);
  // 坊主 × ロング・前髪あり × サイドだけ・坊主 × リボンも同じ
  assert.equal(markOf({ ...BASE, front: 1, back: 7 }, 'back'), 0);
  assert.equal(markOf({ ...BASE, front: 3, back: 24 }, 'back'), 0);
  assert.equal(markOf({ ...BASE, front: 0, back: 24 }, 'back'), 24);
  assert.equal(markOf({ ...BASE, front: 1, back: 0, hat: 8 }, 'hat'), 0);
  assert.equal(markOf({ ...BASE, front: 3, back: 0, hat: 8 }, 'hat'), 8);
  // 前髪「なし」× ロング: 絵は上の髪を描くが、印は「なし」のまま
  assert.equal(markOf({ ...BASE, front: 0, back: 7 }, 'front'), 0);
});

test('印が「なし」に付くとき、「なし」のタイルの絵はいまの絵と同じ（印の付いたタイルと上の似顔絵が食いちがわない）', () => {
  const bad = [];
  let n = 0;
  for (const face of faces()) {
    for (const part of ['back', 'hat']) {
      if (markOf(face, part) === face[part]) continue;
      n++;
      if (faceId(wornFace(pickFace(face, part, 0))) !== faceId(wornFace(face))) bad.push(`${faceId(face)} の ${part}`);
    }
  }
  assert.deepEqual(bad.slice(0, 8), []);
  assert.ok(n > 1000);
});

test('ほかのパーツの印は、選んだ番号のまま', () => {
  const face = { ...BASE, front: 11, back: 18, hat: 8, eye: 4, mouth: 0, wear: 5, glasses: 2 };
  for (const part of ['eye', 'mouth', 'wear', 'glasses', 'front']) assert.equal(markOf(face, part), face[part], part);
});

const look = (face) => faceId(wornFace(face));

test('並べるタイル（shownOf）: 押したあとの絵が同じタイルを2つ並べない。並べない番号には、同じ絵になるもっと小さい番号のタイルが並んでいる。印はいつも並べたタイルに付き、そのタイルを押しても絵は変わらない', () => {
  const bad = [];
  let dropped = 0;
  for (const face of faces()) {
    for (const part of ['front', 'back', 'hat']) {
      const shown = shownOf(face, part, countOf(part));
      const looks = new Map(shown.map((i) => [look(pickFace(face, part, i)), i]));
      if (looks.size !== shown.length) bad.push(`同じ絵が 並ぶ: ${faceId(face)} の ${part}`);
      for (const i of every(part)) {
        if (shown.includes(i)) continue;
        dropped++;
        const twin = looks.get(look(pickFace(face, part, i)));
        if (twin === undefined || twin > i) bad.push(`並べない ${i} と 同じ絵の タイルが 無い: ${faceId(face)} の ${part}`);
      }
      const mark = markOf(face, part);
      if (!shown.includes(mark)) bad.push(`印 ${mark} が 並んで いない: ${faceId(face)} の ${part}`);
      else if (look(pickFace(face, part, mark)) !== look(face)) bad.push(`印 ${mark} を 押すと 絵が 変わる: ${faceId(face)} の ${part}`);
    }
  }
  assert.deepEqual(bad.slice(0, 8), []);
  assert.ok(dropped > 1000, `並べない タイル ${dropped}`);
});

test('並べるタイルの例: 長い髪の顔の前髪はオールバックを並べない（「なし」が同じ絵）。アフロの顔はくるくるを並べない。髪の無い頭のかぶり物はリボン・ヘアピン・花かざりを並べない。短い髪の顔・ほかのパーツは全部並べる', () => {
  const all = (part) => every(part);
  const without = (part, gone) => all(part).filter((i) => !gone.includes(i));
  assert.deepEqual(shownOf({ ...BASE, front: 3, back: 7 }, 'front', countOf('front')), without('front', [15]));
  assert.deepEqual(shownOf({ ...BASE, front: 18, back: 18 }, 'front', countOf('front')), without('front', [18]));
  assert.deepEqual(shownOf({ ...BASE, front: 3, back: 0 }, 'front', countOf('front')), all('front'));
  assert.deepEqual(shownOf({ ...BASE, front: 0, back: 24 }, 'front', countOf('front')), all('front'));
  assert.deepEqual(shownOf({ ...BASE, front: 0, back: 0 }, 'hat', countOf('hat')), without('hat', [8, 9, 10]));
  assert.deepEqual(shownOf({ ...BASE, front: 1, back: 7 }, 'hat', countOf('hat')), without('hat', [8, 9, 10]));
  assert.deepEqual(shownOf({ ...BASE, front: 3, back: 0 }, 'hat', countOf('hat')), all('hat'));
  for (const face of [{ ...BASE, front: 3, back: 7 }, { ...BASE, front: 1, back: 7 }, { ...BASE, front: 11, back: 18 }, { ...BASE, front: 0, back: 0 }]) {
    assert.deepEqual(shownOf(face, 'back', countOf('back')), all('back'), faceId(face));
    for (const part of ['eye', 'mouth', 'wear', 'glasses', 'shape']) assert.deepEqual(shownOf(face, part, countOf(part)), all(part), part);
  }
  // 印: オールバック × ロングは「なし」。短い髪のオールバックはオールバック。くるくる × アフロは「なし」
  assert.equal(markOf({ ...BASE, front: 15, back: 7 }, 'front'), 0);
  assert.equal(markOf({ ...BASE, front: 15, back: 0 }, 'front'), 15);
  assert.equal(markOf({ ...BASE, front: 18, back: 18 }, 'front'), 0);
  assert.equal(markOf({ ...BASE, front: 18, back: 7 }, 'front'), 18);
});
