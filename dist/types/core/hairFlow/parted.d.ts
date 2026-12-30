import { type Sheet, type Strand, type Tone } from './sheet.ts';
/** 分け目から流す前髪: 頭のふちの外（分け目の上）→ 毛先の点。いったん横へ出てから下りるゆるい弧（途中で折らない）。外側から内側へ重ねる */
export declare const swept: (root: number, tips: readonly (readonly [number, number])[], w?: number) => Strand[];
/** まん中の分け目から左右へ流す毛束（左右で1枚）。tips = [通り道 x, y, 毛先 x, y] */
export declare const parted: (tips: readonly (readonly [number, number, number, number])[], tones: readonly Tone[], w?: number) => Sheet[];
/** アシメの長い側: 右のこめかみから目じりの外を通って下りる、太い束の先（内のふちは土台のななめの線と、その下敷き〔頭の大きさの写し〕のふちを1本の線におおう） */
export declare const LONG_LOCK: Sheet;
/** アシメの長い側（横をおろしたうしろ髪と組む時）: 先を顔のふちの少し外までのばして、うしろ髪の手前に重ねる（間に肌のくさびを残さない） */
export declare const longLockJoined: (shape: number) => Sheet;
/** センターパートの右の先（ほおのいちばん細い輪郭でも、顔の外・耳の上に浮かない所） */
export declare const CURTAIN_TIP: readonly [69.3, 58.8];
/** 横をおろしたうしろ髪と組む時の先: 顔のふちを少し越えて、うしろ髪の手前へ流す（下は髪なので、顔の外に浮かない） */
export declare const joinedTip: (shape: number) => readonly [number, number];
/**
 * センターパートの左右の束（1枚）: 分け目の根もとから立ち上がり、額を大きな山形に開けて、目じりの外を通ってほお骨の高さまで下りる。先は細く、外へ流れる。tip = 右の先
 *   [影を落とす束（髪の色）, 束の中の明るいすじ2本]
 */
export declare const curtain: ([x, y]: readonly [number, number]) => Sheet[];
