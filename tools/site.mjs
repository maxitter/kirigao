// 役割: デモのサイト一式を _site/ にまとめる（GitHub Pages・手元の公開で共通）。先に npm run build をしておく。使い方: npm run site
import { createHash } from 'node:crypto';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}_site`;
rmSync(out, { recursive: true, force: true });
// demo/tune は、手元だけの調整パネル
for (const dir of ['demo', 'dist', 'assets', 'examples']) cpSync(root + dir, `${out}/${dir}`, { recursive: true, filter: (from) => !from.startsWith(`${root}demo/tune`) && !from.startsWith(`${root}dist/types`) });
// 読み込むファイルに、中身から作った印を付ける（更新の直後に、古い物と新しい物が混ざらないように）
for (const page of ['index', 'editor']) {
  const file = `${out}/demo/${page}.html`;
  const mark = (name) => createHash('sha256').update(readFileSync(`${out}/demo/${name}`)).digest('hex').slice(0, 10);
  writeFileSync(file, readFileSync(file, 'utf8').replace(/(<(?:script src|link rel="stylesheet" href)=")([^":?]+)"/g, (_, head, name) => `${head}${name}?v=${mark(name)}"`));
}
writeFileSync(`${out}/index.html`, '<!doctype html><meta charset="utf-8"><title>kirigao</title><style>html{background:#C9452F}</style><meta http-equiv="refresh" content="0;url=demo/"><a href="demo/">kirigao</a>\n');
