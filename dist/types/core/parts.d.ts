/**
 * 役割: パーツの一覧と、パーツごとの種類の数（純粋なデータ）。顔の符号（code.ts）は、この並びのとおりに1文字ずつ番号を並べる。
 *   種類は後ろに足すだけ。並べ替え・削除・行の入れ替えをすると、すでに配った符号の顔が変わる。36種類を超える物・33番目からの行も足せる（その顔の符号だけ f3 になる。code.ts の codec）。
 *   「…Y・Gap・Size・Tilt」は、位置・間隔・大きさ・傾きの微調整（7段階。3 が標準）。
 */
/** Every part with its number of kinds, in the order of the face code. */
export declare const PARTS: readonly [readonly ['front', 36], readonly ['back', 36], readonly ['hairColor', 16], readonly ['hat', 20], readonly ['hatColor', 16], readonly ['shape', 10], readonly ['skin', 10], readonly ['ear', 3], readonly ['brow', 14], readonly ['browY', 7], readonly ['browTilt', 7], readonly ['eye', 24], readonly ['eyeY', 7], readonly ['eyeGap', 7], readonly ['eyeSize', 7], readonly ['eyeTilt', 7], readonly ['nose', 10], readonly ['noseY', 7], readonly ['noseSize', 7], readonly ['mouth', 20], readonly ['mouthY', 7], readonly ['mouthSize', 7], readonly ['cheek', 7], readonly ['mole', 8], readonly ['line', 6], readonly ['glasses', 14], readonly ['glassesColor', 8], readonly ['beard', 13], readonly ['earring', 6], readonly ['wear', 22], readonly ['wearColor', 16], readonly ['bg', 16]];
