/**
 * 役割: 画面に見えているかの見張り（1つを全員で使い回す）。
 * 入出力: onSight(el, fn) … 見え始め・隠れたときに fn(見えているか) を呼ぶ / offSight(el, fn) … やめる
 */
type Sight = (seen: boolean) => void;

const list = new Map<Element, Set<Sight>>();
let eye: IntersectionObserver | undefined;

export function onSight(el: Element, fn: Sight) {
  eye ??= new IntersectionObserver((entries) => {
    for (const e of entries) for (const f of list.get(e.target) ?? []) f(e.isIntersecting);
  });
  const all = list.get(el) ?? new Set();
  list.set(el, all.add(fn));
  // 見張り直すと、いまの見え方がすぐ届く
  eye.unobserve(el);
  eye.observe(el);
}

export function offSight(el: Element, fn: Sight) {
  const all = list.get(el);
  if (!all?.delete(fn) || all.size) return;
  list.delete(el);
  eye?.unobserve(el);
}
