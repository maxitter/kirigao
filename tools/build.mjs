// 役割: dist を作る。使い方: npm run build（--watch で、直すたびに作り直す。型は作らない）
//   dist/index.js … 絵を作る入口（ESM）/ dist/kit.js … 選ぶ画面を自作する道具（ESM）/ dist/elements.js … 画面の部品（ESM）/ dist/kirigao.global.js … <script> で読む全部入り（window.kirigao）/ dist/types … 型
import { execFileSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, context } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
// charset: ascii … 日本語を \u の形で書き出す。貼る先のページやサーバーが文字コードを知らせなくても、読み違えて止まらない
const common = { absWorkingDir: root, bundle: true, target: 'es2022', charset: 'ascii', legalComments: 'none', loader: { '.css': 'text', '.webp': 'dataurl' }, logLevel: 'info', outdir: 'dist', banner: { js: '/*!\nkirigao | PolyForm Noncommercial 1.0.0 | https://polyformproject.org/licenses/noncommercial/1.0.0\nRequired Notice: Copyright (c) 2026 purototaipucom (https://x.com/purototaipucom). Based on kirigao: https://github.com/maxitter/kirigao\n*/' } };
const jobs = [
  { ...common, entryPoints: { index: 'src/index.ts', kit: 'src/kit.ts', elements: 'src/elements.ts' }, format: 'esm', splitting: true, chunkNames: 'chunk-[hash]', minifySyntax: true, minifyWhitespace: true },
  { ...common, entryPoints: { 'kirigao.global': 'src/global.ts' }, format: 'iife', globalName: 'kirigao', minify: true },
];
if (process.argv.includes('--watch')) for (const job of jobs) await (await context(job)).watch();
else {
  rmSync(`${root}/dist`, { recursive: true, force: true });
  await Promise.all(jobs.map((job) => build(job)));
  execFileSync(`${root}/node_modules/.bin/tsc`, { cwd: root, stdio: 'inherit' });
  cpSync(`${root}/types/react.d.ts`, `${root}/dist/types/react.d.ts`);
}
