/** portrait: 証明写真（正方形）/ closeup: 顔を大きく（小さいアイコン向き）/ bust: 胸まで（縦長） */
export declare const VIEWS: {
    readonly portrait: "0 0 100 100";
    readonly closeup: "14 5 72 72";
    readonly bust: string;
};
export type ViewName = keyof typeof VIEWS;
export declare function viewBox(view: string): string | null;
