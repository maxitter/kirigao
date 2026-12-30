/**
 * 役割: ライン・フルひげの形（輪郭のふちに沿う帯と、もみあげ〜ほお〜口のまわりのひげ）。
 * 入出力: lineBeard(paper) / fullBeard(paper) → { jaw, out, flow, outFlow, neck }
 */
import { NECK_X } from '../base.ts';
import { smooth, type Beard, type Dot, type Lock } from './beardGeom.ts';
import type { Paper } from './beardPaper.ts';
import { BAND_HARD, MOUTH_CLEAR } from './beardTable.ts';

/** ライン */
export function lineBeard(f: Paper): Pick<Beard, 'jaw' | 'out' | 'flow' | 'outFlow' | 'neck'> {
  const { edge, reach, m, mouthS, sheets, brim, flows, nape } = f;
  // ライン: 輪郭のふちに沿う帯。もみあげでとがり、ほおは細く、あごの先でいちばん太い。口の近くでは、口のふち＋あきまで細くする
  const thick = (s: number) => {
    const [x, y] = edge.at(s);
    let room = Infinity;
    for (const [px, py, pad] of reach.pts) room = Math.min(room, Math.hypot(Math.abs(px) * mouthS - x, m + py * mouthS - y) - pad * mouthS);
    return Math.max(BAND_HARD, Math.min(0.15 + 2 * smooth(s / 0.2) + 1.9 * smooth((s - 0.55) / 0.4), room - MOUTH_CLEAR));
  };
  const N = 16;
  const inner = Array.from({ length: N + 1 }, (_, i): Dot => {
    const [x, y] = edge.at(1 - i / N, thick(1 - i / N));
    return i === N ? [x, y, 1] : [x, y];
  });
  const from = edge.turn(52);
  const e = (s: number, k: number) => edge.at(s, k * thick(s));
  const dark: Lock[] = [[[e(0.46, 0.8), e(0.7, 0.62), e(0.94, -0.2)], 1.9]];
  const pale: Lock[] = [[[e(0.04, 0.4), e(0.3, 0.4), e(0.6, 0.3)], 1.4]];
  return { jaw: sheets(inner, from), out: [brim(from, 1.5, 2)], ...flows(dark, pale), neck: nape(1.5, NECK_X - 50) };
}

/** フルひげ */
export function fullBeard(f: Paper): Pick<Beard, 'jaw' | 'out' | 'flow' | 'outFlow' | 'neck'> {
  const { edge, hole, cheekLine, cheekLocks, sheets, lipRim, brim, flows, nape } = f;
  const [dark, pale] = cheekLocks();
  const from = edge.turn(58);
  return { jaw: sheets(cheekLine(0), from, hole(), lipRim()), out: [brim(from, 2, 2)], ...flows(dark, pale), neck: nape(2, NECK_X - 50) };
}
