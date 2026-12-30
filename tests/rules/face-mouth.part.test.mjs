// 役割: 「形の決まり」の契約テスト。口の形（開いた口の下・舌・えくぼ・くちびる・口の上のふちの深さ）。口 1 種ずつで合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-mouth.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEAD_SX, HEAD_SY } from '../../src/core/base.ts';
import { mouth as mouthOf, MOUTH_NAMES } from '../../src/core/features.ts';
import { lipsReach, reachOf } from '../../src/core/fit.ts';
import { fill as fillOf, line as lineOf, oval as ovalOf, pathPoints } from '../../src/core/geom.ts';
import { colorsOf, every, P_RES, P_SIZE, partArea } from './lib/face-paint.mjs';
import { SHADE_MOUTHS, TONGUE_MOUTHS } from './lib/face-tags.mjs';

/** 開いた口（まん中の列で、紙のある高さが 2.8 以上。あいだの すき間は数えない）の、下から 2割の高さでの はば ÷ いちばん広い はば。開いた口でなければ null */
function chinOfMouth(shapes) {
  const top = colorsOf(shapes);
  let thick = 0;
  for (let y = 0; y < P_SIZE; y++) if (top[y * P_SIZE + P_SIZE / 2] !== null) thick++;
  if (thick / P_RES < 2.8) return null;
  const rows = [];
  for (let y = 0; y < P_SIZE; y++) {
    let n = 0;
    for (let x = 0; x < P_SIZE; x++) if (top[y * P_SIZE + x] !== null) n++;
    if (n) rows.push(n);
  }
  return rows[Math.floor(rows.length * 0.8)] / Math.max(...rows);
}

test('顔⑥開いた口の下は 丸い（とがった逆三角＝くちばしにしない）［F266］', () => {
  let n = 0;
  for (const kind of every('mouth')) {
    const wide = chinOfMouth(mouthOf(kind, '#a55f4a'));
    // ぺろりは、舌が口の下へ出る形（下のはしは 舌の丸み）
    if (wide === null || MOUTH_NAMES[kind] === 'ぺろり') continue;
    n++;
    assert.ok(wide >= 0.5, `口 ${kind} ${MOUTH_NAMES[kind]}: 下から2割の はばが ${wide.toFixed(2)}`);
  }
  assert.ok(n >= 4, `開いた口が 少ない（${n}）`);
  assert.ok(chinOfMouth([{ k: 'p', d: 'M-3 -1 H3 L0 2.6 Z', f: '#553322', s: '#553322', w: 0.9 }]) < 0.45, '検査が効いている: 逆三角は出る');
});

