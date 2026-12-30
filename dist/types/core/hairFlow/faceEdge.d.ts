/** 顔のふちの x（右。髪の座標）: 髪の座標の高さ y で。draw.ts の HAIR_T（髪は、頭の (50, 50) を中心に 1.07 × 1.06倍して描く）の逆 */
export declare function faceX(shape: number, y: number): number;
export declare const HUG_STEP = 0.5;
/** 寄せる線のいちばん短い長さ（上のはし → M の高さの差）。これより短いと、線が急に曲がるので、元の形のままにする。マッシュ × ほっそり（2.79）がいちばん短い */
export declare const HUG_MIN = 2.5;
/** つなぎの紙のふちの線の半分（紙は w 1.2 の線でふちどる。塗られるふちは、形よりこの分外） */
export declare const JOIN_PAD = 0.6;
/** 点が、顔のふちから JOIN_PAD より内がわにあるか（＝ この点を通る紙のふちが、顔にかかるか） */
export declare const onFace: (shape: number, [x, y]: readonly [number, number]) => boolean;
/** M（高さ my）に当たる、顔のふちの上の高さ */
export declare const hugEnd: (shape: number, my: number) => number;
/** 顔のふちの高さ y に当たる、寄せる線の上の点 [x, y]。end（M）より下は、顔のふちの真上（ふちに直角に JOIN_PAD 外） */
export declare function hugAt(shape: number, ax: number, ay: number, end: number, lean?: number): (y: number) => readonly [number, number];
/**
 * つなぎの内のふち: 前髪の横の先 A から下は、顔のふちの少し内がわを顔のふちに沿って下り、合流点 M（高さ end）で顔のふちに重なる。
 *   内がわへ入る量は、A でいちばん大きく、M で 0（向きも顔のふちと同じ ＝ 肌の輪郭に角を作らない。ほおの広い輪郭でも、つなぎの下からほおが飛び出さない）
 *   戻り値: M の手前から A の手前までの折れ線（下 → 上）
 */
export declare function hug(shape: number, ax: number, ay: number, my: number, lean?: number): string;
