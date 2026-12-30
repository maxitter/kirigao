/**
 * 役割: 似顔絵の「いちばん上」の高さを測る（純粋な関数）。大きく写すときに、髪や帽子の上を画面の外へ出さないために使う。
 * 入出力:
 *   faceTop(face) → その顔で実際に描かれる紙のいちばん上の y（枠の座標。小さいほど上）
 *     曲線は頂点を式で求める（点に分けて測ると実際より下に・制御点の箱で測ると実際より上に見積もる）。線は太さの半分を足す。影は数えない（下と右にしか出ない）
 *     切り抜きのある層: 帽子より下だけ描く髪は、hatY より上にしない。頭・肩・髪の土台の中に収まる層（clip が face / torso・mask つき）は数えない
 *     読めない transform の層は、写す範囲の上のはし（STAGE.y）まであるとみなす（切れるより、引いて見せる）
 *     同じ層・同じ絵は1回だけ測る（パーツを1つ替えたとき、測り直すのはその層だけ）
 *   BARE_TOP … 髪も帽子も無い顔のいちばん上（頭のてっぺん。10種の輪郭でいちばん上の値）
 */
import { headPath, HEAD_T, SHAPE_NAMES } from './base.ts';
import { matOf } from './bounds.ts';
import type { Face } from './code.ts';
import { faceArt, type FaceArt, type Group } from './draw.ts';
import { arcFrame, arcPoints, fill, type Shape } from './geom.ts';
import { STAGE } from './spec.ts';

/** 円弧1本を分ける数の半分（円弧だけ点で測る。足りない分は、下の式で上へ見積もる） */
const ARC_STEPS = 32;

/**
 * パスのいちばん上（ax・x + ay・y がいちばん小さい所の値）。曲線は、頂点（傾きが 0 になる所）を式で求める。点に分けて測ると、頂点が点の間に落ちて、実際より下に見積もる
 *   円弧だけは点に分けて測り、点の間でふくらむ分（半径 ×（1 − cos(1目盛りの半分)））を引く（実際より下にはならない）
 */
export function pathTop(d: string, ax: number, ay: number): number {
  const tok = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  let [i, x, y, sx, sy, cmd, top] = [0, 0, 0, 0, 0, '', Infinity];
  const num = () => Number(tok[i++]);
  const at = (px: number, py: number) => ax * px + ay * py;
  const see = (v: number) => {
    if (v < top) top = v;
  };
  while (i < tok.length) {
    if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M') {
      [x, y] = [num(), num()];
      [sx, sy] = [x, y];
      see(at(x, y));
      cmd = 'L';
    } else if (cmd === 'L') {
      [x, y] = [num(), num()];
      see(at(x, y));
    } else if (cmd === 'l') {
      x += num();
      y += num();
      see(at(x, y));
    } else if (cmd === 'H') {
      x = num();
      see(at(x, y));
    } else if (cmd === 'V') {
      y = num();
      see(at(x, y));
    } else if (cmd === 'A') {
      const v = [num(), num(), num(), num(), num(), num(), num()];
      // 点の間のふくらみは、実際に描かれる半径（届かない半径は広げたあと）で見積もる
      const frame = arcFrame(x, y, v);
      const bulge = frame ? Math.max(frame.rx, frame.ry) * (1 - Math.cos(Math.PI / (ARC_STEPS * 2))) * Math.hypot(ax, ay) : 0;
      for (const [px, py] of arcPoints(x, y, v, ARC_STEPS * 2, frame)) see(at(px, py) - bulge);
      [x, y] = [v[5], v[6]];
      see(at(x, y));
    } else if (cmd === 'C') {
      const [x1, y1, x2, y2, x3, y3] = [num(), num(), num(), num(), num(), num()];
      const [c0, c1, c2, c3] = [at(x, y), at(x1, y1), at(x2, y2), at(x3, y3)];
      // 傾き 0 の所: (−c0 + 3c1 − 3c2 + c3) t² + 2 (c0 − 2c1 + c2) t + (c1 − c0) = 0
      const [qa, qb, qc] = [-c0 + 3 * c1 - 3 * c2 + c3, 2 * (c0 - 2 * c1 + c2), c1 - c0];
      const roots = Math.abs(qa) < 1e-12 ? (Math.abs(qb) < 1e-12 ? [] : [-qc / qb]) : qb * qb - 4 * qa * qc < 0 ? [] : [(-qb + Math.sqrt(qb * qb - 4 * qa * qc)) / (2 * qa), (-qb - Math.sqrt(qb * qb - 4 * qa * qc)) / (2 * qa)];
      for (const t of roots) {
        if (t <= 0 || t >= 1) continue;
        const u = 1 - t;
        see(u * u * u * c0 + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * c3);
      }
      [x, y] = [x3, y3];
      see(c3);
    } else if (cmd === 'Q') {
      const [x1, y1, x2, y2] = [num(), num(), num(), num()];
      const [c0, c1, c2] = [at(x, y), at(x1, y1), at(x2, y2)];
      const den = c0 - 2 * c1 + c2;
      const t = Math.abs(den) < 1e-12 ? -1 : (c0 - c1) / den;
      if (t > 0 && t < 1) see((1 - t) * (1 - t) * c0 + 2 * (1 - t) * t * c1 + t * t * c2);
      [x, y] = [x2, y2];
      see(c2);
    } else if (cmd === 'Z' || cmd === 'z') {
      [x, y] = [sx, sy];
    } else {
      throw new Error(`pathTop: 知らない命令 ${cmd}`);
    }
  }
  return top;
}

