export declare function setHtml(node: Element, html: string): void;
export declare function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, attrs?: Record<string, string>, html?: string): HTMLElementTagNameMap[K];
export declare const button: (className: string, attrs?: Record<string, string>, html?: string) => HTMLButtonElement;
export declare function center(row: HTMLElement, item: HTMLElement | undefined, smooth: boolean): void;
export declare function wheelSideways(row: HTMLElement): void;
export declare function stepOf(e: KeyboardEvent, columns?: number): number;
export declare function rove(items: readonly HTMLElement[], on: number): void;
