import type { Wear } from './types.ts';
import type { WearCtx } from './wearCtx.ts';
export declare const [HOOD_TUCK_RIGHT, HOOD_TUCK_LEFT]: [1, 2];
/**
 * たまる布の色: 輪と同じ布の続きに見えるように、輪の色（over）を影の色へわずかに寄せる（奥にある分だけ暗い）。明るさの順は輪 ＞ たまる布 ＞ 内がわ。
 *   そのままでは肩の紙とほとんど同じ色になる服（グレー・むらさき）だけは、服の色より少し暗くする（肩の線が消えると、肩の筋肉に見える）
 */
export declare const SHOULDER_GAP = 14;
export declare const HOOD: ReadonlyMap<number, (k: WearCtx) => Wear>;
