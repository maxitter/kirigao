/**
 * 役割: 似顔絵の図形を作る道具（純粋な関数）。座標は 100×100 の枠、顔の中心は x=50。
 * 入出力:
 *   Shape … 描く図形1つ（p=パス / c=円 / e=楕円）。f=塗り・s=線の色・w=線の太さ・o=不透明度。線の端と角はいつも丸
 *     tuft=頭の上に立つはね毛の印（おだんごの横へ回すのは、これだけ。hairBack/buns.ts の tuftBeside）
 *     lift=紙の浮き（影の強さ。省くと、入っているグループの lift。0 は影なし＝紙に刷った印）
 *   flat(shape) → 影を付けない図形にする
 *   sym(half) → 右半分（上の中心 x=50 から下の中心 x=50 まで。絶対座標の M/L/C/Q/H/V）を左右対称に閉じたパス
 *   flip(d) → 絶対座標のパスを左右反転（x → 100−x）/ mirrorBack(d) → 右側の開いたパスを反転して逆にたどる線分の列（左半分を閉じるのに使う）/ reversed(d) → 輪1つを逆にたどる同じ形
 *   blob(pts, tension?) → 点を滑らかにつなぐ閉じたパス。[x, y, 1] は角 / wave(pts) → 閉じない滑らかな線
 *   mirrorPts(right) → 右半分の点の列（上の中心〜下の中心）を一周の点の列にする
 *   mix(a, b, t) → 色の混ぜ合わせ（#RRGGBB）
 *   ribbon(spine, w, { root?, tip? }) → 毛束の紙（葉っぱ形）のパス。spine=根もとから先への通り道（2〜5点。なめらかにつなぐ）
 *     w=まん中の太さ / root・tip=根もと・先の太さの割合（既定 0.55・0.08。tip が 0.3 以上なら先を切りそろえた形）
 *   pathPoints(d, n?) → パス（絶対座標の M L C Q H V A Z と、相対の l）を、輪ごとの点の列にする（曲線は n 等分・円弧は 2n 等分。知らない命令は例外）
 *   arcPoints(x, y, v, steps) → 円弧（A）を点の列にする / arcFrame(x, y, v) → 円弧の下ごしらえ（実際に描かれる半径など）
 */

/** A path, a circle or an ellipse. `f` is the fill, `s` the stroke, `w` its width, `o` the opacity and `lift` the height above the paper below. */
export type Shape =
  | { k: 'p'; d: string; f?: string; s?: string; w?: number; o?: number; lift?: number; within?: string; rule?: 'evenodd'; tuft?: true }
  | { k: 'c'; x: number; y: number; r: number; f?: string; s?: string; w?: number; o?: number; lift?: number; within?: string; tuft?: true }
  | { k: 'e'; x: number; y: number; rx: number; ry: number; rot?: number; f?: string; s?: string; w?: number; o?: number; lift?: number; within?: string; tuft?: true };

export type Pt = readonly [number, number] | readonly [number, number, number];

