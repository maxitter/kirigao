// 役割: 説明文書（README・docs/GUIDE）に載せる絵を、デモと配布物から撮り直す。画面を出さない Chromium を使う。先に pnpm build をしておく。
// 使い方: pnpm docs:art [名前…]（省くと全部。名前: hero layers parts colors editor views palettes grain）
// 出力: docs/images/<名前>[.en|.ja].jpg（横 1920px。README の幅の2倍強。場面とエディタは縦 960px。図は、中身に合わせた高さ）
//   hero だけは demo/assets/hero.jpg（README の1枚目と、SNS などで共有したときの絵。デモの1枚目から、ボタンと言葉の切り替えを外した物）
//   layers・parts・colors … デモの場面そのまま（見出しだけ。説明の文は README に字で書く）/ editor … 顔をつくるページ / views・palettes・grain … 使い方の図（言葉によらない）
// 絵は撮るたびにほぼ同じになる: 乱数は決まった種から作る。動きのある場面は、決めた時刻に撮る
// 環境変数: KIRIGAO_PLAYWRIGHT・KIRIGAO_CHROME（tests/browser/page.mjs と同じ）
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}docs/images`;
const want = process.argv.slice(2);
const wants = (name) => !want.length || want.includes(name);

/** 絵の大きさ（CSS の px）と、書き出す倍率 */
const [W, H, SCALE] = [1280, 640, 1.5];
/** README のコード例と同じ顔 */
const FACE = 'f29b60a070633m33336331331001100k4c';
/** 乱数の種。顔ぶれを変えたいときは、ここを変えて撮り直す */
const SEED = { hero: 22, layers: 7, parts: 7, colors: 12 };

// ---- デモを配るサーバーを、空いている番号で起こす ----
const port = await new Promise((done) => { const s = createServer().listen(0, () => { const { port: p } = s.address(); s.close(() => done(p)); }); });
const server = spawn(process.execPath, [`${root}tools/serve.mjs`, String(port)], { stdio: 'ignore' });
// 途中で止まっても、サーバーを残さない
process.on('exit', () => server.kill());
const base = `http://localhost:${port}`;
for (let i = 0; ; i++) {
  if (await fetch(`${base}/demo/`).then((r) => r.ok, () => false)) break;
  if (i > 50) throw new Error('デモのサーバーが起きない');
  await new Promise((r) => setTimeout(r, 100));
}

const { chromium } = await import(process.env.KIRIGAO_PLAYWRIGHT || 'playwright-core');
const browser = await chromium.launch({ headless: true, executablePath: process.env.KIRIGAO_CHROME || undefined });
mkdirSync(out, { recursive: true });
const problems = [];

/** ページを1枚開く。乱数を種から作り、エラーを集める */
async function open(url, { lang = 'en', seed = 1, width = W, height = H, calm = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SCALE, locale: lang === 'ja' ? 'ja-JP' : 'en-US', reducedMotion: calm ? 'reduce' : 'no-preference' });
  await context.addInitScript(([s, l]) => {
    let a = s;
    Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    try { localStorage.setItem('kirigao-lang', l); } catch { /* 覚えられなくても、ブラウザの言語で決まる */ }
  }, [seed, lang]);
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`${url}: ${e}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`${url}: ${m.text()}`));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const save = async (page, name, dir = 'docs/images') => { await page.screenshot({ path: `${root}${dir}/${name}.jpg`, type: 'jpeg', quality: 86 }); console.log(`${dir}/${name}.jpg`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- 1枚目の絵（顔の壁とロゴ）----
if (wants('hero')) {
  const page = await open(`${base}/demo/`, { seed: SEED.hero, calm: true });
  await page.waitForFunction(() => document.documentElement.classList.contains('ready'));
  // 壁を絵の下のふちまで伸ばす（次の場面をのぞかせない）。伸びたぶんの人は、大きさが変わった知らせで足される
  await page.addStyleTag({ content: '#wall{height:100vh!important}.lang,.title .btn,.more,.float{display:none!important}' });
  await page.evaluate(() => dispatchEvent(new Event('resize')));
  await sleep(1200);
  await save(page, 'hero', 'demo/assets');
  await page.context().close();
}

// ---- デモの場面（紙の重なり・流れてくるパーツ・配色）----
/** 撮るまでに待つ時間（その場面が画面に入ってから）と、撮る前にすること */
const SCENES = {
  // 動きを止めると、紙を開いた形のまま止まる
  layers: { wait: 1200, calm: true },
  parts: { wait: 5200 },
  // 押すのは、ページの中から（外から押すと、押す前にブラウザが画面を動かす）
  // 集合写真が、胸まで絵の中に入るように、上の余白と人の大きさを詰める
  colors: { wait: 1600, css: '#colors{padding-top:68px}.crowd{--w:24vw;margin-top:4px!important}', before: (page) => page.evaluate(() => document.querySelector('.palette').click()) },
};
for (const [id, scene] of Object.entries(SCENES)) {
  if (!wants(id)) continue;
  for (const lang of ['en', 'ja']) {
    const page = await open(`${base}/demo/`, { lang, seed: SEED[id], calm: scene.calm });
    await page.waitForFunction(() => document.documentElement.classList.contains('ready'));
    // 説明の文と「続きを見る」の札は外す。場面を、画面の上のふちに合わせる
    await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}.say p,.head p,.more,.float{display:none!important}.sheet{box-shadow:none!important}#layers .pin{min-height:100vh}' + (scene.css ?? '') });
    const align = () => page.evaluate((sel) => scrollTo(0, document.querySelector(sel).getBoundingClientRect().top + scrollY), `#${id}`);
    await align();
    await scene.before?.(page);
    await sleep(scene.wait);
    await align();
    await save(page, `${id}.${lang}`);
    await page.context().close();
  }
}

