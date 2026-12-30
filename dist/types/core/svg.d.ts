import type { FaceArt } from './draw.ts';
export interface ArtSvgOptions {
    size?: number;
    view?: string;
    id?: string;
    grain?: string;
    background?: boolean;
    fluid?: boolean;
    title?: string;
    /** 層ごとに <g data-layer="名前"> で包む（層を CSS で動かすとき） */
    layers?: boolean;
    cull?: boolean;
}
export declare function artSvg(art: FaceArt, { size, view, id, grain, background, fluid, title, layers, cull }?: ArtSvgOptions): string;
