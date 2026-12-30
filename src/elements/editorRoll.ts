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

/** おまかせで、決まるまでに替わる回数と間隔（ミリ秒） */
const [ROLLS, ROLL_GAP] = [5, 64];

export function createRoll(): Roll {
  /** ぱらぱらの途中（まだ change を出していない） */
  let rolling = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    start: (tick, end) => {
      rolling = true;
      let left = ROLLS;
      const step = () => {
        if (left-- <= 0) return end();
        tick();
        timer = setTimeout(step, ROLL_GAP);
      };
      step();
    },
    stop: () => {
      const was = rolling;
      rolling = false;
      clearTimeout(timer);
      return was;
    },
  };
}
