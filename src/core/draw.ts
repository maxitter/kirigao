/**
 * 役割: 顔のデータ（Face）から、描く図形の列を組み立てる（純粋な関数）。100×100 の枠。
 *   絵は「色紙を切って重ねた絵」。グループ1つが紙1枚（each のときは図形1つが紙1枚）で、lift の分だけ下の紙に影を落とす。
 *   重ねる順・紙の浮き・座標・切り抜きは layers.ts の表（LAYERS）で決まる。ここでは、層ごとの図形を作って表の順に並べるだけ
 * 入出力: faceArt(face, { blink?, colors? }) → FaceArt
 *   bg: 背景の紙の色 / head・torso: 輪郭と肩のパス（clip の切り抜きに使う）/ headT: 頭の座標を枠に写す transform（head と hatY はこの中の座標）
 *   hatY: 帽子をかぶっているとき、髪を切り落とす高さ（これより上の髪は描かない）
 *   hatClip: 帽子より横へ広い髪のとき、hatY の横線の代わりに髪を切る形（枠の座標。帽子の角から丸く下りる。hatSide.ts）。無ければ hatY の横線で切る
 *   wrap・chinBeard: 点検が読む目じるし（首を包む服か・あご／ほおに紙のあるひげを選んでいるか）。描画は使わない
 *   groups: 下から順に重ねる（LAYERS の順。図形の無い層は入らない）。key = 層の名前 / t = SVG の transform / clip = 'face'（輪郭で切り抜く）・'torso'（肩の紙で切り抜く）・'hair'（hatY より下だけ描く。hatClip があればその形の中だけ）
 *     lift = 紙の浮き（影の強さ。省くと影なし）/ each = 図形1つずつを別の紙として影を付ける
 *     mask = この図形の形で切り抜いて描く（毛束を髪の土台の形に収める。t と同じ座標）
 *   blink: 目をとじた形で描く（まばたき）/ colors: 番号の代わりに使う色（palette.ts の FaceColors の一部。'#rrggbb'）
 *   layout(face) → 目・眉・鼻・口の置き場所（頭の座標）
 *   使い回し: 同じパーツ（同じ髪型と髪の色など）は1回だけ組み立てて使い回す（memo.ts）。覚えている間は、同じ顔には同じ FaceArt を返す。層は、組み立てに使った物（図形の配列・置き方・切り抜き）が同じ物のとき、同じ Group を返す（中身が同じでも、置き場所の計算が別なら、別の Group になることがある。描く結果は同じ）
 *     （描く側は「同じ物か」を見るだけで、描き直しを省ける）。返した FaceArt・Group・図形は書き換えない
 */
import type { Tuck } from './hatFringe.ts';
import { chinY, ears, headPath, HEAD_SX, HEAD_SY, HEAD_T, lobe, neck, NECKLINES, shoulders } from './base.ts';
import { PARTS } from './parts.ts';
import { ADJUST_PARTS, type Face } from './code.ts';
import { beard, BEARD_ROOM, bridge as bridgeOf, cheek, CHIN_MOLE_DX, earring, glassDown, glasses, glassInner, isChinMole, JAW_BEARDS, lines, lipFloor, lipLift, lipReach, COLLAR_BEARDS, mole, MOLE_GAP, MOLE_R, MOUTH_BEARDS, temple } from './details.ts';
import { brow, eye, EYE_CLOSED, mouth, nose } from './features.ts';
import { fill, mix, type Shape } from './geom.ts';
import { back, backDeep, coversEars, cradleOf, fitsHat, hasCrown, hasSides, movesTuft, seatFront, tuftBeside } from './hairBack.ts';
import { cradleCap, cradled, front, frontCap, isFlatFront, shaved } from './hairFront.ts';
import { BROW_DX, browFloor, dotFloor, mouthFloor, mouthReach, noseReach } from './fit.ts';
import { backFlow, frontFlow, plankFloor } from './hairFlow.ts';
import { hat } from './hats.ts';
import { LAYERS, type LayerKey } from './layers.ts';
import { hatSide } from './hatSide.ts';
import { underHat } from './hatUnder.ts';
import { hatPaper, seatOf } from './pattern/seat.ts';
import { matOf } from './bounds.ts';
import type { Mat } from './pattern/seatLine.ts';
import { throughRing } from './pattern/ringHair.ts';
import { bareT, HAIR_M, HAIR_T, HEAD_M } from './pattern/seatSpace.ts';
import { endOf } from './pattern/side.ts';
import { tucksIn } from './pattern/worn.ts';
import { HAT_ON_TOP, HAT_SITS, WORN_BACKS } from './pattern/wornData.ts';
import { memo } from './memo.ts';
import { hidesShavedSide, wornFace } from './pairs.ts';
import { BGS, CLOTH, COLOR_KEYS, FRAMES, hairTones, hexColor, skinTones, type FaceColors } from './palette.ts';
import { hoodFit } from './hoodFit.ts';
import { wear, wearEdges } from './wear.ts';

