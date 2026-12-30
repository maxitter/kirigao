/**
 * 役割: 写す範囲（viewBox）に入らない図形を見分けて、描く物から外す（純粋な関数）。
 *   タイルや小さい写真は顔の一部だけを写す。写らない図形（とその影）は、置いても画素を1つも変えないので、置かない。
 * 入出力:
 *   seenArt(art, view, size) → SeenArt { groups: 写る層だけ（中の図形も写る物だけ）, face・torso・hair: その切り抜きを使う層が残っているか }
 *     同じ art・view・size には同じ物を返す。何も外さない層は、art の Group をそのまま返す（描く側は「同じ物か」で描き直しを省ける）
 *   外すのは「確かに写らない」と言える図形だけ:
 *     - 図形の外枠は、パスなら全部の点（曲線の制御点を含む）を囲む箱。実際の形より必ず大きい
 *     - 線の太さ・影のずれと太り・ふちのにじみ（表示の2点ぶん）を足して、さらに広げる
 *     - 分からない物（M L C Q H V Z 以外の命令のパス・translate/scale/rotate 以外を含む transform・引数が「空白かカンマで区切った正しい数」でない transform・数4つの正方形でない view）は外さない
 */
import type { FaceArt, Group } from './draw.ts';
import type { Shape } from './geom.ts';
import { FINE_FROM, liftOf, shadowLayers } from './paper.ts';

type Box = readonly [number, number, number, number];
/** x' = a·x + c·y + e / y' = b·x + d·y + f */
type Mat = readonly [number, number, number, number, number, number];

const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
/**
 * 変換の書き方のうち、どの描画の部品でも同じに読める物だけ。
 * 空白は半角の空白・タブ・改行だけ。数は符号・整数・小数だけ（指数つきは、読み方が描画の部品によってちがうので、読まない）。
 * 数と数の間は、空白かカンマ1つ。変換と変換の間は、空白とカンマがいくつでも。これに合わない書き方は、分からない物（＝外さない）。
 */
const T_WSP = '[ \\t\\r\\n]';
// 数は、- の符号・整数・小数点の前後に数字のある小数だけ（+ つき・小数点で終わる数・小数点で始まる数は、描画の部品によって読み方がちがう）
const T_NUM = '-?\\d+(?:\\.\\d+)?';
const T_ARGS = `${T_NUM}(?:(?:${T_WSP}+(?:,${T_WSP}*)?|,${T_WSP}*)${T_NUM})*`;
const T_STEP = `(translate|scale|rotate)${T_WSP}*\\(${T_WSP}*(${T_ARGS})${T_WSP}*\\)`;
const T_WHOLE = new RegExp(`^${T_WSP}*${T_STEP}(?:[ \\t\\r\\n,]*${T_STEP})*${T_WSP}*$`);
const T_EACH = new RegExp(T_STEP, 'g');
const T_SPLIT = /[ \t\r\n,]+/;
/** 変換の数の大きさの限り（絵の枠は 100。これより大きい数は、ふつうの顔からは出ない） */
const T_MAX = 10000;
/** 写す範囲（viewBox）も、どの描画の部品でも同じに読める書き方だけを読む: 半角の空白かカンマ1つで区切った、符号・整数・小数の4つの数。全角の空白・16進・指数つきなどは、分からない物（＝外さない） */
const V_SEP = `(?:${T_WSP}+(?:,${T_WSP}*)?|,${T_WSP}*)`;
const VIEW = new RegExp(`^${T_WSP}*(${T_NUM})${V_SEP}(${T_NUM})${V_SEP}(${T_NUM})${V_SEP}(${T_NUM})${T_WSP}*$`);
const IDENTITY: Mat = [1, 0, 0, 1, 0, 0];
const KEEP = 4000;

function remember<K, V>(map: Map<K, V>, key: K, value: V): V {
  if (map.size >= KEEP) map.clear();
  map.set(key, value);
  return value;
}

// ---- パスの外枠（全部の点を囲む箱） ----
const pathBoxes = new Map<string, Box | null>();
function pathBox(d: string): Box | null {
  const kept = pathBoxes.get(d);
  if (kept !== undefined) return kept;
  return remember(pathBoxes, d, measure(d));
}
function measure(d: string): Box | null {
  if (!/^[MLCQHVZ\d\s.,eE+-]*$/.test(d)) return null;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const parts = /([MLCQHVZ])([^MLCQHVZ]*)/g;
  for (let m = parts.exec(d); m; m = parts.exec(d)) {
    const nums = m[2].match(NUM);
    if (!nums) continue;
    for (let i = 0; i < nums.length; i++) {
      const v = Number(nums[i]);
      if (!Number.isFinite(v)) return null;
      // M L C Q は x y の並び。H は x だけ、V は y だけ
      const isX = m[1] === 'H' ? true : m[1] === 'V' ? false : i % 2 === 0;
      if (isX) {
        if (v < x0) x0 = v;
        if (v > x1) x1 = v;
      } else {
        if (v < y0) y0 = v;
        if (v > y1) y1 = v;
      }
    }
  }
  return x0 <= x1 && y0 <= y1 ? [x0, y0, x1, y1] : null;
}

