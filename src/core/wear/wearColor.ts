/**
 * 役割: 服の色の決まり（地の上にのせる線・柄・ネクタイ・ボタン・ふちの色は、全部ここで決める。服の色が何色でも、地と見分けられること）と、服が使う色・寸法の定数。
 * 入出力: mark(地)・onto(地, 決まった色)・seam(地)・crease(地)・over(地) → 色 / apart(色, 色) → 色の遠さ / SHIRT・GOLD・RED・NAVY・COAT・BELOW・NEAR
 */
import { mix } from '../geom.ts';
import { INK, isLight, WHITE } from '../palette.ts';

export const SHIRT = WHITE;
/** 枠の下へ続く柄・紙の、下のはし（肩の紙の下のはしと同じ。舞台に写す範囲 STAGE の下のはし） */
export const BELOW = 130;
export const GOLD = '#C9A24E';
export const RED = '#A8503C';
export const NAVY = '#2F3F5E';
/** 上着（マフラーの下のコート） */
export const COAT = '#6A645C';

// ---- 地の上にのせる色の決まり（線・柄・ネクタイ・ボタン・ふちは、全部ここで決める。服の色が何色でも、地と見分けられること） ----
export const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** 2つの色の遠さ（RGB の距離。0 〜 441） */
export const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
/** これより近い2色は、小さな飾り（ボタン・線）を地にのせると溶けて見える */
export const NEAR = 100;
/** 地の上の線・柄の色: 明るい地には紺・濃い地には白 */
export const mark = (ground: string) => (isLight(ground) ? NAVY : WHITE);
/** 色の決まっている物（ネクタイ・金ボタン・えんじのスカーフ）を地にのせる色: 地と見分けられるならその色・近すぎるときは線の色 */
export const onto = (ground: string, want: string) => (apart(ground, want) >= NEAR ? want : mark(ground));
/** 同じ布の縫い目・ふち・合わせ目の色: 地より一段暗く。墨に近い濃い地（黒・紺・えんじ・茶色）では、暗くしても見えないので一段明るく */
export const seam = (ground: string, t = 0.32) => (apart(ground, INK) < 95 ? mix(ground, WHITE, t * 0.7) : mix(ground, INK, t));
/** 影の線（前の重なり・えりの内側・折り目）の色: どの布でも、かならず地より暗い。墨に近い濃い地では、墨より深い色へ、青などのふつうの布と同じくらいの差（RGB の距離 45）だけ寄せる（明るい線は、影でなく貼ったテープに見える。寄せすぎると黒い線に見える） */
export const DEEP = '#0C0908';
export const crease = (ground: string, t = 0.32) => (apart(ground, INK) < 95 ? mix(ground, DEEP, Math.min(0.75, (t / 0.32) * (45 / apart(ground, DEEP)))) : mix(ground, INK, t));
/** 同じ布をもう1枚重ねた紙（えり・前立て）の色: 明るい布は少し暗く（肌・白い背景に溶けない）・ほかは少し明るく */
export const over = (ground: string) => (isLight(ground) ? mix(ground, INK, 0.08) : mix(ground, WHITE, 0.13));
export const isRed = (c: string) => c === RED || c === '#74363A' || c === '#CC9895';
