/**
 * 役割: 長いひげ（あごの先から、服のえりの高さに合わせた毛先まで。ただ1つのひげ）の形。
 * 入出力: longBeard(paper) → { out, outFlow, neck }（hem・dip = 服のえりの高さ。毛先がえりに近ければ、切りこみの底までのばす）
 */
import { HEAD_SX, headY, hy, NECK_X } from '../base.ts';
import { fill } from '../geom.ts';
import { fringe } from './beardEdge.ts';
import { locks, smooth, tuck, twin, type Beard, type Dot, type Lock } from './beardGeom.ts';
import type { Paper } from './beardPaper.ts';
import { BURN_TOP } from './beardTable.ts';
import { r2 } from './round.ts';

const LONG_ROUND = 2.5;
/**
 * 長いひげの下のはしが、えりの上のふち（hem）より LONG_NEAR 上 〜 えりの切りこみの底（dip）より LONG_OVER 下の間で終わるときは、切りこみの底に LONG_OVER だけ重なる所までのばす
 *   （ひげの先とえりの間に、首を小さく残さない。頭の座標）
 */
const LONG_NEAR = 3.6;
const LONG_OVER = 1;
/** えりの切りこみの底までのばした長いひげでは、首にかかる分をさらにこれだけ下げる（先がとがっているので、切りこみの底の左右に首が残る） */
const LONG_FILL = 3;
/** 長いひげの、あごの先から毛先までの長さ */
const LONG_DOWN = 12.5;
const LONG_COVER = 0.15;

export function longBeard(f: Paper): Pick<Beard, 'out' | 'outFlow' | 'neck'> {
  const { hem, dip, c, hair, deep, edge, hole, two, cheekLine, cheekLocks } = f;
  const [top, under] = [headY(hem), headY(dip)];
  const natural = c + LONG_DOWN;
  const near = natural > top - LONG_NEAR && natural < under + LONG_OVER + LONG_FILL;
  const b = r2(near ? Math.max(natural, under + LONG_OVER) : natural);
  // 外のふち: 輪郭があごの下へ回りこむ所から、同じ向きのまま輪郭をはなれて、まん中の毛先へ。首の横では首より広い（ひげの横に、首を細く残さない）
  const from = edge.turn(60);
  const [x0, y0] = edge.at(from);
  const neckHalf = (NECK_X - 50) / HEAD_SX + 1.2;
  const half = Math.max(neckHalf, Math.min(x0, 15));
  const yb = b - 4.6;
  const side = (s: number): [number, number] => {
    // 3次の曲線: 始点は輪郭のふちの向き・終わりは真下からまん中へ
    const [p1, p2, p3] = [[half + (x0 - half) * 0.4, y0 + (yb - y0) * 0.45], [half, yb + 1], [0, b]];
    const u = 1 - s;
    return [u ** 3 * x0 + 3 * u * u * s * p1[0] + 3 * u * s * s * p2[0] + s ** 3 * p3[0], u ** 3 * y0 + 3 * u * u * s * p1[1] + 3 * u * s * s * p2[1] + s ** 3 * p3[1]];
  };
  const at = (s: number, inset: number): [number, number] => {
    const [x, y] = side(s);
    return [x, y - inset];
  };
  // もみあげの上から毛先まで1枚の紙（あごの線で紙を分けない。毛束に継ぎ目が出ない）。顔の外のふちは、輪郭より LONG_COVER だけ外（肌をのぞかせない）
  const N = 8;
  const down = Array.from({ length: N }, (_, i): Dot => edge.at((from * i) / N, -LONG_COVER));
  const outline = [...cheekLine(0).slice(0, -1), [edge.at(0)[0] - 0.4, BURN_TOP, 1] as Dot, ...down.slice(1), [x0 + 0.1, y0] as Dot, side(0.14), side(0.28), ...fringe(at, 2, (s) => 1.5 * smooth((s - 0.3) / 0.4), 0.42)];
  // 首にかかる分: 首の紙と同じはばで、ひげの先の高さまで。上は顔の紙のうしろ・下は服のうしろに入る（ひげの横やえりの上に、首を細く残さない）
  const tip = r2(hy(b) + (near ? LONG_FILL : 0));
  const [nl, nr] = [100 - NECK_X, NECK_X];
  const [dark, pale] = cheekLocks();
  const e = (s: number, inset: number) => edge.at(s, inset);
  const back: Lock[] = [...dark, [[e(0.42, 1.2), [half * 0.86, (c + b) / 2 - 3], [half * 0.42, b - 0.8]], half * 0.42]];
  const front: Lock[] = [...pale, [[[half * 0.46, c - 5], [half * 0.44, (c + b) / 2], [half * 0.06, b]], half * 0.36]];
  const flow = two(locks(tuck(back, [...back, ...front])), locks(tuck(front, front)));
  return {
    out: [fill(twin(outline) + hole(), hair)],
    outFlow: flow,
    neck: [fill(`M${nl} 58 H${nr} V${r2(tip - LONG_ROUND)} Q${nr} ${tip} 50 ${tip} Q${nl} ${tip} ${nl} ${r2(tip - LONG_ROUND)} Z`, deep)],
  };
}
