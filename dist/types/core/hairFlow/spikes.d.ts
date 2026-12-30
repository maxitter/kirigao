import { type SpikeRow } from '../hairFront.ts';
import { type Sheet } from './sheet.ts';
/** row = 毛束の並び（頭の上に玉がある時は、玉の下の台をはさむ並び） */
export declare function spikes(deep?: boolean, { tips, dips, roots: at, tones }?: SpikeRow): Sheet[];
/**
 * 生えぎわから立てる前髪（いまはつんつんだけ）の、根もとを帯の中まで下ろした毛束。はちまきが生えぎわをかくす時（hatUnder.ts）だけで使う:
 *   いつもの毛束を帯で切ると、帯のすぐ上に生えぎわの弧が残って、髪の中に別の物が埋まって見える
 */
export declare const DEEP: Readonly<Record<number, Sheet[]>>;
/** 頭の上に玉がある時のつんつん（hairFront.ts の CRADLES）の、FREE[14] のかわり */
export declare const cradled: (cradle: number) => Sheet[];