// ---- 顔をつくるページ ----
if (wants('editor')) {
  for (const lang of ['en', 'ja']) {
    const page = await open(`${base}/demo/editor.html#${FACE}`, { lang });
    await page.waitForFunction(() => document.querySelector('kirigao-editor')?.shadowRoot?.querySelector('button'));
    await sleep(800);
    await save(page, `editor.${lang}`);
    await page.context().close();
  }
}

// ---- 使い方の図（配布物だけで描く。言葉によらないよう、字はコードに書く名前だけ）----
/** 図の土台。生成りの地に、似顔絵と、等幅の字の名前を置く。似顔絵は、下に書いたコードで出る絵そのまま（紙の質感は、grain の図だけ） */
const sheet = (height, css, body) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>kirigao</title>
<script src="/dist/kirigao.global.js"></script>
<style>
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:${height}px;display:grid;place-content:center;background:#EFE6D2;color:#211E1D;font:500 19px/1 ui-monospace,SFMono-Regular,Menlo,monospace;-webkit-font-smoothing:antialiased}
kirigao-face{display:block;box-shadow:0 2px 3px #0003,0 8px 16px #0003}
figure{display:grid;justify-items:center;gap:22px}
${css}
</style><body>${body}</body></html>`;
/** 配色を並べる順（README・GUIDE に書く順と同じ） */
const PALETTE_ORDER = ['soda', 'sunset', 'neon', 'milk', 'forest', 'riso', 'indigo', 'ink'];
const FIGURES = {
  // 3つの見え方。同じ顔を、同じ幅で
  views: () => sheet(560,
    'body{grid-auto-flow:column;align-items:end;gap:64px}kirigao-face{width:300px;border-radius:20px;overflow:hidden}',
    ['portrait', 'closeup', 'bust'].map((v) => `<figure><kirigao-face code="${FACE}" view="${v}"></kirigao-face><figcaption>${v}</figcaption></figure>`).join(''),
  ),
  // 8つの配色。たての列が配色、よこの行は同じ人
  palettes: () => sheet(560,
    'body{grid-auto-flow:column;gap:14px}figure{gap:18px}.strip{border-radius:16px;overflow:hidden;box-shadow:0 2px 3px #0003,0 8px 16px #0003}kirigao-face{width:128px;box-shadow:none}',
    `<script>
      const people = [11, 18, 16].map(kirigao.presetFace);
      for (const name of ${JSON.stringify(PALETTE_ORDER)}) {
        const figure = document.createElement('figure');
        const strip = Object.assign(document.createElement('div'), { className: 'strip' });
        for (const face of people) {
          const el = document.createElement('kirigao-face');
          el.face = face;
          el.colors = kirigao.paletteColors(face, name);
          strip.append(el);
        }
        figure.append(strip, Object.assign(document.createElement('figcaption'), { textContent: name }));
        document.body.append(figure);
      }
    </script>`,
  ),
  // 紙の質感の有り無し。絵の下の書き方どおりに描く（見え方は既定のまま）
  grain: () => sheet(600,
    'body{grid-auto-flow:column;gap:64px}kirigao-face{width:420px;border-radius:20px;overflow:hidden}',
    `<figure><kirigao-face code="${FACE}"></kirigao-face><figcaption>faceSvg(face)</figcaption></figure>
     <figure><kirigao-face code="${FACE}" grain="/assets/paper-grain.png"></kirigao-face><figcaption>faceSvg(face, { grain })</figcaption></figure>`,
  ),
};
for (const [name, html] of Object.entries(FIGURES)) {
  if (!wants(name)) continue;
  const context = await browser.newContext({ viewport: { width: W, height: Number(html().match(/height:(\d+)px/)[1]) }, deviceScaleFactor: SCALE });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`${name}: ${e}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`));
  await page.route('**/docs-art.html', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html() }));
  await page.goto(`${base}/docs-art.html`, { waitUntil: 'networkidle' });
  await sleep(600);
  await save(page, name);
  await context.close();
}

await browser.close();
server.kill();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