/** One layer: shapes that move together. */
export interface Group {
  key: LayerKey;
  t?: string;
  clip?: 'face' | 'hair' | 'torso';
  lift?: number;
  each?: boolean;
  mask?: Shape;
  shapes: Shape[];
}

/** A face as shapes and colors, before it becomes SVG. */
export interface FaceArt {
  bg: string;
  head: string;
  headT: string;
  torso: string;
  hatY: number | null;
  /** 帽子の横へ出る髪を丸く収める切り抜き（枠の座標。hatSide.ts）。あるときは、hatY の横線の代わりに、この形で髪を切る */
  hatClip?: string;
  /** 首を包む服（タートル・立ちえり・マフラー）を着ているか。点検 V10 が読む（描画は使わない） */
  wrap: boolean;
  /** あご・ほおに紙のあるひげを選んでいるか。点検 V11 が読む（描画は使わない。紙が消えた絵でも、選んだことが分かる） */
  chinBeard: boolean;
  groups: Group[];
}

const SCALES = [0.76, 0.84, 0.92, 1, 1.1, 1.2, 1.3];
const step = (v: number) => v - 3;
const r2 = (v: number) => Math.round(v * 100) / 100;
/** 小数2けたへ、上（y の小さい方）へ丸める。あごの限り・鼻と口の間を、丸めで割りこまない */
const up2 = (v: number) => Math.floor(v * 100 + 1e-6) / 100;
/** 小数2けたへ、下（y の大きい方）へ丸める */
const down2 = (v: number) => Math.ceil(v * 100 - 1e-6) / 100;

/** 鼻の下のはしと、口の上のはしの間に、あけておく高さ（頭の座標） */
export const FEATURE_GAP = 1.2;
/** めがねの大きさ（枠の座標で、どの向きにも同じ倍率） */
export const GLASS_S = 0.98;
/** めがねの中心は、目の高さからこれだけ下（頭の座標） */
export const GLASS_DY = 0.3;
/** めがねの下のふちと、口（口ひげがあれば、口ひげ）の上のふちの間に、これだけあける（頭の座標）。めがねは口・口ひげにかからない */
export const GLASS_GAP = 0.6;
/** 口ひげの上のはしは、鼻の下のはしより、これ以上上へ入らない（頭の座標）。鼻は口ひげの手前に重なるが、口ひげは鼻の下に見える */
export const LIP_UNDER_NOSE = 1.2;
/** 目の高さ・鼻の高さ（つまみの値 0〜6 → 頭の座標） */
const eyeAt = (v: number) => 54 + step(v) * 0.9;
const noseAt = (v: number) => 60.6 + step(v) * 0.8;
/** 目は、つまみのいちばん上より上へは押し上げない（つまみで行けない高さへ押しこんで、前髪・帽子の下に隠さない） */
export const EYE_TOP = eyeAt(0);
/** 鼻は、つまみのいちばん上より 1目盛り分上までしか押し上げない */
export const NOSE_TOP = noseAt(-1);
/** まゆの高さ（目の中心から。頭の座標）: つまみのまん中と、つまみ 1目盛りで動く量 */
const BROW_MID = -6.4;
const BROW_STEP = 0.8;
/**
 * まゆの高さ（目の中心から。頭の座標）。つまみを下げても、目に重ならない高さ（fit.ts の browFloor）で止まる。
 *   下げられる幅がつまみ 3目盛り分に足りない組では、その幅を 3目盛りに同じずつ分ける（途中の目盛りから動かなくなるつまみを作らない）
 */
