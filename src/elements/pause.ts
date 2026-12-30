/**
 * 役割: 動きを休む条件（裏のタブ・動きを減らす設定）と、その見張り。使う人がいる間だけ見張る。
 * 入出力: paused() → 休むか / onPause(fn) … 条件が変わるたびに fn() を呼ぶ / offPause(fn) … やめる（だれもいなくなったら見張りも外す）
 */
const QUERY = '(prefers-reduced-motion: reduce)';
const users = new Set<() => void>();
let reduce: MediaQueryList | undefined;
/** いまの設定の控え。見張っている間は matches を読まない（変わった知らせの前に読むと、知らせが来ないブラウザがある） */
let still = false;

const tell = () => {
  for (const fn of [...users]) fn();
};
const change = (e: MediaQueryListEvent) => {
  still = e.matches;
  tell();
};

export const paused = (): boolean => document.hidden || (reduce ? still : matchMedia(QUERY).matches);

export function onPause(fn: () => void) {
  if (!users.size) {
    reduce = matchMedia(QUERY);
    still = reduce.matches;
    reduce.addEventListener('change', change);
    document.addEventListener('visibilitychange', tell);
  }
  users.add(fn);
}

export function offPause(fn: () => void) {
  if (!users.delete(fn) || users.size) return;
  reduce?.removeEventListener('change', change);
  reduce = undefined;
  document.removeEventListener('visibilitychange', tell);
}
