/**
 * 役割: ほっぺ・しわ・ほくろ・めがね・ひげ・耳かざりの形（純粋なデータ）。
 * 入出力:
 *   cheek(kind, blush, eyeY) / lines(kind, shade, L) / mole(kind, L) … 顔の上にそのまま描く（絶対座標）
 *   glasses(kind, frame) → { tint（レンズの色。目より下に描く）, frame（縁。いちばん手前）, r（レンズの半径の目安）}。右のレンズを原点中心・+x を外側で描く
 *   beard(kind, hair, mouthY, shape, hem, dip, mouthKind, mouthS, skin) → 土台の紙 { jaw（輪郭で切り抜いて描く）, out（あごの下にはみ出す分）, lip（口ひげ。口の中心が原点）, neck（長いひげの、首にかかる分。服のうしろ） }
 *     と、土台に重ねる毛束の紙 { flow（jaw の上）, outFlow（out の上）, lipFlow（lip の上） }
 *   lipReach(kind) → 口ひげの届く範囲（fit.ts の Reach）/ lipFloor(shape, kind) → 口ひげをあごの中に収める、口の中心の下の限り / glassInner(kind)・glassDown(kind) → めがねのふちの寸法
 *   bridge(kind, color, from, gy) → 左右のレンズをつなぐブリッジ（頭の座標）
 *   temple(kind, frame, shape, gx, gy, sx, sy) → めがねのつる（右。レンズの座標。ふちの外の上の角から、輪郭 shape の顔のふちまで）
 *   earring(kind, hx, hy) … 右の耳のピアスの穴 (hx, hy)（base.ts の lobe）と、その左右反転の位置に描く
 *   名前の表（並びは番号と同じ）: CHEEK_NAMES・LINE_NAMES・MOLE_NAMES・GLASSES_NAMES・BEARD_NAMES・EARRING_NAMES
 * 中身は details/ の下に、パーツごとに分けてある（cheek・lines・mole・glasses・earring・ひげ一式）。このファイルは、利用側の import を変えないための再 export だけ。
 */
export { beard } from './details/beard.ts';
export { BEARD_NAMES, BEARD_ROOM, COLLAR_BEARDS, JAW_BEARDS, LIP_BEARDS, LONG_BEARD, MOUTH_BEARDS, MOUTH_CLEAR } from './details/beardTable.ts';
export { cheek, CHEEK_NAMES } from './details/cheek.ts';
export { earring, EARRING_NAMES } from './details/earring.ts';
export { bridge, glassDown, glasses, GLASSES_NAMES, glassInner, temple } from './details/glasses.ts';
export { lines, LINE_NAMES } from './details/lines.ts';
export { lipFloor, lipLift, lipReach } from './details/lipFit.ts';
export { CHIN_MOLE_DX, isChinMole, mole, MOLE_GAP, MOLE_NAMES, MOLE_R } from './details/mole.ts';