export function browRise(face: Face): number {
  const at = step(face.browY);
  const plain = BROW_MID + at * BROW_STEP;
  if (!face.brow) return plain;
  const floor = browFloor(face.eye, face.brow, SCALES[face.eyeSize] * EYE_S, -step(face.eyeTilt) * 6, -step(face.browTilt) * 6);
  const room = floor - BROW_MID;
  if (at > 0 && room > 0 && room < 3 * BROW_STEP) return up2(BROW_MID + (room * at) / 3);
  return plain <= floor ? plain : up2(floor);
}
/**
 * 目・眉・鼻・口の置き場所（微調整を反映。頭の座標）。めがね・ほくろ・ひげもこれに合わせる。上から順に決めて、下の決まりが上の決まりを崩さない:
 *   ① 口と口ひげは、どの輪郭・どの微調整でもあごの中に収まる（あごのほくろを付けた顔・あごやほおにひげのある顔では、その分だけ上で止まる）
 *   ② めがねは、口・口ひげにかからない（口を下げ、足りない分は目と眉とめがねを EYE_TOP まで上げる）
 *   ③ 鼻と口は重ならない。口ひげは、鼻の下に見える（足りない分を、口を下へ・鼻を上へ、半分ずつ。鼻は NOSE_TOP まで）
 *   口ひげは、口の上のふちに合わせて置く（口が口ひげにかかる口では、口ひげを lipLift だけ上げる。①②③ は、上げたあとの口ひげで決める）
 *   ゆずる順: ②③ が、目・鼻を限りまで上げても足りない顔では、あごのほくろの分を返して、口をあごの限りまで下げる
 *     （ほくろの方が、口の下からよこへ動く。details.ts の mole）。目・鼻を、限りより上へ押し出さない
 *   まゆは、目（まぶた・まつ毛・大きさ・傾きこみ）に重ならない高さまでしか下がらない（browRise）
 *   動かした値は小数2けた。丸めは、いつも間を広げる向き
 */
export function layout(face: Face, rise = browRise(face)) {
  let eyeY = eyeAt(face.eyeY);
  const eyeDx = 11.6 + step(face.eyeGap) * 0.8;
  const noseS = SCALES[face.noseSize];
  const mouthS = SCALES[face.mouthSize];
  const reach = mouthReach(face.mouth);
  const [mouthUp, mouthDown, mouthHalf] = [reach.up * mouthS, reach.down * mouthS, reach.half * mouthS];
  /** 口ひげを上げる量（口の上のふちが口ひげにかかる口では、口ひげを口の上のふちまで上げる。details.ts の lipLift） */
  const lift = lipLift(face.beard, face.mouth, mouthS);
  /** 口ひげの上のはし（口の中心から。0 以下）。口ひげなしは 0 */
  const lipUp = lipReach(face.beard).up - lift;
  /** 口のかたまり（口と口ひげ）の上のはし */
  const unitUp = Math.min(mouthUp, lipUp);
  // ① あごの限り（hard）と、あごのほくろを付けた顔で口の下にほくろの分をあけた限り（soft）
  const hard = up2(Math.min(mouthFloor(face.shape, face.mouth, mouthS), lipFloor(face.shape, face.beard)));
  const forMole = isChinMole(face.mole) ? up2(dotFloor(face.shape, CHIN_MOLE_DX, MOLE_R) - MOLE_R - MOLE_GAP - mouthDown) : Infinity;
  // あご・ほおにひげのある顔では、口の下にひげの分をあける（ひげが口にかからず、あごに残る）
  const forBeard = JAW_BEARDS.includes(face.beard) ? up2(chinY(face.shape) - BEARD_ROOM - mouthDown) : Infinity;
  const soft = Math.min(hard, forMole, forBeard);
  let mouthY = up2(Math.min(67 + step(face.mouthY) * 0.8, soft));
  /** 口を by だけ下げる（floor まで） */
  const lower = (by: number, floor: number) => {
    mouthY = Math.max(mouthY, Math.min(floor, down2(mouthY + by)));
  };
  // ②
  const rim = (glassDown(face.glasses) * GLASS_S) / HEAD_SY;
  if (rim > 0) {
    const over = () => eyeY + GLASS_DY + rim + GLASS_GAP - (mouthY + unitUp);
    if (over() > 0) lower(over(), soft);
    if (over() > 0) eyeY = Math.max(EYE_TOP, up2(eyeY - over()));
    if (over() > 0) lower(over(), hard);
  }
  // ③ 鼻なしのときは動かさない
  let noseY = noseAt(face.noseY);
  const noseR = noseReach(face.nose);
  if (noseR.pts.length) {
    const lack = () => {
      const bottom = noseY + noseR.down * noseS;
      return Math.max(FEATURE_GAP - (mouthY + mouthUp - bottom), lipUp < 0 ? bottom - LIP_UNDER_NOSE - (mouthY + lipUp) : -Infinity);
    };
    if (lack() > 0) lower(lack() / 2, soft);
    if (lack() > 0) noseY = Math.max(NOSE_TOP, up2(noseY - lack()));
    if (lack() > 0) lower(lack(), soft);
    if (lack() > 0) lower(lack(), hard);
  }
  return {
    shape: face.shape,
    eyeY,
    eyeDx,
    eyeS: SCALES[face.eyeSize],
    eyeRot: -step(face.eyeTilt) * 6,
    browY: eyeY + rise,
    browDx: eyeDx + BROW_DX,
    browRot: -step(face.browTilt) * 6,
    noseY,
    noseS,
    mouthY,
    /** 口ひげを置く高さ（口の中心より lift だけ上） */
    lipY: r2(mouthY - lift),
    mouthS,
    mouth: face.mouth,
    mouthHalf,
    mouthDown,
    mouthUp,
    rimY: rim > 0 ? eyeY + GLASS_DY + rim : -Infinity,
  };
}

