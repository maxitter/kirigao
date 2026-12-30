// 役割: どんなページに置いても止まらない（二重の読み込み・きびしい CSP・壊れた属性）
import assert from 'node:assert/strict';
import { browserTest, EDITOR, openTab, ready, tile, until } from './page.mjs';

const A = 'f29b60a070633m33336331331001100k4c';
/** 絵の中身（切り抜きの名前は、描くたびに変わるので消す）*/
const drawn = (page, selector) => page.evaluate((s) => document.querySelector(s).shadowRoot.querySelector('svg').outerHTML.replace(/kv\w+-/g, ''), selector);

browserTest('二重に読み込んでも例外にならず、使われる class は1つ', { html: `<kirigao-face id="me" code="${A}"></kirigao-face>${EDITOR('for="me"')}` }, async (page) => {
  await ready(page);
  const same = () =>
    page.evaluate(() => [customElements.get('kirigao-face') === kirigao.KirigaoFace, customElements.get('kirigao-editor') === kirigao.KirigaoEditor, document.querySelector('kirigao-face') instanceof kirigao.KirigaoFace, new kirigao.KirigaoFace().localName]);
  const good = [true, true, true, 'kirigao-face'];
  assert.deepEqual(await same(), good);
  await page.evaluate(() => (window.first = window.kirigao));
  await page.addScriptTag({ url: '/kirigao.global.js' });
  assert.equal(await page.evaluate(() => window.first !== window.kirigao), true, '2回目も読み込まれている');
  assert.deepEqual(await same(), good);
  await openTab(page, 'Glasses');
  await tile(page, 3).click();
  assert.equal(await page.evaluate(() => document.querySelector('kirigao-face').face.glasses), 3);
});

const CSP = "default-src 'self'; require-trusted-types-for 'script'; img-src 'self' data: blob:";

browserTest('（下の確かめの前提）この CSP は、ふつうの innerHTML・style 属性・外の画像を止める', { csp: CSP, allow: /TrustedHTML|Content Security Policy/ }, async (page) => {
  const stopped = await page.evaluate(async () => {
    const list = [];
    document.addEventListener('securitypolicyviolation', (e) => list.push(e.effectiveDirective));
    const p = document.createElement('p');
    try {
      p.innerHTML = '<b>x</b>';
    } catch {}
    p.setAttribute('style', 'color:red');
    new Image().src = 'https://example.com/x.png';
    while (list.length < 3) await new Promise(requestAnimationFrame);
    return list.sort();
  });
  assert.deepEqual(stopped, ['img-src', 'require-trusted-types-for', 'style-src-attr']);
});

// 止められた物があれば console.error に出るので、共通の合否で不合格になる
browserTest('きびしい CSP（Trusted Types つき）でも、描けて、選べて、書き出せる', {
  csp: CSP,
  html: `<kirigao-face id="me" code="${A}" look blink bounce grain="/grain.png" label="Alice" colors='{"hair":"#ff0000"}'></kirigao-face>${EDITOR('for="me" grain="/grain.png"')}`,
}, async (page) => {
  await ready(page);
  assert.ok((await drawn(page, 'kirigao-face')).includes('<path'));
  assert.equal(await page.evaluate(() => document.querySelector('kirigao-face').offsetWidth), 120, '部品の CSS が当たっている');
  for (const name of ['Eyes', 'Adjust', 'Clothes', 'Glasses']) await openTab(page, name);
  await tile(page, 3).click();
  await page.getByRole('button', { name: 'Random' }).click();
  // 顔には、ぱらぱら替わり終えたときに入る
  await until(page, () => document.querySelector('kirigao-face').code === document.querySelector('kirigao-editor').code);
  const made = await page.evaluate(async () => {
    const blob = await document.querySelector('kirigao-editor').toBlob({ size: 64 });
    return [blob.type, blob.size > 500];
  });
  assert.deepEqual(made, ['image/png', true]);
});

const BROKEN = {
  code: ['', 'f2', 'nope', 'f2zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz', `${A}0`, '"><img src=x onerror=alert(1)>', '__proto__'],
  colors: ['{', 'null', '[]', '5', '"red"', '{"hair":5}', '{"hair":"red"}', '{"skin":null,"nope":"#ffffff"}', '{"__proto__":{"hair":"#ff0000"}}', '{"hair":"#fff\\"/><script>"}'],
  view: ['', 'nope', 'constructor', '__proto__', '1 2 3', '0 0 0 0', '0 0 -5 10', '0 0 1e999 5', 'NaN NaN NaN NaN', '0 0 100 100"><script>'],
};

browserTest('壊れた属性の <kirigao-face> は、標準で描く。はじめからでも、後から書いても', { html: '<kirigao-face id="standard"></kirigao-face>' }, async (page) => {
  const made = await page.evaluate(async (broken) => {
    const art = (el) => el.shadowRoot.querySelector('svg')?.outerHTML.replace(/kv\w+-/g, '');
    const frame = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok)));
    await frame();
    const standard = art(document.getElementById('standard'));
    const wrong = [];
    for (const [name, values] of Object.entries(broken))
      for (const value of values) {
        const early = document.createElement('kirigao-face');
        early.setAttribute(name, value);
        const late = document.createElement('kirigao-face');
        document.body.append(early, late);
        await frame();
        late.setAttribute(name, value);
        await frame();
        for (const [when, el] of [['はじめから', early], ['後から', late]]) if (!standard || art(el) !== standard) wrong.push(`${name}=${value}（${when}）`);
        early.remove();
        late.remove();
      }
    return wrong;
  }, BROKEN);
  assert.deepEqual(made, []);
});

browserTest('壊れた属性の <kirigao-editor> は、標準で描けて、選べる', { html: EDITOR() }, async (page) => {
  await ready(page);
  const standard = await page.evaluate(() => document.querySelector('kirigao-editor').code);
  const art = await drawn(page, 'kirigao-editor');
  for (const name of ['code', 'colors'])
    for (const value of BROKEN[name]) {
      await page.evaluate(([n, v]) => {
        document.querySelector('kirigao-editor').remove();
        const editor = document.createElement('kirigao-editor');
        editor.setAttribute(n, v);
        editor.setAttribute('for', 'いない');
        document.body.append(editor);
      }, [name, value]);
      await ready(page);
      assert.equal(await page.evaluate(() => document.querySelector('kirigao-editor').code), standard, `${name}=${value}`);
      assert.equal(await drawn(page, 'kirigao-editor'), art, `${name}=${value}`);
    }
  await openTab(page, 'Glasses');
  await tile(page, 3).click();
  assert.equal(await page.evaluate(() => document.querySelector('kirigao-editor').face.glasses), 3);
});

browserTest('壊れた code・colors の顔とつながっても、エディタは標準で始まり、選べば顔が直る', { html: `<kirigao-face id="me" code="nope" colors="{"></kirigao-face>${EDITOR('for="me"')}` }, async (page) => {
  await ready(page);
  await openTab(page, 'Glasses');
  await tile(page, 3).click();
  const [face, editor, colors] = await page.evaluate(() => [document.querySelector('kirigao-face').getAttribute('code'), document.querySelector('kirigao-editor').code, document.querySelector('kirigao-face').colors]);
  assert.equal(face, editor);
  assert.deepEqual(colors, {});
});
