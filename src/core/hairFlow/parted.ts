/**
 * 役割: 分け目から流す髪（七三・真ん中分け・センターパート・アシメの長い側）
 * 入出力: swept(root, tips) → 片がわへ流す毛束の通り道 / parted(tips, tones) → 左右へ流す毛束 / curtain(tip) → センターパートの左右の束
 *   CURTAIN_TIP・joinedTip(shape) → curtain の先 / LONG_LOCK・longLockJoined(shape) → アシメの長い側（それぞれ、ふつうの形・横をおろしたうしろ髪と組む時の形）
 */
import { faceX } from './faceEdge.ts';
import { both, LOCK_LIFT, pairOf, r2, type Sheet, type Strand, type Tone } from './sheet.ts';

/** 分け目から流す前髪: 頭のふちの外（分け目の上）→ 毛先の点。いったん横へ出てから下りるゆるい弧（途中で折らない）。外側から内側へ重ねる */
export const swept = (root: number, tips: readonly (readonly [number, number])[], w = 9.6): Strand[] =>
  tips.map(([tx, ty], i) => {
    const [x, y] = [root + 2 - i, 8];
    const arc = (t: number) => [x + (tx - x) * (1.14 * t * (1 - t) + t * t), y + (ty - y) * (0.84 * t * (1 - t) + t * t)] as const;
    return { spine: [arc(0), arc(0.33), arc(0.67), arc(1)], w: w - i * 0.5, tip: 0.1 };
  });
/** まん中の分け目から左右へ流す毛束（左右で1枚）。tips = [通り道 x, y, 毛先 x, y] */
export const parted = (tips: readonly (readonly [number, number, number, number])[], tones: readonly Tone[], w = 9.6): Sheet[] =>
  tips.map(([mx, my, tx, ty], i) => both(tones[i % tones.length], [[53 - i * 0.6, 11], [mx, my + 1.5], [tx, ty]], w - i * 0.6, 0.1, 0.5));

/** アシメの長い側: 右のこめかみから目じりの外を通って下りる、太い束の先（内のふちは土台のななめの線と、その下敷き〔頭の大きさの写し〕のふちを1本の線におおう） */
export const LONG_LOCK: Sheet = { tone: 0, d: 'M50 24 L42 31.2 L51.6 39.5 C56.2 42.4 60 45 62.8 48.4 C65.6 51.8 67.4 54.8 69.8 57.2 C72.4 55 74.6 52.2 76.3 49.3 C78.1 47.4 79.2 45.2 79.3 43 C79.4 38 78.4 33.4 76.6 29.6 Z' };
/** アシメの長い側（横をおろしたうしろ髪と組む時）: 先を顔のふちの少し外までのばして、うしろ髪の手前に重ねる（間に肌のくさびを残さない） */
export const longLockJoined = (shape: number): Sheet => {
  const [x, y] = [Math.min(73, r2(faceX(shape, 59) + 1.4)), 59];
  return { tone: 0, d: `M50 24 L42 31.2 L51.6 39.5 C56.2 42.4 60 45 62.8 48.4 C65.6 51.8 ${r2(x - 2.6)} ${r2(y - 3)} ${x} ${y} C${r2(x + 0.8)} ${r2(y - 2.2)} ${r2(x + 1.2)} ${r2(y - 5)} ${r2(x + 1.4)} 50.6 C${r2(x + 2)} 46.8 78.4 46 79.3 43 C79.4 38 78.4 33.4 76.6 29.6 Z` };
};
/** センターパートの右の先（ほおのいちばん細い輪郭でも、顔の外・耳の上に浮かない所） */
export const CURTAIN_TIP = [69.3, 58.8] as const;
/** 横をおろしたうしろ髪と組む時の先: 顔のふちを少し越えて、うしろ髪の手前へ流す（下は髪なので、顔の外に浮かない） */
export const joinedTip = (shape: number): readonly [number, number] => [Math.min(73.4, r2(faceX(shape, 60) + 1.2)), 60];
/**
 * センターパートの左右の束（1枚）: 分け目の根もとから立ち上がり、額を大きな山形に開けて、目じりの外を通ってほお骨の高さまで下りる。先は細く、外へ流れる。tip = 右の先
 *   [影を落とす束（髪の色）, 束の中の明るいすじ2本]
 */
export const curtain = ([x, y]: readonly [number, number]): Sheet[] => {
  const body = pairOf(0, `M50 8 L50 26.1 C51.6 32.8 56.6 37.3 60.8 41.3 C64.8 45.1 67.4 50.4 ${x} ${y} C${r2(x + 1)} ${r2(y - 2.2)} ${r2(x + 2)} ${r2(y - 4.6)} 72.9 50.4 C74.4 46.6 77.4 44.4 78.2 40 C78.4 34 76 25 70 18 L62 8 Z`);
  return [body, { ...both(1, [[53, 8], [62.4, 20], [69.4, 34], [71.8, 46], [r2(x + 0.5), r2(y - 1.6)]], 7, 0.08, 0.6), lift: LOCK_LIFT, within: body.d }];
};
