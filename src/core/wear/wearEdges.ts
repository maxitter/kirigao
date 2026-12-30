/**
 * 役割: 服の前の中心の、上のふちの高さ（長いひげが、えりの高さに合わせて長さを決めるのに使う）。
 * 入出力: wearEdges(kind, shape) → [hem, dip]（枠の座標）
 */
import { shoulders } from '../base.ts';
import { fill, pathPoints, type Shape } from '../geom.ts';
import { wear } from './make.ts';

/** 前の中心とみなすはば（x = 50 ± CENTER。左右のえりが、中心のすぐ横で合わさる服がある） */
const CENTER = 1;
/** 前の中心（x = 50 ± CENTER）で、図形のいちばん上のふちの高さ。中心を通らない図形は Infinity */
function topAtCenter(s: Shape, CENTER: number): number {
  const pad = s.s ? (s.w ?? 1) / 2 : 0;
  if (s.k !== 'p') {
    const [rx, ry] = s.k === 'c' ? [s.r, s.r] : [s.rx, s.ry];
    return Math.abs(s.x - 50) <= rx + pad + CENTER ? s.y - ry - pad : Infinity;
  }
  let top = Infinity;
  for (const loop of pathPoints(s.d, 8)) {
    // 塗りの無い線は、終わりと始まりをつながない
    const last = s.f ? loop.length : loop.length - 1;
    for (let k = 0; k < last; k++) {
      const [ax, ay] = loop[k];
      const [bx, by] = loop[(k + 1) % loop.length];
      // 辺のうち、中心のはばに入る所の、いちばん上
      const [lo, hi] = [Math.max(50 - CENTER, Math.min(ax, bx)), Math.min(50 + CENTER, Math.max(ax, bx))];
      if (lo > hi) continue;
      const at = (x: number) => (ax === bx ? Math.min(ay, by) : ay + ((by - ay) * (x - ax)) / (bx - ax));
      top = Math.min(top, at(lo) - pad, at(hi) - pad);
    }
  }
  return top;
}
/** 服の種類と輪郭ごとの hem・dip の控え（色は形に関係ない） */
const hems = new Map<string, readonly [number, number]>();

/**
 * 服の前の中心の、上のふちの高さ（枠の座標）: [hem, dip]。使うのは長いひげだけなので、長いひげの顔でだけ呼ぶ（draw.ts）。
 *   hem = 前の中心のあたり（x = 50 ± 1）で、服のいちばん上のふちの高さ。ここより上は、首が見える
 *   dip = 前の中心ちょうど（x = 50）で、服のいちばん上のふちの高さ。えりの切りこみの底。hem 以上
 */
export function wearEdges(kind: number, shape: number): readonly [number, number] {
  const key = `${kind}|${shape}`;
  let edges = hems.get(key);
  if (!edges) {
    const made = wear(kind, '#000000', shape);
    // 柄（on）は肩の紙の形で切るので、肩の紙より上には出ない（数えない）
    const all = [fill(shoulders(made.neckline, made.drop), made.body), ...made.under, ...made.front];
    hems.set(key, (edges = [Math.min(...all.map((s) => topAtCenter(s, CENTER))), Math.min(...all.map((s) => topAtCenter(s, 0)))]));
  }
  return edges;
}
