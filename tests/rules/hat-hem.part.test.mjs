// 役割: 帽子・かざりのすそと、つばの形
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-hem.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { RES, SIZE, every } from './lib/hairBase.mjs';
import { VISORED } from './lib/hairHatSide.mjs';

/** 帽子の紙のふちで、これより長く見えている区間は、まっすぐであってはいけない（枠の座標。頭のはば 50 の 4 分の 1） */
const FLAT_MAX = 12;
/** その区間の まん中 8 割で、ふちの高さが これ以上 変わっていれば、弧（枠の座標）。まっすぐな線は 0 */
const BEND_MIN = 0.4;
/**
 * 紙 mask の、上のふち・下のふちで、「見えていて、まっすぐな」いちばん長い区間。later = この紙の手前に重なる紙（かくれた ふちは数えない）。
 *   ふちが続けて見えている区間ごとに、両はしの 1 割ずつ（角の丸み）を除いた まん中で、高さの変わり方（bend）を測る。
 *   → { len: 区間の長さ, bend, x, y: 区間の右はし, side }（まっすぐな区間が無ければ len = 0）
 */
function flatRun(mask, later) {
  let best = { len: 0, bend: 0, x: 0, y: 0, side: '' };
  for (const side of ['top', 'bottom']) {
    const edge = new Int32Array(SIZE).fill(-1);
    for (let x = 0; x < SIZE; x++) {
      let y = -1;
      if (side === 'top') {
        for (let q = 0; q < SIZE; q++) if (mask[q * SIZE + x]) { y = q; break; }
      } else {
        for (let q = SIZE - 1; q >= 0; q--) if (mask[q * SIZE + x]) { y = q; break; }
      }
      if (y >= 0 && !later[y * SIZE + x]) edge[x] = y;
    }
    for (let x0 = 0; x0 < SIZE; x0++) {
      if (edge[x0] < 0) continue;
      let x1 = x0;
      while (x1 + 1 < SIZE && edge[x1 + 1] >= 0) x1++;
      const len = (x1 - x0 + 1) / RES;
      const cut = Math.floor((x1 - x0 + 1) * 0.1);
      let [lo, hi] = [Infinity, -Infinity];
      for (let x = x0 + cut; x <= x1 - cut; x++) [lo, hi] = [Math.min(lo, edge[x]), Math.max(hi, edge[x])];
      const bend = (hi - lo) / RES;
      if (len > FLAT_MAX && bend < BEND_MIN && len > best.len) best = { len, bend, x: x1 / RES, y: edge[x1] / RES, side };
      x0 = x1;
    }
  }
  return best;
}
/** パスの線のうち、これより長い「まっすぐな横の線」は、見えていてはいけない（枠の座標。ふちの一部だけが まっすぐでも拾う） */
const SEG_MAX = 8;
/** その長さで、高さが これより変わらなければ、まっすぐ。弧も、まん中は ほぼ水平になるので、深さの足りない弧は ここで出る（半幅 30 の弧なら、深さ 1.7 以上が要る） */
const SEG_BEND = 0.03;
/** 曲線を点に分ける細かさ（1つの曲線を この数に分ける。粗いと、弧のまん中の ほぼ水平な所の幅を 測りそこねる） */
const SEG_STEPS = 96;
/**
 * パス d の線を細かくたどり、高さが変わらない区間のうち、SEG_MAX より長く 続けて見えている所を返す（[x0, x1, y] の列）。
 *   own・half = この紙を塗った画素と、同じ色の線の太さの半分（線で ふちを太らせた紙だけ。線の分が はみ出して見える所も 拾う）。
 *   later = 手前に重なる紙。区間を 画素ごとに見て、かくれていない所の いちばん長い続きを取る（一部だけ かくれた線でも、見えている残りが長ければ 拾う）
 *   flatRun は「見えている ふち全体」が まっすぐかを見る。ここは、長いふちの途中に まっすぐな所が まじっていないかを見る
 */
