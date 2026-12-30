/**
 * 役割: 舞台の寄りの計算（純粋な関数）。見せたい所（focus）へ寄るが、頭のいちばん上（髪・帽子）を舞台の外へ出さず、体の紙の下のはしも見せない。
 * 入出力: aimAt(focus, headTop, { width, height }) → { unit, x, y }
 *   focus: [cx, cy, zoom]（100×100 の枠の座標と倍率）/ headTop: 頭のいちばん上の y（枠の座標）
 *   unit: 枠の 1 単位の px / x・y: 枠の原点（0,0）を置く、舞台の左上からの px
 *   maxUnit({ width, height }) → いちばん寄ったときの unit（この大きさで描いておけば、寄ってもぼけない）
 */
export interface Room {
    width: number;
    height: number;
}
export declare const maxUnit: (room: Room) => number;
export declare function aimAt([cx, cy, zoom]: readonly [number, number, number], headTop: number, room: Room): {
    unit: number;
    x: number;
    y: number;
};
