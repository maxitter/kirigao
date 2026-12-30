/**
 * 役割: 本物のブラウザ（画面を出さない Chromium）で部品を動かすテストの土台。dist/kirigao.global.js を読むので、先に pnpm build をしておく。
 * 入出力:
 *   browserTest(名前, { html, csp, context, clock, allow, skip }?, async (page) => {…}) … ページを1枚開いて試す
 *     html … body の中身 / csp … ページに付ける Content-Security-Policy / context … ブラウザの設定（reducedMotion など）
 *     clock … true なら、時計は page.clock.runFor で進めた分だけ進む / skip … 飛ばすわけ/ allow … 出てもよい console.error の正規表現
 *     どのテストでも、例外（pageerror）・console.error・外への通信が1つでもあれば、不合格にする
 *   until(page, fn, arg) … ページの中で fn(arg) が真になるまで待つ（決まった時間は待たない）
 *   EDITOR(属性) … 大きさを決めた <kirigao-editor> の HTML / ready(page) … エディタがタイルまで描けるのを待つ
 *   openTab(page, 名前) … カテゴリやページの札を開く / tile(page, 番号) … 開いているページのタイル
 *   record(page, 選択子) … change・input の記録を始める / events(page) → [{ type, detail }]
 * 環境変数: KIRIGAO_PLAYWRIGHT … playwright の読み込み先（省くと playwright-core）/ KIRIGAO_CHROME … ブラウザの実体（省くと playwright-core の既定）
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';

const SITE = 'https://kirigao.test';
const WAIT = 10_000;
const file = (path) => readFileSync(new URL(`../../${path}`, import.meta.url));
const FILES = {
  '/kirigao.global.js': { contentType: 'text/javascript', body: file('dist/kirigao.global.js') },
  '/grain.png': { contentType: 'image/png', body: file('assets/paper-grain.png') },
  '/page.css': { contentType: 'text/css', body: 'body{margin:0}kirigao-editor{width:420px;height:720px}' },
};

let browser;
before(async () => {
  const { chromium } = await import(process.env.KIRIGAO_PLAYWRIGHT || 'playwright-core');
  browser = await chromium.launch({ headless: true, executablePath: process.env.KIRIGAO_CHROME || undefined });
});
after(() => browser?.close());

export function browserTest(name, options, run) {
  if (typeof options === 'function') [options, run] = [{}, options];
  const { html = '', csp, context: settings, clock, allow, skip } = options;
  test(name, { timeout: 40_000, skip }, async () => {
    const context = await browser.newContext({ locale: 'en-US', viewport: { width: 900, height: 800 }, ...settings });
    context.setDefaultTimeout(WAIT);
    const problems = [];
    try {
      const page = await context.newPage();
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.stack ?? e}`));
      page.on('console', (m) => m.type() === 'error' && !allow?.test(m.text()) && problems.push(`console.error: ${m.text()}`));
      const body = `<!doctype html><html lang="en"><meta charset="utf-8"><title>test</title><link rel="stylesheet" href="/page.css"><script src="/kirigao.global.js"></script><body>${html}</body></html>`;
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        const found = url.origin === SITE && (url.pathname === '/' ? { contentType: 'text/html', body, headers: csp ? { 'content-security-policy': csp } : {} } : FILES[url.pathname]);
        if (found) return route.fulfill(found);
        problems.push(`外への通信: ${url}`);
        return route.abort();
      });
      if (clock) {
        // 手で進めたときだけ進む。勝手に進むと、重い機械で結果がゆらぐ
        await page.clock.install({ time: 0 });
        await page.clock.pauseAt(1000);
      }
      await page.goto(`${SITE}/`);
      await run(page);
    } finally {
      await context.close();
    }
    assert.deepEqual(problems, []);
  });
}

export const until = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: WAIT });

export const EDITOR = (attributes = '') => `<kirigao-editor lang="en" ${attributes}></kirigao-editor>`;

export const ready = (page) => until(page, () => [...document.querySelectorAll('kirigao-editor')].every((e) => e.shadowRoot?.querySelector('.tile .art svg') && e.shadowRoot.querySelector('.camera svg')));

export const openTab = (page, name) => page.getByRole('tab', { name, exact: true }).click();

export const tile = (page, i) => page.locator(`kirigao-editor .tile[data-i="${i}"]`);

export const record = (page, selector = 'kirigao-editor') =>
  page.evaluate((s) => {
    window.events = [];
    for (const type of ['change', 'input']) document.querySelector(s).addEventListener(type, (e) => window.events.push({ type, detail: structuredClone(e.detail) }));
  }, selector);

export const events = (page) => page.evaluate(() => window.events);
