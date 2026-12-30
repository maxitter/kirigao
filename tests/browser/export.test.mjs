// 役割: <kirigao-editor> の書き出し（toSVG・toBlob）の形式・大きさ・中身
import assert from 'node:assert/strict';
import { browserTest, EDITOR, ready } from './page.mjs';

const A = 'f29b60a070633m33336331331001100k4c';

browserTest('toSVG: いまの顔と色の SVG が、指定した大きさで返る', { html: EDITOR(`code="${A}" colors='{"hair":"#12ab34"}'`) }, async (page) => {
  await ready(page);
  const made = await page.evaluate(() => {
    const editor = document.querySelector('kirigao-editor');
    const svg = editor.toSVG({ size: 300, id: 'x' });
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    return { svg, same: kirigao.faceSvg(editor.face, { size: 300, id: 'x', colors: editor.colors }), root: doc.documentElement.localName, width: doc.documentElement.getAttribute('width'), broken: !!doc.querySelector('parsererror') };
  });
  assert.equal(made.broken, false);
  assert.equal(made.root, 'svg');
  assert.equal(made.width, '300');
  assert.equal(made.svg, made.same);
  assert.match(made.svg, /#12ab34/i);
});

browserTest('toBlob: png・jpeg・webp・svg が、頼んだ形式と大きさで返り、絵が描けている', { html: EDITOR(`code="${A}"`) }, async (page) => {
  await ready(page);
  const read = (options) =>
    page.evaluate(async (o) => {
      const blob = await document.querySelector('kirigao-editor').toBlob(o);
      const img = new Image();
      img.src = URL.createObjectURL(blob);
      await img.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: 20, height: 20 });
      const pen = canvas.getContext('2d');
      pen.drawImage(img, 0, 0, 20, 20);
      const { data } = pen.getImageData(0, 0, 20, 20);
      const colors = new Set(Array.from({ length: 400 }, (_, i) => data.slice(i * 4, i * 4 + 3).join()));
      const head = [...new Uint8Array(await blob.slice(0, 12).arrayBuffer())];
      return { type: blob.type, width: img.naturalWidth, height: img.naturalHeight, colors: colors.size, head: String.fromCharCode(...head) };
    }, options);
  const HEADS = { 'image/png': /^\x89PNG/, 'image/jpeg': /^\xff\xd8\xff/, 'image/webp': /^RIFF....WEBP/s, 'image/svg+xml': /^<svg/ };
  for (const [type, head] of Object.entries(HEADS)) {
    const made = await read({ type, size: 200 });
    assert.deepEqual([made.type, made.width, made.height], [type, 200, 200]);
    assert.match(made.head, head, type);
    assert.ok(made.colors > 5, `${type}: 絵が写っている（${made.colors} 色）`);
  }
  const standard = await read();
  assert.deepEqual([standard.type, standard.width, standard.height], ['image/png', 1024, 1024]);
});

browserTest('toBlob: 書き出せない形式は、約束が破れる（黙って png にしない）', { html: EDITOR() }, async (page) => {
  await ready(page);
  const message = await page.evaluate(() => document.querySelector('kirigao-editor').toBlob({ type: 'image/nope', size: 50 }).then(() => 'できた', (e) => e.message));
  assert.match(message, /image\/nope/);
});

browserTest('toBlob: 属性 grain の質感を、絵の中に入れて書き出す。"" で付けない', { html: EDITOR('grain="/grain.png"') }, async (page) => {
  await ready(page);
  const [on, off] = await page.evaluate(async () => {
    const editor = document.querySelector('kirigao-editor');
    const text = async (options) => (await editor.toBlob({ type: 'image/svg+xml', ...options })).text();
    return [await text({}), await text({ grain: '' })];
  });
  assert.match(on, /data:image\/png;base64,/);
  assert.doesNotMatch(on, /\/grain\.png/, '外の画像を読みに行く書き方は残らない');
  assert.doesNotMatch(off, /data:image\/png|grain\.png/);
});