/** 頭の座標の中に置く（side=-1 は左右反転） */
const place = (x: number, y: number, rot: number, sx: number, side: 1 | -1, sy = sx) =>
  `${HEAD_T} translate(${r2(50 + side * x)} ${r2(y)}) rotate(${r2(side * rot)}) scale(${r2(side * sx)} ${r2(sy)})`;

/** かぶり物の置き方 t に、前髪に合わせたずらし（pattern/seat.ts の seatOf）を足す */
const seated = (t: string, seat: string | undefined) => (seat ? `${t} ${seat}` : t);
/** 層の座標（layers.ts の space）→ transform。part は部品ごとに決まる */
const SPACE = { frame: undefined, head: HEAD_T, hair: HAIR_T, part: undefined } as const;
/** かぶり物の下で動かす前髪の層（hatFringe.ts の lift）と、動かした置き方（量ごとに1回だけ作る） */
const FRONT_LAYERS: ReadonlySet<LayerKey> = new Set<LayerKey>(['hairShaved', 'hairFill', 'hairFront', 'hairFrontFlow', 'hairFrontFree']);
const lifted = new Map<string, string>();
function liftT(t: string, lift: number): string {
  const key = `${lift} ${t}`;
  let made = lifted.get(key);
  if (!made) lifted.set(key, (made = `translate(0 ${r2(-lift)}) ${t}`));
  return made;
}
/** かぶり物と前髪の組 → おさめ方（pattern/worn.ts。寸法と札で決まる） */
export const tuckOf = tucksIn(HAIR_M);
/** 帽子の横の丸い切り抜きの控え。鍵は前髪・うしろ髪・帽子（前髪のおさめ方は、前髪と帽子で決まる） */
const hatClips = new Map<number, string | undefined>();
export const EYE_S = 0.78;
/** めがねの大きさ（枠の座標での倍率）。レンズは頭の縦横比でつぶさない */
/** めがねの左右のふちの間に、鼻が見えるはばを必ずあける: 顔の中心から、ふちの内側のはしまで（線の太さを含む。頭の座標） */
export const NOSE_CLEAR = 1.6;