const n = (v: number) => String(Math.round(v * 100) / 100);

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number): string {
  const B = hex(b);
  return '#' + hex(a).map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// ---- 図形の短い書き方 ----
export const fill = (d: string, f: string, o?: number): Shape => ({ k: 'p', d, f, o });
/** 塗り＋同じ色の線（角を丸める） */
export const soft = (d: string, f: string, w = 1.2): Shape => ({ k: 'p', d, f, s: f, w });
export const line = (d: string, s: string, w = 2.2, o?: number): Shape => ({ k: 'p', d, s, w, o });
export const dot = (x: number, y: number, r: number, f: string, o?: number): Shape => ({ k: 'c', x, y, r, f, o });
export const oval = (x: number, y: number, rx: number, ry: number, f: string, rot?: number, o?: number): Shape => ({ k: 'e', x, y, rx, ry, f, rot, o });

export const flat = <T extends Shape>(s: T): T => ({ ...s, lift: 0 });

// ---- パス ----
type Seg = { c: 'L' | 'C' | 'Q'; p: number[] };

/** 絶対座標の M/L/C/Q/H/V（Z は無視）を読む */
function parse(d: string): { start: [number, number]; segs: Seg[] } {
  const tokens = d.match(/[MLCQHVZ]|-?\d*\.?\d+/g) ?? [];
  let i = 0;
  let cmd = 'M';
  let cur: [number, number] = [0, 0];
  let start: [number, number] = [0, 0];
  const segs: Seg[] = [];
  const num = () => parseFloat(tokens[i++]);
  while (i < tokens.length) {
    if (/[MLCQHVZ]/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === 'Z') continue;
    if (cmd === 'M') {
      cur = [num(), num()];
      start = cur;
      cmd = 'L';
    } else if (cmd === 'L') {
      cur = [num(), num()];
      segs.push({ c: 'L', p: [...cur] });
    } else if (cmd === 'H') {
      cur = [num(), cur[1]];
      segs.push({ c: 'L', p: [...cur] });
    } else if (cmd === 'V') {
      cur = [cur[0], num()];
      segs.push({ c: 'L', p: [...cur] });
    } else if (cmd === 'C') {
      const p = [num(), num(), num(), num(), num(), num()];
      cur = [p[4], p[5]];
      segs.push({ c: 'C', p });
    } else if (cmd === 'Q') {
      const p = [num(), num(), num(), num()];
      cur = [p[2], p[3]];
      segs.push({ c: 'Q', p });
    }
  }
  return { start, segs };
}

const out = (s: Seg) => s.c + s.p.map(n).join(' ');

/** パスを左右に返す（x → 100 − x。絶対座標の M L C Q H V Z だけ）。H は x を返し、V はそのまま */
export function flip(d: string): string {
  return d.replace(/([MLCQH])([^MLCQZHV]*)/g, (_, c: string, rest: string) => {
    const v = (rest.match(/-?\d*\.?\d+/g) ?? []).map(parseFloat);
    return c + v.map((x, i) => n(c === 'H' || i % 2 === 0 ? 100 - x : x)).join(' ');
  });
}

/** パスを dy だけ下へずらす（絶対座標の M L C Q H V Z だけ。flip と同じ読み方） */
export function lowerPath(d: string, dy: number): string {
  if (!dy) return d;
  return d.replace(/([MLCQHV])([^MLCQZHV]*)/g, (_, c: string, rest: string) => {
    const v = (rest.match(/-?\d*\.?\d+/g) ?? []).map(parseFloat);
    return c + v.map((x, i) => n(c === 'V' || (c !== 'H' && i % 2 === 1) ? x + dy : x)).join(' ');
  });
}
/** 図形を dy だけ下へずらす */
export const lower = <T extends Shape>(s: T, dy: number): T => (!dy ? s : s.k === 'p' ? { ...s, d: lowerPath(s.d, dy) } : { ...s, y: Math.round((s.y + dy) * 100) / 100 });

/** 右側の開いたパス（M から）を左右反転して、終点から始点へ逆にたどる線分の列（M なし）。対称な形の左半分を作る */
export function mirrorBack(d: string): string {
  const { start, segs } = parse(d);
  const pts: [number, number][] = [start, ...segs.map((s) => [s.p[s.p.length - 2], s.p[s.p.length - 1]] as [number, number])];
  const m = (x: number) => 100 - x;
  const back: Seg[] = [];
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    const [ex, ey] = pts[i];
    if (s.c === 'L') back.push({ c: 'L', p: [m(ex), ey] });
    else if (s.c === 'Q') back.push({ c: 'Q', p: [m(s.p[0]), s.p[1], m(ex), ey] });
    else back.push({ c: 'C', p: [m(s.p[2]), s.p[3], m(s.p[0]), s.p[1], m(ex), ey] });
  }
  return back.map(out).join('');
}

