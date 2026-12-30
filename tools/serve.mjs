// 役割: デモを配る小さなサーバー。使い方: npm run demo [-- ポート]（既定 4173。同じ Wi-Fi の端末からも開ける）
import { createReadStream, realpathSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
/** 配るフォルダ（これ以外は、このリポジトリの中でも配らない） */
const OPEN = ['demo', 'dist', 'assets', 'examples'];
const port = Number(process.argv[2] ?? 4173);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
createServer((req, res) => {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    return res.writeHead(400).end('Bad request');
  }
  if (path === '/') return res.writeHead(302, { location: '/demo/' }).end();
  let file = join(root, normalize(path));
  try {
    if (statSync(file).isDirectory()) file = join(file, 'index.html');
    // リンクをたどった先の、本当の場所で確かめる
    file = realpathSync(file);
    const inside = file.startsWith(join(root, '/')) ? file.slice(root.length).split('/').filter(Boolean) : [];
    if (!OPEN.includes(inside[0]) || inside.some((v) => v.startsWith('.'))) throw 0;
  } catch {
    return res.writeHead(404).end('Not found');
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(file).pipe(res);
}).listen(port, '0.0.0.0', () => console.log(`http://localhost:${port}/demo/`));
