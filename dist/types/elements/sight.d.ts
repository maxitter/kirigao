/**
 * 役割: 画面に見えているかの見張り（1つを全員で使い回す）。
 * 入出力: onSight(el, fn) … 見え始め・隠れたときに fn(見えているか) を呼ぶ / offSight(el, fn) … やめる
 */
type Sight = (seen: boolean) => void;
export declare function onSight(el: Element, fn: Sight): void;
export declare function offSight(el: Element, fn: Sight): void;
export {};
