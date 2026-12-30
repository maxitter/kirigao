/**
 * 役割: 髪の横の面のデータ（sideData.ts）を、番号から引く道具。うしろ髪の横の紙（hairBack/）と、前髪とのつなぎの紙（hairFlow/）が、同じ1つの値から線を作る
 * 入出力: panelOf(back) → 横の面（耳をかくさない髪型は undefined）/ endOf(front) → 前髪の横の終わり方 / backSide(back) → うしろ髪の面の性質
 *   outer(back) → 横の紙の外のふち「C…」（SHOULDER から下へ。RIM のすぐ後に続ける）/ outerUp(back) → 同じ線を下から上へ「L… C…」（RIM_UP がすぐ後に続く）
 *     横の面を書いていない髪型で呼ぶと例外（書き忘れたまま描かない）
 */
import { BACK_SIDES, FRONT_ENDS, type BackSide, type FrontEnd, type SidePanel } from './sideData.ts';

/** 外のふちのはじまり: 前髪の輪郭（hairFront.ts の TOP）と、横の髪のふちのはじまり（strands.ts の RIM）の終わりの点 */
export const SHOULDER = [79.2, 43] as const;

/** 番号の無い髪は、いちばん安全な側（面が無い・ふつうの毛束で終わる。かぶり物の下専用の前髪も、ここに来る） */
const NO_SIDE: BackSide = { crown: false, temple: false };
const PLAIN_END: FrontEnd = { end: 'lock' };
export const backSide = (back: number): BackSide => (BACK_SIDES as readonly BackSide[])[back] ?? NO_SIDE;
export const panelOf = (back: number): SidePanel | undefined => backSide(back).panel;
export const endOf = (front: number): FrontEnd => (FRONT_ENDS as readonly FrontEnd[])[front] ?? PLAIN_END;

const edgeOf = (back: number) => {
  const panel = panelOf(back);
  if (!panel) throw new Error(`うしろ髪 ${back} の横の面が、pattern/sideData.ts に無い`);
  return panel.edge;
};
export const outer = (back: number): string => `C${edgeOf(back).join(' ')}`;
export const outerUp = (back: number): string => {
  const [x1, y1, x2, y2, x, y] = edgeOf(back);
  return `L${x} ${y} C${x2} ${y2} ${x1} ${y1} ${SHOULDER.join(' ')}`;
};