function flatSegs(d, later, own, half = 0) {
  const out = [];
  // 線の外のはしは、パスの画素から 太さの半分だけ離れる。パスと はしの 丸めが 逆向きに ずれても届くように、切り上げて 1画素 足す
  const reach = own && half > 0 ? Math.ceil(half * RES) + 1 : 0;
  const closed = /z\s*$/i.test(d);
  for (const loop of pathPoints(d, SEG_STEPS)) {
    // 閉じたパスは 2周たどる（始点が 水平な所の途中にあっても、1本として測る）。1本は 1周より長くならない
    const pts = closed ? [...loop, ...loop] : loop;
    const found = [];
    for (let i = 0; i < loop.length - (closed ? 0 : 1); i++) {
      let [lo, hi, j] = [pts[i][1], pts[i][1], i];
      while (j + 1 < pts.length && j + 1 - i < loop.length && Math.max(hi, pts[j + 1][1]) - Math.min(lo, pts[j + 1][1]) < SEG_BEND) {
        j++;
        [lo, hi] = [Math.min(lo, pts[j][1]), Math.max(hi, pts[j][1])];
      }
      const [x0, x1] = [pts[i][0], pts[j][0]];
      if (Math.abs(x1 - x0) <= SEG_MAX) continue;
      const [a, b, y] = [Math.round(Math.min(x0, x1) * RES), Math.round(Math.max(x0, x1) * RES), Math.round(pts[i][1] * RES)];
      let [best, start] = [[0, 0], -1];
      for (let x = a; x <= b + 1; x++) {
        // ふちの すぐ内側・すぐ外側の どちらかが 手前の紙なら、かくれている。
        // ただし、同じ色の線で ふちを太らせた紙（soft）は、線の太さの中の どこかが見えていれば、見えている（パスが かくれていても、線の分だけ はみ出す）
        let seen = x <= b && ![-1, 0, 1].some((dy) => later[(y + dy) * SIZE + x]);
        for (let dy = -reach; dy <= reach && reach > 0 && x <= b && !seen; dy++) seen = own[(y + dy) * SIZE + x] === 1 && !later[(y + dy) * SIZE + x];
        if (seen && start < 0) start = x;
        if (!seen && start >= 0) {
          if (x - 1 - start > best[1] - best[0]) best = [start, x - 1];
          start = -1;
        }
      }
      if ((best[1] - best[0]) / RES > SEG_MAX) found.push([best[0] / RES, best[1] / RES, pts[i][1]]);
      i = j - 1;
    }
    // 2周目で もう一度 拾った 同じ線の一部（1周目の はじめで切れた分）は、長いほうだけ残す
    for (const seg of found) {
      const inside = (o) => o !== seg && Math.abs(o[2] - seg[2]) < SEG_BEND && o[0] <= seg[0] && o[1] >= seg[1] && o[1] - o[0] > seg[1] - seg[0];
      if (!found.some(inside)) out.push(seg);
    }
  }
  return out;
}
test('F146｜①帽子・かざりの紙のふちに、見えている まっすぐな横の線が長く残らない（ふち全体でも、長いふちの途中でも）', () => {
  const bad = [];
  for (const kind of every('hat').slice(1)) {
    const shapes = hat(kind, '#888888').front;
    const masks = shapes.map((sh) => raster([sh], undefined, RES));
    for (let i = 0; i < shapes.length; i++) {
      const later = new Uint8Array(SIZE * SIZE);
      for (let j = i + 1; j < shapes.length; j++) for (let p = 0; p < later.length; p++) if (masks[j][p]) later[p] = 1;
      const flat = flatRun(masks[i], later);
      if (flat.len) bad.push(`${HAT_NAMES[kind]}（hat ${kind}）の ${i} 枚目: ${flat.side === 'top' ? '上' : '下'}のふちが (${flat.x}, ${flat.y}) まで ${flat.len} まっすぐ（高さの変わり方 ${flat.bend}）`);
      if (shapes[i].k === 'p') for (const [x0, x1, y] of flatSegs(shapes[i].d, later, masks[i], shapes[i].s && shapes[i].w ? shapes[i].w / 2 : 0)) bad.push(`${HAT_NAMES[kind]}（hat ${kind}）の ${i} 枚目: 高さ ${y} で x ${x0}〜${x1} が まっすぐな横の線`);
    }
  }
  assert.deepEqual(bad, []);
});

