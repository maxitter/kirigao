import type { Beard } from './beardGeom.ts';
/**
 * m = 口の高さ（頭の座標）/ shape = 輪郭 / hem・dip = 服の、前の中心のいちばん上のふちの高さ・切りこみの底の高さ（枠の座標）/ mouth・mouthS = 口の種類と大きさ（mouth を渡さないと、口ひげは口に合わせる前の形）/ skin = 肌の色（無精ひげ・うすい口ひげの色を、髪の色と混ぜて作る）
 * → 土台の紙: jaw（あご・ほお。顔の紙で切り抜く）/ out（輪郭の外へ出る分）/ lip（口ひげ）/ neck（首にかかる分。枠の座標。服のうしろ）
 *   毛束の紙: flow（jaw に重ねる）/ outFlow（out に重ねる）/ lipFlow（lip に重ねる）。明るい紙1つ・暗い紙1つ（毛束は、色ごとに1つのパスにまとめる）。土台の最初のパスで切り抜くので、土台の外へは出ない
 * あご・ほおの形は、輪郭のふちに沿って測る（どの輪郭でも、もみあげ〜あごの先まで同じように続く）。jaw と out は、同じ線の上でつながる（あごの線で段にならない）。
 * あご・ほおのひげ（jaw・out）は、口のまわりをあける（口の紙がひげの紙にのらない。口の中にひげが見えない）:
 *   口をよける穴は、口のふちの点を HOLE_CLEAR だけ広げた形（だ円にしない・口の下で広げない）。切り抜きにも使うので、外のふちと逆の向きにたどる / あごのひげは、口の下のはしより下から始める（場所が足りなければ低くなる。消さない）
 */
export declare function beard(kind: number, hair: string, m: number, shape: number, hem: number, dip: number, mouth?: number, mouthS?: number, skin?: string): Beard;
