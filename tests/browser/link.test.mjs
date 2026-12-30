// 役割: <kirigao-editor for="…"> と <kirigao-face> が、両方向でそろい続ける（README の Connected to a face）。付け外しで、見張りや要素が残らない
import assert from 'node:assert/strict';
import { browserTest, EDITOR, openTab, ready, tile } from './page.mjs';

const A = 'f29b60a070633m33336331331001100k4c';

/** 顔の部品とエディタの、いまの符号と色 */
const look = (page) =>
  page.evaluate(() => {
    const [face, editor] = ['kirigao-face', 'kirigao-editor'].map((s) => document.querySelector(s));
    return { face: face.code, editor: editor.code, faceColors: face.colors, editorColors: editor.colors };
  });
/** 絵の違い（切り抜きの名前は、描くたびに変わるので消す）*/
const drawn = (page, selector) => page.evaluate((s) => document.querySelector(s).shadowRoot.querySelector('svg').outerHTML.replace(/kv\w+-/g, ''), selector);

browserTest('連携: エディタで選ぶと、顔の符号と絵が替わる', { html: `<kirigao-face id="me" code="${A}"></kirigao-face>${EDITOR('for="me"')}` }, async (page) => {
  await ready(page);
  const first = await look(page);
  assert.equal(first.face, A);
  assert.equal(first.editor, A, 'エディタは、ページの顔から始まる');
  const before = await drawn(page, 'kirigao-face');
  await openTab(page, 'Glasses');
  await tile(page, 3).click();
  const now = await look(page);
  assert.notEqual(now.editor, A);
  assert.equal(now.face, now.editor);
  assert.equal(await page.evaluate(() => document.querySelector('kirigao-face').face.glasses), 3);
  assert.notEqual(await drawn(page, 'kirigao-face'), before);
});

browserTest('連携: エディタで付けた好きな色も、顔に入る。見本の色を選ぶと消える', { html: `<kirigao-face id="me"></kirigao-face>${EDITOR('for="me"')}` }, async (page) => {
  await ready(page);
  await openTab(page, 'Clothes');
  await page.getByLabel('Custom color').fill('#123456');
  assert.deepEqual((await look(page)).faceColors, { wear: '#123456' });
  await page.locator('kirigao-editor .colors .dot').first().click();
  assert.deepEqual((await look(page)).faceColors, {});
});

browserTest('連携: 顔の code・face・colors を書くと、エディタの絵と選んだ印も替わる', { html: `<kirigao-face id="me"></kirigao-face>${EDITOR('for="me"')}` }, async (page) => {
  await ready(page);
  await openTab(page, 'Glasses');
  await page.evaluate((code) => (document.querySelector('kirigao-face').code = code), A);
  assert.equal((await look(page)).editor, A);

  const stage = await drawn(page, 'kirigao-editor');
  await page.evaluate(() => {
    const face = document.querySelector('kirigao-face');
    face.face = { ...face.face, glasses: 4 };
  });
  assert.equal(await page.evaluate(() => document.querySelector('kirigao-editor').face.glasses), 4);
  assert.equal(await tile(page, 4).getAttribute('aria-checked'), 'true');
  assert.notEqual(await drawn(page, 'kirigao-editor'), stage);

  await page.evaluate(() => (document.querySelector('kirigao-face').colors = { hair: '#ff0000' }));
  const now = await look(page);
  assert.deepEqual(now.editorColors, { hair: '#FF0000' });
  assert.equal(now.editor, now.face);
});

browserTest('連携: face.face = null で、両方とも標準の顔になる', { html: `<kirigao-face id="me" code="${A}"></kirigao-face>${EDITOR('for="me"')}` }, async (page) => {
  await ready(page);
  await page.evaluate(() => (document.querySelector('kirigao-face').face = null));
  const standard = await page.evaluate(() => kirigao.toCode({}));
  const now = await look(page);
  assert.equal(now.face, standard);
  assert.equal(now.editor, standard);
});