test('F146｜検査が効いている ①: すそを まっすぐに切った山は、長い横の線として出る', () => {
  const straight = raster([{ k: 'p', d: 'M20 35 C20 20 80 20 80 35 Z', f: '#888888' }], undefined, RES);
  const none = new Uint8Array(SIZE * SIZE);
  assert.ok(flatRun(straight, none).len > FLAT_MAX);
  const curved = raster([{ k: 'p', d: 'M20 35 C20 20 80 20 80 35 Q50 37 20 35 Z', f: '#888888' }], undefined, RES);
  assert.equal(flatRun(curved, none).len, 0);
  // 手前の紙に かくれた まっすぐな すそは、数えない
  const cover = raster([{ k: 'p', d: 'M15 33 H85 V40 H15 Z', f: '#888888' }], undefined, RES);
  assert.equal(flatRun(straight, cover).side === 'bottom' ? flatRun(straight, cover).len : 0, 0);
  // 長いふちの途中だけが まっすぐ（キャップのつばの下を、まん中だけ横に切った形。Codex の9回目の反例）: ふち全体では弧に見えるが、途中の線として出る
  const visor = 'M24.2 37.4 C36 34 64 34 75.8 37.4 L62 44.8 H38 L24.2 37.4 Z';
  assert.equal(flatRun(raster([{ k: 'p', d: visor, f: '#888888' }], undefined, RES), none).len, 0);
  const segs = flatSegs(visor, none);
  assert.equal(segs.length, 1);
  assert.ok(segs[0][0] === 38 && segs[0][1] === 62 && segs[0][2] === 44.8, `${segs[0]}`);
  // 一部だけ かくれた線（Codex の11回目の反例）: 高さ 44.8 の線 34〜66 のうち、49〜61 が手前の紙の下。見えている 34〜49 の 15 が 拾われる
  const wide = 'M24.2 37.4 C36 34 64 34 75.8 37.4 L66 44.8 H34 L24.2 37.4 Z';
  const part = flatSegs(wide, raster([{ k: 'p', d: 'M49 43 H61 V47 H49 Z', f: '#888888' }], undefined, RES));
  assert.equal(part.length, 1);
  assert.ok(part[0][0] === 34 && Math.abs(part[0][1] - 49) <= 0.5 && part[0][2] === 44.8, `${part[0]}`);
  // 同じ形で、始点だけが 水平線の途中にあるパス（Codex の12回目の反例）: 始点をまたぐ線も、1本として拾う
  const turned = flatSegs('M41 44.8 H34 L24.2 37.4 C36 34 64 34 75.8 37.4 L66 44.8 Z', raster([{ k: 'p', d: 'M49 43 H61 V47 H49 Z', f: '#888888' }], undefined, RES));
  assert.equal(turned.length, 1);
  assert.ok(turned[0][0] === 34 && Math.abs(turned[0][1] - 49) <= 0.5 && turned[0][2] === 44.8, `${turned[0]}`);
  // まん中だけが ほぼ水平な弧（Codex の13回目の指摘: 直す前の 学生帽のつば）。始点が まん中にあり、粗く分けると 測りそこねていた
  const flatBrim = (ctrl) => `M50 36.3 C${ctrl} 36.3 72 35.9 79 35.2 L79 43 Q50 49 21 43 L21 35.2 C28 35.9 ${100 - ctrl} 36.3 50 36.3 Z`;
  const brim = flatSegs(flatBrim(61), none);
  assert.equal(brim.length, 1, JSON.stringify(brim));
  assert.ok(brim[0][1] - brim[0][0] > 9.5 && brim[0][0] < 46 && brim[0][1] > 54, `${brim[0]}`);
  assert.equal(flatSegs(flatBrim(56), none).length, 0);
  // 深さ 1.4 の弧（直す前の ニット帽の折り返し。半幅 31.4）は出る。深さ 2.2 では出ない
  const cuff = (sag) => `M50 32 Q65.7 32 81.4 ${32 - sag} V45 H18.6 V${32 - sag} Q34.3 32 50 32 Z`;
  assert.equal(flatSegs(cuff(1.4), raster([{ k: 'p', d: 'M10 44 H90 V46 H10 Z', f: '#888888' }], undefined, RES)).length, 1);
  assert.equal(flatSegs(cuff(2.2), raster([{ k: 'p', d: 'M10 44 H90 V46 H10 Z', f: '#888888' }], undefined, RES)).length, 0);
  // 同じ色の線で ふちを太らせた紙（Codex の14回目の指摘: 直す前の うしろ向きキャップ）: すそのパスは 手前の帯に かくれているが、線の太さの分（0.6）が 帯の下に見える
  const rimmed = (corner) => ({ k: 'p', d: `M19.2 ${corner} Q34.6 38.6 50 38.6 Q65.4 38.6 80.8 ${corner} V20 H19.2 Z`, f: '#888888', s: '#888888', w: 1.2 });
  const belt = raster([{ k: 'p', d: 'M30 30 H70 V38.7 H30 Z', f: '#888888' }, { k: 'p', d: 'M10 18 H90 V22 H10 Z', f: '#888888' }], undefined, RES);
  const shallow = rimmed(37.4);
  assert.equal(flatSegs(shallow.d, belt).length, 0);
  assert.equal(flatSegs(shallow.d, belt, raster([shallow], undefined, RES), 0.6).length, 1);
  const deep = rimmed(36.4);
  assert.equal(flatSegs(deep.d, belt, raster([deep], undefined, RES), 0.6).length, 0);
  // 線の太さの はしだけ（高さ 0.23）が、手前の紙の上に見えている（Codex の15回目の反例）: 画素の丸めで 1画素ずれても拾う
  const sliver = { k: 'p', d: 'M45 32.17 H55 V40 H45 Z', f: '#888888', s: '#888888', w: 1.2 };
  const overSliver = raster([{ k: 'p', d: 'M40 31.8 H60 V50 H40 Z', f: '#888888' }], undefined, RES);
  assert.equal(flatSegs(sliver.d, overSliver, raster([sliver], undefined, RES), 0.6).length, 1);
  // 線の太さの分まで 手前の紙に かくれていれば、出ない
  const overAll = raster([{ k: 'p', d: 'M40 31 H60 V50 H40 Z', f: '#888888' }], undefined, RES);
  assert.equal(flatSegs(sliver.d, overAll, raster([sliver], undefined, RES), 0.6).length, 0);
  // かくれていれば数えない。弧にすれば出ない
  assert.equal(flatSegs(visor, raster([{ k: 'p', d: 'M30 43 H70 V47 H30 Z', f: '#888888' }], undefined, RES)).length, 0);
  assert.equal(flatSegs('M24.2 37.4 C36 34 64 34 75.8 37.4 L62 44.8 Q50 46.2 38 44.8 L24.2 37.4 Z', none).length, 0);
});

