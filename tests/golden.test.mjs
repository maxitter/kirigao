// 役割: 絵が勝手に変わらないことの見張り。見本24人・控えにある200人（控えの符号から描くので、おまかせの決まりを変えても見張りは続く）・まばたき・色の差し替えの SVG が、控え（golden.json）と同じ。
//   絵をわざと変えたときだけ、控えを作り直す: UPDATE_GOLDEN=1 node --test tests/golden.test.mjs（どの顔が変わったかを、目で見てから）
// 使い方: node --test tests/golden.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { faceSvg, PRESET_COUNT, presetFace, toCode } from '../src/index.ts';

const file = new URL('./golden.json', import.meta.url);
const hash = (svg) => createHash('sha256').update(svg).digest('hex').slice(0, 16);
const colors = { skin: '#9fc3ff', hair: '#1c2a8c', hat: '#ffc93c', wear: '#fff', glasses: '#e8467c', background: '#4a6cff' };

test('絵が、控えと同じ', () => {
  const now = {};
  const kept = JSON.parse(readFileSync(file, 'utf8'));
  const add = (name, face) => {
    now[name] = [typeof face === 'string' ? face : toCode(face), hash(faceSvg(face, { id: 'g' })), hash(faceSvg(face, { id: 'g', size: 48, view: 'closeup', blink: true })), hash(faceSvg(face, { id: 'g', view: 'bust', colors }))].join(' ');
  };
  for (let i = 0; i < PRESET_COUNT; i++) add(`preset ${i}`, presetFace(i));
  for (let i = 0; i < 200; i++) add(`seed ${i}`, kept[`seed ${i}`].split(' ')[0]);
  if (process.env.UPDATE_GOLDEN) writeFileSync(file, `${JSON.stringify(now, null, 1)}\n`);
  const changed = Object.keys({ ...kept, ...now }).filter((k) => kept[k] !== now[k]);
  if (!process.env.UPDATE_GOLDEN) assert.deepEqual(changed, [], `変わった顔: ${changed.length}`);
});