browserTest('連携: エディタに code・colors があれば、エディタの物が使われる', { html: `<kirigao-face id="me" code="${A}" colors='{"hat":"#00ff00"}'></kirigao-face>${EDITOR(`for="me" code="f2${'1'.repeat(32)}" colors='{"hair":"#ff0000"}'`)}` }, async (page) => {
  await ready(page);
  const now = await look(page);
  assert.equal(now.editor, `f2${'1'.repeat(32)}`);
  assert.equal(now.face, now.editor);
  assert.deepEqual(now.faceColors, { hair: '#FF0000' });
});

browserTest('連携: for を付け替えると新しい顔だけが、消すとどの顔も替わらない', { html: `<kirigao-face id="a" code="${A}"></kirigao-face><kirigao-face id="b"></kirigao-face>${EDITOR('for="a"')}` }, async (page) => {
  await ready(page);
  const codes = () => page.evaluate(() => ['a', 'b'].map((id) => document.getElementById(id).code).concat(document.querySelector('kirigao-editor').code));
  await openTab(page, 'Glasses');
  await tile(page, 1).click();
  const [a1] = await codes();

  await page.evaluate(() => document.querySelector('kirigao-editor').setAttribute('for', 'b'));
  assert.equal((await codes())[1], a1, 'もう選んだ後なので、選んだ顔が新しい相手に入る');
  await tile(page, 2).click();
  const [a2, b2, e2] = await codes();
  assert.equal(a2, a1, '前の相手は、もう替わらない');
  assert.equal(b2, e2);
  assert.notEqual(b2, a1);

  // 前の相手を書きかえても、エディタは動かない
  await page.evaluate((code) => (document.getElementById('a').code = code), A);
  assert.equal((await codes())[2], e2);

  await page.evaluate(() => document.querySelector('kirigao-editor').removeAttribute('for'));
  await tile(page, 3).click();
  const [a3, b3, e3] = await codes();
  assert.deepEqual([a3, b3], [A, e2]);
  assert.notEqual(e3, e2);
  await page.evaluate((code) => (document.getElementById('b').code = code), A);
  assert.equal((await codes())[2], e3);
});

browserTest('連携: 顔が後から置かれても、同じ id で置き直されても、id が後から付いてもつながる', { html: EDITOR('for="me"') }, async (page) => {
  await ready(page);
  const put = (code) =>
    page.evaluate((c) => {
      const face = document.createElement('kirigao-face');
      face.id = 'me';
      if (c) face.code = c;
      document.body.prepend(face);
    }, code);
  await put(A);
  assert.equal((await look(page)).editor, A, 'まだ何も選んでいないので、置かれた顔から始まる');
  await openTab(page, 'Glasses');
  await tile(page, 2).click();
  const picked = await look(page);
  assert.equal(picked.face, picked.editor);

  // 外して、別の顔を同じ id で置く。選んだ後なので、エディタの顔が入る
  await page.evaluate(() => document.querySelector('kirigao-face').remove());
  await tile(page, 3).click();
  await put(A);
  let now = await look(page);
  assert.equal(now.face, now.editor);
  assert.notEqual(now.face, A);
  await tile(page, 4).click();
  now = await look(page);
  assert.equal(now.face, now.editor);
  await page.evaluate((code) => (document.querySelector('kirigao-face').code = code), A);
  assert.equal((await look(page)).editor, A);

  // id を外すと切れ、付け直すとつながる
  await page.evaluate(() => (document.querySelector('kirigao-face').id = 'other'));
  await tile(page, 5).click();
  assert.equal((await look(page)).face, A);
  await page.evaluate(() => (document.querySelector('kirigao-face').id = 'me'));
  now = await look(page);
  assert.equal(now.face, now.editor);
  assert.notEqual(now.face, A);
});