test('顔⑫口: すぼめた口に くちびるの線・舌は 左右で 同じ高さ・えくぼは 口より うすい・おどろいた口に 舌・ブイは 浅く 底が丸い［F269・F270］', () => {
  const lip = '#A85C48';
  const named = (name) => mouthOf(MOUTH_NAMES.indexOf(name), lip);
  const kinds = (shapes) => new Set(colorsOf(shapes).filter(Boolean)).size;
  const [pout, tongue, dimple, wow, smile] = [16, 9, 19, 6, 11].map((kind) => mouthOf(kind, lip));
  assert.ok(named(MOUTH_NAMES[16]).length === pout.length);
  assert.ok(kinds(pout) >= 2);
  assert.equal(kinds([ovalOf(0, 0.2, 1.6, 0.85, lip)]), 1, '反例: 1色の だ円');
  assert.ok(kinds(wow) >= 2 && partArea(wow) > 15, `おどろいた口の広さ ${partArea(wow).toFixed(1)}`);
  assert.ok(partArea([ovalOf(0, 0.4, 1.7, 2, lip)]) < 15 * 0.95, '反例: 小さな穴');
  // 舌: 口の線とちがう色の 塗りが、左右対称
  const lean = (shapes) => { const top = colorsOf(shapes).map((c) => c !== null && c !== lip); let off = 0; for (let y = 0; y < P_SIZE; y++) for (let x = 0; x < P_SIZE / 2; x++) if (top[y * P_SIZE + x] !== top[y * P_SIZE + P_SIZE - 1 - x]) off++; return off / P_RES ** 2; };
  assert.ok(lean(tongue) < 0.3, `舌の かたより ${lean(tongue).toFixed(2)}`);
  assert.ok(lean([lineOf('M-4 0 Q0 3 4 0', lip, 1), fillOf('M-0.6 1.2 L2.8 0.4 V3 Q1 5 -0.6 3 Z', '#D98')]) > 0.6, '反例: 右へ寄った舌');
  // えくぼ: 口の本体から はなれた物は、すける
  const apart = (shapes) => shapes.filter((sh, i) => i && sh.o === undefined && Math.abs(pathPoints(sh.d).flat()[0][0]) > 5).length;
  assert.equal(apart(dimple), 0);
  assert.equal(apart([lineOf('M-4 0 Q0 3 4 0', lip, 1), lineOf('M-6 -1 Q-6.5 0 -6 1 M6 -1 Q6.5 0 6 1', lip, 0.5)]), 1, '反例: 口と同じ色の かっこ');
  // 笑った線（ブイ）: 底が 丸く 広い（とがると チェックの記号・くちばし）・深くない（深い U は 鼻・記号に見える）
  const curve = (d) => { const pts = pathPoints(d, 60).flat(); const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])]; const low = Math.max(...ys); const base = pts.filter((p) => p[1] > low - 0.4).map((p) => p[0]); return [Math.max(...base) - Math.min(...base) < 2.2 && 'とがった底', ((low - Math.min(...ys)) * HEAD_SY) / ((Math.max(...xs) - Math.min(...xs)) * HEAD_SX) > 0.45 && '深い U'].filter(Boolean); };
  assert.deepEqual(curve(smile[0].d), []);
  assert.deepEqual(curve('M-3 -0.9 L-0.9 0.9 Q0 1.6 0.9 0.9 L3 -0.9'), ['とがった底'], '反例: チェックの記号');
  assert.deepEqual(curve('M-2.9 -1.4 C-2.3 0.5 -1.1 1.5 0 1.5 C1.1 1.5 2.3 0.5 2.9 -1.4'), ['深い U'], '反例: 深く せまい U');
});

