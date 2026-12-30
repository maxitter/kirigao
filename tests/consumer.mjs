// 役割: 使う人のプロジェクトでの動作確認。配布用のまとまりを空のフォルダに入れ、型（bundler・nodenext）・Node での読み込み・README の相対リンクの行き先を確かめる。
// 使い方: pnpm build のあとで node tests/consumer.mjs（npm から typescript などを入れるので、通信がある。だめなら終了コード 1）
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'kirigao-consumer-'));
const run = (cmd, args, cwd = dir) => {
  try {
    return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    throw new Error(`${cmd} ${args.join(' ')}\n${e.stdout ?? ''}${e.stderr ?? ''}`);
  }
};

const APP = `
import { faceSvg, fromCode, PALETTES, paletteColors, randomFace, toCode, type Face } from 'kirigao';
import type { EditorDetail, KirigaoEditor } from 'kirigao/elements';
import { CATEGORIES, HAIR_SETS } from 'kirigao/kit';
import type {} from 'kirigao/react';
const face: Face = randomFace();
const svg: string = faceSvg(face, { size: 96, view: 'closeup', colors: paletteColors(face, 'soda') });
const back: Face | null = fromCode(toCode(face));
export const View = () => <kirigao-face code={toCode(face)} look blink bounce />;
export const use = (e: CustomEvent<EditorDetail>, k: KirigaoEditor) => [e.detail.code, k.toSVG(), svg, back, PALETTES, CATEGORIES, HAIR_SETS];
// @ts-expect-error 無い配色
paletteColors(face, 'nope');
// @ts-expect-error 無いパーツ
faceSvg({ fronts: 1 });
`;
const NODE = `
import { createRequire } from 'node:module';
import * as esm from 'kirigao';
import 'kirigao/elements';
const cjs = createRequire(import.meta.url)('kirigao');
if (!esm.faceSvg({}).startsWith('<svg') || cjs.toCode({}) !== esm.toCode({})) process.exit(1);
`;

try {
  const [tar] = JSON.parse(run('npm', ['pack', '--json', '--pack-destination', dir], root));
  writeFileSync(join(dir, 'package.json'), '{"name":"consumer","private":true,"type":"module"}');
  run('npm', ['i', '--no-audit', '--no-fund', `./${tar.filename}`, 'typescript@5', '@types/react@19']);
  writeFileSync(join(dir, 'app.tsx'), APP);
  writeFileSync(join(dir, 'app.mjs'), NODE);
  // 使い方ガイドに載せている TSX の例も、同じ設定で型を確かめる
  const guide = [...readFileSync(join(root, 'docs/GUIDE.md'), 'utf8').matchAll(/```tsx\n([\s\S]*?)```/g)].map((m, i) => (writeFileSync(join(dir, `guide${i}.tsx`), m[1]), `guide${i}.tsx`));
  assert.ok(guide.length, '使い方ガイドに TSX の例が無い');
  for (const [resolution, module] of [['bundler', 'esnext'], ['nodenext', 'nodenext']])
    run('npx', ['tsc', '--noEmit', '--strict', '--jsx', 'react-jsx', '--target', 'es2022', '--lib', 'es2022,dom,dom.iterable', '--module', module, '--moduleResolution', resolution, 'app.tsx', ...guide]);
  run('node', ['app.mjs']);
  const home = join(dir, 'node_modules/kirigao');
  // 絵（demo/assets・docs/images）は重いので入れていない。文書と例へのリンクは、入れた先でも開ける
  const lost = ['README.md', 'README.ja.md', 'CONTRIBUTING.md', 'docs/GUIDE.md', 'docs/GUIDE.ja.md', 'docs/API.md', 'docs/API.ja.md', 'docs/ARCHITECTURE.md', 'docs/DESIGN.md', 'docs/FAILURES.md'].flatMap((file) =>
    [...readFileSync(join(home, file), 'utf8').matchAll(/\]\((?!https?:|#|mailto:)([^)#]+)/g)].map((m) => m[1]).filter((to) => !/^(demo\/assets|docs\/images|images)\//.test(to) && !existsSync(join(home, dirname(file), to))).map((to) => `${file} → ${to}`));
  assert.deepEqual(lost, [], '行き先の無いリンク');
  assert.deepEqual(tar.files.map((f) => f.path).filter((p) => /^(demo\/assets|docs\/images)\//.test(p)), [], '絵が、まとまりに入っている');
  console.log(`よし: ${tar.filename}（${Math.round(tar.size / 1024)}KB・${tar.files.length}ファイル）`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
