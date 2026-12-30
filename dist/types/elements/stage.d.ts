import { type Room } from './camera.ts';
import { FaceView } from './faceView.ts';
import type { Look } from './history.ts';
export type Beat = 'pop' | 'tick' | 'big';
export declare class Stage {
    el: HTMLDivElement;
    camera: HTMLDivElement;
    jelly: HTMLDivElement;
    paper: string | undefined;
    view: FaceView;
    room: Room;
    at: readonly [number, number, number];
    look: Look | null;
    unit: number;
    constructor();
    show(look: Look, beat?: Beat): void;
    focus(at: readonly [number, number, number]): void;
    fit(width: number, height: number): void;
    move(still: boolean): void;
    bounce(beat: Beat): void;
    grain(url: string | null): void;
    name(label: string): void;
    live(on: boolean): void;
}
