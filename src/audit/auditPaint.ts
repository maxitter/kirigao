/**
 * 役割: 似顔絵の点検（audit.ts）のための塗り分け。FaceArt を自前で画素の格子に塗り、画素ごとに「どの紙が見えているか」を出す（純粋な関数）。
 *   transform・clip（face / torso / hair）・mask・楕円の rot・線の端（丸）は、書き出し（svg.ts）と同じ意味。影は塗らない。
 * 入出力:
 *   paint(art, res = 2, box = 枠の全部, from = 0) → Painted … 枠の box の範囲を、1単位あたり res 画素の格子にする。画素の中心で判定する
 *     box … 塗る範囲 { x, y, span }（枠の座標の左上と一辺）。小さい物の所だけを、細かい格子で塗り直すのに使う / from … この番号より下の層は塗らない（空にする）
 *     res・size・box … 1単位あたりの画素の数・一辺の画素の数（画素の番号は y * size + x。画素 (x, y) の中心は、枠の座標で box.x + (x + 0.5) / res）
 *     keys … 層の名前（art.groups と同じ順。下から上） / masks[i] … 層 i の不透明な画素（1） / marks[i] … 層 i の半透明の印（o < 1）の画素。ほかの紙を隠さない
 *     top … 画素ごとの、いちばん上にある不透明な層の番号（-1 は背景）
 *     masks・marks は、同じ形の層で使い回す控え（memo）。受け取った側は書きかえない
 *   raster(shapes, t, res, box?) → Uint8Array … 図形の列を1枚に塗る（box の外は切れる）
 *   pixelsOf(mask) → Int32Array … 塗られた画素の番号の列
 *   regions(ids, size, diag, want) → Region[] … 同じ番号の画素のつながり（diag=true は8方向・false は4方向）。want(番号) が true の番号だけ
 *   読めない物は、黙って飛ばさず例外にする: パスは絶対座標の M L C Q H V A Z と、相対の l だけ（いまの絵が使っている命令）・transform は translate / scale / rotate(角度) だけ
 */
import type { FaceArt, Group } from '../core/draw.ts';
import { arcPoints, fill, type Shape } from '../core/geom.ts';
import type { LayerKey } from '../core/layers.ts';

/** 塗る範囲: 枠の座標の左上 (x, y) と一辺 span */
export interface Box {
  x: number;
  y: number;
  span: number;
}
export const WHOLE: Box = { x: 0, y: 0, span: 100 };

export interface Painted {
  res: number;
  size: number;
  box: Box;
  keys: LayerKey[];
  masks: Uint8Array[];
  marks: Uint8Array[];
  top: Int16Array;
}

/** 曲線1本を分ける数・円を分ける数 */
const CURVE_STEPS = 16;
const ROUND_STEPS = 64;
/** 控えておく層の数（これを超えたら、いったん全部捨てる。枠の全部を res = 2 で塗った1枚が 40KB） */
const MEMO_MAX = 4000;

// ---- transform ----
/** [a, b, c, d, e, f]: x' = a x + c y + e / y' = b x + d y + f（SVG の matrix と同じ） */
type Matrix = readonly [number, number, number, number, number, number];
const UNIT: Matrix = [1, 0, 0, 1, 0, 0];
const times = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const turn = (deg: number): Matrix => {
  const r = (deg * Math.PI) / 180;
  return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0];
};

function matrix(t: string | undefined): Matrix {
  if (!t) return UNIT;
  let m = UNIT;
  const rest = t.replace(/([a-zA-Z]+)\(([^)]*)\)/g, (_, name: string, args: string) => {
    const v = args.trim().split(/[\s,]+/).map(Number);
    if (v.some(Number.isNaN)) throw new Error(`transform の数が読めない: ${t}`);
    if (name === 'translate' && v.length <= 2) m = times(m, [1, 0, 0, 1, v[0], v[1] ?? 0]);
    else if (name === 'scale' && v.length <= 2) m = times(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    else if (name === 'rotate' && v.length === 1) m = times(m, turn(v[0]));
    else throw new Error(`読めない transform: ${name}(${args})`);
    return '';
  });
  if (rest.trim()) throw new Error(`読めない transform: ${t}`);
  return m;
}

