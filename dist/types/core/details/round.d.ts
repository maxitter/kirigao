/**
 * 役割: 図形の座標を丸める小さな関数（details の部品が共有する）。
 * 入出力: r2(v) → 小数 2桁 / r1(v) → 小数 1桁
 */
export declare const r2: (v: number) => number;
/** 毛束・短い毛の座標は小数 1桁（同じく軽くするため。土台の紙のふちは 2桁のまま） */
export declare const r1: (v: number) => number;
