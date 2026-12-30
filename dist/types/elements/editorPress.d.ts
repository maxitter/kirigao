/**
 * 役割: 押している間だけ、ボタンを沈める（離す・外れる・送り始める・部品ごと外すで戻る）。
 * 入出力: createPress() → { down(e) … pointerdown を受ける。.press の要素に data-press を付ける / release() … 沈んでいる物を全部戻す }
 */
export declare function createPress(): {
    down: (e: PointerEvent) => void;
    release: () => void;
};
