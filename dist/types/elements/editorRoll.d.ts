/**
 * 役割: おまかせの、ぱらぱら替わる間のタイマー。
 * 入出力: createRoll() → Roll
 *   start(tick, end) … すぐ1回目の tick() を呼び、間を空けて ROLLS 回くり返したら end() を呼ぶ（end の中で stop() すること）
 *   stop() … やめる。途中だったら true
 */
export interface Roll {
    start(tick: () => void, end: () => void): void;
    stop(): boolean;
}
export declare function createRoll(): Roll;
