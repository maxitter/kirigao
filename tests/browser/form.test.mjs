// 役割: <kirigao-editor name="…"> が、標準の入力欄と同じようにフォームで働く（README の In a form）
import assert from 'node:assert/strict';
import { browserTest, EDITOR, events, openTab, ready, record, tile, until } from './page.mjs';

const A = 'f29b60a070633m33336331331001100k4c';
const form = (attributes, inside = (editor) => editor) => `<form id="form" action="/">${inside(EDITOR(attributes))}<button id="save">Save</button></form>`;
const sent = (page) => page.evaluate(() => Object.fromEntries(new FormData(document.getElementById('form'))));
const code = (page) => page.evaluate(() => document.querySelector('kirigao-editor').code);

browserTest('フォーム: name に符号、name-colors に好きな色が入り、送信される', { html: form('name="avatar"') }, async (page) => {
  await ready(page);
  assert.deepEqual(await sent(page), { avatar: await code(page) }, '色を付けていなければ、name-colors は無い');
  assert.equal(await page.evaluate(() => document.querySelector('kirigao-editor').form === document.getElementById('form')), true);

  await openTab(page, 'Clothes');
  await tile(page, 2).click();
  await page.getByLabel('Custom color').fill('#123456');
  const now = { avatar: await code(page), 'avatar-colors': '{"wear":"#123456"}' };
  assert.deepEqual(await sent(page), now);

  await page.evaluate(() => (document.querySelector('kirigao-editor').name = 'me'));
  assert.deepEqual(await sent(page), { me: now.avatar, 'me-colors': now['avatar-colors'] });

  await page.locator('#save').click();
  await until(page, () => location.search);
  assert.deepEqual(Object.fromEntries(new URL(page.url()).searchParams), { me: now.avatar, 'me-colors': now['avatar-colors'] });
});

browserTest('フォーム: name が無ければ、何も送らない', { html: form('') }, async (page) => {
  await ready(page);
  assert.deepEqual(await sent(page), {});
});

for (const [name, attributes] of [['属性の顔と色', `name="avatar" code="${A}" colors='{"hair":"#ff0000"}'`], ['標準の顔', 'name="avatar"']]) {
  browserTest(`フォーム: reset() で、${name}に戻る。change は出ない`, { html: form(attributes) }, async (page) => {
    await ready(page);
    const first = await sent(page);
    await openTab(page, 'Clothes');
    await tile(page, 2).click();
    await page.getByLabel('Custom color').fill('#123456');
    assert.notDeepEqual(await sent(page), first);
    await record(page);
    await page.evaluate(() => document.getElementById('form').reset());
    assert.deepEqual(await sent(page), first);
    assert.deepEqual(await events(page), []);
    assert.equal(await page.evaluate(() => document.querySelector('kirigao-editor').canUndo), false);

    // ぱらぱら替わっている途中でも、はじめの顔に戻る
    await page.evaluate(() => {
      document.querySelector('kirigao-editor').random();
      document.getElementById('form').reset();
    });
    assert.deepEqual(await sent(page), first);
    assert.deepEqual(await events(page), []);
  });
}

for (const [name, html, turn] of [
  ['disabled', form('name="avatar" disabled'), (on) => (document.querySelector('kirigao-editor').disabled = on)],
  ['fieldset disabled', form('name="avatar"', (editor) => `<fieldset disabled>${editor}</fieldset>`), (on) => (document.querySelector('fieldset').disabled = on)],
]) {
  browserTest(`フォーム: ${name} の間は、送らず、押しても選べない。外すと元どおり`, { html }, async (page) => {
    await ready(page);
    const first = await code(page);
    assert.deepEqual(await sent(page), {});
    // 選んでいないタイルのまん中を押す
    const other = page.locator('kirigao-editor .tile[aria-checked="false"]').first();
    const { x, y, width, height } = await other.boundingBox();
    const press = () => page.mouse.click(x + width / 2, y + height / 2);
    await press();
    await page.keyboard.press('Tab');
    assert.notEqual(await page.evaluate(() => document.activeElement.localName), 'kirigao-editor', 'キーボードでも入れない');
    assert.equal(await code(page), first);

    await page.evaluate(turn, false);
    assert.deepEqual(await sent(page), { avatar: first });
    await press();
    assert.notEqual(await code(page), first);
    assert.deepEqual(await sent(page), { avatar: await code(page) });

    await page.evaluate(turn, true);
    assert.deepEqual(await sent(page), {});
  });
}
