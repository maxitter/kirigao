import type { Group } from './draw.ts';
/** 弧が下りる高さ（枠の座標）。帽子の角からこれだけ下で、髪のいちばん外のはしに着く */
export declare const HAT_SIDE_DROP = 6.5;
export declare function hatSide(groups: readonly Group[], cutY: number, edgeX: number): string | undefined;