// ---- 形 → 折れ線 ----
/** 折れ線1本。pts は x, y を交互に並べた列（置き場所の座標） */
interface Poly {
  pts: number[];
  closed: boolean;
}

function pathPolys(d: string): Poly[] {
  const rest = d.replace(/[MLCQHVAZl]|-?(?:\d+\.?\d*|\.\d+)/g, '');
  if (/[^\s,]/.test(rest)) throw new Error(`読めないパスの命令: ${rest.trim()[0]}（${d.slice(0, 60)}）`);
  const tokens = d.match(/[MLCQHVAZl]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [];
  if (tokens.length && tokens[0] !== 'M') throw new Error(`パスが M で始まっていない: ${d.slice(0, 60)}`);
  const polys: Poly[] = [];
  let poly: Poly = { pts: [], closed: false };
  let i = 0;
  let cmd = '';
  let [x, y, x0, y0] = [0, 0, 0, 0];
  const num = () => {
    const v = Number(tokens[i++]);
    if (Number.isNaN(v)) throw new Error(`パスの数が足りない: ${d.slice(0, 60)}`);
    return v;
  };
  const to = (nx: number, ny: number) => {
    // Z のあとに M なしで続くときは、閉じた点から新しく始める
    if (poly.closed) polys.push((poly = { pts: [x, y], closed: false }));
    poly.pts.push(nx, ny);
    [x, y] = [nx, ny];
  };
  while (i < tokens.length) {
    if (/[A-Zl]/.test(tokens[i])) cmd = tokens[i++];
    else if (cmd === 'Z') throw new Error(`パスの数が余っている: ${d.slice(0, 60)}`);
    if (cmd === 'Z') {
      poly.closed = true;
      [x, y] = [x0, y0];
    } else if (cmd === 'M') {
      [x0, y0] = [x, y] = [num(), num()];
      polys.push((poly = { pts: [x, y], closed: false }));
      cmd = 'L';
    } else if (cmd === 'L') to(num(), num());
    else if (cmd === 'l') to(x + num(), y + num());
    else if (cmd === 'H') to(num(), y);
    else if (cmd === 'V') to(x, num());
    else if (cmd === 'A') {
      const v = [num(), num(), num(), num(), num(), num(), num()];
      if (![v[3], v[4]].every((flag) => flag === 0 || flag === 1)) throw new Error(`円弧の向きが読めない: ${d.slice(0, 60)}`);
      for (const [px, py] of arcPoints(x, y, v, ROUND_STEPS)) to(px, py);
    } else {
      // Q は、同じ曲線の C に直す
      const [sx, sy] = [x, y];
      let [ax, ay, bx, by] = [num(), num(), num(), num()];
      const [ex, ey] = cmd === 'C' ? [num(), num()] : [bx, by];
      if (cmd === 'Q') [ax, ay, bx, by] = [sx + ((ax - sx) * 2) / 3, sy + ((ay - sy) * 2) / 3, ex + ((ax - ex) * 2) / 3, ey + ((ay - ey) * 2) / 3];
      for (let k = 1; k <= CURVE_STEPS; k++) {
        const u = k / CURVE_STEPS;
        const v = 1 - u;
        const [p, q, r, s] = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
        to(p * sx + q * ax + r * bx + s * ex, p * sy + q * ay + r * by + s * ey);
      }
    }
  }
  return polys;
}

function roundPoly(x: number, y: number, rx: number, ry: number, rot = 0): Poly {
  const m = turn(rot);
  const pts: number[] = [];
  for (let k = 0; k < ROUND_STEPS; k++) {
    const a = (k / ROUND_STEPS) * Math.PI * 2;
    const [dx, dy] = [rx * Math.cos(a), ry * Math.sin(a)];
    pts.push(x + m[0] * dx + m[2] * dy, y + m[1] * dx + m[3] * dy);
  }
  return { pts, closed: true };
}

// ---- 折れ線 → 画素 ----
/** 塗り。画素の中心の高さごとに、ふちとの交点を左から並べて、内側の区間を塗る */
function fillPolys(out: Uint8Array, size: number, polys: Poly[], evenodd: boolean) {
  const rows: [number, number][][] = [];
  for (const { pts } of polys) {
    const n = pts.length;
    for (let k = 0; k < n; k += 2) {
      const [ax, ay, bx, by] = [pts[k], pts[k + 1], pts[(k + 2) % n], pts[(k + 3) % n]];
      if (ay === by) continue;
      const dir = ay < by ? 1 : -1;
      const from = Math.max(0, Math.ceil(Math.min(ay, by) - 0.5));
      const till = Math.min(size, Math.ceil(Math.max(ay, by) - 0.5));
      for (let r = from; r < till; r++) (rows[r] ??= []).push([ax + ((r + 0.5 - ay) * (bx - ax)) / (by - ay), dir]);
    }
  }
  rows.forEach((row, r) => {
    row.sort((p, q) => p[0] - q[0]);
    let wind = 0;
    for (let k = 0; k + 1 < row.length; k++) {
      wind += row[k][1];
      if (evenodd ? k % 2 === 1 : wind === 0) continue;
      const from = Math.max(0, Math.ceil(row[k][0] - 0.5));
      const till = Math.min(size, Math.ceil(row[k + 1][0] - 0.5));
      if (from < till) out.fill(1, r * size + from, r * size + till);
    }
  });
}

/**
 * 線。線分から half 以内の画素（端と角は丸）。
 *   線の太さは、変換の前の座標で決まる（縦と横の倍率がちがうと、ペンの形はだ円になる。頭は横 0.93・縦 1.1）。
 *   画素の中心を変換の前の座標に戻して、線分との距離を測る。pts は変換のあとの点、m はその変換、half は変換の前の太さの半分
 */
function strokePolys(out: Uint8Array, size: number, polys: Poly[], half: number, m: readonly number[]) {
  const det = m[0] * m[3] - m[1] * m[2];
  if (!det) return;
  // 画面の座標の差（dx, dy）→ 変換の前の座標の差
  const [ia, ib, ic, id] = [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det];
  // ペン（だ円）が、画面の座標で届くはば
  const [hx, hy] = [half * Math.hypot(m[0], m[2]), half * Math.hypot(m[1], m[3])];
  for (const { pts, closed } of polys) {
    const n = pts.length;
    // 点1つだけのパスも、丸い点として描く
    const last = closed || n === 2 ? n : n - 2;
    for (let k = 0; k < last; k += 2) {
      const [ax, ay, bx, by] = [pts[k], pts[k + 1], pts[(k + 2) % n], pts[(k + 3) % n]];
      const [vx, vy] = [ia * (bx - ax) + ic * (by - ay), ib * (bx - ax) + id * (by - ay)];
      const len2 = vx * vx + vy * vy;
      const x1 = Math.min(size - 1, Math.floor(Math.max(ax, bx) + hx));
      const y1 = Math.min(size - 1, Math.floor(Math.max(ay, by) + hy));
      for (let py = Math.max(0, Math.floor(Math.min(ay, by) - hy)); py <= y1; py++) {
        for (let px = Math.max(0, Math.floor(Math.min(ax, bx) - hx)); px <= x1; px++) {
          const [dx, dy] = [px + 0.5 - ax, py + 0.5 - ay];
          const [wx, wy] = [ia * dx + ic * dy, ib * dx + id * dy];
          const u = len2 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2)) : 0;
          const [ex, ey] = [wx - u * vx, wy - u * vy];
          if (ex * ex + ey * ey <= half * half) out[py * size + px] = 1;
        }
      }
    }
  }
}

