/**
 * 役割: つなぎの紙（横をおろしたうしろ髪と、前髪の横の先を1枚に見せる紙）。うしろ髪の横の面と、前髪の横の終わり方の札（pattern/sideData.ts）だけから作る。髪型の番号は見ない
 * 入出力: join(end, panel, drop?, shape?) → つなぎの紙（足す紙があれば、その前に1枚）/ plankFloor(back, shape) → 水平に切る横の髪の、切り口の高さ（髪の座標。輪郭ごとに覚えて使い回す。切らない髪型は undefined）
 *   drop = 下げる分（髪の座標）。帽子におさめるために前髪を上げた組でも、つなぎはうしろ髪の横の面に合わせたままにする
 */
import { flip, pathPoints } from '../geom.ts';
import { panelOf, SHOULDER } from '../pattern/side.ts';
import type { End, Plank, SidePanel } from '../pattern/sideData.ts';
import { COVER_W, hugCover, plankCover } from './cover.ts';
import { faceX, hug, HUG_MIN, onFace } from './faceEdge.ts';
import { r2, upTo, type Sheet } from './sheet.ts';

/**
 * つなぎ（横をおろしたうしろ髪と重ねるとき。影なし・髪の色）: 前髪の横の先と、うしろ髪の横の面を1枚に見せて、ほおの上へまっすぐ下ろす。
 *   外のふち = うしろ髪の横の面の外のふちと同じ線（panel.edge。ずれると、前髪の影が濃い短いすじでのぞく）を、along まで。
 *   下のはし = panel.close（無ければ、外のふちへ細くなって消える）。内のふちの合流点 (71.9, 56) へ続く。
 *   内のふち = こめかみからまっすぐ下りて、どの輪郭でも顔のふちと浅い角で交わる（目の高さで外へ開くと、顔のふちと「く」の字にぶつかって、顔が六角形に見える）。上のはしの形は、前髪の横の終わり方（INNERS）で決まる
 */
interface Inner {
  /** 顔のふちへ寄せる線（hug）の上のはし / そこから上（こめかみまで）の残り */
  at: readonly [number, number];
  tail: string;
  /** 顔のふちへ寄せない時の、内のふち: 合流点 (71.9, 56) → こめかみ */
  up: string;
  /** こめかみ → 上のはし */
  top: string;
  /** 上のはしへ来る線の傾き（下へ 1 で外へいくつ）。あれば、寄せる線はこの向きのまま始める */
  lean?: number;
  /** 水平に切る板の内のふちを、合流点でつながずに、切り口からこめかみまで1本のゆるい曲線にする（2本をつなぐと、斜めの線 → たての線の小さな折れが残る） */
  whole?: string;
}
const TOP = 'C73 42 76 38 79.2 36';
const INNERS: Readonly<Record<Exclude<End, 'curl'>, Inner>> = {
  lock: { at: [71.55, 46.6], tail: '', up: 'C71.9 53 71.9 50 71.55 46.6', top: TOP },
  // 生えぎわの線から1本で続ける
  comb: { at: [70.8, 44], tail: '', up: 'C71.7 53.4 71.1 49 70.8 44', top: 'C73 41 76 36.4 78.6 30.8', whole: 'C71.95 60 71.65 51 70.8 44' },
  // 下のふちの弧から続ける。at は、弧（up）を下から3割の所で切った点: 弧がたてのふちに変わる所までは、弧の丸みのまま（tail = 切った残り）
  arc: { at: [71.49, 53.21], tail: 'C70.94 51.01 69.73 48.89 67 47.7 L72 44', up: 'C71.7 53 70.9 49.4 67 47.7 L72 44', top: TOP, lean: 0.25 },
};

const floors = new Map<Plank, number[]>();
/**
 * 水平の切り口の高さ。ほおが切り口より下で広い輪郭（しもぶくれ・しかく）は、切り口のすぐ下で顔のふちが板の内のふちより外にあり、
 * 板の下から肌が横へとがって出る（四角い顔の下に幅の広い別のあごを付けたように見える。姫カットの切り口での顔のふちはしもぶくれ 73.9・しかく 72.3・ほかは 70.6 まで）。
 * 顔のふちが板の内のふちまで入る高さへ、切り口を下げる（水平の切り口のまま。ほかの輪郭はいつもの高さ）
 */
