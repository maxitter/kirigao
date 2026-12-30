// 役割: 説明文（README・docs/GUIDE・docs/API）の HTML の例が、書いてあるまま貼って、エラーなく絵が出る。日本語と英語の両方
//   例の中の URL は、いま配っている場所（デモのコード例と同じ）でなければいけない。動かすときは、手元の物に替える（テストは外へ通信しない）
//   読み込みの1行だけの例は、動かす物が無いので飛ばす
//   保存する例・保存した顔を出す例・PNG にする例は、操作した結果（開き直すと顔と色が戻る・ファイルが落ちてくる）まで見る
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { browserTest, tile, until } from './page.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
/** 文書と、その中にあるはずの「動かす例」の数（例が消えたのに、気づかず通るのを防ぐ） */
const DOCS = { 'README.md': 1, 'README.ja.md': 1, 'docs/GUIDE.md': 14, 'docs/GUIDE.ja.md': 14, 'docs/API.md': 1, 'docs/API.ja.md': 1 };
/** いま配っている場所。デモのコード例が読み込む URL と、その隣の紙の質感 */
const LIB = read('demo/demo.js').match(/const LIB = '([^']+)'/)[1];
const GRAIN = new URL('../assets/paper-grain.png', LIB).href;
const LOADER = `<script src="${LIB}"></script>`;
const CODE = 'f29b60a070633m33336331331001100k4c';
const SKIN = { skin: '#9FC3FF' };

/** 操作まで見る例。例が呼ぶ関数の名前には頼らず、置いてある物で見分ける（名前を打ち間違えた例を、見逃さない） */
const KINDS = {
  save: (html) => html.includes('<kirigao-editor') && html.includes("'avatar'"),
  show: (html) => html.includes('<kirigao-face id="avatar"'),
  png: (html) => html.includes('<button id="save"'),
};
const kindOf = (html) => Object.keys(KINDS).find((kind) => KINDS[kind](html));

/** 顔・エディタ・画像が、どれも最後まで描けている（エディタは、似顔絵とタイルまで） */
const drawn = (page) =>
  until(page, () => {
    const faces = [...document.querySelectorAll('kirigao-face')];
    const editors = [...document.querySelectorAll('kirigao-editor')];
    const images = [...document.images];
    return (
      faces.length + editors.length + images.length > 0 &&
      faces.every((el) => el.shadowRoot?.querySelector('svg')) &&
      editors.every((el) => el.shadowRoot?.querySelector('.tile .art svg') && el.shadowRoot.querySelector('.camera svg')) &&
      images.every((img) => img.complete && img.naturalWidth > 0)
    );
  });
/** いま出ている顔と、好きな色 */
const shown = (page, selector) => page.evaluate((s) => (({ code, colors }) => ({ code, colors }))(document.querySelector(s)), selector);

