/**
 * 役割: 髪かざりを「留めてよい面」を、形から測る（純粋な計算）。
 *   留めてよい面 = 肌・刈った面（髪におおわれていない頭の紙）から PIN_ROOM 以上はなれた所。髪の外（背景）へは、ふつうの髪の上ではみ出すかざり（リボンの羽・花びら）だけが、その深さの HANG 倍まで出てよい
 *   はみ出さないかざり（ヘアピン）と、頭に沿う低い髪（外のふちにかどがある）では、背景からも PIN_ROOM 以上はなす
 * 入出力: gridOf(list) → 枠の座標の格子に塗った1枚（list = [図形, 枠への行列] の並び。ふちの線をふくむ）
 *   pinFace(hair, head, dome?) → PinFace … 髪・頭の紙・うしろ髪の頭の面から、肌と背景の印 / pinOf(grid) → Pin … かざりの紙と、そのまわり
 *   pinRoom(pin, face) → PinRoom … いまの場所での寸法 / pinFits(room, cap) → その場所でよいか
 *   pinShift(pin, face, cap) → いちばん近い留め場所までのずらし [dx, dy]（枠の座標。いまの場所でよければ [0, 0]）| undefined（どこにも無い）
 */
import { pathPoints, type Shape } from '../geom.ts';

/** かざりのまわりに残す髪（枠の座標） */
export const PIN_ROOM = 1;
/** 足りない分がこれまでなら、いつもの場所のまま動かさない（枠の座標。格子の目と同じ） */
export const PIN_SLACK = 0.2;
/** 髪の外へはみ出してよい深さ: ふつうの髪の上でのはみ出しの、この倍まで */
export const HANG = 1.5;
/** さがす広さ（枠の座標） */
const REACH = 18;

/** 格子: 枠の (X0, Y0) から、1目 CELL（x 14〜86・y -10〜44。かざりが行ける所だけ） */
const [X0, Y0, CELL, COLS, ROWS] = [14, -10, 0.2, 360, 270];
export type Grid = Uint8Array;
type Placed = readonly [readonly Shape[], readonly number[]];

