// 役割: 番号の直書きの見張り。src/core に、パーツの番号との比較・番号の一覧・番号をキーにした表が増えたら止まる
//   パーツを1つ足す人が、ほかのパーツの側の表を直さずに済むように。性質は札（src/core/pattern/sideData.ts・wornData.ts・details/beardTable.ts）に書くか、形から測る
//   残してよいのは、そのパーツだけの形を選ぶ所と、品ぞろえ・出し方の一覧だけ。下の ALLOWED に、理由と いっしょに書く（使われない行が残っても止まる）
//   見ない物: 0（なし）との比較・switch (kind) と case（自分の形を選ぶ）・測った結果の readyData.ts
// 入出力: なし（node --test tests/rules/no-pair-numbers.part.test.mjs）
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { FRONT_NAMES, front } from '../../src/core/hairFront.ts';
import { ADJUST_PARTS } from '../../src/core/code.ts';
import { PARTS } from '../../src/core/parts.ts';
import { endOf } from '../../src/core/pattern/side.ts';

const SRC = new URL('../../src/', import.meta.url);
const files = [
  ...readdirSync(new URL('core/', SRC), { recursive: true }).filter((f) => f.endsWith('.ts') && !f.endsWith('readyData.ts')).map((f) => `core/${f}`),
  'audit/hatRules.ts', 'audit/fringeCheck.ts',
].sort();
const sources = new Map(files.map((f) => [f, readFileSync(fileURLToPath(new URL(f, SRC)), 'utf8')]));

/** 残してよい所: [ファイル, 見つかった物（名前か式）, 理由] */
const ALLOWED = [
  // そのパーツだけの形: 自分の番号で、自分の形を作る関数・点の並びを選ぶ表
  ...['SHAVED_OF', 'SHAVED_TONE', 'HAIRLINES', 'STAND_ROWS', 'TUFTS'].map((what) => ['core/hairFront.ts', what, '前髪の、頭に貼る面・生えぎわ・立つ毛・はね毛の形']),
  ['core/hairFront.ts', 'CRADLES', '立つ毛の並びの番号（パーツの番号ではない）'],
  ...[['cap', 'FRONT'], ['cap', 'FRONT_JOINED'], ['comb', 'COMB_LOCKS'], ['free', 'FREE'], ['joined', 'OWN'], ['joined', 'LOCKS'], ['spikes', 'DEEP']].map(([file, what]) => [`core/hairFlow/${file}.ts`, what, '前髪の毛束の形']),
  ...[['afro', 'AFRO'], ['bobs', 'BOBS'], ['braids', 'BRAIDS'], ['buns', 'BUNS'], ['buns', 'BALLS'], ['curly', 'CURLY'], ['longs', 'LONGS'], ['longs', 'TUCKS'], ['napes', 'NAPES'], ['tails', 'TAILS'], ['tails', 'HALVES']].map(([file, what]) => [`core/hairBack/${file}.ts`, what, 'うしろ髪を作る関数の表・玉やしっぽの形']),
  ...[['wearHood', 'HOOD'], ['wearJacket', 'JACKETS'], ['wearKnit', 'KNITS'], ['wearNeckWrap', 'NECK_WRAP_WEARS'], ['wearPlain', 'PLAIN_WEARS'], ['wearShirts', 'SHIRTS']].map(([file, what]) => [`core/wear/${file}.ts`, what, '服を作る関数の表']),
  ['core/hats.ts', 'BAND_ENDS', 'はちまきの両はしの、髪の外のふちに合わせた位置（測った値。結び目の形が決まっている帯だけ）'],
  // 1つの関数が、似た形をまとめて作る所
  ['core/hats.ts', 'kind === 3', 'ポンポンの付いた ニット帽の、玉と 山の高さ（玉の無い ニット帽と 1つの case で 作る）'],
  ['core/hairBack/longs.ts', 'kind === 23', '自分の奥の色'],
  ['core/features.ts', 'kind === 14', '口紅の色（赤い口紅と 1つの case で 作る）'],
  ...[2, 4, 5, 6, 7].map((n) => ['core/details/mole.ts', `kind === ${n}`, 'ほくろの、自分の置き場所']),
  ...['kind < 1', 'kind > 7', 'kind <= 4', 'kind <= 2'].map((what) => ['core/details/mole.ts', what, 'ほくろの、自分の番号（描く物があるか・目の下とほおの分け方）']),
  ...[2, 3].map((n) => ['core/details/beard.ts', `kind === ${n}`, 'ひげの、自分の形']),
  ...[9, 10].map((n) => ['core/details/mouthBeard.ts', `kind === ${n}`, 'ひげの、自分の形']),
  ...[2, 3, 8].map((n) => ['core/details/stache.ts', `kind === ${n}`, 'ひげの、自分の形']),
];

