import { type Sheet } from './sheet.ts';
/** 顔まわりの、ほおに沿って（顔の紙の内がわで）下りる毛束 */
export declare const FACE_LOCK: Sheet;
export declare const frontLock: (shape: number) => readonly [Sheet, Sheet, Sheet];
/** そのこめかみの所だけ（影なし）。毛束の影をかくす */
export declare const LOCK_TOP: Sheet;