/** 図形のふちの点の輪 */
const loopsOf = (s: Shape): [number, number][][] => {
  if (s.k === 'p') return pathPoints(s.d, CURVE);
  const [rx, ry, turn] = s.k === 'c' ? [s.r, s.r, 0] : [s.rx, s.ry, ((s.rot ?? 0) * Math.PI) / 180];
  return [Array.from({ length: 48 }, (_, i): [number, number] => {
    const [x, y] = [rx * Math.cos((i * Math.PI) / 24), ry * Math.sin((i * Math.PI) / 24)];
    return [s.x + x * Math.cos(turn) - y * Math.sin(turn), s.y + x * Math.sin(turn) + y * Math.cos(turn)];
  })];
};
/** 曲線を分ける数 */
const CURVE = 16;
const cx = (x: number) => (x - X0) / CELL - 0.5;
const cy = (y: number) => (y - Y0) / CELL - 0.5;
/** 輪の中を塗る（輪がまわる数が 0 でない所） */
function fillLoops(out: Grid, loops: readonly (readonly [number, number])[][]): void {
  const hits: (readonly [number, number])[][] = Array.from({ length: ROWS }, () => []);
  for (const loop of loops) loop.forEach(([ax, ay], i) => {
    const [bx, by] = loop[(i + 1) % loop.length];
    if (ay === by) return;
    const way = ay < by ? 1 : -1;
    const [from, to] = [Math.max(0, Math.ceil(Math.min(ay, by))), Math.min(ROWS - 1, Math.ceil(Math.max(ay, by)) - 1)];
    for (let j = from; j <= to; j++) hits[j].push([ax + ((bx - ax) * (j - ay)) / (by - ay), way]);
  });
  hits.forEach((row, j) => {
    row.sort((a, b) => a[0] - b[0]);
    let turns = 0;
    row.forEach(([x, way], i) => {
      turns += way;
      if (turns && i + 1 < row.length) out.fill(1, j * COLS + Math.max(0, Math.ceil(x)), j * COLS + Math.max(0, Math.min(COLS, Math.floor(row[i + 1][0]) + 1)));
    });
  });
}
/** ふちの線: 辺にそって、太さの半分の丸を置く */
function strokeLoops(out: Grid, loops: readonly (readonly [number, number])[][], open: boolean, r: number): void {
  for (const loop of loops) for (let i = open ? 1 : 0; i < loop.length; i++) {
    const [[ax, ay], [bx, by]] = [loop[(i + loop.length - 1) % loop.length], loop[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    for (let k = 0; k <= n; k++) {
      const [x, y] = [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n];
      for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(ROWS - 1, y + r); j++) {
        const half = Math.sqrt(Math.max(0, r * r - (j - y) ** 2));
        for (let c = Math.max(0, Math.ceil(x - half)); c <= Math.min(COLS - 1, x + half); c++) out[j * COLS + c] = 1;
      }
    }
  }
}
export function gridOf(list: readonly Placed[]): Grid {
  const all = new Uint8Array(COLS * ROWS);
  for (const [shapes, m] of list) for (const s of shapes) {
    const onGrid = (loops: [number, number][][]) => loops.map((l) => l.map(([x, y]): [number, number] => [cx(m[0] * x + m[4]), cy(m[3] * y + m[5])]));
    const loops = onGrid(loopsOf(s));
    // 切り抜く形のある紙は、その中だけ
    const out = s.within ? new Uint8Array(COLS * ROWS) : all;
    if (s.f) fillLoops(out, loops);
    if (s.s) strokeLoops(out, loops, !s.f, (((s.w ?? 1) / 2) * Math.sqrt(m[0] * m[3])) / CELL);
    if (!s.within) continue;
    const hole = new Uint8Array(COLS * ROWS);
    fillLoops(hole, onGrid(pathPoints(s.within, CURVE)));
    out.forEach((v, i) => v && hole[i] && (all[i] = 1));
  }
  return all;
}

/** 印のある目までの距離（枠の座標。limit より遠い所は、limit より大きい数）。横と縦に1回ずつなめる */
function reach(on: (i: number) => boolean, limit: number): Float32Array {
  const far = Math.ceil(limit / CELL) + 1;
  const rows = new Float32Array(COLS * ROWS);
  for (let j = 0; j < ROWS; j++) {
    let d = far;
    for (let i = j * COLS; i < (j + 1) * COLS; i++) rows[i] = d = on(i) ? 0 : Math.min(far, d + 1);
    for (let i = (j + 1) * COLS - 1; i >= j * COLS; i--) rows[i] = d = Math.min(rows[i], d + 1);
  }
  const out = new Float32Array(COLS * ROWS);
  for (let at = 0; at < out.length; at++) {
    let best = rows[at] ** 2;
    for (let k = 1; k * k < best && k < far; k++) {
      const [up, down] = [at - k * COLS, at + k * COLS];
      if (up >= 0) best = Math.min(best, rows[up] ** 2 + k * k);
      if (down < out.length) best = Math.min(best, rows[down] ** 2 + k * k);
    }
    out[at] = Math.sqrt(best) * CELL;
  }
  return out;
}

/** 留める相手: 髪（hair）と、髪でない所の2つの印（skin = 肌・刈った面 / open = 背景） */
export interface PinFace {
  skin: Grid;
  open: Grid;
}
export const pinFace = (hair: Grid, head: Grid, dome?: Grid): PinFace => {
  const out: PinFace = { skin: new Uint8Array(hair.length), open: new Uint8Array(hair.length) };
  for (let i = 0; i < hair.length; i++) if (!hair[i]) {
    if (head[i]) out.skin[i] = 1;
    else if (!dome || !dome[i]) out.open[i] = 1;
  }
  return out;
};

const near = new Map<number, [number, number][]>();
/** まん中から r（目の数）より近い目の並び。近い順 */
const discOf = (r: number): [number, number][] => {
  const kept = near.get(r);
  if (kept) return kept;
  const out: [number, number][] = [];
  const n = Math.ceil(r);
  for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (x * x + y * y < r * r) out.push([x, y]);
  // 同じ近さなら、上・右の順
  out.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2 || a[1] - b[1] || b[0] - a[0]);
  near.set(r, out);
  return out;
};
/** かざりの紙がある目と、そのまわり（1 より遠い所は見ない）の目 */
export interface Pin {
  cells: number[];
  /** そのうち、紙のふちの目 */
  rim: number[];
  /** [目, かざりの紙からの距離]（枠の座標。紙の上は 0） */
  around: [number, number][];
}
export const pinOf = (grid: Grid): Pin => {
  const cells: number[] = [];
  grid.forEach((v, i) => v && cells.push(i));
  const far = reach((i) => grid[i] === 1, PIN_ROOM);
  const around: [number, number][] = [];
  far.forEach((v, i) => v < PIN_ROOM && around.push([i, v]));
  return { cells, rim: cells.filter((i) => [1, -1, COLS, -COLS].some((d) => !grid[i + d])), around };
};
export interface PinRoom {
  /** 肌・刈った面までの間（PIN_ROOM まで） */
  skin: number;
  /** 背景までの間（PIN_ROOM まで。背景に出ていれば 0） */
  edge: number;
  /** 髪の外（背景）へ出た深さ */
  hang: number;
}
/** いまの場所での、かざりのまわりの寸法 */
export function pinRoom({ rim, around }: Pin, { skin, open }: PinFace): PinRoom {
  const out = { skin: PIN_ROOM, edge: PIN_ROOM, hang: 0 };
  for (const [i, v] of around) {
    if (skin[i]) out.skin = Math.min(out.skin, v);
    if (open[i]) out.edge = Math.min(out.edge, v);
  }
  // 外へ出た目のうち、紙のある所からいちばん遠い目（いちばん遠い所は、かざりのふちにある）
  for (const i of rim) if (open[i]) {
    const [x, y] = [i % COLS, Math.floor(i / COLS)];
    const hit = discOf(REACH / CELL).find(([dx, dy]) => x + dx >= 0 && x + dx < COLS && y + dy >= 0 && y + dy < ROWS && !open[(y + dy) * COLS + x + dx]);
    out.hang = Math.max(out.hang, hit ? Math.hypot(...hit) * CELL : REACH);
  }
  return out;
}
/** その場所でよいか（cap = はみ出してよい深さ。0 なら、はみ出さない） */
export const pinFits = ({ skin, edge, hang }: PinRoom, cap: number, room = PIN_ROOM): boolean => skin >= room && (cap ? hang <= cap : edge >= room);

