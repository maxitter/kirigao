import type { Lang } from '../i18n.ts';
import type { History } from './history.ts';
import { Panel, type PanelEvents } from './panel.ts';
import { Stage, type Beat } from './stage.ts';
type Tool = 'undo' | 'redo' | 'random';
export type EditorScreenEvents = Record<Tool, () => void> & Pick<PanelEvents, 'pick' | 'preview' | 'settle'>;
export declare class EditorScreen {
    #private;
    el: HTMLDivElement;
    stage: Stage;
    panel: Panel;
    lang: Lang;
    constructor({ lang, grain, cat }: {
        lang: Lang;
        grain: string | null;
        cat: number;
    }, history: Pick<History, 'now' | 'shown' | 'canUndo' | 'canRedo'>, on: EditorScreenEvents);
    get sized(): boolean;
    /** 最初の1回は、ブラウザが最初に画面へ出すより前に届く */
    fit(): void;
    paint(beat?: Beat): void;
    settled(): void;
    sync(): void;
    draft(): void;
    undraft(): void;
    spin(): void;
    say(): void;
    rest(): void;
    stop(): void;
}
export {};
