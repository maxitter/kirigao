/**
 * 役割: 押している間だけ、ボタンを沈める（離す・外れる・送り始める・部品ごと外すで戻る）。
 * 入出力: createPress() → { down(e) … pointerdown を受ける。.press の要素に data-press を付ける / release() … 沈んでいる物を全部戻す }
 */
export function createPress() {
  const held = new Set<() => void>();
  const down = (e: PointerEvent) => {
    const node = (e.target as Element).closest<HTMLElement>('.press');
    if (!node || e.button !== 0 || (node as HTMLButtonElement).disabled) return;
    node.dataset.press = '';
    const up = () => {
      delete node.dataset.press;
      held.delete(up);
      for (const type of ['pointerup', 'pointercancel']) removeEventListener(type, up, true);
      node.removeEventListener('pointerleave', up);
    };
    held.add(up);
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, up, true);
    node.addEventListener('pointerleave', up);
  };
  const release = () => {
    for (const up of [...held]) up();
  };
  return { down, release };
}