/** いちばん近い留め場所までのずらし（枠の座標） */
export function pinShift(pin: Pin, face: PinFace, cap: number): [number, number] | undefined {
  if (pinFits(pinRoom(pin, face), cap, PIN_ROOM - PIN_SLACK)) return [0, 0];
  const { cells } = pin;
  const skin = reach((i) => face.skin[i] === 1, PIN_ROOM);
  // はみ出してよいかざりは、紙のある所からの深さ・はみ出さないかざりは、背景までの間
  const rest = cap ? reach((i) => !face.open[i], cap) : reach((i) => face.open[i] === 1, PIN_ROOM);
  const bad = (i: number, x: number, y: number) => {
    const [c, j] = [(cells[i] % COLS) + x, Math.floor(cells[i] / COLS) + y];
    if (c < 0 || c >= COLS || j < 0 || j >= ROWS) return true;
    const q = j * COLS + c;
    return skin[q] < PIN_ROOM || (cap ? rest[q] > cap : rest[q] < PIN_ROOM);
  };
  // 前の候補で落ちた目を先に見る（となりの候補も、たいてい同じ目で落ちる）
  let last = 0;
  for (const [x, y] of discOf(REACH / CELL)) {
    if (bad(last, x, y)) continue;
    const at = cells.findIndex((_, i) => bad(i, x, y));
    if (at < 0) return [x * CELL, y * CELL];
    last = at;
  }
  return undefined;
}