/** 図形の列のいちばん上（t を掛けた座標）。図形が無ければ Infinity */
function shapesTop(shapes: readonly Shape[], t: string | undefined): number {
  const m = matOf(t);
  if (!m) return STAGE.y;
  let top = Infinity;
  for (const s of shapes) {
    // 線は、変換の前の太さで描かれる（ペンの丸が、変換でだ円になる）
    const pen = s.s ? ((s.w ?? 1) / 2) * Math.hypot(m[1], m[3]) : 0;
    let y = Infinity;
    if (s.k === 'p') {
      y = pathTop(s.d, m[1], m[3]) + m[5];
    } else {
      const [rx, ry, rot] = s.k === 'c' ? [s.r, s.r, 0] : [s.rx, s.ry, ((s.rot ?? 0) * Math.PI) / 180];
      const [cos, sin] = [Math.cos(rot), Math.sin(rot)];
      y = m[1] * s.x + m[3] * s.y + m[5] - Math.hypot(rx * (m[1] * cos + m[3] * sin), ry * (m[3] * cos - m[1] * sin));
    }
    top = Math.min(top, y - pen);
  }
  return top;
}

const groupTops = new WeakMap<Group, number>();
/** 層1つのいちばん上（hatY の切り抜きはまだ見ない。同じ層でも、帽子によって切る高さがちがう） */
function groupTop(g: Group): number {
  let top = groupTops.get(g);
  if (top === undefined) groupTops.set(g, (top = shapesTop(g.shapes, g.t)));
  return top;
}

const artTops = new WeakMap<FaceArt, number>();
function artTop(art: FaceArt): number {
  const m = matOf(art.headT);
  const cut = art.hatY === null || !m ? -Infinity : m[3] * art.hatY + m[5];
  let top = Infinity;
  for (const g of art.groups) {
    if (g.mask || g.clip === 'face' || g.clip === 'torso') continue;
    top = Math.min(top, g.clip === 'hair' ? Math.max(cut, groupTop(g)) : groupTop(g));
  }
  return top;
}

export function faceTop(face: Face): number {
  const art = faceArt(face);
  let top = artTops.get(art);
  if (top === undefined) artTops.set(art, (top = artTop(art)));
  return top;
}

export const BARE_TOP = Math.min(...SHAPE_NAMES.map((_, shape) => shapesTop([fill(headPath(shape), '#000')], HEAD_T)));
