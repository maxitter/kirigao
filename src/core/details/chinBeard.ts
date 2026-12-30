/**
 * 役割: あごのひげ（あごひげ・口ひげとあごひげのあご・あご先のひげ）の形。口の下で細く、あごの線でいちばん広い、すそ広がり。
 * 入出力: chinBeard(paper, 大きさ CHIN_FULL・CHIN_MID・CHIN_SMALL) → { jaw, out, flow, outFlow, neck }
 */
import { HEAD_SX, jawY } from '../base.ts';
import { fill } from '../geom.ts';
import { twin, type Beard, type Dot, type Lock } from './beardGeom.ts';
import type { Paper } from './beardPaper.ts';
import { BAND_HARD, BRIM_IN } from './beardTable.ts';

/** あごひげの下のはしがいちばん狭いときの、横の半分 */
const CHIN_MIN = 3;
/** あごのひげの大きさ: w=輪郭のふちでの横の半分 / h=高さ / over=あごの先より下へ出る長さ / n=片側の毛先の数 */
export const CHIN_FULL = { w: 7.8, h: 6.8, over: 3.7, n: 1 };
export const CHIN_MID = { w: 5.8, h: 5.6, over: 3.2, n: 1 };
export const CHIN_SMALL = { w: 3.6, h: 5.2, over: 4.6, n: 1 };
/** あごひげの首にかかる分のはば（あごひげのはばに対する割合）。毛先の外へ四角くはみ出さないはば */
const CHIN_NAPE = 0.5;

type ChinSize = typeof CHIN_FULL;

  // ---- あごのひげ（あごひげ・口ひげとあごひげ・あご先のひげ）: 口の下で細く、あごの線でいちばん広い、すそ広がりの形。あごの先を包んで、下へ毛先を出す
export function chinBeard(f: Paper, { w: w0, h, over, n }: ChinSize): Pick<Beard, 'jaw' | 'out' | 'flow' | 'outFlow' | 'neck'> {
  const { shape, c, low, edge, hair, sheets, flows, nape, tuft } = f;
  // とがったあごでは、あごの横のふちが高い所にある。そこまで包む（あごの先だけに箱を付けたように見えない）
  const t0 = Math.min(Math.max(Math.min(c - h, jawY(shape, w0) - h * 0.55), low), c - BAND_HARD);
  // 場所が低い顔（口が下がった顔）では、はばもせまくする（平たく横へ広がらない）
  let w = Math.min(w0, Math.max(CHIN_MIN, 2 + c - t0));
  while (w > CHIN_MIN && jawY(shape, w) < t0 + Math.min(1.6, (c - t0) * 0.5)) w -= 0.2;
  const from = edge.sOf(w);
  const jw = edge.at(from)[1];
  // 上のふち: まん中は丸く、横のはしで真下を向く（あごの線から下のふち tuft へそのまま続く）
  const inner = [0, 14, 28, 42, 56, 70, 80].map((deg): Dot => {
    const a = (deg * Math.PI) / 180;
    return [w * Math.sin(a) ** 1.2, jw - (jw - t0) * Math.cos(a)];
  });
  /** あごの下へ出る紙の上のふち: あごの線の BRIM_IN 上から（横のはしは、上のふちの線のまま） */
  const brimTop = inner.map(([x, y]): Dot => [x, Math.max(y, jawY(shape, x) - BRIM_IN)]);
  const b = c + over;
  // 毛束は、左右から1枚ずつ重ねるだけ（小さい紙に何本も並べない。まん中に1枚だけ置くと、ひし形の飾りに見える）
  const pale: Lock[] = [[[[w * 0.5, t0 + 0.2], [w * 0.68, (t0 + b) / 2], [w * 0.2, b - 0.3]], w * 0.5]];
  // 毛先が高いえりに届く顔では、毛先の谷の間に首が小さくのぞく。毛先のはばの内側だけ、首をひげの色でうめる（はばは毛先のいちばん外の谷より内）
  return { jaw: sheets([...inner, [w, jw, 1]], from), out: [fill(twin([...brimTop, [w, jw], ...tuft(w, jw, b, n)]), hair)], ...flows([], pale), neck: nape(over, w * HEAD_SX * CHIN_NAPE) };
}