/** つばの はしは、すその角から これより内で終わらない / これより外へ出ない（帽子の座標） */
const VISOR_SHORT = 0.5;
const VISOR_WIDE = 2;
/** つばの厚み: すその角から VISOR_NEAR 内の所で、まん中の この割合より薄い（はしへ 細くなる三日月） */
const VISOR_NEAR = 3;
const VISOR_TAPER = 0.65;
/** つばの付け根（上のふち）は、まん中が はしの近くより これ以上 高い弧（下がる弧・まっすぐは、布の折り返し・ヘアバンドに見える） */
const VISOR_ARCH = 1.5;
/** つばの はし（すその角から 0.25 内）の厚みは これまで（丸い玉で終わらない） */
const VISOR_TIP = 2;
/** つばの形の きず（山の紙・つばの紙を 1枚ずつ塗って測る。左右は同じ形なので 右だけ見る） */
const visorFaults = (crownShape, visorShape, name, cornerY = 37) => {
  const [crown, visor] = [crownShape, visorShape].map((sh) => raster([sh], undefined, RES));
  const rowEnd = (mask, y) => {
    for (let x = SIZE - 1; x >= 0; x--) if (mask[y * SIZE + x]) return x / RES;
    return -1;
  };
  const colTall = (mask, x) => {
    let n = 0;
    for (let y = 0; y < SIZE; y++) if (mask[y * SIZE + Math.round(x * RES)]) n++;
    return n / RES;
  };
  const corner = rowEnd(crown, Math.round(cornerY * RES));
  let end = -1;
  for (let p = 0; p < visor.length; p++) if (visor[p]) end = Math.max(end, (p % SIZE) / RES);
  const bad = [];
  if (end < corner - VISOR_SHORT) bad.push(`${name}: つばの はし ${end} が、山のすその角 ${corner} まで届いていない`);
  if (end > corner + VISOR_WIDE) bad.push(`${name}: つばの はし ${end} が、山のすその角 ${corner} より ${VISOR_WIDE} をこえて 外へ出ている`);
  const [mid, near] = [colTall(visor, 50), colTall(visor, corner - VISOR_NEAR)];
  if (near > mid * VISOR_TAPER) bad.push(`${name}: つばが はしへ 細くなっていない（まん中の厚み ${mid}・はしの近く ${near}）`);
  const topAt = (x) => {
    for (let y = 0; y < SIZE; y++) if (visor[y * SIZE + Math.round(x * RES)]) return y / RES;
    return SIZE;
  };
  const arch = topAt(corner - VISOR_NEAR) - topAt(50);
  if (arch < VISOR_ARCH) bad.push(`${name}: つばの付け根が、まん中で 上へ ふくらんでいない（まん中は はしより ${arch} 高い）`);
  const tip = colTall(visor, corner - 0.25);
  if (tip > VISOR_TIP) bad.push(`${name}: つばの はしが 玉になっている（厚み ${tip}）`);
  return bad;
};
test('F147｜②キャップ・キャスケットのつばは、山のすその はしまで届く・山より大きく外へ出ない・はしへ 細くなる・付け根は まん中が高い弧・はしに玉が無い', () => {
  assert.deepEqual(VISORED.flatMap(([kind, crownAt, visorAt, cornerY]) => {
    const list = hat(kind, '#888888').front;
    return visorFaults(list[crownAt], list[visorAt], HAT_NAMES[kind], cornerY);
  }), []);
});

