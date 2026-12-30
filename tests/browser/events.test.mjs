// 役割: <kirigao-editor> のイベント（決定1回につき change 1回・動かしている間は input）と、戻す・やり直す・最初へ・おまかせ・保存と復元
import assert from 'node:assert/strict';
import { browserTest, EDITOR, events, openTab, ready, record, tile, until } from './page.mjs';

const A = 'f29b60a070633m33336331331001100k4c';
const types = async (page) => (await events(page)).map((e) => e.type);
const state = (page) =>
  page.evaluate(() => {
    const { code, face, colors, canUndo, canRedo } = document.querySelector('kirigao-editor');
    return { code, face, colors, canUndo, canRedo };
  });
const call = (page, method) => page.evaluate((m) => void document.querySelector('kirigao-editor')[m](), method);

browserTest('change: タイルを選ぶたびに1回。中身は、いまの符号・顔・色。もう選んである物・外からの書きかえでは出ない', { html: EDITOR() }, async (page) => {
  await ready(page);
  await record(page);
  await openTab(page, 'Glasses');
  assert.deepEqual(await types(page), [], 'カテゴリを開くだけでは出ない');
  await tile(page, 3).click();
  const { code, face, colors } = await state(page);
  assert.deepEqual(await events(page), [{ type: 'change', detail: { code, face, colors } }]);
  assert.equal(face.glasses, 3);
  await tile(page, 3).click();
  assert.equal((await events(page)).length, 1);
  await page.evaluate((c) => {
    const editor = document.querySelector('kirigao-editor');
    editor.code = c;
    editor.face = { glasses: 2 };
    editor.colors = { hair: '#ff0000' };
  }, A);
  assert.equal((await events(page)).length, 1);
});

browserTest('change: イベントは、部品の外まで届く（bubbles・composed）', { html: '<div id="host"></div>' }, async (page) => {
  await page.evaluate(() => {
    const root = document.getElementById('host').attachShadow({ mode: 'open' });
    root.append(document.createElement('kirigao-editor'));
    window.heard = 0;
    document.addEventListener('change', (e) => (window.heard += e.detail?.code ? 1 : 100));
  });
  await tile(page, 3).click();
  assert.equal(await page.evaluate(() => window.heard), 1);
});

browserTest('input: つまみを動かしている間は input だけ、離すと change が1回。戻すのも1回で済む', { html: EDITOR() }, async (page) => {
  await ready(page);
  await openTab(page, 'Eyes');
  await openTab(page, 'Adjust');
  await record(page);
  const slider = page.getByRole('slider', { name: 'Height' });
  const { x, y, width, height } = await slider.boundingBox();
  const at = (part) => page.mouse.move(x + width * part, y + height / 2, { steps: 4 });
  await at(0.5);
  await page.mouse.down();
  await at(0.7);
  await at(0.95);
  const moving = await types(page);
  assert.ok(moving.length >= 2, `動かしている間に input が出る（${moving.length} 回）`);
  assert.ok(moving.every((t) => t === 'input'), String(moving));
  await page.mouse.up();
  const all = await events(page);
  assert.deepEqual(all.slice(moving.length).map((e) => e.type), ['change']);
  assert.equal(all.at(-1).detail.face.eyeY, 6);
  assert.equal(await slider.getAttribute('aria-valuenow'), '6');
  await call(page, 'undo');
  const now = await state(page);
  assert.equal(now.face.eyeY, 3);
  assert.equal(now.canUndo, false);
});

browserTest('input: 好きな色を動かしている間は input だけ、決めると change が1回', { html: EDITOR() }, async (page) => {
  await ready(page);
  await openTab(page, 'Clothes');
  await record(page);
  const drag = (value) =>
    page.getByLabel('Custom color').evaluate((input, v) => {
      input.value = v;
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }, value);
  await drag('#112233');
  await drag('#445566');
  assert.deepEqual(await types(page), ['input', 'input']);
  await page.getByLabel('Custom color').evaluate((input) => input.dispatchEvent(new Event('change', { bubbles: true })));
  assert.deepEqual(await types(page), ['input', 'input', 'change']);
  assert.deepEqual((await events(page)).at(-1).detail.colors, { wear: '#445566' });
});

