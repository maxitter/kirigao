// 役割: 足した（直した）パーツ1つを、そのパーツが出てくる顔だけで点検する。見る量は、種類が増えても掛け算ではふくらまない
//   使い方: pnpm check:part front 36（パーツの名前と番号。番号を省くと、いちばん後ろの1つ）
//   見る顔（どれも、そのパーツが本当に描かれる顔だけ。決まり V1〜V12 で見る）:
//     ① ほかのパーツの、どの2つの組も1度は出る顔（つまみは両はしと まん中）。そのパーツをふくむ「3つの重なり」を、この値の中で全部見ることになる（つまみの途中の値は ④ で拾う。色は形に効かないので数えない）
//     ② 髪・かぶり物なら、前髪 × うしろ髪 × かぶり物の全部
//     ③ 総当たりの点検（src/audit/audit.ts の combos）のうち、そのパーツが主役の組
//     ④ 乱数の顔 RANDOM 人。4つ以上の重なりを拾うため、つまみは はしに寄せる
// 入出力: partCombos(part, value) → { label, face }[] / valueOf(引数) → { part, value } | { error } / 違反があれば、組と理由を出して終了コード 1・引数のまちがいは 2
import { fileURLToPath } from 'node:url';
import { check, combos } from '../src/audit/audit.ts';
import { ADJUST_PARTS, BASE, countOf, NEUTRAL } from '../src/core/code.ts';
import { faceArt } from '../src/core/draw.ts';
import { wornFace } from '../src/core/pairs.ts';
import { partName } from '../src/i18n.ts';

const RANDOM = 6000;
const HAIR = ['hat', 'front', 'back'];
const PARTS = Object.keys(BASE);
/** 形に効かないパーツ（色）。乱数の顔でだけ替える */
const COLORS = ['skin', 'hairColor', 'hatColor', 'glassesColor', 'wearColor', 'bg'];
const upTo = (n) => Array.from({ length: n }, (_, i) => i);
/** 組で見る時の値 */
const valuesOf = (part) => (ADJUST_PARTS.includes(part) ? [0, NEUTRAL, countOf(part) - 1] : upTo(countOf(part)));

function dice(seed) {
  let s = seed;
  return (n) => Math.floor((((s = (s * 16807) % 2147483647) - 1) / 2147483646) * n);
}

/** 髪とかぶり物の組のうち、選んだとおりに描かれる物の全部（合わない組は、別の物に替わる・外れる）。組み合わせの決まりは、この3つだけで決まる */
function hairSets(part, value) {
  const all = (name) => (name === part ? [value] : upTo(countOf(name)));
  const sets = [];
  for (const front of all('front')) for (const back of all('back')) for (const hat of all('hat')) {
    const real = wornFace({ ...BASE, front, back, hat });
    if (real.front === front && real.back === back && real.hat === hat) sets.push({ front, back, hat });
  }
  return sets;
}
/** 1人ごとに比べる、髪とかぶり物の組の数（全部比べると遅い） */
const TRIES = 40;