test('F147｜検査が効いている ②: 山より せまい つば・山より 広すぎる つば・同じ太さの帯の つばは 出る', () => {
  const crown = { k: 'p', d: 'M50 12.8 C68 12.8 80.8 23.5 80.8 37.4 Q65.4 38.6 50 38.6 Q34.6 38.6 19.2 37.4 C19.2 23.5 32 12.8 50 12.8 Z', f: '#888888' };
  const both = (half) => ({ k: 'p', d: `${half} ${half.replace(/^M[^C]*/, '').replace(/C/g, '|').split('|').length ? '' : ''}`, f: '#666666' });
  const sym = (right) => {
    // 右半分（まん中の上 → はし → まん中の下）を、左右に返して 閉じた形にする
    const pts = [...right.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map(([, x, y]) => [Number(x), Number(y)]);
    const back = pts.slice(0, -1).reverse().map(([x, y]) => [100 - x, y]);
    const seg = (list) => {
      let d = '';
      for (let i = 0; i < list.length; i += 3) d += ` C${list[i][0]} ${list[i][1]} ${list[i + 1][0]} ${list[i + 1][1]} ${list[i + 2][0]} ${list[i + 2][1]}`;
      return d;
    };
    return { k: 'p', d: `M${pts[0][0]} ${pts[0][1]}${seg(pts.slice(1))}${seg(back)} Z`, f: '#666666' };
  };
  void both;
  // 直す前の つば（山より 5 せまい）
  assert.match(visorFaults(crown, sym('M50 36.4 C58 36.4 67 35.8 73.4 34.4 C75.6 34 76.8 35.6 75.8 37.4 C72.6 42.6 62 44.8 50 44.8'), '反例').join(), /届いていない/);
  // 山より 3 をこえて広い つば
  assert.match(visorFaults(crown, sym('M50 36.8 C60 36.8 72 36.6 82.6 36 C84.8 35.9 86 37.2 85 38.6 C80 41 64.5 45.2 50 45.2'), '反例').join(), /外へ出ている/);
  // はしまで届くが、同じ太さの帯
  assert.match(visorFaults(crown, sym('M50 36.4 C59 36.4 70.4 35.7 78.4 33.9 C80.8 33.4 82.2 35.1 81.2 37.1 C77.6 42.9 63.5 44.8 50 44.8'), '反例').join(), /細くなっていない/);
  // はしまで届き 細くなるが、付け根の まん中が下がり、はしが 丸い玉で 山の外へ出る（布の折り返し・ヘアバンドに見えた形）
  const folded = visorFaults(crown, sym('M50 36.6 C56 36.6 68 35.8 79.4 35.3 C81.4 35.1 82.5 36.5 81.6 38 C77.4 40 67 44.8 50 44.8'), '反例').join();
  assert.match(folded, /ふくらんでいない/);
  assert.match(folded, /玉になっている/);
  // 付け根が 上へ ふくらみ、両はしが 山のすその角で とがる形は 出ない
  assert.deepEqual(visorFaults(crown, sym('M50 34.2 C64.2 34.2 74.6 35.9 80.8 37.6 C76.5 42.2 65.4 45 50 45'), '反例'), []);
});