/** パスの輪1つを、同じ形のまま逆にたどる（絶対座標の M L C Q H V Z だけ） */
export function reversed(d: string): string {
  const { start, segs } = parse(d);
  const p = segs.at(-1)?.p ?? start;
  return `M${n(p[p.length - 2])} ${n(p[p.length - 1])}${flip(mirrorBack(d))}Z`;
}

export function sym(half: string): string {
  const { start, segs } = parse(half);
  return `M${n(start[0])} ${n(start[1])}${segs.map(out).join('')}${mirrorBack(half)}Z`;
}

function spline(pts: readonly Pt[], closed: boolean, tension: number): string {
  const N = pts.length;
  const at = (i: number) => (closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))]);
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  const last = closed ? N : N - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const k = tension / 6;
    const c1 = p1[2] ? [p1[0], p1[1]] : [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
    const c2 = p2[2] ? [p2[0], p2[1]] : [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
    d += `C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(p2[0])} ${n(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}

export const blob = (pts: readonly Pt[], tension = 1): string => spline(pts, true, tension);
export const wave = (pts: readonly Pt[], tension = 1): string => spline(pts, false, tension);

export function mirrorPts(right: readonly Pt[]): Pt[] {
  const left = right
    .slice(1, -1)
    .reverse()
    .map((p): Pt => (p[2] ? [100 - p[0], p[1], 1] : [100 - p[0], p[1]]));
  return [...right, ...left];
}

/** 点の列をなめらかに通る線の上の点（t=0〜1） */
function along(pts: readonly (readonly [number, number])[], t: number): [number, number] {
  const n = pts.length - 1;
  const f = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(f);
  const u = f - i;
  const at = (k: number) => pts[Math.max(0, Math.min(n, k))];
  const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const h = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  return [h(p0[0], p1[0], p2[0], p3[0]), h(p0[1], p1[1], p2[1], p3[1])];
}

const ease = (t: number) => t * t * (3 - 2 * t);

export function ribbon(spine: readonly (readonly [number, number])[], w: number, opt: { root?: number; tip?: number } = {}): string {
  const root = opt.root ?? 0.55;
  const tip = opt.tip ?? 0.08;
  const N = Math.max(6, (spine.length - 1) * 4);
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const [x, y] = along(spine, t);
    const [ax, ay] = along(spine, Math.max(0, t - 0.02));
    const [bx, by] = along(spine, Math.min(1, t + 0.02));
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const half = (w / 2) * (t < 0.36 ? root + (1 - root) * ease(t / 0.36) : 1 - (1 - tip) * ease((t - 0.36) / 0.64));
    const corner = i === 0 || (i === N && tip >= 0.3);
    left.push(corner ? [x + nx * half, y + ny * half, 1] : [x + nx * half, y + ny * half]);
    right.push(corner ? [x - nx * half, y - ny * half, 1] : [x - nx * half, y - ny * half]);
  }
  if (tip < 0.3) {
    // とがった先: 先の2点を1つの角にまとめる
    const [x, y] = along(spine, 1);
    left[N] = [x, y, 1];
    right.pop();
  }
  return blob([...left, ...right.reverse()]);
}

/** 円弧（A）の下ごしらえ。rx・ry = 実際に描かれる半径（始点から終点へ届かない半径は、SVG の仕様どおり届く大きさまで広げたあと）・cos・sin = 回転・ux・uy = 回転を戻した半分の弦 */
export interface ArcFrame {
  rx: number;
  ry: number;
  cos: number;
  sin: number;
  ux: number;
  uy: number;
}

/** 円弧（A）の下ごしらえを作る（v は arcPoints と同じ）。描く物が無い（半径 0・始点と終点が同じ）なら null */
export function arcFrame(x: number, y: number, v: readonly number[]): ArcFrame | null {
  const [ex, ey] = [v[5], v[6]];
  const [rx, ry] = [Math.abs(v[0]), Math.abs(v[1])];
  if (!rx || !ry || (x === ex && y === ey)) return null;
  const rad = (v[2] * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  const [hx, hy] = [(x - ex) / 2, (y - ey) / 2];
  const [ux, uy] = [cos * hx + sin * hy, -sin * hx + cos * hy];
  // 半径が足りないときは、届く大きさまで広げる
  const grow = Math.sqrt(Math.max(1, (ux / rx) ** 2 + (uy / ry) ** 2));
  return { rx: rx * grow, ry: ry * grow, cos, sin, ux, uy };
}

/**
 * 円弧（A）を点の列にする。(x, y) = 始点・v = [rx, ry, 回転, 大きい弧, 向き, 終点 x, 終点 y]（SVG の仕様の、終点 → 中心の直し方）。steps 等分。
 * frame = 下ごしらえ（arcFrame をもう呼んだ人が渡す。同じ計算を2回しない）
 */
export function arcPoints(x: number, y: number, v: readonly number[], steps: number, frame: ArcFrame | null = arcFrame(x, y, v)): [number, number][] {
  const [, , , large, sweep, ex, ey] = v;
  if (!frame) return [[ex, ey]];
  const { rx, ry, cos, sin, ux, uy } = frame;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, 1 / ((ux / rx) ** 2 + (uy / ry) ** 2) - 1));
  const [cx, cy] = [(k * rx * uy) / ry, (-k * ry * ux) / rx];
  const from = Math.atan2((uy - cy) / ry, (ux - cx) / rx);
  let sweepBy = Math.atan2((-uy - cy) / ry, (-ux - cx) / rx) - from;
  if (sweep && sweepBy < 0) sweepBy += Math.PI * 2;
  if (!sweep && sweepBy > 0) sweepBy -= Math.PI * 2;
  return Array.from({ length: steps }, (_, i): [number, number] => {
    if (i === steps - 1) return [ex, ey];
    const a = from + (sweepBy * (i + 1)) / steps;
    const [px, py] = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
    return [cos * px - sin * py + (x + ex) / 2, sin * px + cos * py + (y + ey) / 2];
  });
}

/** パス（絶対座標の M L C Q H V A Z と、相対の l）を、輪（サブパス）ごとの点の列にする。曲線は n 等分・円弧は 2n 等分する。知らない命令は例外（黙って形を変えない） */
export function pathPoints(d: string, n = 10): [number, number][][] {
  const tok = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  const loops: [number, number][][] = [];
  let cur: [number, number][] = [];
  let i = 0;
  let x = 0;
  let y = 0;
  let cmd = '';
  const num = () => Number(tok[i++]);
  while (i < tok.length) {
    if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M') {
      if (cur.length) loops.push(cur);
      x = num();
      y = num();
      cur = [[x, y]];
      cmd = 'L';
    } else if (cmd === 'L') {
      x = num();
      y = num();
      cur.push([x, y]);
    } else if (cmd === 'l') {
      x += num();
      y += num();
      cur.push([x, y]);
    } else if (cmd === 'H') {
      x = num();
      cur.push([x, y]);
    } else if (cmd === 'V') {
      y = num();
      cur.push([x, y]);
    } else if (cmd === 'A') {
      const v = [num(), num(), num(), num(), num(), num(), num()];
      cur.push(...arcPoints(x, y, v, n * 2));
      [x, y] = [v[5], v[6]];
    } else if (cmd === 'C') {
      const [x1, y1, x2, y2, x3, y3] = [num(), num(), num(), num(), num(), num()];
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        const u = 1 - t;
        cur.push([u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
      }
      x = x3;
      y = y3;
    } else if (cmd === 'Q') {
      const [x1, y1, x2, y2] = [num(), num(), num(), num()];
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        const u = 1 - t;
        cur.push([u * u * x + 2 * u * t * x1 + t * t * x2, u * u * y + 2 * u * t * y1 + t * t * y2]);
      }
      x = x2;
      y = y2;
    } else if (cmd === 'Z' || cmd === 'z') {
      if (cur.length) {
        [x, y] = cur[0];
        loops.push(cur);
        cur = [];
      }
    } else throw new Error(`pathPoints: 知らない命令 ${cmd}`);
  }
  if (cur.length) loops.push(cur);
  return loops;
}
