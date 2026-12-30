/**
 * 服の前の中心の、上のふちの高さ（枠の座標）: [hem, dip]。使うのは長いひげだけなので、長いひげの顔でだけ呼ぶ（draw.ts）。
 *   hem = 前の中心のあたり（x = 50 ± 1）で、服のいちばん上のふちの高さ。ここより上は、首が見える
 *   dip = 前の中心ちょうど（x = 50）で、服のいちばん上のふちの高さ。えりの切りこみの底。hem 以上
 */
export declare function wearEdges(kind: number, shape: number): readonly [number, number];
