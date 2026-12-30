// 役割: 動き（look・blink・bounce）は、見えている間だけ。動きを減らす設定では、すべて止まる（README の Only faces on screen are animated）
//   時計は手で進める（page.clock）。長く待たずに、何十秒ぶんも確かめられる
import assert from 'node:assert/strict';
import { browserTest, EDITOR, ready } from './page.mjs';

const FACE = '<kirigao-face look blink bounce></kirigao-face>';

/** 部品の中の変化を、数え始める */
const watch = (page, selector) =>
  page.evaluate((s) => {
    window.moves = [];
    const root = document.querySelector(s).shadowRoot;
    // 向き … 紙の層の transform / まばたき … 目の紙の入れ替え
    window.eye = new MutationObserver((list) => {
      for (const m of list) window.moves.push(m.type === 'attributes' ? 'look' : 'blink');
    });
    window.eye.observe(root, { subtree: true, childList: true, attributeFilter: ['transform'] });
  }, selector);
/** 時計を進めて、その間に起きた変化の種類を返す */
async function after(page, ms) {
  await page.evaluate(() => (window.moves.length = 0));
  await page.clock.runFor(ms);
  return page.evaluate(() => [...new Set(window.moves)].sort());
}
/** 見えているか・隠れたかが、部品にも伝わるまで待つ（同じ仕組みの見張りを後から足すと、部品の見張りの後に呼ばれる） */
const seen = (page, selector, on) =>
  page.evaluate(
    ([s, want]) =>
      new Promise((ok) => {
        new IntersectionObserver(([e], self) => {
          if (e.isIntersecting !== want) return;
          self.disconnect();
          ok();
        }).observe(document.querySelector(s));
      }),
    [selector, on],
  );