/** ほかのパーツの、どの2つの値の組も1度は出る顔の列（そのパーツは value のまま）。一緒に描けない髪・かぶり物の組だけは出ない */
function covering(part, value, rand) {
  const sets = hairSets(part, value);
  const axes = PARTS.filter((p) => p !== part && !COLORS.includes(p)).map((p) => [p, HAIR.includes(p) ? [...new Set(sets.map((set) => set[p]))] : valuesOf(p)]);
  const at = new Map(axes.map(([p], k) => [p, k]));
  const hair = HAIR.filter((p) => p !== part);
  /** 髪・かぶり物どうしの、一緒に描ける組 */
  const fit = new Set(sets.flatMap((set) => hair.flatMap((p) => hair.map((q) => `${p} ${set[p]} ${q} ${set[q]}`))));
  const left = new Map();
  const key = (i, a, j, b) => (i < j ? `${i} ${a} ${j} ${b}` : `${j} ${b} ${i} ${a}`);
  for (let i = 0; i < axes.length; i++) for (let j = i + 1; j < axes.length; j++) {
    const [[p, as], [q, bs]] = [axes[i], axes[j]];
    const both = hair.includes(p) && hair.includes(q);
    for (const a of as) for (const b of bs) if (!both || fit.has(`${p} ${a} ${q} ${b}`)) left.set(key(i, a, j, b), [i, a, j, b]);
  }
  const faces = [];
  while (left.size) {
    const [i, a, j, b] = left.values().next().value;
    const row = new Map([[i, a], [j, b]]);
    /** その値にすると、まだ見ていない組がいくつ入るか */
    const gainOf = (k, v) => {
      let gain = 0;
      for (const [m, w] of row) if (m !== k && left.has(key(k, v, m, w))) gain++;
      return gain;
    };
    /** いちばん多く入る物（同じ数なら、くじ） */
    const best = (list, gain) => {
      let [top, most] = [list[0], -1];
      for (let n = 0, from = rand(list.length); n < list.length; n++) {
        const item = list[(from + n) % list.length];
        const got = gain(item);
        if (got > most) [top, most] = [item, got];
      }
      return top;
    };
    // 髪とかぶり物は、一緒に描ける組のまま、まとめて選ぶ
    if (hair.length) {
      const able = sets.filter((set) => hair.every((p) => !row.has(at.get(p)) || row.get(at.get(p)) === set[p]));
      const some = able.length > TRIES ? Array.from({ length: TRIES }, () => able[rand(able.length)]) : able;
      const set = best(some, (one) => hair.reduce((sum, p, n) => sum + gainOf(at.get(p), one[p]) + hair.slice(n + 1).filter((q) => left.has(key(at.get(p), one[p], at.get(q), one[q]))).length, 0));
      for (const p of hair) row.set(at.get(p), set[p]);
    }
    for (const k of upTo(axes.length).sort(() => rand(3) - 1)) if (!row.has(k)) row.set(k, best(axes[k][1], (v) => gainOf(k, v)));
    const face = { ...BASE, [part]: value };
    for (const [k, v] of row) face[axes[k][0]] = v;
    faces.push({ label: `2つずつの組 ${faces.length}`, face });
    for (const [k, v] of row) for (const [m, w] of row) if (k < m) left.delete(key(k, v, m, w));
  }
  return faces;
}

export function partCombos(part, value) {
  /** そのパーツが、本当に描かれる顔か（合わない組では、別の物に替わる・外れる） */
  const shown = (face) => wornFace(face)[part] === value;
  const rand = dice(20261228);
  const list = covering(part, value, rand);
  const all = (name) => (name === part ? [value] : upTo(countOf(name)));
  if (HAIR.includes(part)) for (const hat of all('hat')) for (const front of all('front')) for (const back of all('back')) list.push({ label: `hat ${hat} × front ${front} × back ${back}`, face: { ...BASE, hat, front, back } });
  for (const { set, parts, face } of combos()) if (set !== 'I' && parts.includes(part) && face[part] === value) list.push({ label: `集合 ${set}`, face });
  const seen = list.filter(({ face }) => shown(face));
  for (let i = 0, tries = 0; i < RANDOM && tries < RANDOM * 50; tries++) {
    const face = Object.fromEntries(PARTS.map((name) => [name, ADJUST_PARTS.includes(name) && rand(10) < 7 ? (rand(2) ? countOf(name) - 1 : 0) : rand(countOf(name))]));
    // 付ける物は、半分は「なし」に（髪もかぶり物も無い頭など、少ない組が出るように）
    for (const name of ['front', 'back', 'hat', 'beard']) if (!rand(4)) face[name] = 0;
    face[part] = value;
    if (shown(face)) seen.push({ label: `乱数の顔 ${i++}`, face });
  }
  const once = new Map(seen.map((c) => [PARTS.map((name) => c.face[name]).join(), c]));
  return [...once.values()];
}

/** コマンドの引数 → 調べるパーツ */
export function valueOf(args) {
  const [part, number] = args;
  if (args.length < 1 || args.length > 2) return { error: '使い方: pnpm check:part パーツの名前 番号' };
  if (!PARTS.includes(part)) return { error: `パーツの名前を書いてください: ${PARTS.join(' ')}` };
  const last = countOf(part) - 1;
  if (number === undefined) return { part, value: last };
  return /^\d+$/.test(number) && Number(number) <= last ? { part, value: Number(number) } : { error: `${part} の番号は 0〜${last} です` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { part, value, error } = valueOf(process.argv.slice(2));
  if (error) {
    console.error(error);
    process.exit(2);
  }
  const list = partCombos(part, value);
  const bad = list.flatMap(({ label, face }) => check(faceArt(face)).map((v) => ({ ...v, label, face })));
  for (const { rule, detail, label, face } of bad.slice(0, 30)) console.log(`${rule} ${label}: ${detail}\n   ${JSON.stringify(Object.fromEntries(Object.entries(face).filter(([k, v]) => v !== BASE[k])))}`);
  console.log(`${partName(part, value, 'ja')}（${part} ${value}）: ${list.length} の顔を見て、違反 ${bad.length} 件${bad.length > 30 ? '（はじめの30件だけ）' : ''}`);
  process.exit(bad.length ? 1 : 0);
}