for (const [file, count] of Object.entries(DOCS)) {
  const all = [...read(file).matchAll(/```html\n([\s\S]*?)```/g)].map((m) => m[1]);
  test(`${file}: 例の中の URL は、いま配っている場所`, () => {
    const urls = all.flatMap((html) => [...html.matchAll(/https?:\/\/[^"'\s]+/g)].map((m) => m[0]));
    assert.deepEqual(urls.filter((url) => url !== LIB && url !== GRAIN), []);
  });
  // API 早見表は、読み込み方を README とガイドに任せている
  if (!file.includes('API')) test(`${file}: はじめの例に、読み込みの1行がある（コメントに隠れていない）`, () => assert.ok(all[0].replace(/<!--[\s\S]*?-->/g, '').includes(LOADER)));

  // バンドラーで書く JavaScript の例のうち、画面が要る物。読み込みの行を、読み込み済みのページの形に替えて動かす
  const scripts = [...read(file).matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1]).filter((code) => /document|new Image|\.png'/.test(code));
  test(`${file}: 画面が要る JavaScript の例が ${file.includes('GUIDE') ? 1 : 0} 個ある`, () => assert.equal(scripts.length, file.includes('GUIDE') ? 1 : 0));
  scripts.forEach((code, i) => {
    const js = code
      .replace(/^import 'kirigao\/elements';\n/m, '')
      .replace(/^import (\w+) from 'kirigao\/paper-grain\.png';/m, "const $1 = '/grain.png';")
      .replace(/^import \{([^}]+)\} from 'kirigao';/m, 'const {$1} = kirigao;');
    browserTest(`${file} の、画面が要る JavaScript の例 ${i + 1}: エラーなく絵が出る`, { html: `<script type="module">${js}</script>` }, async (page) => {
      assert.doesNotMatch(js, /^import /m, '替えていない import が残っている');
      await drawn(page);
    });
  });

  // CSS の例: 書いた宣言がどれも通り（打ち間違いは、ブラウザが捨てる）、相手は2つのタグだけ
  const sheets = [...read(file).matchAll(/```css\n([\s\S]*?)```/g)].map((m) => m[1]);
  if (sheets.length)
    browserTest(`${file} の CSS の例: 書いた宣言が、どれも通る`, {}, async (page) => {
      const lost = await page.evaluate((texts) => {
        const out = [];
        for (const text of texts) {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(text);
          const written = [...text.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), names: body.split(';').map((d) => d.split(':')[0].trim()).filter(Boolean) }));
          if (written.length !== sheet.cssRules.length) out.push(`決まりの数が違う: ${text}`);
          written.forEach(({ selector, names }, i) => {
            if (!/^kirigao-(face|editor)(:not\(:defined\))?$/.test(selector)) out.push(`相手が違う: ${selector}`);
            for (const name of names) if (!sheet.cssRules[i]?.style.getPropertyValue(name)) out.push(`${selector} { ${name} }`);
          });
        }
        return out;
      }, sheets);
      assert.deepEqual(lost, []);
    });
  const examples = all.map((html) => html.replace(`${LOADER}\n`, '').replaceAll(GRAIN, '/grain.png').replaceAll("'/paper-grain.png'", "'/grain.png'")).filter((html) => /<kirigao-|<script[ >]/.test(html));
  test(`${file}: 動かす例が ${count} 個ある`, () => assert.equal(examples.length, count));
  if (file.includes('GUIDE')) test(`${file}: 保存する例・保存した顔を出す例・PNG にする例が、1つずつある`, () => assert.deepEqual(examples.map(kindOf).filter(Boolean).sort(), ['png', 'save', 'show']));
  examples.forEach((html, i) => {
    browserTest(`${file} の HTML の例 ${i + 1}: 貼るだけで、エラーなく絵が出る`, { html }, async (page) => {
      await drawn(page);
      const kind = kindOf(html);
      // 似顔絵とつないだエディタ: 選ぶと、似顔絵が替わる
      const linked = html.match(/<kirigao-editor[^>]* for="([\w-]+)"/)?.[1];
      if (linked) {
        const first = (await shown(page, `#${linked}`)).code;
        await tile(page, 5).click();
        await until(page, ([id, was]) => document.getElementById(id).code !== was, [linked, first]);
      }
      // 押すと別の人になる顔
      if (html.includes('<kirigao-face id="hello"')) {
        const first = (await shown(page, '#hello')).code;
        await page.locator('#hello').click();
        await until(page, (was) => document.getElementById('hello').code !== was, first);
      }
      // フォームの中のエディタ: 符号と好きな色が、フォームの値に入る
      if (html.includes('<form')) {
        await page.evaluate((colors) => (document.querySelector('kirigao-editor').colors = colors), SKIN);
        const sent = await page.evaluate(() => Object.fromEntries(new FormData(document.querySelector('form'))));
        assert.match(sent.avatar ?? '', /^f2\w{32}$/);
        assert.deepEqual(JSON.parse(sent['avatar-colors'] ?? 'null'), SKIN);
      }
      if (kind === 'save') {
        // 好きな色に変えてから選ぶと、顔と色の両方が保存される（色は、大文字にそろえて返る）
        const first = (await shown(page, 'kirigao-editor')).code;
        await page.evaluate((colors) => (document.querySelector('kirigao-editor').colors = colors), SKIN);
        await tile(page, 5).click();
        await until(page, (was) => ((code) => code?.length === 34 && code !== was)(JSON.parse(localStorage.getItem('avatar') ?? '{}').code), first);
        const saved = await page.evaluate(() => (({ code, colors }) => ({ code, colors }))(JSON.parse(localStorage.getItem('avatar'))));
        assert.deepEqual(saved.colors, SKIN);
        // 開き直すと、保存した顔と色から始まる
        await page.reload();
        await drawn(page);
        assert.deepEqual(await shown(page, 'kirigao-editor'), saved);
      }
      if (kind === 'show') {
        // 保存してあった顔と色が、開くと出る
        await page.evaluate((saved) => localStorage.setItem('avatar', JSON.stringify(saved)), { code: CODE, colors: SKIN });
        await page.reload();
        await drawn(page);
        assert.deepEqual(await shown(page, 'kirigao-face'), { code: CODE, colors: SKIN });
      }
      if (kind === 'png') {
        // 押すと、いまの符号の名前の PNG が落ちてくる
        const { code } = await shown(page, 'kirigao-editor');
        const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save').click()]);
        assert.equal(download.suggestedFilename(), `${code}.png`);
      }
    });
  });
}