browserTest('look: カーソルのある方へ、紙の層がずれる', { html: '<div style="padding:300px"><kirigao-face code="f29b60a070633m33336331331001100k4c" look></kirigao-face></div>', clock: true }, async (page) => {
  await seen(page, 'kirigao-face', true);
  const nose = () => page.evaluate(() => Number(/translate\(([-\d.]+)/.exec(document.querySelector('kirigao-face').shadowRoot.querySelector('[data-layer^="nose"]').getAttribute('transform') ?? 'translate(0')[1]));
  await page.mouse.move(10, 360);
  await page.clock.runFor(1000);
  assert.ok((await nose()) < -1, `左を向く（${await nose()}）`);
  await page.mouse.move(890, 360);
  await page.clock.runFor(1000);
  assert.ok((await nose()) > 1, `右を向く（${await nose()}）`);
});

browserTest('画面の外では、まばたきも視線も休む。見えると動き出し、また隠れると止まる', { html: `<div style="height:3000px"></div>${FACE}<div style="height:3000px"></div>`, clock: true }, async (page) => {
  await seen(page, 'kirigao-face', false);
  await watch(page, 'kirigao-face');
  assert.deepEqual(await after(page, 20_000), []);

  await page.evaluate(() => scrollTo(0, 2700));
  await seen(page, 'kirigao-face', true);
  assert.deepEqual(await after(page, 6000), ['blink', 'look']);

  await page.evaluate(() => scrollTo(0, 0));
  await seen(page, 'kirigao-face', false);
  assert.deepEqual(await after(page, 20_000), []);
  assert.equal(await page.evaluate(() => document.querySelector('kirigao-face').shadowRoot.querySelectorAll('[data-layer="eyeR"]').length), 1, '目をとじたまま、欠けたままにしない');
});

browserTest('外している間は動かず、置き直すとまた動く', { html: FACE, clock: true }, async (page) => {
  await seen(page, 'kirigao-face', true);
  await watch(page, 'kirigao-face');
  assert.deepEqual(await after(page, 6000), ['blink', 'look']);
  await page.evaluate(() => {
    window.face = document.querySelector('kirigao-face');
    window.face.remove();
  });
  assert.deepEqual(await after(page, 20_000), []);
  await page.evaluate(() => document.body.append(window.face));
  await seen(page, 'kirigao-face', true);
  assert.deepEqual(await after(page, 6000), ['blink', 'look']);
});

/** 動きを減らす設定を替えて、部品へ知らせが届くまで待つ（between … 知らせが届く前にすること） */
async function motion(page, reducedMotion, between) {
  await page.evaluate(() => {
    window.told = new Promise((ok) => {
      window.media = matchMedia('(prefers-reduced-motion: reduce)');
      window.media.addEventListener('change', ok, { once: true });
    });
  });
  await page.emulateMedia({ reducedMotion });
  await between?.();
  await page.evaluate(() => window.told.then(() => {}));
}

/** 正面からずれている紙の層 */
const turned = (page) => page.evaluate(() => [...document.querySelector('kirigao-face').shadowRoot.querySelectorAll('[data-layer]')].map((g) => g.getAttribute('transform')).filter((t) => t && !/^translate\(-?0\.00 -?0\.00\)$/.test(t)));

/** いま動いている物（CSS の動きも、弾みも） */
const running = (page) => page.evaluate(() => ['kirigao-face', 'kirigao-editor'].flatMap((s) => document.querySelector(s)?.shadowRoot.getAnimations().map((a) => a.transitionProperty ?? a.animationName ?? '弾み') ?? []));

browserTest('動きを減らす設定: 顔は、まばたきも視線も弾みもしない。途中で設定を替えても従う', { html: FACE, clock: true, context: { reducedMotion: 'reduce' } }, async (page) => {
  const pop = () => page.evaluate(() => document.querySelector('kirigao-face').pop());
  await seen(page, 'kirigao-face', true);
  await watch(page, 'kirigao-face');
  await page.mouse.move(800, 700);
  assert.deepEqual(await after(page, 20_000), []);
  await pop();
  await page.evaluate(() => (document.querySelector('kirigao-face').face = { glasses: 3 }));
  assert.deepEqual(await running(page), []);

  // 設定を戻すと動く（上の確かめが、空ぶりでない）
  await motion(page, 'no-preference');
  assert.deepEqual(await after(page, 6000), ['blink', 'look']);
  await pop();
  assert.deepEqual(await running(page), ['弾み']);

  await motion(page, 'reduce');
  assert.deepEqual(await after(page, 20_000), []);
  assert.deepEqual(await turned(page), [], '横を向いたまま止まらない');
});

// 前にあった不具合。Chromium は、change を出す前に同じ MediaQueryList の matches が読まれると、change を出さないことがある。
// まばたきのタイマーが、それを読んでいた。いまの pause.ts は、知らせで替わる控えを読む
browserTest('動きを減らす設定: 替わった瞬間に、まばたきのタイマーが重なっても、横を向いたまま止まらない', { html: FACE, clock: true }, async (page) => {
  await seen(page, 'kirigao-face', true);
  await page.mouse.move(800, 700);
  for (let i = 0; i < 40; i++) {
    await page.clock.runFor(1000);
    assert.notDeepEqual(await turned(page), []);
    await motion(page, 'reduce', () => page.clock.runFor(6000));
    assert.deepEqual(await turned(page), [], `${i + 1} 回目`);
    await motion(page, 'no-preference');
  }
});

browserTest('動きを減らす設定: エディタは、選んでも、おまかせでも動かず、change はすぐ1回出る', { html: EDITOR(), context: { reducedMotion: 'reduce' } }, async (page) => {
  await ready(page);
  // 1つ選ぶ・カテゴリを替える・おまかせ、のすぐ後に、動いている物を数える
  const act = () =>
    page.evaluate(() => {
      const editor = document.querySelector('kirigao-editor');
      const root = editor.shadowRoot;
      const moving = [];
      let changes = 0;
      editor.addEventListener('change', () => changes++);
      const check = (name, fn) => {
        fn();
        for (const a of root.getAnimations()) moving.push(`${name}: ${a.transitionProperty ?? a.animationName ?? '弾み'}`);
      };
      check('選ぶ', () => root.querySelector('.tile[aria-checked="false"]').click());
      check('カテゴリ', () => root.querySelector('.rail [aria-selected="false"]').click());
      check('おまかせ', () => editor.random());
      return { moving, changes };
    });
  assert.deepEqual(await act(), { moving: [], changes: 2 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.notDeepEqual((await act()).moving, [], '設定を戻すと動く（上の確かめが、空ぶりでない）');
});
