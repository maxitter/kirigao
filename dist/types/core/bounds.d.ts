/**
 * 役割: 写す範囲（viewBox）に入らない図形を見分けて、描く物から外す（純粋な関数）。
 *   タイルや小さい写真は顔の一部だけを写す。写らない図形（とその影）は、置いても画素を1つも変えないので、置かない。
 * 入出力:
 *   seenArt(art, view, size) → SeenArt { groups: 写る層だけ（中の図形も写る物だけ）, face・torso・hair: その切り抜きを使う層が残っているか }
 *     同じ art・view・size には同じ物を返す。何も外さない層は、art の Group をそのまま返す（描く側は「同じ物か」で描き直しを省ける）
 *   外すのは「確かに写らない」と言える図形だけ:
 *     - 図形の外枠は、パスなら全部の点（曲線の制御点を含む）を囲む箱。実際の形より必ず大きい
 *     - 線の太さ・影のずれと太り・ふちのにじみ（表示の2点ぶん）を足して、さらに広げる
 *     - 分からない物（M L C Q H V Z 以外の命令のパス・translate/scale/rotate 以外を含む transform・引数が「空白かカンマで区切った正しい数」でない transform・数4つの正方形でない view）は外さない
 */
import type { FaceArt, Group } from './draw.ts';
/** x' = a·x + c·y + e / y' = b·x + d·y + f */
type Mat = readonly [number, number, number, number, number, number];
/** 変換の文字列を行列に読む。上の決まりに合わない書き方は null */
export declare function matOf(t: string | undefined): Mat | null;
export interface SeenArt {
    groups: Group[];
    face: boolean;
    torso: boolean;
    hair: boolean;
}
export declare function seenArt(art: FaceArt, view: string, size: number): SeenArt;
export {};
