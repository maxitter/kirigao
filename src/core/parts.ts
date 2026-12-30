/**
 * 役割: パーツの一覧と、パーツごとの種類の数（純粋なデータ）。顔の符号（code.ts）は、この並びのとおりに1文字ずつ番号を並べる。
 *   種類は後ろに足すだけ。並べ替え・削除・行の入れ替えをすると、すでに配った符号の顔が変わる。36種類を超える物・33番目からの行も足せる（その顔の符号だけ f3 になる。code.ts の codec）。
 *   「…Y・Gap・Size・Tilt」は、位置・間隔・大きさ・傾きの微調整（7段階。3 が標準）。
 */
/** Every part with its number of kinds, in the order of the face code. */
export const PARTS = [
  ['front', 36],
  ['back', 36],
  ['hairColor', 16],
  ['hat', 20],
  ['hatColor', 16],
  ['shape', 10],
  ['skin', 10],
  ['ear', 3],
  ['brow', 14],
  ['browY', 7],
  ['browTilt', 7],
  ['eye', 24],
  ['eyeY', 7],
  ['eyeGap', 7],
  ['eyeSize', 7],
  ['eyeTilt', 7],
  ['nose', 10],
  ['noseY', 7],
  ['noseSize', 7],
  ['mouth', 20],
  ['mouthY', 7],
  ['mouthSize', 7],
  ['cheek', 7],
  ['mole', 8],
  ['line', 6],
  ['glasses', 14],
  ['glassesColor', 8],
  ['beard', 13],
  ['earring', 6],
  ['wear', 22],
  ['wearColor', 16],
  ['bg', 16],
] as const;