const floorOf = (plank: Plank, shape: number): number => {
  if (!floors.has(plank)) floors.set(plank, []);
  const kept = floors.get(plank) as number[];
  if (kept[shape] === undefined) {
    let y = plank.cut;
    while (y < plank.cut + plank.drop - 1e-9 && faceX(shape, y) > plank.inner) y += 0.1;
    kept[shape] = Math.round(y * 10) / 10;
  }
  return kept[shape];
};
export const plankFloor = (back: number, shape: number): number | undefined => {
  const plank = panelOf(back)?.plank;
  return plank && floorOf(plank, shape);
};

/** つなぎの紙の右半分 [つなぎの紙, 足す紙（要らなければ空）]。どちらも、下げる前の座標 */
function half(end: Exclude<End, 'curl'>, { edge, along, close, low, plank }: SidePanel, rise: number, shape: number): readonly [string, string] {
  const { at: [ax, ay], tail, up, lean, whole, ...inner } = INNERS[end];
  const top = rise ? `L71.5 ${40 - rise}` : inner.top;
  const [out, px, py] = upTo(SHOULDER, edge, along);
  const start = `M79.2 ${36 - rise} L79.2 43 ${out}`;
  // 水平に切る板: ほおの手前に下ろして切る（顔のふちへ合流させない）
  if (plank) {
    // 切り口の高さ（ほおの広い輪郭は下げる）。下げた分の内のふちは、いつもの切り口の角までたての線
    const floor = floorOf(plank, shape);
    const step = floor > plank.cut ? `L${plank.inner} ${plank.cut} ` : '';
    const side = `${step}${whole ? '' : plank.rise}`;
    const line = whole ?? up;
    const round = plankCover(shape, `M${plank.inner} ${floor} ${side} ${line.replace(/ L.*$/, '')}`.replace(/  +/g, ' '), floor);
    return [`${start} L${plank.outer} ${floor} L${plank.inner} ${floor} ${side}`.trim() + ` ${line} ${top} Z`, round];
  }
  const foot = close ?? `C${r2(px - 1.8)} ${Math.max(66, py - 1)} 72.9 66 71.9 56`;
  // 下のはし（外のふちの終わり → 内へ）が、顔のふちに入る所 M。そこまでは毛束の先の形のまま。M から上の内のふちは、顔のふちに沿わせる（hug）
  const pts = pathPoints(`M${px} ${py} ${foot}`, 24)[0];
  const inside = (p: readonly [number, number]) => onFace(shape, p);
  const i = pts.findIndex(inside);
  if (i < 1 || pts[i][1] - ay < HUG_MIN) return [`${start} ${foot} ${up} ${top} Z`, ''];
  let [a, b] = [pts[i - 1], pts[i]];
  for (let k = 0; k < 12; k++) {
    const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (inside(mid)) b = mid;
    else a = mid;
  }
  const tip = [...pts.slice(1, i), b].map(([x, y]) => `L${r2(x)} ${r2(y)}`).join(' ');
  return [`${start} ${tip} ${hug(shape, ax, ay, b[1], lean)} L${ax} ${ay} ${tail} ${top} Z`.replace(/  +/g, ' '), hugCover(shape, ax, ay, b[1], low, lean)];
}

export const join = (end: End, panel: SidePanel | undefined, drop = 0, shape = 0): Sheet[] => {
  if (end === 'curl' || !panel) return [];
  // 上のはし。前髪を大きく上げた組では、上がった前髪の横の先までまっすぐ上へのばす（間に段を作らない）
  const [paper, cover] = half(end, panel, drop > 1 ? drop : 0, shape).map((d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => `${x} ${r2(Number(y) + drop)}`));
  // 足す紙は、つなぎの紙のすぐ下（同じ色・影なし。重ねた2枚が1枚に見える）
  return [...(cover ? [{ tone: 0, d: `${cover} ${flip(cover)}`, lift: 0, w: COVER_W } satisfies Sheet] : []), { tone: 0, d: `${paper} ${flip(paper)}`, lift: 0, w: 1.2 }];
};
