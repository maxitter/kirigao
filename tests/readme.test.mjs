// 役割: 説明文（README・docs/GUIDE・docs/API・ARCHITECTURE）のコード例が、書いてあるまま動く。日英で例がそろっている。文書の中のリンク・絵・見出しへの飛び先が、全部つながる。配布物は、文字コードを知らせないページでも読める
//   dist を使うので、先に pnpm build をしておく。画面の部品の例は、ここでは構文だけを見る（動かすのは tests/browser/docs.test.mjs）
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

import * as api from '../src/index.ts';
import * as kit from '../src/kit.ts';

const readApi = new Set([...Object.keys(api), ...Object.keys(kit)]);
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
/** 文書を、節（## の見出し）ごとに分ける。見えない所（HTML のコメント）は、先に消す */
const sections = (p) => read(p).replace(/<!--[\s\S]*?-->/g, '').split(/^(?=## )/m);
/** その言葉のコード例。placed … 何番目の節にあるかも付ける（日英で、別の節へ動いたのを見つける） */
const blocks = (p, lang, placed = false) => sections(p).flatMap((text, i) => [...text.matchAll(/```(\w+)\n([\s\S]*?)```/g)].filter((m) => m[1] === lang).map((m) => (placed ? `${i}: ${m[2]}` : m[2])));
/** 使う人が読む文書。日本語と英語の組 */
const PAIRS = [['README.ja.md', 'README.md'], ['docs/GUIDE.ja.md', 'docs/GUIDE.md'], ['docs/API.ja.md', 'docs/API.md']];
/** リンクを調べる文書 */
const DOCS = [...PAIRS.flat(), 'CONTRIBUTING.md', 'CHANGELOG.md', 'docs/ARCHITECTURE.md', 'docs/DESIGN.md', 'docs/FAILURES.md'];

for (const file of [...PAIRS.flat(), 'docs/ARCHITECTURE.md']) {
  test(`${file}: JavaScript の例が動く`, async () => {
    // パッケージの中に置くと、'kirigao' で自分自身を読める
    const dir = mkdtempSync(fileURLToPath(new URL('.readme-', root)));
    try {
      const codes = blocks(file, 'js');
      // 画面や画像の import が要る例は、Node.js では動かせないので、構文だけを見る
      const needsPage = (c) => /document|new Image|\.png'/.test(c);
      assert.ok(codes.some((c) => !needsPage(c)));
      for (const [i, code] of codes.entries()) {
        writeFileSync(`${dir}/${i}.mjs`, code);
        if (needsPage(code)) execFileSync(process.execPath, ['--check', `${dir}/${i}.mjs`], { stdio: 'pipe' });
        else await import(`${dir}/${i}.mjs`);
      }
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
}

test('HTML の例の script は、構文が正しい', () => {
  for (const file of PAIRS.flat()) for (const code of blocks(file, 'html')) for (const [, js] of code.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(js, { filename: file });
});

test('日本語と英語で、コード例がそろっている（コメント・lang・ボタンの字のほか）', () => {
  // コメントは、行の頭か空白の後の // だけを消す（URL の // は残す）。ボタンは、中の字だけを消す（属性は比べる）
  const plain = (c) => c.replace(/(^|\s)\/\/.*$/gm, '$1').replace(/lang="\w+"/g, '').replace(/(<button[^>]*>).*?(<\/button>)/g, '$1$2').replace(/[ \t]+$/gm, '');
  for (const [ja, en] of PAIRS) for (const lang of ['html', 'js', 'tsx', 'sh', 'css']) assert.deepEqual(blocks(ja, lang, true).map(plain), blocks(en, lang, true).map(plain), `${en}: ${lang}`);
});

test('日本語と英語で、文の中のコードがそろっている（日本語の言葉が入った物のほか）', () => {
  const spans = (p) => [...new Set([...read(p).replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\n]+)`/g)].map((m) => m[1]).filter((v) => !/[^\x00-\x7f]/.test(v)))].sort();
  // 英語にだけある書き方（日本語版は、同じ所を日本語の言葉で書いている）
  const EN_ONLY = ['randomFaces(count)'];
  for (const [ja, en] of PAIRS) assert.deepEqual(spans(en).filter((v) => !EN_ONLY.includes(v)), spans(ja), en);
});

test('日本語と英語で、絵がそろっている（言葉のある絵は .ja と .en、ほかは同じ絵）', () => {
  // 見えない所（HTML のコメント・コードの中）に書いた絵は、数えない
  const images = (p) => sections(p).flatMap((text, i) => [...visible(text).matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => `${i}: ${m[1]}`));
  for (const [ja, en] of PAIRS) {
    assert.deepEqual(images(ja).map((v) => v.replace('.ja.', '.en.')), images(en), en);
    assert.deepEqual(images(ja).filter((v) => v.includes('.en.')), [], `${ja}: 英語の絵を使っている`);
    assert.deepEqual(images(en).filter((v) => v.includes('.ja.')), [], `${en}: 日本語の絵を使っている`);
  }
});

/** 文として見える所（HTML のコメント・コードの塊・文の中のコードのほか） */
const visible = (text) => text.replace(/<!--[\s\S]*?-->/g, '').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');

/** GitHub が見出しに付ける名前（小文字にして、字・数字・空白・ハイフン・下線のほかを消し、空白をハイフンにする。同じ名前の2つ目からは -1、-2…） */
const anchors = (p) => {
  const seen = new Map();
  const text = read(p).replace(/<!--[\s\S]*?-->/g, '').replace(/```[\s\S]*?```/g, '');
  const names = [...text.matchAll(/^#{1,6} +(.+)$/gm)].map(([, title]) => {
    const name = title.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(^|\s)_+([^_]+)_+(?=\s|$)/g, '$1$2').replace(/[`*]/g, '').trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '').replaceAll(' ', '-');
    const n = seen.get(name) ?? 0;
    seen.set(name, n + 1);
    return n ? `${name}-${n}` : name;
  });
  return new Set([...names, ...[...text.matchAll(/<a (?:id|name)="([^"]+)"/g)].map((m) => m[1])]);
};

test('文書の中のリンク・絵・見出しへの飛び先が、全部つながる', () => {
  const broken = [];
  for (const file of DOCS) {
    // 行き先の後ろに題（"…"）が付いたリンクも拾う
    for (const [, to] of visible(read(file)).matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      if (/^(https?:|mailto:)/.test(to)) continue;
      // # は、はじめの1つで分ける（a.md#b#c は、b#c という見出しを探して、切れていると分かる）
      const cut = to.indexOf('#');
      const [path, hash] = cut < 0 ? [to, ''] : [to.slice(0, cut), to.slice(cut + 1)];
      const target = path ? new URL(path, new URL(file, root)) : new URL(file, root);
      if (!existsSync(target)) broken.push(`${file}: ${to}（ファイルが無い）`);
      else if (hash && target.pathname.endsWith('.md') && !anchors(fileURLToPath(target).slice(fileURLToPath(root).length)).has(decodeURIComponent(hash))) broken.push(`${file}: ${to}（見出しが無い）`);
    }
  }
  assert.deepEqual(broken, []);
});

test('コード例が読み込む名前（kirigao・kirigao/…）は、package.json の exports にある', () => {
  const names = Object.keys(JSON.parse(read('package.json')).exports);
  for (const file of PAIRS.flat())
    for (const lang of ['js', 'tsx'])
      for (const code of blocks(file, lang)) for (const [, name] of code.matchAll(/(?:from|import) '(kirigao(?:\/[^']+)?)'/g)) assert.ok(names.includes(name === 'kirigao' ? '.' : `.${name.slice(7)}`), `${file}: ${name}`);
});

test('入れ方のコマンドは、いまの入れ方と同じ（npm に出したら、ここと文書を一緒に替える）', () => {
  for (const file of PAIRS.flat()) for (const code of blocks(file, 'sh')) assert.equal(code, 'npm install github:maxitter/kirigao\n', file);
});

test('文書に出てくる CSS 変数（--kirigao-…）は、部品が読む名前', () => {
  const known = new Set(read('src/elements/style.ts').match(/--kirigao-[a-z]+/g));
  for (const file of PAIRS.flat()) for (const name of read(file).match(/--kirigao-[a-z]+/g) ?? []) assert.ok(known.has(name), `${file}: ${name}`);
});

test('dist は ASCII だけ（文字コードを知らせないページ・サーバーでも、読み違えない）', () => {
  for (const f of ['kirigao.global.js', 'index.js', 'kit.js', 'elements.js']) assert.doesNotMatch(read(`dist/${f}`), /[^\x00-\x7f]/, f);
});

test('使う人のエディタに出る説明は英語（1行の説明に日本語が無い）', () => {
  for (const f of ['index', 'kit', 'elements/kirigaoFace', 'elements/kirigaoEditor', 'core/random', 'core/code', 'core/presets', 'core/pairs']) {
    const docs = read(`dist/types/${f}.d.ts`).matchAll(/\/\*\* ([^\n]*) \*\/\n\s*(?:export (?:declare )?(?:function|const|interface|type|class) (\w+))?/g);
    for (const [, text, name] of docs) if (name ? readApi.has(name) : f === 'index') assert.doesNotMatch(text, /[ぁ-んァ-ヶ一-龠]/, `${f}: ${text}`);
  }
});
