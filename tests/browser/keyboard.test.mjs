// 役割: キーボードだけで似顔絵を作れる。操作できる物には、読み上げの名前がある
import assert from 'node:assert/strict';
import { browserTest, EDITOR, events, openTab, ready, record } from './page.mjs';

/** いまフォーカスのある物（部品の中まで見る） */
const focused = (page) =>
  page.evaluate(() => {
    let at = document.activeElement;
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
    return { role: at.getAttribute('role') ?? at.localName, name: at.getAttribute('aria-label') ?? at.textContent, on: at.getAttribute('aria-selected') ?? at.getAttribute('aria-checked'), i: at.dataset.i };
  });
/** 目あての物に着くまで Tab を押す */
async function tabTo(page, role) {
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const now = await focused(page);
    if (now.role === role) return now;
  }
  assert.fail(`Tab で ${role} に着かない`);
}
const face = (page) => page.evaluate(() => document.querySelector('kirigao-editor').face);

browserTest('キーボードだけで、カテゴリを替え、タイルを選び、戻せる', { html: EDITOR() }, async (page) => {
  await ready(page);
  await record(page);
  assert.deepEqual(await tabTo(page, 'tab'), { role: 'tab', name: 'Hair', on: 'true', i: undefined });
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await focused(page), { role: 'tab', name: 'Face', on: 'true', i: undefined });
  await page.keyboard.press('End');
  assert.equal((await focused(page)).name, 'Background');
  assert.deepEqual(await events(page), [], '見て回るだけでは、何も選ばれない');

  const start = await tabTo(page, 'radio');
  assert.equal(start.on, 'true', 'いま選んである物から始まる');
  assert.equal(Number(start.i), (await face(page)).bg);
  await page.keyboard.press(Number(start.i) > 0 ? 'ArrowLeft' : 'ArrowRight');
  const next = await focused(page);
  assert.equal(Math.abs(next.i - start.i), 1);
  assert.equal(next.on, 'true');
  assert.equal((await face(page)).bg, Number(next.i));
  assert.deepEqual((await events(page)).map((e) => e.type), ['change']);
  await page.keyboard.press('ArrowDown');
  const below = await focused(page);
  assert.ok(below.i - next.i > 1, '下は、1行ぶん進む');
  assert.equal((await face(page)).bg, Number(below.i));

  await page.keyboard.press('Control+z');
  assert.equal((await face(page)).bg, Number(next.i));
  await page.keyboard.press('Control+Shift+z');
  assert.equal((await face(page)).bg, Number(below.i));
  assert.equal((await events(page)).length, 4);

  // Shift+Tab で戻って、部品の外へも出られる（閉じこめない）
  for (let i = 0; i < 12 && (await page.evaluate(() => document.activeElement.localName)) === 'kirigao-editor'; i++) await page.keyboard.press('Shift+Tab');
  assert.notEqual(await page.evaluate(() => document.activeElement.localName), 'kirigao-editor');
});

browserTest('キーボードだけで、色を開いて選び、つまみを動かせる', { html: EDITOR() }, async (page) => {
  await ready(page);
  await record(page);
  await page.getByRole('button', { name: 'Hair color' }).focus();
  await page.keyboard.press('Enter');
  const now = await focused(page);
  assert.equal(now.role, 'radio');
  assert.equal(now.on, 'true', '開くと、いまの色に着く');
  const before = (await face(page)).hairColor;
  await page.keyboard.press(before ? 'ArrowLeft' : 'ArrowRight');
  assert.equal((await face(page)).hairColor, before ? before - 1 : 1);
  await page.keyboard.press('Escape');
  assert.deepEqual([(await focused(page)).role, (await focused(page)).name], ['button', 'Hair color']);

  await openTab(page, 'Eyes');
  await openTab(page, 'Adjust');
  assert.equal((await tabTo(page, 'slider')).name, 'Height');
  await page.keyboard.press('ArrowRight');
  assert.equal((await face(page)).eyeY, 4);
  await page.keyboard.press('End');
  assert.equal((await face(page)).eyeY, 6);
  assert.deepEqual((await events(page)).map((e) => e.type), ['change', 'change', 'change']);
});

for (const lang of ['en', 'ja']) {
  browserTest(`読み上げ: 全部のカテゴリとページで、操作できる物に名前がある（${lang}）`, { html: `<kirigao-face label="Alice"></kirigao-face><kirigao-editor lang="${lang}"></kirigao-editor>` }, async (page) => {
    await ready(page);
    const cdp = await page.context().newCDPSession(page);
    const total = await page.locator('kirigao-editor .rail [role="tab"]').count();
    assert.equal(total, 11);
    const nameless = [];
    let checked = 0;
    for (let i = 0; i < total; i++) {
      const pages = await page.evaluate((n) => {
        const root = document.querySelector('kirigao-editor').shadowRoot;
        root.querySelectorAll('.rail [role="tab"]')[n].click();
        return Math.max(1, root.querySelectorAll('.row [role="tab"]').length);
      }, i);
      for (let k = 0; k < pages; k++) {
        await page.evaluate((n) => document.querySelector('kirigao-editor').shadowRoot.querySelectorAll('.row [role="tab"]')[n]?.click(), k);
        // ブラウザが読み上げに渡す一覧（Shadow DOM の中も入る）
        const { nodes } = await cdp.send('Accessibility.getFullAXTree');
        for (const node of nodes) {
          const role = node.role?.value;
          const acts = ['button', 'tab', 'radio', 'slider', 'ColorWell', 'radiogroup', 'tablist', 'tabpanel', 'img', 'image'].includes(role) || node.properties?.some((p) => p.name === 'focusable' && p.value.value);
          if (node.ignored || !acts || role === 'RootWebArea') continue;
          checked++;
          if (!node.name?.value.trim()) nameless.push(`${i}.${k}: ${role}`);
          if (lang === 'ja' && role === 'radio' && !/[ぁ-んァ-ヶ一-龠]/.test(node.name?.value)) nameless.push(`${i}.${k}: 日本語でない ${node.name?.value}`);
        }
      }
    }
    assert.ok(checked > 300, `数えた物: ${checked}`);
    assert.deepEqual(nameless, []);
  });
}