/** コメントと文字列を消す（行の数は変えない） */
const bare = (text) => text.replace(/\/\*[\s\S]*?\*\//g, (s) => s.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`])\/\/.*$/gm, '$1').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
const PART = `(?:\\w+\\.)?(?:${PARTS.map(([part]) => part).join('|')}|kind|bangs|own|\\w+Kind)`;
/** 種類を選ぶパーツ（つまみの微調整は、大小で比べてよい） */
const KINDS = `${PARTS.map(([part]) => part).filter((part) => !ADJUST_PARTS.includes(part)).join('|')}|kind|bangs|own|\\w+Kind`;
const INTS = '\\[\\s*\\d+(?:\\s*,\\s*\\d+)*\\s*,?\\s*\\]';

/** 番号の直書き（[見つけた物, 行] の列）。all … 番号の定数・一覧の名前を集める、全部のファイルの文字 */
function numbersIn(text, all = [text]) {
  const code = bare(text);
  const every = all.map(bare).join('\n');
  const consts = new Set([...every.matchAll(/const (\w+)(?:: number)? = [1-9]\d*(?: as const)?;/g)].map((m) => m[1]));
  for (const [, names, values] of every.matchAll(/const \[([\w, ]+)\] = \[([\d, ]+)\]/g)) names.split(', ').forEach((name, i) => Number(values.split(',')[i]) && consts.add(name));
  const found = [];
  const add = (what, at) => found.push([what, code.slice(0, at).split('\n').length]);
  // 番号との比較（front === 25・back === SOME_BACK）
  for (const m of code.matchAll(new RegExp(`(?<![\\w.])(${PART})\\s*(?:===|!==)\\s*([1-9]\\d*|[A-Z]\\w*)(?![\\w.])`, 'g'))) if (/^\d/.test(m[2]) || consts.has(m[2])) add(m[0].replace(/\s+/g, ' '), m.index);
  // 番号の大小で分ける（face.back <= 1）
  const kindOf = `(?:\\w+\\.)?(?:${KINDS})`;
  const number = '([1-9]\\d*|[A-Z]\\w*)';
  for (const [left, right] of [[kindOf, number], [number, kindOf]]) for (const m of code.matchAll(new RegExp(`(?<![\\w.])${left}\\s*(?:<=|>=|(?<!=)>|<)\\s*${right}(?![\\w.(<])`, 'g'))) if (/^\d/.test(m[1]) || consts.has(m[1])) add(m[0].replace(/\s+/g, ' '), m.index);
  // 番号の一覧に入っているか（その場に書いた物・名前の付いた物）
  for (const m of code.matchAll(new RegExp(`${INTS}(?: as const\\))?\\s*\\.(?:includes|indexOf|some|find)\\(`, 'g'))) add(m[0], m.index);
  for (const m of code.matchAll(new RegExp(`const (\\w+)(?::[^=\\n]*)? = (?:new Set(?:<\\w+>)?\\()?${INTS}`, 'g'))) if (new RegExp(`\\b${m[1]}\\.(?:includes|indexOf|has|some)\\(`).test(every)) add(m[1], m.index);
  // 番号をキーにした表
  for (const m of code.matchAll(/(?:(\w+)(?::[^=\n]*(?:=>[^=\n]*)*)? = (?:new Map(?:<[^>]*>)?\(\[\s*\[\s*\d+\s*,|\{\s*\d+:)|(\w+)\[\d+\] = )/g)) add(m[1] ?? m[2], m.index);
  // 番号で switch する相手（自分の種類 kind のほか）
  for (const m of code.matchAll(new RegExp(`switch \\((?!kind\\))${PART}\\)`, 'g'))) add(m[0], m.index);
  return found;
}

test('番号の直書き: 相手のパーツの番号を、比べない・一覧にしない・表のキーにしない（残してよい所は、理由つきの一覧）', () => {
  const all = [...sources.values()];
  const seen = [...sources].flatMap(([file, text]) => numbersIn(text, all).map(([what, line]) => ({ file, what, line })));
  const known = ({ file, what }) => ALLOWED.some(([f, w]) => f === file && w === what);
  assert.deepEqual(seen.filter((s) => !known(s)).map(({ file, what, line }) => `src/${file}:${line} ${what}`), [], '性質を札に書くか、形から測る。そのパーツだけの形なら ALLOWED に理由を書く');
  assert.deepEqual(ALLOWED.filter(([f, w]) => !seen.some(({ file, what }) => file === f && what === w)), [], 'もう無い所の許し');
});

test('見張りが 本当に 見つける: 前に src にあった 番号の直書き（反例）', () => {
  const caught = (code, ...all) => numbersIn(code, [code, ...all]).map(([what]) => what);
  assert.deepEqual(caught('const low = face.front === 25 && !thick;'), ['face.front === 25']);
  assert.deepEqual(caught('if (back !== SIDE_ONLY_BACK) front = 15;', 'export const SIDE_ONLY_BACK = 24;'), ['back !== SIDE_ONLY_BACK'], 'ほかのファイルの 定数との 比較');
  assert.deepEqual(caught('const shaved = [0, 1, 25, 30].includes(face.front);'), ['[0, 1, 25, 30].includes(']);
  assert.deepEqual(caught('const TIED: readonly number[] = [10, 11, 12];\nconst tied = TIED.includes(kind);'), ['TIED']);
  assert.deepEqual(caught('const LOW_SEATS: Readonly<Record<number, number>> = { 8: 1.2, 9: 1 };'), ['LOW_SEATS']);
  assert.deepEqual(caught('const b = face.back <= 1 ? 1 : 0;'), ['face.back <= 1']);
  assert.deepEqual(caught('const inner = kind <= 4 ? 1 : 0; const far = hatKind > 7;'), ['kind <= 4', 'hatKind > 7']);
  assert.deepEqual(caught('const inner = 4 >= kind; if (kind <= LIMIT) low();', 'const LIMIT = 4;'), ['kind <= LIMIT', '4 >= kind'], '左右を入れかえた物・定数との大小');
  assert.deepEqual(caught('switch (face.back) { case 18: }'), ['switch (face.back)']);
  // 数えない物: なし（0）・札・説明文・乱数の 出し方
  assert.deepEqual(caught("// front === 25\nif (face.hat === 0 || HAT_SITS[hat] === 'pin') face.back = from([0, 0, 1]); /* back === 18 */"), []);
});

test('札は 形と 合っている: 低い形の札（low）は、低い形を 作る前髪だけに 付く', () => {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  FRONT_NAMES.forEach((name, kind) => {
    assert.equal(endOf(kind).low === true, !same(front(kind, '#333333'), front(kind, '#333333', undefined, false, false, true)), `${name} の low`);
  });
});