browserTest('連携: Shadow DOM の中でも、同じ中にいる顔とつながる（外の同じ id とはつながらない）', { html: `<kirigao-face id="me" code="${A}"></kirigao-face><div id="host"></div>` }, async (page) => {
  await page.evaluate(() => {
    const root = document.getElementById('host').attachShadow({ mode: 'open' });
    root.innerHTML = '<kirigao-face id="me"></kirigao-face><kirigao-editor for="me" lang="en" style="display:block;width:420px;height:600px"></kirigao-editor>';
  });
  const codes = () =>
    page.evaluate(() => {
      const root = document.getElementById('host').shadowRoot;
      return { inner: root.querySelector('kirigao-face').code, editor: root.querySelector('kirigao-editor').code, outer: document.getElementById('me').code };
    });
  await openTab(page, 'Glasses');
  await tile(page, 3).click();
  const picked = await codes();
  assert.equal(picked.inner, picked.editor);
  assert.equal(picked.outer, A);
  const other = `f2${'1'.repeat(32)}`;
  await page.evaluate((code) => (document.getElementById('host').shadowRoot.querySelector('kirigao-face').code = code), other);
  assert.equal((await codes()).editor, other);
});

/** 片付けてから、ページにある要素と見張りの数をかぞえる道具 */
async function counter(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  return async () => {
    // Chromium は、最後に使った見た目の計算を1〜2個ぶん覚えていて、外した部品もいっしょに残る。画面の設定を替えると忘れる
    for (const colorScheme of ['dark', 'light']) await page.emulateMedia({ colorScheme });
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok))));
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    const of = (name) => metrics.find((m) => m.name === name).value;
    return { nodes: of('Nodes'), listeners: of('JSEventListeners') };
  };
}
/** 数が base まで戻るのを待つ（外した部品も、弾む動きが終わる時刻までは、ブラウザが持っている）。戻らなければ、残った数で不合格になる */
async function settles(count, base) {
  const end = Date.now() + 8000;
  let now;
  do {
    now = await count();
    if (now.nodes <= base.nodes && now.listeners <= base.listeners) return;
  } while (Date.now() < end);
  assert.deepEqual(now, base, '付け外しで、何かが残っている');
}

browserTest('片付け: 新しく作って外すことを30回くり返すと、要素も見張りも、部品を置く前の数に戻る', async (page) => {
  const count = await counter(page);
  const base = await count();
  await page.evaluate(async () => {
    for (let i = 0; i < 30; i++) {
      const box = document.createElement('div');
      box.innerHTML = '<kirigao-face id="me" look blink bounce></kirigao-face><kirigao-editor for="me" lang="en" name="a"></kirigao-editor>';
      document.body.append(box);
      const [face, editor] = box.children;
      while (!editor.shadowRoot.querySelector('.tile .art svg')) await new Promise(requestAnimationFrame);
      // 弾んでいる途中・ぱらぱら替わっている途中・押している途中で外す
      face.pop();
      editor.random();
      editor.shadowRoot.querySelector('.tile').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      box.remove();
    }
  });
  await settles(count, base);
});

browserTest('片付け: 同じ部品を30回付け外ししても、要素も見張りも増えない', { html: `<div id="box"><kirigao-face id="me" look blink bounce></kirigao-face>${EDITOR('for="me"')}</div>` }, async (page) => {
  await ready(page);
  // ページは開いたときに作られて、そのまま残る。先に全部を開いておく
  await page.evaluate(() => {
    const root = document.querySelector('kirigao-editor').shadowRoot;
    for (const category of root.querySelectorAll('.rail [role="tab"]')) {
      category.click();
      for (const sub of root.querySelectorAll('.row [role="tab"]')) sub.click();
    }
    window.box = document.getElementById('box');
  });
  const rounds = (n) =>
    page.evaluate(async (times) => {
      const root = window.box.lastChild.shadowRoot;
      for (let i = 0; i < times; i++) {
        document.body.append(window.box);
        do await new Promise(requestAnimationFrame);
        while ([...root.querySelectorAll('.body .tile')].some((t) => !t.querySelector('svg')));
        window.box.remove();
      }
    }, n);
  const count = await counter(page);
  await rounds(2);
  const base = await count();
  await rounds(30);
  await settles(count, base);
});