/** すっかり透明な色（transparent・アルファが 0 の #rgba / #rrggbbaa / rgba() / hsla() / rgb(… / 0)） */
const CLEAR = /^(?:transparent|#[0-9a-f]{3}0|#[0-9a-f]{6}00|(?:rgb|hsl)a\([^)]*,\s*(?:0+(?:\.0*)?|\.0+)%?\s*\)|(?:rgb|hsl)a?\([^)]*\/\s*(?:0+(?:\.0*)?|\.0+)%?\s*\))$/i;
/** その色で、紙が描かれるか（色が無い・none・すっかり透明なら、描かれない） */
export const isInk = (color: string | undefined): color is string => Boolean(color) && color !== 'none' && !CLEAR.test((color as string).trim());

export function raster(shapes: readonly Shape[], t: string | undefined, res: number, box: Box = WHOLE): Uint8Array {
  const size = Math.round(box.span * res);
  const out = new Uint8Array(size * size);
  const m = times([res, 0, 0, res, -box.x * res, -box.y * res], matrix(t));
  for (const s of shapes) {
    const polys = s.k === 'p' ? pathPolys(s.d) : [s.k === 'c' ? roundPoly(s.x, s.y, s.r, s.r) : roundPoly(s.x, s.y, s.rx, s.ry, s.rot)];
    for (const { pts } of polys) {
      for (let k = 0; k < pts.length; k += 2) [pts[k], pts[k + 1]] = [m[0] * pts[k] + m[2] * pts[k + 1] + m[4], m[1] * pts[k] + m[3] * pts[k + 1] + m[5]];
    }
    if (isInk(s.f)) fillPolys(out, size, polys, s.k === 'p' && s.rule === 'evenodd');
    if (isInk(s.s)) strokePolys(out, size, polys, (s.w ?? 1) / 2, m);
  }
  return out;
}

// ---- 層 ----
interface Sheet {
  mask: Uint8Array;
  mark: Uint8Array;
}
const memo = new Map<string, Sheet>();

/** 切り抜きの形（svg.ts の clipPath と同じ。塗りだけ・nonzero） */
function cutters(art: FaceArt, g: Group): { shape: Shape; t?: string }[] {
  const list: { shape: Shape; t?: string }[] = [];
  if (g.mask) list.push({ shape: { ...g.mask, f: '#000', s: undefined, ...(g.mask.k === 'p' ? { rule: undefined } : {}) } as Shape, t: g.t });
  if (g.clip === 'face') list.push({ shape: fill(art.head, '#000'), t: art.headT });
  if (g.clip === 'torso') list.push({ shape: fill(art.torso, '#000') });
  if (g.clip === 'hair' && art.hatY !== null) list.push(art.hatClip ? { shape: fill(art.hatClip, '#000') } : { shape: fill(`M-40 ${art.hatY} H140 V${art.hatY + 160} H-40 Z`, '#000'), t: art.headT });
  return list;
}

/** 層1つを塗る。色のちがいは形に関係ないので、控えの鍵に入れない */
function sheet(art: FaceArt, g: Group, res: number, box: Box): Sheet {
  const cuts = cutters(art, g);
  const shapeKey = (s: Shape) => JSON.stringify({ ...s, f: isInk(s.f), s: isInk(s.s), lift: undefined });
  const key = `${res}|${box.x} ${box.y} ${box.span}|${g.t}|${g.shapes.map(shapeKey).join('')}|${cuts.map((c) => c.t + shapeKey(c.shape)).join('')}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const isMark = (s: Shape) => s.o !== undefined && s.o < 1;
  // 描く範囲の決まった紙（within）は、その形の中だけを塗る（svg.ts と同じ）
  const papers = g.shapes.filter((s) => !isMark(s));
  const mask = raster(papers.filter((s) => !s.within), g.t, res, box);
  for (const area of new Set(papers.flatMap((s) => s.within ?? []))) {
    const [on, inside] = [raster(papers.filter((s) => s.within === area), g.t, res, box), raster([fill(area, '#000')], g.t, res, box)];
    for (let p = 0; p < on.length; p++) if (on[p] && inside[p]) mask[p] = 1;
  }
  const made: Sheet = {
    mask,
    // すっかり透明な紙（o が 0 以下）は、描かれていない物として数える
    mark: raster(g.shapes.filter((s) => isMark(s) && (s.o as number) > 0), g.t, res, box),
  };
  for (const c of cuts) {
    const inside = raster([c.shape], c.t, res, box);
    for (let p = 0; p < inside.length; p++) {
      if (inside[p]) continue;
      made.mask[p] = 0;
      made.mark[p] = 0;
    }
  }
  if (memo.size >= MEMO_MAX) memo.clear();
  memo.set(key, made);
  return made;
}

/** 塗らない層の代わりに置く、空の1枚（大きさごとに1つ） */
const blanks = new Map<number, Sheet>();
function blank(size: number): Sheet {
  let made = blanks.get(size);
  if (!made) blanks.set(size, (made = { mask: new Uint8Array(size * size), mark: new Uint8Array(size * size) }));
  return made;
}

export function paint(art: FaceArt, res = 2, box: Box = WHOLE, from = 0): Painted {
  const size = Math.round(box.span * res);
  const sheets = art.groups.map((g, i) => (i < from ? blank(size) : sheet(art, g, res, box)));
  const top = new Int16Array(size * size).fill(-1);
  sheets.forEach(({ mask }, i) => {
    for (const p of pixelsOf(mask)) top[p] = i;
  });
  return { res, size, box, keys: art.groups.map((g) => g.key), masks: sheets.map((s) => s.mask), marks: sheets.map((s) => s.mark), top };
}

/** 層の画素の番号の列（左上から順）。同じ層なら1回だけ数える */
const lists = new WeakMap<Uint8Array, Int32Array>();
export function pixelsOf(mask: Uint8Array): Int32Array {
  let list = lists.get(mask);
  if (!list) {
    const all: number[] = [];
    for (let p = 0; p < mask.length; p++) if (mask[p]) all.push(p);
    lists.set(mask, (list = Int32Array.from(all)));
  }
  return list;
}

// ---- つながり ----
export interface Region {
  id: number;
  /** 画素の数 */
  area: number;
  /** 枠のふちの画素を含む */
  edge: boolean;
  /** 入っている画素の番号 */
  pixels(): number[];
}

/** 行ごとに「同じ番号が続く区間」にまとめ、上の行の区間とつなぐ（画素を1つずつたどるより速い） */
export function regions(ids: Int16Array, size: number, diag: boolean, want: (id: number) => boolean): Region[] {
  // 区間 k は、画素 from[k] 〜 till[k]（till は含まない）。up[k] は、つながった区間の親
  const from: number[] = [];
  const till: number[] = [];
  const up: number[] = [];
  const root = (k: number) => {
    while (up[k] !== k) k = up[k] = up[up[k]];
    return k;
  };
  const reach = diag ? 1 : 0;
  let above = 0;
  for (let y = 0; y < size; y++) {
    const first = from.length;
    const end = (y + 1) * size;
    let a = above;
    for (let p = end - size; p < end; ) {
      const id = ids[p];
      const start = p;
      while (p < end && ids[p] === id) p++;
      if (!want(id)) continue;
      const k = from.length;
      from.push(start);
      till.push(p);
      up.push(k);
      // 上の行の区間を左から見て、重なる（8方向なら角で触れる）物とつなぐ
      while (a < first && till[a] - 1 + reach < start - size) a++;
      for (let b = a; b < first && from[b] - reach < p - size; b++) if (ids[from[b]] === id) up[root(b)] = root(k);
    }
    above = first;
  }
  const groups = new Map<number, number[]>();
  for (let k = 0; k < from.length; k++) {
    const r = root(k);
    const g = groups.get(r);
    if (g) g.push(k);
    else groups.set(r, [k]);
  }
  return [...groups.values()].map((runs) => ({
    id: ids[from[runs[0]]],
    area: runs.reduce((sum, k) => sum + till[k] - from[k], 0),
    edge: runs.some((k) => from[k] < size || till[k] > size * (size - 1) || from[k] % size === 0 || till[k] % size === 0),
    pixels: () => runs.flatMap((k) => Array.from({ length: till[k] - from[k] }, (_, i) => from[k] + i)),
  }));
}
