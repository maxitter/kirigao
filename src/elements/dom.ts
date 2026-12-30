/**
 * 役割: 画面の小さな道具（要素を作る・横の列を中央へ送る・矢印キー）。
 * 入出力:
 *   el(tag, className, attrs?, html?) → 要素
 *   setHtml(node, html) … 中身を入れ替える（innerHTML は、ここだけで使う）
 *   button(className, attrs?, html?) … 押すと沈むボタン（data-press は editorPress.ts が付ける）
 *   center(row, item, smooth) … 横に送れる列で、item をまん中へ / wheelSideways(row) … 縦のホイールで横に送る
 *   stepOf(event, columns, rtlSafe?) → 矢印キーで動く数（上下は columns ずつ）。Home は -Infinity・End は Infinity・ほかのキーは 0
 *   rove(items, on) … Tab で入る先を1つだけにする（on が無ければ最初）
 */
/** 厳しいページ（CSP の require-trusted-types-for）でも動くように、絵の文字列は kirigao という名の決まりを通して入れる */
interface Policy {
  createHTML(v: string): string;
}
let policy: Policy | null | undefined;
export function setHtml(node: Element, html: string) {
  if (policy === undefined) {
    const maker = (globalThis as { trustedTypes?: { createPolicy(name: string, rules: Policy): Policy } }).trustedTypes;
    try {
      policy = maker?.createPolicy('kirigao', { createHTML: (v) => v }) ?? null;
    } catch {
      policy = null;
    }
  }
  node.innerHTML = policy ? policy.createHTML(html) : html;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', attrs: Record<string, string> = {}, html = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (html) setHtml(node, html);
  return node;
}

export const button = (className: string, attrs: Record<string, string> = {}, html = '') => el('button', className, { type: 'button', ...attrs }, html);

export function center(row: HTMLElement, item: HTMLElement | undefined, smooth: boolean) {
  if (item) row.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - row.clientWidth / 2, behavior: smooth ? 'smooth' : 'instant' });
}

export function wheelSideways(row: HTMLElement) {
  row.addEventListener(
    'wheel',
    (e) => {
      if (row.scrollWidth <= row.clientWidth || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      e.preventDefault();
      row.scrollLeft += e.deltaY;
    },
    { passive: false },
  );
}

export function stepOf(e: KeyboardEvent, columns = 1): number {
  if (e.altKey || e.ctrlKey || e.metaKey) return 0;
  switch (e.key) {
    case 'ArrowRight':
      return 1;
    case 'ArrowLeft':
      return -1;
    case 'ArrowDown':
      return columns;
    case 'ArrowUp':
      return -columns;
    case 'Home':
      return -Infinity;
    case 'End':
      return Infinity;
    default:
      return 0;
  }
}

export function rove(items: readonly HTMLElement[], on: number) {
  items.forEach((item, i) => {
    item.tabIndex = i === Math.max(0, on) ? 0 : -1;
  });
}
