import { type FaceSvgOptions } from '../index.ts';
import type { Face } from '../core/code.ts';
export declare class FaceView {
    box: HTMLElement;
    face: Face | null;
    options: FaceSvgOptions;
    /** 層に分けて描くか。まばたきか、顔の向きのどちらかが使う間 */
    live: boolean;
    layers: SVGGElement[];
    awake: boolean;
    /** 切り抜きの名前。とじた目を同じ名前で描くと、画面にある切り抜きと質感をそのまま使える */
    id: string;
    timer: ReturnType<typeof setTimeout> | undefined;
    /** とじている間の [とじた目, あいた目] */
    lids: [Element, Element][];
    constructor(box: HTMLElement);
    show(face: Face, options: FaceSvgOptions): void;
    layered(on: boolean): void;
    blinking(on: boolean): void;
    stop(): void;
    /** 見えている間だけ、次のまばたきを待つ */
    seen: boolean;
    sight: (seen: boolean) => void;
    rest(): void;
    /** 次のまばたきを待つ。見えていない・休む間は、タイマーも置かない */
    wait: () => void;
    close(): void;
    open(): void;
}
