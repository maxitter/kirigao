/**
 * 役割: 角丸の面の中のスクロールの、自前のつまみ。中身に重ねるだけで幅を取らず、角の丸みにかからない範囲だけを動く。送っている間・乗せている間だけ見える。
 * 入出力: softThumb(scroller) → { el（scroller のすぐ次に置く）, sync()（中身の高さが変わったとき呼ぶ）, stop()（画面から外すとき。つまんでいたら放し、隠す） }
 */
import { el } from './dom.ts';

/** 上下に空ける幅（面の角丸より大きい）・つまみの最小の長さ */
const [TOP, BOTTOM, MIN] = [4, 24, 32];

export function softThumb(scroller: HTMLElement) {
  const thumb = el('div', 'thumb', { 'aria-hidden': 'true' });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let grab: { y: number; top: number } | null = null;
  const sizes = () => {
    const { clientHeight: seen, scrollHeight: all } = scroller;
    const track = seen - TOP - BOTTOM;
    const len = Math.max(MIN, (track * seen) / all);
    return { over: all - seen, track, len };
  };
  const sync = () => {
    const { over, track, len } = sizes();
    thumb.hidden = over <= 1 || track <= MIN;
    if (thumb.hidden) return;
    thumb.style.height = `${len}px`;
    thumb.style.transform = `translateY(${scroller.offsetTop + TOP + (scroller.scrollTop / over) * (track - len)}px)`;
  };
  const show = () => {
    thumb.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => !grab && thumb.classList.remove('on'), 900);
  };
  scroller.addEventListener(
    'scroll',
    () => {
      sync();
      show();
    },
    { passive: true },
  );
  scroller.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && show(), { passive: true });
  thumb.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    thumb.setPointerCapture(e.pointerId);
    grab = { y: e.clientY, top: scroller.scrollTop };
  });
  thumb.addEventListener('pointermove', (e) => {
    show();
    if (!grab) return;
    const { over, track, len } = sizes();
    scroller.scrollTop = grab.top + ((e.clientY - grab.y) * over) / Math.max(1, track - len);
  });
  const drop = () => {
    grab = null;
    show();
  };
  thumb.addEventListener('pointerup', drop);
  thumb.addEventListener('pointercancel', drop);
  const stop = () => {
    clearTimeout(timer);
    grab = null;
    thumb.classList.remove('on');
  };
  return { el: thumb, sync, stop };
}
