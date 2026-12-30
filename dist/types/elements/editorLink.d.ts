import { type Look } from './history.ts';
export interface EditorLinkEvents {
    shown: () => Look;
    own: () => {
        face: boolean;
        colors: boolean;
    };
    replace: (look: Look) => void;
}
export declare class EditorLink {
    #private;
    /** はじめの物（#from は、それを持っていた似顔絵） */
    base: Look;
    constructor(node: HTMLElement, first: Look, on: EditorLinkEvents);
    open(): void;
    close(): void;
    renew(): void;
    give(): void;
}
