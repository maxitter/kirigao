/**
 * 役割: 動きの決まり（ばねの緩急・動きを減らす設定・手の空いたときの仕事）。
 * 入出力:
 *   springCurve(stiffness, damping) → { ms, curve }（curve は CSS の linear(…)）/ POP・SLIDE・CAMERA・SNAP … 使うばね
 *   squash(el, low) … 弾む: 足元を支点に縦を low 倍まで縮めてから、ばねで戻す（弾んでいる途中なら、いまの形から続ける。動きを減らす設定では何もしない）
 *   ease(spring) → この環境で使える緩急の文字列（linear() が無い環境では近い曲線）/ calm() → 動きを減らす設定か
 *   whenIdle(fn) → 取り消す関数。fn(left) の left() は、この回で使ってよい残りのミリ秒
 */
export interface Spring {
  ms: number;
  curve: string;
}

export function springCurve(stiffness: number, damping: number): Spring {
  const w = Math.sqrt(stiffness);
  const z = Math.min(0.99, damping / (2 * w));
  const wd = w * Math.sqrt(1 - z * z);
  const end = Math.log(250) / (z * w);
  const points = Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * end;
    return i === 40 ? 1 : Math.round((1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))) * 1000) / 1000;
  });
  return { ms: Math.round(end * 1000), curve: `linear(${points.join(',')})` };
}

/** 選んだとき・指を離したときの弾み */
export const POP = springCurve(420, 13);
/** 選んだ印がすべる */
export const SLIDE = springCurve(380, 27);
/** 舞台の寄り */
export const CAMERA = springCurve(150, 19);
/** つまみが目盛りへ吸い付く */
export const SNAP = springCurve(600, 27);

export const ease = (s: Spring): string => (CSS.supports('transition-timing-function', 'linear(0,1)') ? s.curve : 'cubic-bezier(.2,1.2,.4,1)');

export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function squash(el: HTMLElement, low: number) {
  if (calm()) return;
  const now = getComputedStyle(el).transform;
  for (const a of el.getAnimations()) a.cancel();
  el.animate(
    [{ transform: now, easing: 'ease-out' }, { transform: `scale(${1 + (1 - low) * 0.45},${low})`, offset: 45 / (45 + POP.ms), easing: ease(POP) }, { transform: 'none' }],
    { duration: 45 + POP.ms },
  );
}

export function whenIdle(fn: (left: () => number) => void): () => void {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback((d) => fn(() => d.timeRemaining()));
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(() => {
    const end = performance.now() + 8;
    fn(() => end - performance.now());
  }, 60);
  return () => clearTimeout(id);
}
