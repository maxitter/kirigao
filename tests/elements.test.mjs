// 役割: 画面の部品のうち、Node で確かめられる所（読み込み・履歴の置き場・舞台の寄り・タイルの決まり）の契約テスト
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faceTop } from '../src/core/extent.ts';
import { CATEGORIES } from '../src/core/spec.ts';
import { aimAt, maxUnit } from '../src/elements/camera.ts';
import { createHistory, sameLook } from '../src/elements/history.ts';
import { springCurve } from '../src/elements/motion.ts';
import { listOf, markAt, pickAt, tileKey, tileSvg } from '../src/elements/tileArt.ts';
import { presetFace, randomFace, toFace } from '../src/index.ts';

const look = (face = {}, colors = {}) => ({ face: toFace(face), colors });

test('Node で読み込んでも落ちない（class は取り出せる）', async () => {
  const m = await import('../src/elements.ts');
  assert.equal(typeof m.KirigaoFace, 'function');
  assert.equal(typeof m.KirigaoEditor, 'function');
});

test('履歴: 決定1回で1件。同じ物は増えない。戻してから決めると、やり直しは消える', () => {
  const h = createHistory(look());
  assert.equal(h.commit(look()), false);
  assert.equal(h.canUndo, false);
  assert.equal(h.commit(look({ eye: 1 })), true);
  assert.equal(h.commit(look({ eye: 1 }, { hair: '#FF0000' })), true);
  assert.equal(h.undo(), true);
  assert.deepEqual(h.now.colors, {});
  assert.equal(h.canRedo, true);
  assert.equal(h.redo(), true);
  assert.equal(h.now.colors.hair, '#FF0000');
  h.undo();
  h.commit(look({ eye: 2 }));
  assert.equal(h.canRedo, false);
  assert.equal(h.redo(), false);
});

test('履歴: 途中の変化は settle で1件にまとまる。元に戻っていたら増えない', () => {
  const h = createHistory(look());
  h.preview(look({ eyeY: 4 }));
  h.preview(look({ eyeY: 5 }));
  assert.equal(h.now.face.eyeY, 3);
  assert.equal(h.shown.face.eyeY, 5);
  assert.equal(h.settle(), true);
  assert.equal(h.settle(), false);
  h.undo();
  assert.equal(h.now.face.eyeY, 3);
  assert.equal(h.canUndo, false);
  h.preview(look({ eyeY: 6 }));
  h.preview(look());
  assert.equal(h.settle(), false);
  assert.equal(h.canUndo, false);
});

test('履歴: 上限を超えたら古い物から消える。入れ替えると空になる', () => {
  const h = createHistory(look(), 3);
  for (let i = 1; i <= 5; i++) h.commit(look({ eye: i }));
  let n = 0;
  while (h.undo()) n++;
  assert.equal(n, 3);
  assert.equal(h.now.face.eye, 2);
  assert.equal(h.replace(look({ eye: 2 })), false);
  assert.equal(h.canRedo, true);
  assert.equal(h.replace(look({ eye: 9 })), true);
  assert.equal(h.canUndo || h.canRedo, false);
});

test('履歴: 途中の物と同じ物への入れ替えは何もしない（途中も履歴も残る）', () => {
  const h = createHistory(look());
  h.commit(look({ eye: 1 }));
  h.preview(look({ eye: 1, eyeY: 5 }));
  assert.equal(h.replace(look({ eye: 1, eyeY: 5 })), false);
  assert.equal(h.settle(), true);
  assert.equal(h.now.face.eyeY, 5);
  assert.equal(h.canUndo, true);
});

test('sameLook: 番号と色の両方を見る', () => {
  assert.ok(sameLook(look({ eye: 1 }), look({ eye: 1 })));
  assert.ok(!sameLook(look({ eye: 1 }), look({ eye: 2 })));
  assert.ok(!sameLook(look({}, { skin: '#111111' }), look()));
});

test('タイル: 印のタイルを押しても何も変わらない。ほかを押すと、そのタイルに印が付く', () => {
  for (let n = 0; n < 24; n++) {
    const now = { face: presetFace(n), colors: {} };
    for (const { pages } of CATEGORIES) {
      for (const page of pages) {
        if (page.kind === 'adjust') continue;
        const list = listOf(page, now);
        for (const i of list) {
          const next = pickAt(page, now, i);
          if (i === markAt(page, now)) assert.equal(next, now);
          else assert.equal(markAt(page, next), i, `${page.title} ${i}`);
        }
      }
    }
  }
});

test('タイル: 好きな背景の色は、背景のタイルを押すと消える。タイルの絵には出さない', () => {
  const page = CATEGORIES.at(-1).pages[0];
  const now = look({ bg: 2 }, { background: '#123456', hair: '#FF0000' });
  assert.equal(markAt(page, now), -1);
  assert.deepEqual(pickAt(page, now, 2), look({ bg: 2 }, { hair: '#FF0000' }));
  assert.ok(!tileSvg(page, now, 2).includes('#123456'));
});

test('タイル: 同じ絵は使い回し、切り抜きの名前はタイルどうしで重ならない', () => {
  const page = CATEGORIES[0].pages[0];
  const now = look({ front: 5, back: 7 });
  const all = listOf(page, now).map((i) => tileSvg(page, now, i));
  assert.equal(tileSvg(page, now, 3), all[3]);
  assert.notEqual(tileKey(page, now, 3), tileKey(page, look({ front: 5, back: 7, skin: 4 }), 3));
  const ids = all.flatMap((svg) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(ids.length > 0);
  assert.equal(new Set(ids).size, ids.length);
});

test('舞台: どの大きさ・どのカテゴリでも、頭の上が切れず、紙の下のはしが出ない', () => {
  const faces = [...Array.from({ length: 24 }, (_, n) => presetFace(n)), ...Array.from({ length: 60 }, () => randomFace())];
  for (const room of [{ width: 304, height: 139 }, { width: 359, height: 228 }, { width: 400, height: 584 }, { width: 500, height: 900 }]) {
    for (const face of faces) {
      const top = faceTop(face);
      for (const { focus } of CATEGORIES) {
        const { unit, y } = aimAt(focus, top, room);
        assert.ok(unit > 0 && unit <= maxUnit(room) + 1e-6);
        assert.ok(y + top * unit >= 0, `頭が切れる ${JSON.stringify(room)}`);
        assert.ok(y + 130 * unit >= room.height - 1e-6, `紙の下のはしが出る ${JSON.stringify(room)}`);
      }
    }
  }
});

test('ばね: 0 から始まり 1 で終わる', () => {
  const { ms, curve } = springCurve(420, 13);
  assert.ok(ms > 200 && ms < 1500);
  assert.match(curve, /^linear\(0,.*,1\)$/);
});

test('色の指定: 壊れた物が混じっていても例外にならず、読めた色だけを使う', async () => {
  const { readColors } = await import('../src/elements/base.ts');
  for (const bad of ['{', 'null', '5', '{"hair":{"toString":0}}', '{"hair":["#fff"]}', '{"hair":5}']) assert.deepEqual(readColors(bad), {});
  assert.deepEqual(readColors({ hair: Symbol('x'), skin: '#abc' }), { skin: '#AABBCC' });
});

test('顔の指定: 読めない物は例外にせず null', async () => {
  const { readFace } = await import('../src/elements/base.ts');
  for (const bad of [null, undefined, 5, [], 'nope', '']) assert.equal(readFace(bad), null);
  assert.equal(readFace({ front: 3 }).front, 3);
});