test('顔⑱口: 舌の上の角が 見えない・ちょんは 上下の くちびるが 同じくらい・えくぼと 下くちびるの影は うすく細い・開いた口の 舌のまわりの すき間が そろう［F267］', () => {
  const lip = '#A85C48';
  /** 舌（口の線の色で ない所）の いちばん上の すぐ上が、口の線でない列の割合 */
  const bareTop = (shapes) => { const top = colorsOf(shapes); let [n, bad] = [0, 0]; for (let x = 0; x < P_SIZE; x++) { const col = Array.from({ length: P_SIZE }, (_, y) => top[y * P_SIZE + x]); const y = col.findIndex((c) => c && c !== lip); if (y < 0) continue; n++; if (col[y - 1] !== lip) bad++; } return bad / n; };
  assert.ok(bareTop(mouthOf(9, lip)) < 0.08, bareTop(mouthOf(9, lip)).toFixed(2));
  assert.ok(bareTop([lineOf('M-4 0 Q0 3 4 0', lip, 1), fillOf('M-3 0.4 H3 V4 H-3 Z', '#D98')]) > 0.2, '反例: 口の線の上へ 出た舌');
  /** くちびるの線より 下の厚み ÷ 上の厚み（まん中から 1 外） */
  const share = (shapes) => { const top = colorsOf(shapes); const x = 11 * P_RES; const col = Array.from({ length: P_SIZE }, (_, y) => top[y * P_SIZE + x]); const mid = col.flatMap((c, y) => (c && c !== col.find(Boolean) ? [y] : [])); const all = col.flatMap((c, y) => (c ? [y] : [])); return (all.at(-1) - mid.at(-1)) / (mid[0] - all[0]); };
  assert.ok(share(mouthOf(16, lip)) < 1.2, share(mouthOf(16, lip)).toFixed(2));
  assert.ok(share([{ k: 'p', d: 'M-2 0.1 Q-1 -1.1 0 -0.6 Q1 -1.1 2 0.1 Q1.1 2.1 0 2.1 Q-1.1 2.1 -2 0.1 Z', f: lip, s: lip, w: 0.4 }, lineOf('M-1.6 0.2 Q0 0.6 1.6 0.2', '#422', 0.4)]) > 1.2 * 1.1, '反例: どんぐり');
  for (const kind of SHADE_MOUTHS) assert.ok(mouthOf(kind, lip).slice(1).every((sh) => sh.o <= 0.45), `${MOUTH_NAMES[kind]} の 肌の影が 濃い`);
  const wide = (shapes) => { const top = colorsOf(shapes); let most = 0; for (let y = 0; y < P_SIZE; y++) { let c = 0; for (let x = 0; x < P_SIZE / 2; x++) if (top[y * P_SIZE + x]) c++; most = Math.max(most, c); } return most / P_RES; };
  assert.ok(wide(mouthOf(19, lip).slice(1)) < 0.55, `えくぼの太さ ${wide(mouthOf(19, lip).slice(1))}`);
  assert.ok(wide([lineOf('M-6 -1 Q-6.4 -0.5 -6 0.1', lip, 0.8)]) > 0.55 * 1.2, '反例: そら豆');
  /** 開いた口で、まん中の列の 舌の下に見える 口の中の すき間 */
  const rim = (shapes) => { const top = colorsOf(shapes); const col = Array.from({ length: P_SIZE }, (_, y) => top[y * P_SIZE + P_SIZE / 2]).filter(Boolean); let c = 0; while (col.at(-1 - c) === col.at(-1)) c++; return c / P_RES; };
  for (const kind of TONGUE_MOUTHS) assert.ok(rim(mouthOf(kind, lip)) < 0.4, `${MOUTH_NAMES[kind]}: ${rim(mouthOf(kind, lip)).toFixed(2)}`);
  assert.ok(rim([ovalOf(0, 0, 3, 3, '#422'), ovalOf(0, 1.5, 1.5, 1, '#D98')]) > 0.4 * 1.1, '反例: 舌の下の 太い すき間');
});

test('ひげ⑮どの口も、口ひげが 落ちこむほど 深くない（口の上のふちの 落ちこみは、はばの半分の 0.55 倍まで。口ひげは 口の線に 沿うだけなので、深い U の口を足すと 口が ひげを 下から かこむ）［F298］', () => {
  const dip = ({ pts, half }) => { const top = (ok) => Math.min(...pts.filter(([x]) => ok(Math.abs(x))).map(([, y, pad]) => y - pad)); return (top((x) => x < 0.7) - top((x) => x >= half - 0.8)) / half; };
  for (const kind of every('mouth')) assert.ok(dip(lipsReach(kind)) <= 0.55, `口 ${kind} ${MOUTH_NAMES[kind]}: ${dip(lipsReach(kind)).toFixed(2)}`);
  assert.ok(dip(reachOf([lineOf('M-2.9 -1.4 C-2.3 0.5 -1.1 1.5 0 1.5 C1.1 1.5 2.3 0.5 2.9 -1.4', '#A85', 1.05)])) > 0.55 * 1.2, '反例: 深い U');
});

test('顔㉓ぺろりの舌は 口の線の 手前（線の下から はさんだ紙に見えない。線の 上のふちは こえない）［F267］', () => {
  const lip = '#A85C48';
  /** まん中の列の、[舌の上の線の太さ, 舌が 口の線に かぶさる深さ] */
  const lap = (shapes) => {
    const col = (list) => { const top = colorsOf(list); return Array.from({ length: P_SIZE }, (_, y) => top[y * P_SIZE + P_SIZE / 2 + P_RES]); };
    const [all, line] = [col(shapes), col(shapes.filter((sh) => sh.f === lip))];
    const tongue = all.findIndex((c) => c && c !== lip);
    return [(tongue - line.indexOf(lip)) / P_RES, (line.lastIndexOf(lip) + 1 - tongue) / P_RES];
  };
  const [above, over] = lap(mouthOf(9, lip));
  const old = [{ k: 'p', d: 'M-1.7 1.7 L1.7 1.7 L1.7 2.7 A1.7 1.7 0 0 1 -1.7 2.7 Z', f: '#D98576', s: '#D98576', w: 0.3 }, { k: 'p', d: 'M-4.6 -0.4 Q0 3 4.6 -0.4 Q0 4.8 -4.6 -0.4 Z', f: lip, s: lip, w: 0.42 }];
  assert.ok(above > 0.2 && over > 0.3, `線 ${above.toFixed(2)}・重なり ${over.toFixed(2)}`);
  assert.ok(lap(old)[1] < 0.3 * 0.5, `反例: 線の うしろの舌 ${lap(old)[1].toFixed(2)}`);
});