// ---- 部品ごとの組み立て（同じ引数なら、前に作った物をそのまま返す） ----
/** 置き場所を決めるパーツ（微調整と、口をあごの中に収める・たがいに重ねないための輪郭・鼻・口・めがね・ほくろ・ひげ）。layout が読むパーツと、いつも合わせる */
const LAYOUT_PARTS = [...ADJUST_PARTS, 'shape', 'nose', 'mouth', 'glasses', 'mole', 'beard'] as const;
/** 目・まゆの種類は、まゆの高さ（browRise）だけに効くので、種類ではなく高さを鍵にする（種類を替えても高さが同じなら、ほかの層を作り直さない） */
const mLayout = memo((rise: number, ...v: number[]) => layout(Object.fromEntries(LAYOUT_PARTS.map((part, i) => [part, v[i]])) as Face, rise));
type Spots = ReturnType<typeof layout>;
/** 図形の無い層（いつも同じ配列を返して、使い回しの鍵を変えない） */
const NONE: Shape[] = [];
const mBack = memo(back);
const mBackFlow = memo(backFlow);
const mHat = memo(hat);
/** かぶり物の紙を、奥のふちと、手前に分ける */
const mRing = memo((papers: Shape[], inner: number): [Shape[], Shape[]] => [papers.slice(0, inner), papers.slice(inner)]);
/** 髪が王冠の中から上へ出るか（髪型と置き方が同じなら同じ） */
const rings = new Map<string, boolean>();
const mWear = memo(wear);
const NO_EDGES = [0, 0] as const;
const mNeck = memo(neck);
const mTorso = memo((neckline: keyof typeof NECKLINES, body: string, drop: number): Shape[] => [fill(shoulders(neckline, drop), body)]);
const mEars = memo(ears);
const mHead = memo((shape: number, skin: string): Shape[] => [fill(headPath(shape), skin)]);
const mShaved = memo(shaved);
const mMarks = memo((cheekKind: number, blush: string, lineKind: number, shade: string, L: Spots): Shape[] => [...cheek(cheekKind, blush, L.eyeY), ...lines(lineKind, shade, L)]);
const mMole = memo(mole);
const mBeard = memo(beard);
const mMouth = memo(mouth);
/** くちびるだけ（えくぼをのぞく）。口の両わきをおおうひげ（details.ts の MOUTH_BEARDS）と重ねるとき */
const mLips = memo((kind: number, c: string) => mouth(kind, c).filter((s) => s.o === undefined));
const mNose = memo(nose);
const mGlasses = memo(glasses);
/** レンズの色とつる（目と前髪の下に描く） */
const mLens = memo((arm: Shape[], tint: Shape[]): Shape[] => [...arm, ...tint]);
const mEye = memo(eye);
const BLINK: ReturnType<typeof eye> = { r: EYE_CLOSED, l: undefined };
const mBrow = memo(brow);
const mFront = memo(front);
const mCradled = memo(cradled);
const mCradleCap = memo(cradleCap);
/** 頭の上の玉の横へ出したはね毛（前髪ぴょこ。hairBack.ts の tuftBeside） */
const mTuft = memo(tuftBeside);
// 髪は頭より少し大きく描くので、生えぎわにすき間が出ないよう、同じ形を頭の大きさで下に敷く
const mFrontFill = memo((list: Shape[]): Shape[] => list.filter((sh) => sh.o === undefined));
/** 穴の中を髪の色の1枚でうめた帽子（穴のある帽子だけ。hats.ts の holeFill）。前髪の分け目・毛束・影を穴にのぞかせない */
const mHoleFill = memo((cap: Shape[], d: string, hair: string): Shape[] => [fill(d, hair), ...cap]);
const mFrontFlow = memo(frontFlow);
/** 前髪の毛束の紙。横をおろしたうしろ髪とは、つなぎの紙でつなぐ（つなぎの高さは、前髪をずらした分だけもどす） */
const flowUnder = (kind: number, backKind: number, tuck: Tuck | undefined, hair: string, layer: string, thick: boolean, shape: number, cradle = 0) => {
  const joined = coversEars(backKind);
  return mFrontFlow(kind, hair, layer, joined, joined ? backKind : 0, thick, joined ? (tuck?.lift ?? 0) / HAIR_M[3] : 0, joined || endOf(kind).thin ? shape : 0, cradle);
};
/** かぶり物の下で作り直す前髪の層（hatUnder.ts） */
const mUnder = memo((frontKind: number, hatKind: number, backKind: number, tuck: Tuck, hair: string, layer: string, thick: boolean, shape: number, low: boolean, cradle: number) =>
  underHat({ front: frontKind, hat: hatKind, back: backKind }, tuck, hair, layer, (kind) => flowUnder(kind, backKind, tuck, hair, layer, thick, shape, kind === frontKind ? cradle : 0), low, cradle));
const mEarring = memo(earring);
/** めがねの置き場所と、部品ごとの transform（space が part の層） */
const mSpots = memo((L: Spots, kind: number, r: number, frame: string) => {
  const at: Partial<Record<LayerKey, string>> = {
    beardLip: place(0, L.lipY, 0, 1, 1),
    beardLipFlow: place(0, L.lipY, 0, 1, 1),
    mouth: place(0, L.mouthY, 0, L.mouthS, 1),
    nose: place(0, L.noseY, 0, L.noseS, 1),
    eyeR: place(L.eyeDx, L.eyeY, L.eyeRot, L.eyeS * EYE_S, 1),
    eyeL: place(L.eyeDx, L.eyeY, L.eyeRot, L.eyeS * EYE_S, -1),
    browR: place(L.browDx, L.browY, L.browRot, 1, 1),
    browL: place(L.browDx, L.browY, L.browRot, 1, -1),
  };
  // めがねをかけていない顔では、めがねの置き場所を求めない
  if (!kind) return { at, bridge: NONE, temple: NONE };
  // 目の間が狭くても、左右のふちの間を NOSE_CLEAR あける（ふちがまん中で重なって、鼻を覆わない）
  const lensR = (r * GLASS_S) / HEAD_SX;
  const gx = Math.max(L.eyeDx + 0.2, (glassInner(kind) * GLASS_S) / HEAD_SX + NOSE_CLEAR);
  const gy = L.eyeY + GLASS_DY;
  const glassAt = (side: 1 | -1) => place(gx, gy, 0, GLASS_S / HEAD_SX, side, GLASS_S / HEAD_SY);
  at.lensR = at.glassesR = glassAt(1);
  at.lensL = at.glassesL = glassAt(-1);
  const bridge = bridgeOf(kind, frame, gx - lensR, gy);
  // つるの長さは、レンズの中心と顔のふちの位置で決まる
  return { at, bridge, temple: temple(kind, frame, L.shape, gx, gy, GLASS_S / HEAD_SX, GLASS_S / HEAD_SY) };
});
/** 層1つ。中身（図形の配列・置き方・切り抜き）が同じなら、同じ Group を返す */
const mGroup = memo(
  (key: LayerKey, t: string | undefined, clip: Group['clip'], lift: number | undefined, each: boolean | undefined, mask: Shape | undefined, shapes: Shape[]): Group => ({ key, t, clip, lift, each, mask, shapes }),
  4000,
);

