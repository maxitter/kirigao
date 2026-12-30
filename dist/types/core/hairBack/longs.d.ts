/**
 * 役割: おろした長い髪（ミディアム・ロング・耳かけ・姫カットなど）
 * 入出力: LONGS・TUCKS … 髪型の番号 → 紙を作る関数（style.ts の Styles）。座標は髪の座標
 *   MEDIUM・mediumSide(c, alt) → ミディアムの面と横の髪（ハーフツインも使う）
 *   横の紙の外のふちは pattern/sideData.ts の値（outer・outerUp）。姫カットの切り口の高さも同じ所（plank）
 *   backDeep(kind, c, deep) → うしろ髪の面の奥の色（hairBack.ts から外へ出す）
 */
import { type Shape } from '../geom.ts';
import type { Styles } from './style.ts';
export declare const MEDIUM = "C79.2 58 80.4 73 79.2 88 L50 88";
/** 肩の前へ下ろす横の髪（ミディアム）: 外の束と、そのうしろの少し短い内の束（耳の高さでは外の束だけにする。内の束を手前に重ねると、前髪の横のつなぎの紙の先が、色の差で丸く残る）。毛先は細くなって、長さがそろわない */
export declare const mediumSide: (c: string, alt: string) => Shape[];
/** うしろ髪の面とその毛束の奥の色。姫カットだけもう1段奥（横の髪との境を黒い髪でも見せる） */
export declare const backDeep: (kind: number, c: string, deep: string) => string;
/** おろした長い髪: ミディアム・ロング・ロングウェーブ・ゆる巻き・くびれミディ・レイヤーロング */
export declare const LONGS: Styles;
/** 耳にかけた長い髪と、姫カット: ロング（耳かけ）・外ハネ（耳かけ）・姫カット */
export declare const TUCKS: Styles;
