export declare class Tabs {
    el: HTMLElement;
    pill: HTMLElement;
    tabs: HTMLButtonElement[];
    at: number;
    constructor(className: string, label: string, items: readonly {
        label: string;
        html: string;
        title?: string;
        whole?: boolean;
    }[], onSelect: (i: number) => void);
    select(i: number, still?: boolean): void;
    fit(): void;
    place(still: boolean): void;
}