test('顔㉔えくぼは、口角を 外から包む しわ（下のはしが 口角の下へ 回りこむ。口の両わきの かっこの記号に見えない）［F269］', () => {
  /** 右のえくぼの、上のはし → 下のはし: [内へ寄る量, 口角より 下がる量] */
  const wrap = (shapes) => { const pts = pathPoints(shapes[1].d, 24).flat().filter(([x]) => x > 0); const [top, low] = [pts.reduce((a, b) => (b[1] < a[1] ? b : a)), pts.reduce((a, b) => (b[1] > a[1] ? b : a))]; return [top[0] - low[0], low[1] + 0.4]; };
  const old = [null, { d: 'M5.9 -1.1 Q7 -0.4 5.9 0.3 Q6.2 -0.4 5.9 -1.1 Z' }];
  const [lean, low] = wrap(mouthOf(19, '#A85C48'));
  assert.ok(lean > 0.7 && low > 1, `内へ ${lean.toFixed(2)}・下へ ${low.toFixed(2)}`);
  assert.ok(wrap(old)[0] < 0.7 * 0.5 && wrap(old)[1] < 0.95, '反例: かっこ');
});
const SEAM_STEP = 0.15; // 舌の上に見える 上くちびるの 太さの むら

test('顔㉛ぺろりの舌は くちびるの 合わせ目から出る（つけ根の角が 見えない・みぞが 合わせ目から始まる。口に 貼った札に見えない）［F267］', () => {
  const lip = '#A85C48';
  /** [舌の上に見える 上くちびるの太さの、いちばん太い所と 細い所の差, みぞの すぐ上が 口の線でない列の割合] */
  const seam = (shapes) => {
    const top = colorsOf(shapes);
    const [tongue, groove] = [shapes.filter((sh) => sh.f && sh.f !== lip)[0].f, shapes.filter((sh) => sh.f && sh.f !== lip)[1].f];
    const col = (x) => Array.from({ length: P_SIZE }, (_, y) => top[y * P_SIZE + x]);
    const [thick, cut] = [[], []];
    for (let x = 0; x < P_SIZE; x++) {
      const c = col(x);
      const y = c.findIndex((v) => v === tongue || v === groove);
      if (y > 0 && c[y - 1] === lip) thick.push((y - c.indexOf(lip)) / P_RES);
      const g = c.indexOf(groove);
      if (g > 0) cut.push(c[g - 1] !== lip);
    }
    return [Math.max(...thick) - Math.min(...thick), cut.filter(Boolean).length / cut.length];
  };
  const [step, bare] = seam(mouthOf(9, lip));
  assert.ok(step < SEAM_STEP && bare < 0.05, `太さの差 ${step.toFixed(2)}・みぞ ${bare.toFixed(2)}`);
  const old = [mouthOf(9, lip)[0], { ...fillOf('M-1.8 1.8 Q-1.8 1.45 -1.4 1.57 Q0 1.95 1.4 1.57 Q1.8 1.45 1.8 1.8 V2.9 C1.7 4.85 -1.7 4.85 -1.8 2.9 Z', '#D98576') }, fillOf('M-0.24 1.85 L0.24 1.85 L0.05 3.6 L-0.05 3.6 Z', '#C07060')];
  assert.ok(seam(old)[0] > SEAM_STEP * 1.05 && seam(old)[1] > 0.5, `反例: 角の見える舌 ${seam(old).map((v) => v.toFixed(2))}`);
});