browserTest('戻す・やり直す・最初へ: 画面のボタンでもメソッドでも動き、change が1回ずつ出る', { html: EDITOR(`code="${A}"`) }, async (page) => {
  await ready(page);
  const [undo, redo] = ['Undo', 'Redo'].map((name) => page.getByRole('button', { name, exact: true }));
  assert.equal(await undo.isDisabled(), true);
  assert.equal(await redo.isDisabled(), true);
  await openTab(page, 'Glasses');
  await tile(page, 2).click();
  await tile(page, 3).click();
  const two = (await state(page)).code;
  await record(page);

  await undo.click();
  assert.equal((await state(page)).face.glasses, 2);
  assert.equal(await tile(page, 2).getAttribute('aria-checked'), 'true');
  await call(page, 'undo');
  assert.equal((await state(page)).code, A);
  assert.equal(await undo.isDisabled(), true);
  await call(page, 'undo');
  assert.deepEqual(await types(page), ['change', 'change'], '戻す物が無ければ、何も出ない');

  await redo.click();
  await call(page, 'redo');
  assert.equal((await state(page)).code, two);
  assert.equal(await redo.isDisabled(), true);
  await call(page, 'redo');
  assert.equal((await events(page)).length, 4);

  await call(page, 'reset');
  assert.equal((await state(page)).code, A);
  assert.equal((await events(page)).length, 5);
  await call(page, 'reset');
  assert.equal((await events(page)).length, 5);
  await call(page, 'undo');
  assert.equal((await state(page)).code, two, 'reset も戻せる');
});

browserTest('おまかせ: ぱらぱら替わり終えたときに change が1回だけ出る。その顔は、はじめから決まっている', { html: EDITOR('name="a"') }, async (page) => {
  await ready(page);
  const before = (await state(page)).code;
  await record(page);
  const chosen = await page.evaluate(() => {
    const editor = document.querySelector('kirigao-editor');
    editor.random();
    return { code: editor.code, count: window.events.length };
  });
  assert.equal(chosen.count, 0, '替わっている間は、まだ出ない');
  assert.notEqual(chosen.code, before);
  await until(page, () => window.events.length);
  assert.deepEqual((await events(page)).map((e) => [e.type, e.detail.code]), [['change', chosen.code]]);

  // 画面のボタンでも同じ。途中で戻すと、おまかせの change → 戻した change の順に出る
  await page.getByRole('button', { name: 'Random' }).click();
  await until(page, () => window.events.length === 2);
  const second = (await state(page)).code;
  await page.evaluate(() => {
    const editor = document.querySelector('kirigao-editor');
    editor.random();
    window.third = editor.code;
    editor.undo();
  });
  const third = await page.evaluate(() => window.third);
  const all = await events(page);
  assert.deepEqual(all.slice(2).map((e) => e.detail.code), [third, second]);
  assert.ok(all.every((e) => e.type === 'change'));
});

browserTest('保存と復元: README の例のとおりに保存すると、読み直したときに同じ顔と色で始まる', {
  html: `${EDITOR()}<script>
    const editor = document.querySelector('kirigao-editor');
    editor.addEventListener('change', (e) => {
      localStorage.setItem('avatar', JSON.stringify(e.detail)); // { code, face, colors }
    });
    const saved = JSON.parse(localStorage.getItem('avatar'));
    if (saved) {
      editor.code = saved.code;
      editor.colors = saved.colors;
    }
  </script>`,
}, async (page) => {
  await ready(page);
  await openTab(page, 'Glasses');
  await tile(page, 3).click();
  await openTab(page, 'Clothes');
  await page.getByLabel('Custom color').fill('#123456');
  const made = await state(page);
  assert.deepEqual(made.colors, { wear: '#123456' });
  await page.reload();
  await ready(page);
  const again = await state(page);
  assert.deepEqual([again.code, again.face, again.colors], [made.code, made.face, made.colors]);
  assert.equal(again.canUndo, false);
});
