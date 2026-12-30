/**
 * 役割: 紙の重なりの「上のふちの線」「下のふちの線」を、形（パス）から測る（純粋な計算）。
 * 入出力: edgeLine(shapes, xs, side) → x の並びと同じ数の高さ（図形と同じ座標。ふちの線の太さをふくむ）
 *     side: 'low' = いちばん下のふち / 'top' = いちばん上のふち。その x に紙が無ければ、low は -Infinity・top は Infinity
 *   turnsOf(line, least) → 線が上下に折り返す回数（least より小さいゆれは数えない）。つながった面の前髪は 1 まで、毛先に分かれた前髪は多い
 */
import { pathPoints, type Shape } from '../geom.ts';

/** 曲線を分ける数（折れ線と曲線の差が、枠の座標で 0.01 より小さい） */
const CURVE = 24;

/** 円・だ円のふちの点 */
const ring = (s: Exclude<Shape, { k: 'p' }>): [number, number][] => {
  const [rx, ry, turn] = s.k === 'c' ? [s.r, s.r, 0] : [s.rx, s.ry, ((s.rot ?? 0) * Math.PI) / 180];
  return Array.from({ length: CURVE * 2 }, (_, i) => {
    const [x, y] = [rx * Math.cos((i * Math.PI) / CURVE), ry * Math.sin((i * Math.PI) / CURVE)];
    return [s.x + x * Math.cos(turn) - y * Math.sin(turn), s.y + x * Math.sin(turn) + y * Math.cos(turn)];
  });
};

export function edgeLine(shapes: readonly Shape[], xs: readonly number[], side: 'low' | 'top'): number[] {
  const way = side === 'low' ? 1 : -1;
  const far = xs.map(() => -Infinity);
  for (const s of shapes) {
    const pad = s.s ? (s.w ?? 1) / 2 : 0;
    // 塗らない線（開いた線）は、終わりからはじめへ戻る辺を見ない
    const open = s.k === 'p' && !s.f;
    for (const loop of s.k === 'p' ? pathPoints(s.d, CURVE) : [ring(s)]) {
      for (let i = open ? 1 : 0; i < loop.length; i++) {
        const [[ax, ay], [bx, by]] = [loop[(i + loop.length - 1) % loop.length], loop[i]];
        if (ax === bx) continue;
        for (let j = 0; j < xs.length; j++) {
          if ((ax - xs[j]) * (bx - xs[j]) > 0) continue;
          far[j] = Math.max(far[j], way * (ay + ((xs[j] - ax) * (by - ay)) / (bx - ax)) + pad);
        }
      }
    }
  }
  return far.map((v) => way * v);
}

export function turnsOf(line: readonly number[], least: number): number {
  let [turns, way, far] = [0, 0, line[0]];
  for (const v of line) {
    if (way === 0) {
      if (Math.abs(v - far) > least) [way, far] = [Math.sign(v - far), v];
    } else if ((v - far) * way > 0) far = v;
    else if (Math.abs(v - far) > least) [turns, way, far] = [turns + 1, -way, v];
  }
  return turns;
}