/** 組み立てた顔の控え（同じ顔には同じ FaceArt を返す）。鍵は、全パーツの番号を区切って並べた物（保存用の ID は、範囲の外の番号で桁がずれるので使わない） */
const ARTS = new Map<string, FaceArt>();
const ARTS_MAX = 600;
function artKey(face: Face, blink: boolean, own: Partial<FaceColors>): string {
  let key = blink ? 'b' : 'o';
  for (const [part] of PARTS) key += `,${face[part]}`;
  for (const k of COLOR_KEYS) if (own[k]) key += `;${k}${own[k]}`;
  return key;
}

export function faceArt(picked: Face, opt: { blink?: boolean; colors?: Partial<FaceColors> } = {}): FaceArt {
  const face = wornFace(picked);
  const own: Partial<FaceColors> = {};
  for (const k of COLOR_KEYS) if (opt.colors?.[k]) own[k] = hexColor(opt.colors[k]);
  const id = artKey(face, opt.blink === true, own);
  const kept = ARTS.get(id);
  if (kept) return kept;
  const art = build(face, opt.blink === true, own);
  if (ARTS.size >= ARTS_MAX) {
    let drop = ARTS_MAX >> 1;
    for (const k of ARTS.keys()) {
      ARTS.delete(k);
      if (--drop <= 0) break;
    }
  }
  ARTS.set(id, art);
  return art;
}