// ---- transform（translate・scale・rotate の並び）→ 行列 ----
const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const mats = new Map<string, Mat | null>();
/** 変換の文字列を行列に読む。上の決まりに合わない書き方は null */
export function matOf(t: string | undefined): Mat | null {
  if (!t) return IDENTITY;
  const kept = mats.get(t);
  if (kept !== undefined) return kept;
  return remember(mats, t, parseT(t));
}
function parseT(t: string): Mat | null {
  let m = IDENTITY;
  if (!T_WHOLE.test(t)) return null;
  for (const s of t.matchAll(T_EACH)) {
    const v = s[2].split(T_SPLIT).map(Number);
    // とても大きい数（範囲の外の番号から来る回転の角度など）は、描画の部品と計算の誤差がちがうので、読まない（＝外さない）
    if (v.length === 0 || v.some((n) => !Number.isFinite(n) || Math.abs(n) > T_MAX)) return null;
    if (s[1] === 'translate') {
      if (v.length > 2) return null;
      m = mul(m, [1, 0, 0, 1, v[0], v[1] ?? 0]);
    } else if (s[1] === 'scale') {
      if (v.length > 2) return null;
      m = mul(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    } else {
      if (v.length !== 1 && v.length !== 3) return null;
      const rad = (v[0] * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const [cx, cy] = v.length === 3 ? [v[1], v[2]] : [0, 0];
      m = mul(m, [cos, sin, -sin, cos, cx - cos * cx + sin * cy, cy - sin * cx - cos * cy]);
    }
  }
  return m;
}

/** 図形の外枠（その図形の座標）。分からなければ null */
function localBox(s: Shape): Box | null {
  if (s.k === 'p') return pathBox(s.d);
  if (s.k === 'c') return [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r];
  // 楕円は回して描くことがあるので、長い方の半径の円で囲む
  const r = Math.max(s.rx, s.ry);
  return [s.x - r, s.y - r, s.x + r, s.y + r];
}

/** その図形（と影）が、写す範囲 view（余白 margin つき）に少しでもかかるか。分からなければ true */
function seen(s: Shape, t: string | undefined, groupLift: number, fine: boolean, view: Box, margin: number): boolean {
  const box = localBox(s);
  const m = matOf(t);
  if (!box || !m) return true;
  // 線の太さと、影の太り・ずれ（影は、図形より太く、右下へずれる）
  const stroke = s.s ? (s.w ?? 1) : 0;
  const layers = shadowLayers(Math.max(liftOf(s, groupLift), groupLift), fine);
  let grow = 0;
  let slide = 0;
  for (const l of layers) {
    grow = Math.max(grow, l.grow);
    slide = Math.max(slide, Math.abs(l.dx), Math.abs(l.dy));
  }
  const pad = (stroke + grow) / 2;
  const [bx0, by0, bx1, by1] = [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad];
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]] as const) {
    const px = m[0] * x + m[2] * y + m[4];
    const py = m[1] * x + m[3] * y + m[5];
    if (px < x0) x0 = px;
    if (px > x1) x1 = px;
    if (py < y0) y0 = py;
    if (py > y1) y1 = py;
  }
  const out = slide + margin;
  return x1 + out >= view[0] && x0 - out <= view[2] && y1 + out >= view[1] && y0 - out <= view[3];
}

export interface SeenArt {
  groups: Group[];
  face: boolean;
  torso: boolean;
  hair: boolean;
}

/** 1つの絵・1つの層について覚えておく「写す範囲と大きさ」の組の上限（超えたら捨てて作り直す。結果は同じ） */
const VIEWS_MAX = 64;
const seenGroups = new WeakMap<Group, Map<string, Group | null>>();
function seenGroup(g: Group, key: string, fine: boolean, view: Box, margin: number): Group | null {
  let byView = seenGroups.get(g);
  if (!byView) {
    byView = new Map();
    seenGroups.set(g, byView);
  }
  const kept = byView.get(key);
  if (kept !== undefined) return kept;
  if (byView.size >= VIEWS_MAX) byView.clear();
  const shapes = g.shapes.filter((s) => seen(s, g.t, g.lift ?? 0, fine, view, margin));
  const next = shapes.length === 0 ? null : shapes.length === g.shapes.length ? g : { ...g, shapes };
  byView.set(key, next);
  return next;
}

const seenArts = new WeakMap<FaceArt, Map<string, SeenArt>>();
export function seenArt(art: FaceArt, view: string, size: number): SeenArt {
  const key = `${view}|${size}`;
  let byView = seenArts.get(art);
  if (!byView) {
    byView = new Map();
    seenArts.set(art, byView);
  }
  const kept = byView.get(key);
  if (kept) return kept;
  if (byView.size >= VIEWS_MAX) byView.clear();
  // view が、決まった書き方（VIEW）の4つの数でなければ、外さない
  const nums = (VIEW.exec(view) ?? []).slice(1).map(Number);
  const [vx, vy, vw, vh] = nums;
  // 正方形でない view は、余った所に範囲の外が写るので、外さない
  const square = nums.length === 4 && nums.every(Number.isFinite) && vw > 0 && vw === vh && Number.isFinite(size) && size > 0;
  let groups = art.groups;
  if (square) {
    const fine = size >= FINE_FROM;
    const box: Box = [vx, vy, vx + vw, vy + vh];
    // ふちのにじみ: 表示の2点ぶん（1点は、どの端末でも1画素以上）
    const margin = (2 * vw) / size + 0.5;
    groups = [];
    for (const g of art.groups) {
      const next = seenGroup(g, key, fine, box, margin);
      if (next) groups.push(next);
    }
    if (groups.length === art.groups.length && groups.every((g, i) => g === art.groups[i])) groups = art.groups;
  }
  const made: SeenArt = {
    groups,
    face: groups.some((g) => g.clip === 'face'),
    torso: groups.some((g) => g.clip === 'torso'),
    hair: groups.some((g) => g.clip === 'hair'),
  };
  byView.set(key, made);
  return made;
}