function build(face: Face, blink: boolean, own: Partial<FaceColors>): FaceArt {
  const { skin, shade, blush, nose, lip } = skinTones(face.skin, own.skin);
  const { hair, deep, layer, brow } = hairTones(face.hairColor, own.hair);
  const frame = own.glasses ?? FRAMES[face.glassesColor];
  const L = mLayout(browRise(face), ...LAYOUT_PARTS.map((part) => face[part]));
  const h = mHat(face.hat, own.hat ?? CLOTH[face.hatColor]);
  const tuck = tuckOf(face.hat, face.front);
  // 頭の上に玉があるつんつん: 毛先を玉の左右へ分ける（はちまき・王冠の上に立つ毛も。毛先をしまう・おさえるかぶり物では、分けない）
  const cradle = !tuck || HAT_SITS[face.hat] === 'band' || HAT_SITS[face.hat] === 'ring' ? cradleOf(face.back, face.front) : 0;
  // 帽子の高さに合わせて形を作る髪型（雲のふち）にだけ、帽子が髪を切る高さを髪の座標で渡す（ほかの髪型は、帽子を替えても同じ紙）
  const b = mBack(face.back, hair, deep, h.hatY !== null && fitsHat(face.back) ? r2((HEAD_M[3] * h.hatY + HEAD_M[5] - HAIR_M[5]) / HAIR_M[3]) : null, seatFront(face.back, face.front, cradle), plankFloor(face.back, face.shape));
  const behind = backDeep(face.back, hair, deep);
  // うしろに布のある服（パーカー）は、肩に下がる束の外に布が細く残る時、輪のうしろにしまう（hoodFit.ts が測る。ほかは 0 = 控えの鍵は増えない）
  const w = mWear(face.wear, own.wear ?? CLOTH[face.wearColor], face.shape, hoodFit(face.wear, face.back, face.shape));
  // えりの高さを使うのは COLLAR_BEARDS のひげだけ（高いえり・切りこみとの間に首を細く残さない）。ほかの顔では求めない（使わない値は 0 で渡す。控えの鍵も増えない）
  const [hem, dip] = COLLAR_BEARDS.includes(face.beard) ? wearEdges(face.wear, face.shape) : NO_EDGES;
  const bd = mBeard(face.beard, hair, L.mouthY, face.shape, hem, dip, face.beard ? face.mouth : 0, face.beard ? L.mouthS : 1, face.beard ? skin : hair);
  const g = mGlasses(face.glasses, frame);
  const spots = mSpots(L, face.glasses, g.r, frame);
  const lens = mLens(spots.temple, g.tint);
  const e = blink ? BLINK : mEye(face.eye);
  const br = mBrow(face.brow, brow);
  const hairClip = h.hatY === null ? undefined : ('hair' as const);
  const [lx, ly] = lobe(face.ear, face.shape);
  // 横をおろしたうしろ髪（耳をかくす髪）と重ねるときは、前髪の横の先をうしろ髪の横の面へつなぐ（hairFlow.ts の JOIN）
  const joined = coversEars(face.back);
  // ベリーショート（26）は頭に沿ってうすい。頭の上にうしろ髪の面があるとき・かぶり物があるときは、ほかの前髪と同じ厚みにする（奥の濃い髪をふちにのぞかせない）
  const thin = endOf(face.front).thin === true;
  const thick = joined || (thin && (hasCrown(face.back) || face.hat !== 0));
  // 毛束に渡す輪郭: つなぎの紙がある組と、ベリーショート（26。もみあげの先を輪郭ごとの顔のふちで終える）だけ。ほかは 0（控えを分けない）
  const flowShape = joined || thin ? face.shape : 0;
  // 上の髪に低い形を持つ前髪（ツーブロック。札 low）は、うしろ髪の頭の面も深い帽子も無い顔だけ、頭に沿う低い形で描く（hairFront.ts の low）。深くかぶらない物（かざり・帯。h.hatY が null）は、低い髪に合わせて置く（pattern/seat.ts・hats.ts の lowFront）。
  //   頭の面・深い帽子があれば、ほかの前髪と同じ高さ（ベリーショートの thick と同じ考え）
  const low = endOf(face.front).low === true && !thick && h.hatY === null && !hasCrown(face.back);
  // かぶり物の下で作り直す前髪（しまう・別の前髪の絵を借りる・上をおさえる。hatUnder.ts）。無ければ選んだ前髪をそのまま描く
  const under = tuck && mUnder(face.front, face.hat, face.back, tuck, hair, layer, thick, flowShape, low, cradle);
  const bangs = under?.kind ?? face.front;
  const plainFront = under?.front ?? (cradle ? mCradled(cradle, hair, thick) : undefined) ?? mFront(bangs, hair, layer, thick, WORN_BACKS[face.back] === 'frizz', low);
  const turn = movesTuft(face.back, bangs);
  const hairFront = turn ? mTuft(plainFront, turn) : plainFront;
  const flow = flowUnder(bangs, face.back, tuck, hair, layer, thick, flowShape, cradle);

  // 層ごとの図形。並び・影・座標・切り抜きは layers.ts の表で決まる（ここでは決めない）
  const sheets: Record<LayerKey, Shape[]> = {
    hairBehind: b.behind,
    hairBehindFlow: mBackFlow(face.back, behind, mix(behind, hair, 0.5)),
    hairTail: b.tail,
    hatBehind: h.behind,
    wearBehind: w.behind,
    neck: mNeck(skin, w.drop),
    beardNeck: bd.neck,
    wearUnder: w.under,
    torso: mTorso(w.neckline, w.body, w.drop),
    wearOn: w.on,
    wear: w.front,
    hairShoulder: b.shoulder,
    // 耳は「見せる」か「かくす」か: かくす髪型・ヘッドホンでは、耳の紙を置かない（ふちから切れはしがのぞかない）
    ears: coversEars(face.back) || h.overEars ? NONE : mEars(face.ear, skin, shade),
    head: mHead(face.shape, skin),
    hairShaved: hidesShavedSide(face) ? NONE : mShaved(under?.shaved ?? bangs, skin, hair, under?.tone ?? under?.shaved ?? bangs),
    cheek: mMarks(face.cheek, blush, face.line, shade, L),
    mole: mMole(face.mole, L),
    beardOut: bd.out,
    beardOutFlow: bd.outFlow,
    beard: bd.jaw,
    beardFlow: bd.flow,
    beardLip: bd.lip,
    beardLipFlow: bd.lipFlow,
    mouth: (MOUTH_BEARDS.includes(face.beard) ? mLips : mMouth)(face.mouth, lip),
    nose: mNose(face.nose, nose),
    lensR: lens,
    lensL: lens,
    eyeR: e.r,
    eyeL: e.l ?? e.r,
    browR: br,
    browL: br,
    hairFill: mFrontFill(hairFront),
    hairFront,
    hairFrontFlow: under?.on ?? flow.on,
    hairFrontFree: under?.free ?? flow.free,
    hairOver: b.over,
    // ヘッドホンは、耳と耳かざりをおおう（耳の紙が無いのに、耳かざりだけが宙に浮かない）
    earring: h.overEars ? NONE : mEarring(face.earring, lx, ly),
    glassesR: g.frame,
    glassesL: g.frame,
    bridge: spots.bridge,
    hat: h.front,
  };
  // 頭の横に髪の面が無いとき、帽子・髪かざりは BARE_T（頭の大きさ）で描く。髪の大きさのままだと、頭から浮く・頭より大きく見える
  //   深くかぶらない物: 頭の紙より外へふくらまない髪（なし・坊主・ソフトモヒカン）か、横を刈った髪（てっぺんの髪にのる物はのぞく。wornData.ts の HAT_ON_TOP）で、うしろ髪も頭の上に無い
  //   深くかぶる帽子: 帽子の下に描く前髪が頭の紙より外へふくらまず（なし・坊主。ツーブロック・ソフトモヒカンも、深い帽子の下では坊主と同じ形の髪の面だけになる。hatUnder.ts）、うしろ髪が帽子の高さに無い（なし・えりあし・えりあし長め）
  const bare = h.hatY === null ? (isFlatFront(face.front) || (sheets.hairShaved.length > 0 && !HAT_ON_TOP[face.hat])) && !hasCrown(face.back) : isFlatFront(bangs) && !hasSides(face.back);
  // 前髪に合わせた置き方（髪の外のふちまで帯を広げる・髪かざりを髪の中へ。pattern/seat.ts）
  const seat = seatOf(face.hat, face.front, coversEars(face.back), hasCrown(face.back), low, bare);
  // 深い帽子の下のツーブロック・ソフトモヒカン（under.tone）は、頭の上に髪がある。穴からは髪が見える
  if (bare && h.bareFront) sheets.hat = under?.tone !== undefined && h.bareHoleFill ? mHoleFill(h.bareFront, h.bareHoleFill, hair) : h.bareFront;
  if (!bare && h.holeFill && hairFront.length > 0) sheets.hat = mHoleFill(h.front, h.holeFill, hair);
  // 低いツーブロックに沿わせた帯（hats.ts の lowFront）
  if (low) sheets.hat = hatPaper(h, bare, low);
  const hatT = seated(bare ? bareT(h.bareLift) : HAIR_T, seat);
  // 王冠: 髪が輪の中から上へ出る顔では、奥のふちを髪のうしろへ回す（pattern/ringHair.ts）
  if (h.inner) {
    const key = `${face.hat} ${face.front} ${face.back} ${hatT}`;
    let through = rings.get(key);
    if (through === undefined) rings.set(key, (through = throughRing([sheets.hat.slice(0, h.inner), matOf(hatT) as Mat], [[hairFront, HAIR_M], [b.behind, HAIR_M]])));
    if (through) [sheets.hatBehind, sheets.hat] = mRing(sheets.hat, h.inner);
  }
  const groups: Group[] = [];
  for (const d of LAYERS) {
    // 毛束の層は、髪の土台（最初のパスの形。おだんご等の丸は土台ではない）で切り抜く。土台が無ければ描かない
    // 土台から下へ垂れる層（毛先）は、土台の上の輪郭より下だけに描く（頭の上や横から飛び出さない）
    // 紙の無い層では、切り抜く形も求めない（毛先の無い前髪で、毛先を収める形を作らない）
    const shapes = sheets[d.key];
    if (shapes.length === 0) continue;
    const mask = d.base ? sheets[d.base].find((sh) => sh.k === 'p') : d.under ? cradle ? mCradleCap(cradle, thick) : frontCap(bangs, thick) : undefined;
    if ((d.base || d.under) && !mask) continue;
    const cut = (d.key === 'hairFrontFlow' || d.key === 'hairFrontFree' ? under?.masks?.[d.key] : undefined) ?? mask;
    const at = d.space === 'part' ? spots.at[d.key] : d.key === 'hat' || d.key === 'hatBehind' ? hatT : SPACE[d.space];
    const t = at && tuck?.lift && FRONT_LAYERS.has(d.key) ? liftT(at, tuck.lift) : at;
    groups.push(mGroup(d.key, t, d.clip === 'underHat' ? hairClip : d.clip, d.lift || undefined, d.each, cut, shapes));
  }
  // 帽子より横へ広い髪は、帽子の角から丸く収める（髪型と帽子が同じなら同じ形。組ごとに1回だけ求める）
  let hatClip: string | undefined;
  if (h.hatY !== null && h.hemX !== undefined && !bare) {
    const key = (face.front * 100 + face.back) * 100 + face.hat;
    if (!hatClips.has(key)) hatClips.set(key, hatSide(groups, HEAD_M[3] * h.hatY + HEAD_M[5], HAIR_M[0] * h.hemX + HAIR_M[4]));
    hatClip = hatClips.get(key);
  }
  return { bg: own.background ?? BGS[face.bg], head: headPath(face.shape), headT: HEAD_T, torso: shoulders(w.neckline, w.drop), hatY: h.hatY, hatClip, wrap: w.wrap, chinBeard: JAW_BEARDS.includes(face.beard), groups };
}
