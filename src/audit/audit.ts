/**
 * 役割: 似顔絵の「組み合わせの点検」。パーツをどう組み合わせても絵が破綻しないことを、画素に塗り分けて（auditPaint.ts）機械的に確かめる（純粋な関数）。
 * 入出力:
 *   check(art, painted?) → Violation[] … 決まり V1〜V12 に反する所。無ければ空。painted を省くと、この中で paint(art) する（枠の全部を res = 2 で塗った物を渡す）
 *     粗い格子（res = 2）で疑わしい所を見つけたら、その決まりだけを細かい格子で測り直す（V3・V4 の首は res = 4 で全体を、V5 の上に紙がかかっている物は、小さい物と下限を割るかもしれない物だけ、その場所を res = 8 で）
 *     太さ 0.5（格子の1画素）より細いすき間は、res = 2 では1画素も出ないことがある。はじめから細かい格子で見るときは、paint(art, 4) を渡す
 *     Violation … rule（決まり）/ where（枠の座標 [x, y]。反している所の1点）/ detail（何がどうなっているか。数字つき）
 *   RULES … 決まりの名前と説明（V1〜V12）
 *   combos(base = BASE) → Combo[] … 点検する組み合わせ（集合 A〜W。SETS に、集合ごとの説明）。種類の数は PARTS から取る
 *     全パーツの総当たりではない（数が多すぎる）。互いに重なるパーツの組を総当たりにし、それ以外の交わりは、おまかせ（I）で確かめる
 *   diceFaces(kinds?) → Face[] … 集合 I の顔。種類の数を渡すと、その数の時の列を作り直す（控えとの比べに使う）
 *     Combo … set（集合）/ label（替えたパーツ。「front 3 × back 8」）/ parts（替えたパーツの名前）/ face
 *   paint・Painted も、ここから読める（auditPaint.ts の物）
 *   見る人から見て、枠の右側（x ≥ 50）の耳・目を「右」と呼ぶ（layers.ts の eyeR などと同じ）
 */
import { PARTS } from '../core/parts.ts';
import { paint, pixelsOf, raster, regions, type Box, type Painted, type Region } from './auditPaint.ts';
import { ADJUST_PARTS, BASE, countOf, NEUTRAL, type Face, type FacePart } from '../core/code.ts';
import { glassDown, LIP_BEARDS } from '../core/details.ts';
import type { FaceArt } from '../core/draw.ts';
import { fill } from '../core/geom.ts';
import { hasCrown } from '../core/hairBack.ts';
import { TOP } from '../core/hairFront.ts';
import type { LayerKey } from '../core/layers.ts';

export { paint, type Painted } from './auditPaint.ts';

// ---- しきい値（面積の単位は、res = 2 のときの画素。0.5 × 0.5 の升目） ----
/** V2: 耳の見えている割合が、これ以下なら「隠れている」・これ以上なら「見えている」 */
export const EAR_HIDDEN = 0.04;
export const EAR_SHOWN = 0.5;
/** V2: 割合は、細かい格子（FINE = 4）で決める。粗い格子で、耳が一部でも隠れていれば、塗り直す（小さい耳は、粗い格子の1列で割合が2割以上ぶれる） */
/**
 * V3: 髪・帽子に囲まれた背景の穴で、面積が GAP_MIN 以上・GAP_MAX 未満の物を違反にする（大きい物は、しっぽと頭の間のような、わざと空けた余白）。
 *   面積は、細かい格子（FINE = 4）で測る。粗い格子では、囲まれた穴が1画素でもあれば（面積 GAP_MAX の2倍未満）、細かい格子で塗り直して確かめる
 *   （粗い格子は、穴の面積を大きめにも小さめにも数える。2枚の紙の間のとがったすき間の先が、つぶれて穴に見えることもある）
 */
export const GAP_MIN = 2;
export const GAP_MAX = 20;
/**
 * V4: 見えている耳のかたまりの面積が、SLIVER_MIN 以上・SLIVER_MAX 未満なら切れはし（1〜2 画素は、ふちの丸めの差なので数えない）。
 *   面積は、細かい格子（FINE = 4）で測る。粗い格子は、小さいかたまりを大きめにも数える（1.1 × 1.1 が 9 画素になる）ので、
 *   粗い格子で SLIVER_MAX の SLIVER_AGAIN 倍より小さいかたまりが1つでもあれば、細かい格子で塗り直して確かめる
 */
export const SLIVER_MIN = 3;
export const SLIVER_MAX = 6;
export const SLIVER_AGAIN = 3;
/**
 * V4: 顔から離れた首のかたまり（面積 NECK_BIT_MIN 以上）で、太さがどこも STRIP_THICK 以下（res = 2 の画素。2 画素 = 枠の 1）の物は、細い線（ひげとえりの間に、線のように残った首など）。それより太い首は、見えていてよい。
 *   太さは、向きに関係なく測る（どの画素からも、首でない画素まで STRIP_THICK の半分以内）。面積と太さは、細かい格子（FINE = 4）で測る
 */
export const STRIP_THICK = 2;
export const NECK_BIT_MIN = 2;
/**
 * V5: 見えている割合の下限（まとめて数える層, 下限, 重なってよい層, かくれてよい層）。
 *   重なってよい層: めがねは鼻にのる／口と鼻は、ひげの手前。重なってよい層の下でも、SEEN_MIN 以上は実際に見えていること（すっかり覆われたら、選んだ物が無いのと同じ）
 *   かくれてよい層: 実物でも、その下の物が見えなくなる紙（ひげの下のほくろ）。この紙の下の画素は、数えない
 */
export const SEEN_MIN = 0.3;
/**
 * V5: 粗い格子は、ふちの画素の分だけ、見えている割合を数えちがう（細い物・小さい物ほど大きい）。上に紙がかかっている物（となりの画素まで見る）は、その場所だけを細かい格子（SMALL_RES）で塗り直して測る。
 *   塗り直しを省くのは、面積が SMALL_MAX より大きくて、割合をいちばん悪く見積もっても（ふちの1辺につき、画素の半分ずつ、かくれた所が広く・見えている所が狭い）下限を割らない物だけ
 */
export const SMALL_MAX = 80;
export const SMALL_RES = 8;
export const VISIBLE_MIN: readonly (readonly [readonly LayerKey[], number, (readonly LayerKey[])?, (readonly LayerKey[])?])[] = [
  // 目: 埋める紙（前髪・帽子など）が隠してよいのは4割まで。めがねのふち・眉は、目のふちにかかってよい（全部を数えても SEEN_MIN 以上は見える。目の芯にかからないことは、置き場所の式と audit.test の「目の芯」で確かめる）
  [['eyeR'], 0.6, ['browR', 'browL', 'glassesR', 'glassesL', 'bridge']],
  [['eyeL'], 0.6, ['browR', 'browL', 'glassesR', 'glassesL', 'bridge']],
  [['mouth'], 0.9],
  [['nose'], 0.9, ['glassesR', 'glassesL', 'bridge']],
  [['glassesR'], 0.85],
  [['glassesL'], 0.85],
  [['earring'], 0.85],
  [['hat'], 0.97],
  [['beard', 'beardFlow', 'beardOut', 'beardOutFlow', 'beardLip', 'beardLipFlow'], 0.6, ['mouth', 'nose']],
  [['mole'], 0.9, [], ['beardOut', 'beardOutFlow', 'beard', 'beardFlow', 'beardLip', 'beardLipFlow']],
];
/** V9: 口の紙が、あご・ほおのひげの紙にのっている面積が、これ以上なら違反（口のまわりは肌を残す。口の中にひげが見えない） */
export const MOUTH_ON_BEARD_MIN = 1;
/** V10: あごの紙が、肩の紙にのっている面積が、これ以上なら違反（顔が服にじかにのると、首が無く見える） */
export const CHIN_ON_TORSO_MIN = 2;
/**
 * V10: あごのふちのすぐ下に、首がこれだけ続けて見えること（枠の座標。まん中から左右 NECK_SEEN_X までの、どの列でも。首の紙は左右 10 まで）。
 *   えりのある服（シャツ・ブレザー・スーツ）の「まる」の輪郭で 5.5。体は、輪郭に合わせてこれ以上になるように下げてある（base.ts の NECK_GIVE）。
 *   首を包む服（art.wrap）では確かめない。あごの下へのびるひげ（beardOut・beardNeck）は、首と同じに数える（ひげが首をかくすのは自然）
 */
export const NECK_SEEN_MIN = 3.5;
export const NECK_SEEN_X = 8;
/** V8: 顔の紙の外へ出た面積が、これ以上なら違反 */
export const FACE_OUT_MIN = 2;
/** V6: 髪の輪郭から出た毛先の面積が、これ以上なら違反 */
export const FREE_OUT_MIN = 2;
/** V6: 髪の座標で、これより下（y が大きい。こめかみより下）は、輪郭の外へ出てよい（顔の横に垂れる毛先）。それでも、横は FREE_OUT_X まで（髪の輪郭のいちばん広い所 79.5 より 4.5 外。左は、左右を返した所） */
export const FREE_OUT_Y = 43;
export const FREE_OUT_X = 84;

/** V3 で外す、身につけるもの（めがねの縁の中の背景などは、すき間ではない） */
const WORN: readonly LayerKey[] = ['earring', 'glassesR', 'glassesL', 'bridge', 'lensR', 'lensL'];
/** V3 で、穴を囲んでいたら違反にする紙（髪と帽子）。肌・服・しっぽ・帽子のうしろ側が囲みに入るすき間（耳と髪の間・おさげと首の間・しっぽと頭の間・はちまきの結び目の内側）は、自然な余白 */
const HAIRY: readonly LayerKey[] = ['hairBehind', 'hairBehindFlow', 'hairShoulder', 'hairOver', 'hairShaved', 'hairFill', 'hairFront', 'hairFrontFlow', 'hairFrontFree', 'hat'];
/** V8 で、顔の紙の中に収まっていること（顔に付ける物） */
const ON_FACE: readonly LayerKey[] = ['cheek', 'mole', 'beardLip', 'mouth', 'nose', 'eyeR', 'eyeL', 'browR', 'browL'];
/** V4 で、首とひとつながりに数える肌の紙（同じ色なので、あごの下の首は切れはしに見えない） */
const SKIN: readonly LayerKey[] = ['neck', 'head'];
/** V9 で、口がのってはいけないひげ（口ひげは、口のすぐ上に付くので入れない） */
const JAW_BEARD: readonly LayerKey[] = ['beard', 'beardOut'];
/** V10 で、あごの下の首をかくしてよいひげ */
const NECK_BEARD: readonly LayerKey[] = ['beardOut', 'beardOutFlow', 'beardNeck'];
/** V11 で、あごのふちまで届いているかを見るひげの紙（首にかかる紙 beardNeck は、服のうしろ・あごの下にあるので数えない） */
const CHIN_BEARD: readonly LayerKey[] = ['beard', 'beardOut'];
/** V11: あごのまん中（±CHIN_REACH_X）のどの列でも、ひげの紙のいちばん下が、顔の紙のいちばん下からこれ以内（枠の座標） */
export const CHIN_REACH_MAX = 0.75;
export const CHIN_REACH_X = 0.5;
/**
 * V12: 帽子の高さで切った髪の切り口。帽子で切らずに塗った髪と比べて、「切ったのでできたふち」を見る。
 *   (a) 角のある水平な切り口（左右べつ）: 切り口がほぼ水平（高さの差 FLAT_CUT_RISE 未満）のまま幅 FLAT_CUT_MIN 以上続き、
 *       そのすぐ外（CORNER_REACH 以内）で、髪のふちが CORNER_FALL 以上落ちる（か、髪が終わる）。箱のように切れて見える。
 *       丸く下りる切り口は、帽子の角の近くでほぼ水平でも、その外で急に落ちないので出ない
 *   (b) 帽子の下のすき間: 丸い切り抜きで削った所（横線で切ったなら髪が残っていた所）が、帽子の紙のすぐ下に見えている。面積 HAT_POCKET_MIN 以上。
 *       帽子が髪より横へ張り出しているのに、その下で髪を丸く下げると、帽子と髪の間に背景や肌がくさび形にのぞく（丸く下げてよいのは、上に帽子がかぶさらない所だけ）。
 *       板が大きく張り出す帽子（角帽）の下の広いあき・帽子から下がる飾り（房の玉）の下のあきは、削った所が帽子にじかにふれないので出ない
 *   (a) の幅・高さは、細かい格子（FINE = 4）で決める。粗い格子は、1画素ぶんゆるく見て（高さの差・落ちる量を 1画素ゆるめる）、
 *   疑わしい絵だけを細かい格子で塗り直す（粗い格子は、高さ 0.3 の差を 1画素 = 0.5 と数えて、水平な切り口を途中で切ってしまう）。
 *   (b) の面積は、8倍の格子（POCKET_FINE）で決める。それより粗い格子で 1画素でもすき間があれば、8倍で塗り直す（そのときは (a) も8倍で測る）
 *   （すき間は幅 0.25 に満たないくさび形になる。4倍では、面積 0.36 のすき間と 0.1 のすき間が、どちらも 2画素に見えた）。
 *   しきい値のすぐ近く（幅 FLAT_CUT_MIN の前後）の絵は、4倍と8倍の格子で結果が変わりうる（点検の外）
 */
export const FLAT_CUT_MIN = 2.5;
export const FLAT_CUT_RISE = 0.5;
export const CORNER_REACH = 1.5;
export const CORNER_FALL = 2;
export const HAT_POCKET_MIN = 1;
/** すき間は細い（幅が 0.25 に満たない）ことがあり、4倍の格子でも数えそこねる（数えすぎる）。1画素でもあれば、この細かさで塗り直して面積を決める */
const POCKET_FINE = 8;
/** V7 で、顔の紙にのってはいけない髪 */
const NOT_ON_FACE: readonly LayerKey[] = ['hairBehind', 'hairBehindFlow', 'hairTail', 'hairShoulder', 'hairOver'];

export type Rule = 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6' | 'V7' | 'V8' | 'V9' | 'V10' | 'V11' | 'V12';
export const RULES: Record<Rule, string> = {
  V1: '宙に浮く紙が無い',
  V2: '耳は「見せる」か「隠す」か',
  V3: '髪と帽子の面に、小さな穴が無い',
  V4: '耳と首の切れはしが無い',
  V5: '選んだ物が見える',
  V6: '前髪の毛先は、髪の輪郭から上・外へ出ない',
  V7: '顔の紙にのる髪は、前髪だけ',
  V8: '目・眉・鼻・口・ほくろ・しわは、顔の紙の中',
  V9: '口は、あご・ほおのひげの紙にのらない',
  V10: 'あごは肩の紙にのらない。あごの下に首が見える',
  V11: 'あご・ほおのひげは、あごのまん中で あごのふちまで届く（消えない・途切れない）',
  V12: '帽子の横に、髪の水平な切り口が見えない',
};
export interface Violation {
  rule: Rule;
  where: [number, number];
  detail: string;
}

const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;

/** 髪の輪郭の内側と、その下（髪の座標）。V6 で、毛先がはみ出してよい範囲。置き場所ごとに1回だけ塗る */
const roofs = new Map<string, Uint8Array>();
function roof(t: string | undefined, res: number): Uint8Array {
  const key = `${res}|${t}`;
  let m = roofs.get(key);
  if (!m) {
    const right = TOP.replace(/^M/, 'L');
    // 右半分（上の中心 → 右のこめかみ → まん中の下）と、それを左右反転した左半分
    const half = `M50 ${FREE_OUT_Y} ${right} Z`;
    const under = `M${100 - FREE_OUT_X} ${FREE_OUT_Y} H${FREE_OUT_X} V500 H${100 - FREE_OUT_X} Z`;
    m = raster([fill(half, '#000'), fill(under, '#000')], t, res);
    const left = raster([fill(half, '#000')], `${t ?? ''} translate(100 0) scale(-1 1)`, res);
    for (let p = 0; p < m.length; p++) if (left[p]) m[p] = 1;
    roofs.set(key, m);
  }
  return m;
}

/** V3・V4 の首を測る、細かい格子（これより粗い格子で疑わしい所を見つけたら、この細かさで塗り直す） */
const FINE = 4;
/** 小さい物を塗り直す範囲は、左上と一辺をこの倍数にそろえる（同じ範囲の控えが効く） */
const BOX_STEP = 4;
/** 測り直すときに、1つだけ流す決まり */
type Part = 'V2' | 'V3' | 'neck' | 'ear' | 'V12';

export function check(art: FaceArt, painted: Painted = paint(art), only?: Part): Violation[] {
  const { res, size, keys, masks, top } = painted;
  const found: Violation[] = [];
  const fine = res < FINE;
  /** 細かい格子で、決まり1つだけを測り直す */
  const again = (part: Part, at = FINE) => found.push(...check(art, paint(art, at), part));
  /** しきい値の面積（res = 2 の画素）→ この格子の画素 */
  const area = (v: number) => v * (res / 2) ** 2;
  const maskOf = (key: LayerKey): Uint8Array | undefined => masks[keys.indexOf(key)];
  const has = (list: readonly LayerKey[]) => keys.map((k) => list.includes(k));

  /** 画素の集まりを代表する1点（重心にいちばん近い画素）を、枠の座標で。p は、その画素を塗った格子 */
  const spot = (px: readonly number[], p: Painted = painted): [number, number] => {
    const { size, res, box } = p;
    if (!px.length) return [50, 50];
    let [cx, cy] = [0, 0];
    for (let k = 0; k < px.length; k++) {
      cx += px[k] % size;
      cy += Math.floor(px[k] / size);
    }
    cx /= px.length;
    cy /= px.length;
    let best = px[0];
    let min = Infinity;
    for (let k = 0; k < px.length; k++) {
      const d = ((px[k] % size) - cx) ** 2 + (Math.floor(px[k] / size) - cy) ** 2;
      if (d < min) [min, best] = [d, px[k]];
    }
    return [box.x + ((best % size) + 0.5) / res, box.y + (Math.floor(best / size) + 0.5) / res];
  };
  const add = (rule: Rule, px: readonly number[], detail: string, p: Painted = painted) => found.push({ rule, where: spot(px, p), detail });
  /** 画素の集まりで、上に見えている層の内訳（多い順に3つ） */
  const covers = (px: readonly number[], p: Painted = painted) => {
    const count = new Map<string, number>();
    for (const q of px) count.set(keys[p.top[q]] ?? '背景', (count.get(keys[p.top[q]] ?? '背景') ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([key, n]) => `${key} ${n}`).join('・');
  };

  /** いくつかの面を合わせた画素（重なりは1回だけ） */
  const union = (list: readonly Uint8Array[]) => {
    if (!list.length) return [];
    const seen = list[0].length === scratch.length ? scratch : new Uint8Array(list[0].length);
    const px: number[] = [];
    for (const m of list) for (const p of pixelsOf(m)) if (!seen[p]) px.push((seen[p] = 1) && p);
    for (const p of px) seen[p] = 0;
    return px;
  };
  const scratch = new Uint8Array(top.length);
  /** 画素のとなり（上下左右）で、inside でない画素 */
  const around = (px: readonly number[], inside: (q: number) => boolean) => {
    const out: number[] = [];
    for (const p of px) {
      const x = p % size;
      for (const q of [x > 0 ? p - 1 : -1, x < size - 1 ? p + 1 : -1, p - size, p + size]) if (q >= 0 && q < top.length && !inside(q)) out.push(q);
    }
    return out;
  };
  const head = maskOf('head');
  if (only === 'V2') v2();
  else if (only === 'V3') v3();
  else if (only === 'neck') neckBits();
  else if (only === 'ear') earBits();
  else if (only === 'V12') v12();
  else {
    v1();
    v2();
    v3();
    earBits();
    neckBits();
    v5();
    v6();
    v7();
    v8();
    v9();
    v10();
    v11();
    v12();
  }
  return found;

  // V1: 全部の紙を合わせて、1つながり（上下左右でふれている画素だけを、つながっていると数える。角だけでふれる画素をつなぐと、斜めのすき間を見のがす）
  function v1() {
    const any = new Int16Array(top.length);
    for (let p = 0; p < top.length; p++) if (top[p] >= 0) any[p] = 1;
    const pieces = regions(any, size, false, (id) => id === 1).sort((a, b) => b.area - a.area);
    for (const piece of pieces.slice(1)) {
      const px = piece.pixels();
      const inside = keys.filter((_, i) => px.some((p) => masks[i][p]));
      add('V1', px, `宙に浮いた紙（${inside.join('・')}）面積 ${px.length} 画素`);
    }
  }

  // V2: 耳は、見せるか隠すか
  function v2() {
    const ears = maskOf('ears');
    if (!ears) return;
    const earId = keys.indexOf('ears');
    // 耳かざりは耳に付ける物: 耳たぶの上にのっていても、耳をかくす物には数えない
    const earringId = keys.indexOf('earring');
    for (const [name, right] of [['右', true], ['左', false]] as const) {
      const out: number[] = [];
      for (const p of pixelsOf(ears)) if (!head?.[p] && p % size >= size / 2 === right) out.push(p);
      if (!out.length) continue;
      const hidden = out.filter((p) => top[p] !== earId && top[p] !== earringId);
      const shown = 1 - hidden.length / out.length;
      // 粗い格子では、決めない（どちらの耳も、細かい格子で測り直す）
      if (fine && hidden.length > 0 && shown > 0) return again('V2');
      if (shown > EAR_HIDDEN && shown < EAR_SHOWN) add('V2', out.filter((p) => top[p] === earId), `${name}の耳が半端に見えている ${pct(shown)}（${out.length - hidden.length} / ${out.length} 画素。隠しているのは ${covers(hidden)}）`);
    }
  }

  // V3: 髪と帽子の面に、小さな穴が無い（身につけるものは除いて見る）
  function v3() {
    const worn = has(WORN);
    const hairy = has(HAIRY);
    const bodies = masks.filter((_, i) => !worn[i]);
    const solid = new Int16Array(top.length);
    for (let p = 0; p < top.length; p++) if (top[p] >= 0 && (!worn[top[p]] || bodies.some((m) => m[p]))) solid[p] = 1;
    // 粗い格子では、囲まれた穴を広めに拾って（1画素から・上限の2倍まで）、細かい格子で測り直す
    const [min, max] = fine ? [1, area(GAP_MAX) * 2] : [area(GAP_MIN), area(GAP_MAX)];
    for (const gap of regions(solid, size, false, (id) => id === 0)) {
      if (gap.edge || gap.area < min || gap.area >= max) continue;
      const px = gap.pixels();
      const rim = around(px, (q) => !solid[q]);
      // 囲んでいる紙が、髪と帽子だけ（身につけるものの下の紙で見る）
      const under = (q: number) => (worn[top[q]] ? keys.findLastIndex((_, i) => !worn[i] && masks[i][q]) : top[q]);
      // しっぽと頭の間は自然な余白。しっぽの紙だけに囲まれた穴は、しっぽに開いた穴
      if (!rim.every((q) => hairy[under(q)]) && !rim.every((q) => keys[under(q)] === 'hairTail')) continue;
      if (fine) return again('V3');
      add('V3', px, `髪・帽子に囲まれた背景の穴 面積 ${gap.area} 画素（1単位 ${res} 画素の格子。囲んでいるのは ${covers(rim)}）`);
    }
  }

  // V4: 耳と首の切れはしが無い
  /** 見えている肌の紙の種類: 1 = 耳・2 = 首と顔 */
  function skinKinds() {
    const earLayer = keys.indexOf('ears');
    const skin = has(SKIN);
    const kind = new Int16Array(top.length);
    for (let p = 0; p < top.length; p++) kind[p] = top[p] < 0 ? 0 : top[p] === earLayer ? 1 : skin[top[p]] ? 2 : 0;
    return kind;
  }
  function earBits() {
    const ring = keys.indexOf('earring');
    const pieces = regions(skinKinds(), size, true, (id) => id === 1);
    // 粗い格子で、小さい耳のかたまりが1つでもあれば、細かい格子で測り直す
    if (fine && pieces.some((piece) => piece.area < area(SLIVER_MAX) * SLIVER_AGAIN)) return again('ear');
    const sliver = (piece: Region) => piece.area >= area(SLIVER_MIN) && piece.area < area(SLIVER_MAX);
    const bits = pieces.filter(sliver).map((piece) => piece.pixels());
    // 耳かざりの輪の中に見える耳（全部の画素が、輪の紙に囲まれた穴の中）は、切れはしではない。耳かざりのとなりにあるだけの耳は、切れはしと数える
    const inRing = new Uint8Array(top.length);
    if (bits.length && ring >= 0) for (const hole of regions(Int16Array.from(masks[ring]), size, false, (id) => id === 0)) if (!hole.edge) for (const q of hole.pixels()) inRing[q] = 1;
    const lost = bits.filter((px) => !px.every((q) => inRing[q]));
    if (lost.length) add('V4', lost[0], `耳の切れはしが ${lost.length} 個（面積 ${lost.map((px) => px.length).join('・')} 画素。1単位 ${res} 画素の格子）`);
  }
  // 首は、顔の紙とひとつながりなら切れはしではない（ひげ・服に挟まれて、首だけが細く残った所を拾う。面積が大きくても、細い帯なら拾う）
  function neckBits() {
    const neckLayer = keys.indexOf('neck');
    if (neckLayer < 0) return;
    /** どの画素からも、首でない画素までこの距離（画素）以内なら、細い帯 */
    const reach = (STRIP_THICK * res) / 4 + 0.5;
    const span = Math.ceil(reach);
    const thin = (px: readonly number[]) => {
      const set = new Set(px);
      return px.every((p) => {
        const [x, y] = [p % size, Math.floor(p / size)];
        for (let dy = -span; dy <= span; dy++) {
          for (let dx = -span; dx <= span; dx++) {
            if (dx * dx + dy * dy > reach * reach) continue;
            const [qx, qy] = [x + dx, y + dy];
            if (qx < 0 || qy < 0 || qx >= size || qy >= size || !set.has(qy * size + qx)) return true;
          }
        }
        return false;
      });
    };
    const bits = regions(skinKinds(), size, true, (id) => id === 2)
      .map((piece) => piece.pixels())
      .filter((px) => px.every((p) => top[p] === neckLayer) && thin(px));
    if (!bits.length) return;
    // 粗い格子で、顔から離れた細い首が1画素でもあれば、細かい格子で測り直す
    if (fine) return again('neck');
    const lost = bits.filter((px) => px.length >= area(NECK_BIT_MIN));
    if (lost.length) add('V4', lost[0], `首の細い切れはしが ${lost.length} 個（面積 ${lost.map((px) => px.length).join('・')} 画素。1単位 ${res} 画素の格子。となりは ${covers(around(lost[0], (q) => top[q] === neckLayer))}）`);
  }

  // V5: 選んだ物が見える
  function v5() {
    // 層はあるのに、1画素も描かれていない紙（切り抜きで全部消えた・小さすぎて見えない）。図形のある層の全部で見る。同じ組のほかの紙が見えていても、その紙は無いのと同じ
    // 帽子をかぶって切り落とした髪（切らなければ描かれる）は、実物でも帽子の中に入るので、数えない
    const empty = (p: Painted, i: number) => !pixelsOf(p.masks[i]).length && !pixelsOf(p.marks[i]).length;
    const inHat = (g: FaceArt['groups'][number]) => g.clip === 'hair' && art.hatY !== null && !empty(paint({ ...art, groups: [{ ...g, clip: undefined }] }, res), 0);
    const lost = art.groups.map((g, i) => empty(painted, i) && !inHat(g));
    if (lost.includes(true)) found.push({ rule: 'V5', where: [50, 50], detail: `${keys.filter((_, i) => lost[i]).join('・')} が、1画素も描かれていない（切り抜きで消えたか、小さすぎる）` });
    for (const [group, min, over, under] of VISIBLE_MIN) {
      const mine = has(group);
      const allowed = has(over ?? []);
      const natural = has(under ?? []);
      if (!mine.includes(true) || mine.some((m, i) => m && lost[i])) continue;
      const ids = keys.map((_, i) => i).filter((i) => mine[i]);
      const upper = Math.max(...ids);
      const name = group.filter((k) => keys.includes(k)).join('・');
      /** 埋める紙: この物より上の層のうち、重なってよい物でも・実物でかくれる物でもない層。その上に重なってよい紙（めがねのふち）が見えている所でも、下で埋める紙が覆っていれば、隠れた所に数える */
      const fills = keys.map((_, j) => j).filter((j) => j > upper && !mine[j] && !allowed[j] && !natural[j]);
      /** 格子 p での見え方。半透明の印（無精ひげなど）も、この層の物として数える。印は、上に不透明な紙が重なった所だけが隠れる */
      const count = (p: Painted) => {
        const drawn = union(ids.flatMap((i) => [p.masks[i], p.marks[i]]));
        const px = drawn.filter((q) => !natural[p.top[q]]);
        const hidden: number[] = [];
        const covered: number[] = [];
        for (const q of px) {
          if (p.top[q] <= upper || mine[p.top[q]]) continue;
          covered.push(q);
          if (!allowed[p.top[q]] || fills.some((j) => p.masks[j][q])) hidden.push(q);
        }
        return { drawn, px, hidden, covered };
      };
      let view = painted;
      let got = count(view);
      // 粗い格子の数えちがいで、下限を割るかもしれない物は、その場所だけを細かい格子で塗り直す
      /** 上の紙ととなり合う辺（この物の画素の、すぐ外に上の紙が見えている所） */
      const touching = around(got.drawn, () => false).filter((q) => top[q] > upper && !mine[top[q]]);
      const touched = got.drawn.length > got.px.length || got.covered.length > 0 || touching.length > 0;
      /** 画素の集まりの、ふちの辺の数 */
      const rim = (px: readonly number[]) => {
        const set = new Set(px);
        return around(px, (q) => set.has(q)).length;
      };
      /** 割合の、いちばん悪い見積もり: 本当のふちは、画素のふちの辺から画素の半分までずれうる（角では縦にも横にも。辺の半分に、角の分として辺の 1/4 を足す） */
      const worst = (away: readonly number[], beside: number) => {
        const off = new Set(away);
        const left = got.px.filter((q) => !off.has(q));
        const least = Math.max(0, left.length - rim(left) * 0.75);
        const most = away.length + (rim(away) + beside) * 0.75;
        return least / (least + most || 1);
      };
      const doubt = () => got.drawn.length <= area(SMALL_MAX) || worst(got.hidden, touching.filter((q) => !natural[top[q]] && (!allowed[top[q]] || fills.some((j) => masks[j][q]))).length) < min || worst(got.covered, touching.length) < SEEN_MIN;
      if (res < SMALL_RES && touched && doubt()) {
        const xs = got.drawn.map((q) => q % size);
        const ys = got.drawn.map((q) => Math.floor(q / size));
        const snap = (v: number, up: boolean) => (up ? Math.ceil(v / BOX_STEP) : Math.floor(v / BOX_STEP)) * BOX_STEP;
        const [x0, y0] = [snap(Math.min(...xs) / res - 1, false), snap(Math.min(...ys) / res - 1, false)];
        const box: Box = { x: x0, y: y0, span: Math.max(snap((Math.max(...xs) + 1) / res + 1, true) - x0, snap((Math.max(...ys) + 1) / res + 1, true) - y0) };
        const small = paint(art, SMALL_RES, box, Math.min(...ids));
        const redo = count(small);
        if (redo.drawn.length) [view, got] = [small, redo];
      }
      // 実物でもかくれる紙の下に、すっかり入っている（ひげの下のほくろ）
      if (!got.px.length) continue;
      const shown = 1 - got.hidden.length / got.px.length;
      const seen = 1 - got.covered.length / got.px.length;
      const grid = `1単位 ${view.res} 画素の格子`;
      if (shown < min) add('V5', got.hidden, `${name} の見えている割合 ${pct(shown)}（${pct(min)} 以上。${grid}。隠しているのは ${covers(got.hidden, view)}）`, view);
      else if (seen < SEEN_MIN) add('V5', got.covered, `${name} が、重なってよい紙にほとんど覆われている。実際に見えている割合 ${pct(seen)}（${pct(SEEN_MIN)} 以上。${grid}。覆っているのは ${covers(got.covered, view)}）`, view);
    }
  }

  // V6: 前髪の毛先は、髪の輪郭から上・外へ出ない。前髪の土台・うしろ髪に重なっている所は、数えない（同じ髪の紙の上では、飛び出して見えない）
  function v6() {
    const free = maskOf('hairFrontFree');
    if (!free) return;
    const room = roof(art.groups[keys.indexOf('hairFrontFree')].t, res);
    const [front, behind] = [maskOf('hairFront'), maskOf('hairBehind')];
    const out: number[] = [];
    for (const p of pixelsOf(free)) if (!room[p] && !front?.[p] && !behind?.[p]) out.push(p);
    if (out.length >= area(FREE_OUT_MIN)) add('V6', out, `前髪の毛先が、髪の輪郭の外へ出ている 面積 ${out.length} 画素`);
  }

  // V7: 顔の紙にのる髪は、前髪だけ
  function v7() {
    if (!head) return;
    const banned = has(NOT_ON_FACE);
    const on: number[] = [];
    for (const p of pixelsOf(head)) if (banned[top[p]]) on.push(p);
    if (on.length) add('V7', on, `前髪でない髪が、顔の紙にのっている（${covers(on)}）面積 ${on.length} 画素`);
  }

  // V8: 顔に付ける物は、顔の紙の中
  function v8() {
    if (!head) return;
    const headAt = keys.indexOf('head');
    for (const key of ON_FACE) {
      const i = keys.indexOf(key);
      if (i < 0) continue;
      // ほっぺ・ほくろの層は顔の紙で切り抜くので、切り抜く前の形で見る。ほっぺ・そばかす（半透明の印）は、ふちで切れてよい。ほくろ・しわ（不透明）は、切れてはいけない
      const g = art.groups[i];
      const whole = key === 'cheek' || key === 'mole';
      /** 格子 p で、顔の紙の外へ出ている画素 */
      const outOf = (p: Painted) => {
        const list = whole ? [raster(g.shapes.filter((sh) => sh.o === undefined || sh.o >= 1), g.t, p.res, p.box)] : [p.masks[i], p.marks[i]];
        return union(list).filter((q) => !p.masks[headAt][q]);
      };
      let view = painted;
      let out = outOf(view);
      // 粗い格子は、はみ出しの面積を大きめにも小さめにも数える。1画素でも出ていれば、その場所だけを細かい格子で測り直す（下限は、同じ広さ）
      if (out.length > 0 && res < SMALL_RES) {
        const xs = out.map((q) => q % size);
        const ys = out.map((q) => Math.floor(q / size));
        const snap = (v: number, up: boolean) => (up ? Math.ceil(v / BOX_STEP) : Math.floor(v / BOX_STEP)) * BOX_STEP;
        const [x0, y0] = [snap(painted.box.x + Math.min(...xs) / res - 1, false), snap(painted.box.y + Math.min(...ys) / res - 1, false)];
        const span = Math.max(snap(painted.box.x + (Math.max(...xs) + 1) / res + 1, true) - x0, snap(painted.box.y + (Math.max(...ys) + 1) / res + 1, true) - y0);
        view = paint(art, SMALL_RES, { x: x0, y: y0, span }, Math.min(i, headAt));
        out = outOf(view);
      }
      if (out.length >= FACE_OUT_MIN * (view.res / 2) ** 2) add('V8', out, `${key} が、顔の紙の外へ出ている 面積 ${out.length} 画素（1単位 ${view.res} 画素の格子）`, view);
    }
  }

  // V9: 口は、あご・ほおのひげの紙にのらない
  function v9() {
    const mouthAt = keys.indexOf('mouth');
    const beards = JAW_BEARD.map((key) => keys.indexOf(key)).filter((i) => i >= 0);
    if (mouthAt < 0 || !beards.length) return;
    const on = union([masks[mouthAt], painted.marks[mouthAt]]).filter((q) => beards.some((i) => masks[i][q] || painted.marks[i][q]));
    if (on.length >= area(MOUTH_ON_BEARD_MIN)) add('V9', on, `口が、ひげの紙にのっている 面積 ${on.length} 画素`);
  }

  // V12: 帽子の横に、髪の水平な切り口が見えない・帽子と髪の間にすき間が見えない（決まりは冒頭の定数の説明）
  function v12() {
    if (art.hatY === null) return;
    const hairs = art.groups.map((g, i) => (g.clip === 'hair' ? i : -1)).filter((i) => i >= 0);
    if (!hairs.length) return;
    const free = paint({ ...art, groups: hairs.map((i) => ({ ...art.groups[i], clip: undefined })) }, res, painted.box);
    const hairAt = new Uint8Array(keys.length);
    for (const i of hairs) hairAt[i] = 1;
    const frontMost = Math.max(...hairs);
    const hatAt = keys.indexOf('hat');
    const seenHair = (q: number) => top[q] >= 0 && hairAt[top[q]] === 1;
    /** 切られて無くなった髪の所で、髪より手前の紙が重なっていない（背景・肌・うしろの紙が見えている） */
    const bare = (q: number) =>
      top[q] <= frontMost && !seenHair(q) && !hairs.some((i) => masks[i][q] || painted.marks[i][q]) && (free.masks.some((m) => m[q]) || free.marks.some((m) => m[q]));

    // (b) 丸い切り抜きで削った所（横線で切った絵には髪があった所）のうち、帽子の紙のすぐ下から続けて見えている画素を集める
    if (art.hatClip && hatAt >= 0) {
      const flatCut = paint({ ...art, hatClip: undefined, groups: hairs.map((i) => art.groups[i]) }, res, painted.box);
      const lost = (q: number) =>
        top[q] <= frontMost && !seenHair(q) && !hairs.some((i) => masks[i][q] || painted.marks[i][q]) && (flatCut.masks.some((m) => m[q]) || flatCut.marks.some((m) => m[q]));
      const pocket: number[] = [];
      for (let x = 0; x < size; x++) {
        let under = false;
        for (let y = 0; y < size; y++) {
          const q = y * size + x;
          if (top[q] === hatAt) under = true;
          else if (under && lost(q)) pocket.push(q);
          else under = false;
        }
      }
      if (res < POCKET_FINE && pocket.length > 0) return again('V12', POCKET_FINE);
      if (pocket.length >= area(HAT_POCKET_MIN)) add('V12', pocket, `帽子のすぐ下に、丸く削った髪の すき間が見える 面積 ${pocket.length} 画素`);
    }

    // (a) 列ごとの「切り口の高さ」（見えている髪の画素で、すぐ上が切られて見えている所）と「髪のいちばん上」
    const cutRow = new Int32Array(size).fill(-1);
    const hairTop = new Int32Array(size).fill(-1);
    for (let q = 0; q < top.length; q++) {
      if (!seenHair(q)) continue;
      const x = q % size;
      const y = (q - x) / size;
      if (hairTop[x] < 0) hairTop[x] = y;
      if (cutRow[x] < 0 && y > 0 && bare(q - size)) cutRow[x] = y;
    }
    const mid = (50 - painted.box.x) * res;
    // 粗い格子では、高さの差・落ちる量を 1画素ゆるめて疑わしい絵をさがし、細かい格子で決める
    const slack = fine ? 1 : 0;
    const [minCols, reach, fall, rise] = [Math.ceil(FLAT_CUT_MIN * res) - slack, Math.ceil(CORNER_REACH * res), CORNER_FALL * res - slack, FLAT_CUT_RISE * res + slack];
    let suspect = false;
    for (const dir of [-1, 1]) {
      // まん中から外へ。x0 = この向きのいちばん内の列
      const inSide = (x: number) => (dir < 0 ? x < mid : x >= mid);
      let hit: number[] | null = null;
      for (let a = dir < 0 ? Math.ceil(mid) - 1 : Math.ceil(mid); a >= 0 && a < size && !hit; a += dir) {
        if (cutRow[a] < 0 || !inSide(a)) continue;
        let [lo, hi, b] = [cutRow[a], cutRow[a], a];
        while (b + dir >= 0 && b + dir < size && cutRow[b + dir] >= 0) {
          const [nlo, nhi] = [Math.min(lo, cutRow[b + dir]), Math.max(hi, cutRow[b + dir])];
          if (nhi - nlo >= rise) break;
          [lo, hi, b] = [nlo, nhi, b + dir];
        }
        if (Math.abs(b - a) + 1 < minCols) continue;
        // 水平な区間のすぐ外で、髪のふちが急に落ちる・髪が終わる
        for (let k = 1; k <= reach; k++) {
          const x = b + k * dir;
          if (x < 0 || x >= size || hairTop[x] < 0 || hairTop[x] - cutRow[b] >= fall) {
            hit = [];
            for (let c = a; c !== b + dir; c += dir) hit.push(cutRow[c] * size + c);
            break;
          }
        }
      }
      if (hit && fine) suspect = true;
      else if (hit) add('V12', hit, `帽子の横で、髪が 水平に切れて見える（幅 ${hit.length / res}）`);
    }
    if (suspect) again('V12');
  }

  // V11: あご・ほおのひげは、あごのまん中であごのふちまで届く（選んだひげが消えていない・口をよける穴で途切れていない）
  function v11() {
    if (!art.chinBeard || !head) return;
    const beards = CHIN_BEARD.map((key) => keys.indexOf(key)).filter((i) => i >= 0);
    const paper = (q: number) => beards.some((i) => masks[i][q] || painted.marks[i][q]);
    const { box } = painted;
    const [x0, x1] = [Math.round((50 - CHIN_REACH_X - box.x) * res), Math.round((50 + CHIN_REACH_X - box.x) * res)];
    const lost: number[] = [];
    const reach = Math.round(CHIN_REACH_MAX * res);
    for (let x = Math.max(0, x0); x < Math.min(size, x1); x++) {
      let low = size - 1;
      while (low >= 0 && !head[low * size + x]) low--;
      if (low < 0) continue;
      // あごのふち（顔の紙のいちばん下）の上下 CHIN_REACH_MAX 以内に、ひげの紙があるか（ふちより上で途切れた紙も、ふちから下へ離れた紙も、届いていない）
      let near = false;
      for (let y = Math.max(0, low - reach); y <= Math.min(size - 1, low + reach) && !near; y++) near = paper(y * size + x);
      if (!near) lost.push(low * size + x);
    }
    if (lost.length) add('V11', lost, beards.length ? `あごのまん中で、ひげが あごのふちまで届いていない（${lost.length} 列）` : '選んだ あごのひげの紙が無い');
  }

  // V10: あごは肩の紙にのらない。あごの下に首が見える
  function v10() {
    const [torsoAt, neckAt] = [keys.indexOf('torso'), keys.indexOf('neck')];
    if (!head) return;
    // 首を包まない服なのに、首の紙が無い（首が消えた絵を、見のがさない。肩の紙が無い絵でも見る）
    if (!art.wrap && neckAt < 0) {
      add('V10', Array.from(pixelsOf(head)), '首を包まない服なのに、首の紙が無い');
      return;
    }
    if (torsoAt >= 0) {
      const on: number[] = [];
      for (const p of pixelsOf(head)) if (masks[torsoAt][p]) on.push(p);
      if (on.length >= area(CHIN_ON_TORSO_MIN)) add('V10', on, `あごの紙が、肩の紙にのっている 面積 ${on.length} 画素`);
    }
    if (art.wrap) return;
    // 列ごとに、あごのふち（顔の紙のいちばん下）のすぐ下から、首（か、首をかくすひげ）が NECK_SEEN_MIN だけ続けて見えるか
    const hidden = has(NECK_BEARD);
    const { box } = painted;
    const [x0, x1] = [Math.round((50 - NECK_SEEN_X - box.x) * res), Math.round((50 + NECK_SEEN_X - box.x) * res)];
    const need = Math.round(NECK_SEEN_MIN * res);
    const lost: number[] = [];
    for (let x = Math.max(0, x0); x < Math.min(size, x1); x++) {
      let y = size - 1;
      while (y >= 0 && !head[y * size + x]) y--;
      if (y < 0 || y + need >= size) continue;
      for (let k = 1; k <= need; k++) {
        const q = (y + k) * size + x;
        if (top[q] !== neckAt && !hidden[top[q]]) lost.push(q);
      }
    }
    if (lost.length) add('V10', lost, `あごのふちの下に、首が ${NECK_SEEN_MIN} 続けて見えない（${covers(lost)} が かかっている）面積 ${lost.length} 画素`);
  }
}

// ---- 組み合わせ ----
export interface Combo {
  set: string;
  label: string;
  parts: FacePart[];
  face: Face;
}
/** 集合と、その説明（combos が返す集合は、これで全部） */
export const SETS: Record<string, string> = {
  A: '前髪 × うしろ髪',
  B: 'うしろ髪 × 輪郭 × 耳',
  C: '前髪 × 輪郭',
  D: '前髪・うしろ髪 × 帽子',
  E: '前髪 × めがね × 目の高さ',
  F: 'うしろ髪 × 耳 × 耳かざり',
  G: '輪郭・うしろ髪 × 服',
  H: '輪郭・口の高さ × ひげ',
  I: 'おまかせ（全パーツを乱数で）',
  J: '頭の横に髪の無い頭 × 前髪 × 帽子',
  K: 'うしろ髪 × 帽子 × 耳かざり',
  L: '輪郭 × ひげ × 服・口',
  M: '輪郭 × 目・眉・鼻・口・ほっぺ・ほくろ・しわ × 微調整の端',
  N: 'めがね × 鼻 × 目の間隔・目の高さ・鼻の大きさ・鼻の高さ（口が鼻を押し上げるときも）',
  O: 'めがね × 口 × 輪郭（目がいちばん下・口がいちばん上で いちばん大きい）',
  P: 'ほくろ（口のよこ・あご）× 口 × 輪郭 × 口の大きさ・高さの端／ほくろ（目の下・ほお）× めがね × 輪郭 × 目の高さ・間隔の端',
  Q: '口ひげ × めがね × 鼻 × 目・口・鼻の高さと鼻の大きさの端／口ひげ × めがね × 口（目の間が狭い・目が下・口が上・鼻が大きく下）／口ひげ × 輪郭 × 口の大きさ・高さの端',
  R: 'ほくろ（口のよこ）× めがね × 輪郭 × 口／ほくろ（目の下・ほお）× めがね × 輪郭 × 大きい口（目の間が狭い）／ほくろ（目の下）× 目 × 目の大きさ・傾き・間隔の端／あごのほくろ × めがね（下のふちの高さがちがう物の全部）× 輪郭 × 口',
  S: '押し合う物の連鎖: 輪郭 × 口ひげ × めがね × ほくろ（なし・あご）× 口 × 口の大きさ・目の高さの端',
  T: '目がいちばん上: 前髪 × 目 × 目の大きさ・間隔・傾きの端 × めがね',
  U: '眉・めがねのふちと目: 目 × 目の大きさの端 × 眉（いちばん下）× 眉の傾きの端 × めがね',
  W: 'ひげ × 口 × 口の高さ・大きさの端 × 輪郭／ひげ × 大きい口 × めがね・大きい鼻（口を下へ押す）× 輪郭',
};
/** 集合 I の人数と、乱数の種 */
const RANDOM_FACES = 3000;
const RANDOM_SEED = 20261224;

const all = (part: FacePart) => Array.from({ length: countOf(part) }, (_, i) => i);
/** 横へ広いうしろ髪: ロングウェーブ・アフロ・パーマ・ソバージュ（帽子より横へ出る） */
const WIDE_BACKS = [8, 18, 19, 35];
/** 微調整の、最小・既定・最大 */
const ends = (part: (typeof ADJUST_PARTS)[number]) => [0, NEUTRAL, countOf(part) - 1];

export function combos(base: Face = BASE): Combo[] {
  const list: Combo[] = [];
  const add = (set: string, change: Partial<Face>, name = '') => {
    const parts = Object.keys(change) as FacePart[];
    list.push({ set, label: name + parts.map((part) => `${part} ${change[part]}`).join(' × '), parts, face: { ...base, ...change } });
  };
  /** 書いたパーツの値を、全部の組で替える */
  const cross = (set: string, axes: Partial<Record<FacePart, number[]>>) => {
    let rows: Partial<Face>[] = [{}];
    for (const [part, values] of Object.entries(axes)) rows = rows.flatMap((row) => values.map((v) => ({ ...row, [part]: v })));
    for (const row of rows) add(set, row);
  };
  cross('A', { front: all('front'), back: all('back') });
  cross('B', { front: [3], back: all('back'), shape: all('shape'), ear: all('ear') });
  cross('C', { front: all('front'), back: [0, 3], shape: all('shape') });
  cross('D', { front: all('front'), back: [3], hat: all('hat') });
  cross('D', { front: [3], back: all('back'), hat: all('hat') });
  // 横へ広い前髪（つんつん・くるくる・かきあげ）× 横へ広いうしろ髪（アフロ・パーマ・ソバージュ・ロングウェーブ）× 帽子（帽子の横に髪の切り口が見えない）
  cross('D', { front: [14, 18, 35], back: WIDE_BACKS, hat: all('hat') });
  cross('E', { front: all('front'), glasses: all('glasses'), eyeY: ends('eyeY') });
  cross('F', { front: [3], back: all('back'), ear: all('ear'), earring: all('earring') });
  cross('G', { back: [0], shape: all('shape'), wear: all('wear') });
  cross('G', { front: [3], back: all('back'), wear: all('wear') });
  cross('H', { shape: all('shape'), beard: all('beard') });
  cross('H', { mouthY: ends('mouthY'), beard: all('beard') });
  // 頭の横に髪の面が無い頭（髪かざりを頭に合わせて縮める）
  cross('J', { front: all('front'), back: all('back').filter((kind) => !hasCrown(kind)), hat: all('hat') });
  // 耳をおおう帽子・髪と、耳かざり
  cross('K', { back: all('back'), hat: all('hat'), earring: all('earring') });
  // ひげ × 服（えりの高さ）× 輪郭（あごの高さ）。大きく開いた口を、下の端まで動かしても
  cross('L', { shape: all('shape'), beard: all('beard'), wear: all('wear') });
  cross('L', { shape: all('shape'), beard: all('beard'), mouth: [2], mouthY: [NEUTRAL, countOf('mouthY') - 1], mouthSize: [NEUTRAL, countOf('mouthSize') - 1] });
  // 顔に付ける物を、微調整の端まで動かす
  const [lo, hi] = [0, countOf('mouthY') - 1];
  cross('M', { shape: all('shape'), mouth: all('mouth'), mouthY: [lo, NEUTRAL, hi], mouthSize: [lo, hi] });
  cross('M', { shape: [0, 8], mouth: all('mouth'), mouthY: [lo, NEUTRAL, hi], mouthSize: [lo, hi], nose: [1, 8], noseY: [hi], noseSize: [hi] });
  cross('M', { nose: all('nose'), noseY: [lo, NEUTRAL, hi], noseSize: [lo, NEUTRAL, hi], mouth: [0, 2, 8], mouthY: [lo], mouthSize: [hi] });
  cross('M', { shape: all('shape'), cheek: all('cheek'), eyeY: [lo, NEUTRAL, hi] });
  cross('M', { shape: all('shape'), mole: all('mole'), eyeY: [lo, hi], eyeGap: [lo, hi], mouthY: [lo, hi] });
  cross('M', { shape: all('shape'), line: all('line'), eyeY: [lo, hi], eyeGap: [lo, hi], noseY: [lo, hi] });
  cross('M', { shape: all('shape'), eye: all('eye'), eyeY: [lo, hi], eyeGap: [lo, hi], eyeSize: [lo, hi], eyeTilt: [lo, hi] });
  cross('M', { shape: all('shape'), brow: all('brow'), browY: [lo, NEUTRAL, hi], browTilt: [lo, hi], eyeGap: [lo, hi] });
  // めがねのふちが、鼻を覆わない（目の間が狭い・目が低い・鼻が高い・大きい口が鼻を押し上げる）
  const pairs = { glasses: all('glasses').slice(1), nose: all('nose').slice(1), eyeGap: [lo, 1, NEUTRAL], eyeY: [NEUTRAL, hi], noseSize: [lo, hi], noseY: [lo, NEUTRAL] };
  cross('N', pairs);
  cross('N', { ...pairs, noseY: [lo], mouth: [19], mouthSize: [hi], mouthY: [lo] });
  // めがねのふちが、口にかからない（口を下げきれない輪郭では、目とめがねが上がる）
  cross('O', { glasses: all('glasses').slice(1), mouth: all('mouth'), shape: all('shape'), eyeY: [hi], mouthY: [lo], mouthSize: [hi] });
  // ほくろが、口の下にかくれない・あごのふちで切れない
  cross('P', { mole: [5, 6, 7], mouth: all('mouth'), shape: all('shape'), mouthSize: [lo, hi], mouthY: [lo, hi] });
  // ほくろが、めがねのふちの下にかくれない
  cross('P', { mole: [1, 2, 3, 4], glasses: all('glasses').slice(1), shape: all('shape'), eyeY: [lo, hi], eyeGap: [lo, hi] });
  // 口ひげが、鼻・めがねの下にかくれない（口ひげのあるひげの全部。札 lip）
  const lips = [...LIP_BEARDS];
  cross('Q', { beard: lips, glasses: all('glasses'), nose: all('nose'), eyeY: [lo, hi], mouthY: [lo, hi], noseSize: [lo, hi], noseY: [lo, hi] });
  cross('Q', { beard: lips, glasses: all('glasses').slice(1), mouth: all('mouth'), nose: [5, 8], eyeGap: [lo, 1], eyeY: [hi], mouthY: [lo], noseSize: [hi], noseY: [hi] });
  cross('Q', { beard: lips, shape: all('shape'), mouth: all('mouth'), mouthSize: [lo, hi], mouthY: [lo, hi] });
  // ほくろ × めがね × 口（動かしたほくろが、別の物の下に入らない・顔の外へ出ない）
  cross('R', { mole: [5, 6], glasses: all('glasses').slice(1), shape: all('shape'), mouth: [0, 5, 19], mouthSize: [hi], mouthY: [lo, hi], eyeY: [hi] });
  cross('R', { mole: [1, 2, 3, 4], glasses: [0, 2, 8], shape: all('shape'), mouth: [5, 19], mouthSize: [hi], mouthY: [lo], eyeGap: [lo], eyeY: [NEUTRAL, hi] });
  cross('R', { mole: [1, 2], eye: all('eye'), eyeSize: [lo, hi], eyeTilt: [lo, hi], eyeGap: [lo, hi] });
  // あごのほくろの置き場所は、めがねの下のふちの高さで変わる（同じ高さのめがねは、1つだけ）
  const rims = [...new Map(all('glasses').reverse().map((kind) => [glassDown(kind).toFixed(3), kind])).values()].reverse();
  cross('R', { mole: [7], glasses: rims, shape: all('shape'), mouth: all('mouth'), mouthSize: [hi], mouthY: [hi], eyeY: [hi] });
  // 押し合う物の連鎖: あごのほくろが口を、口ひげがめがねを、めがねが目を押し上げる
  cross('S', { shape: all('shape'), beard: [0, ...lips], glasses: [0, 1, 7], mole: [0, 7], mouth: [0, 5, 9, 19], mouthSize: [lo, hi], eyeY: [lo, hi] });
  // 目の下・ほおのほくろも、めがねといっしょに上がる（口ひげがめがねを、めがねがほくろを押す）
  cross('S', { shape: all('shape'), beard: lips, glasses: [1, 7], mole: [1, 2, 3, 4], mouth: [5, 9, 19], mouthSize: [hi], mouthY: [lo], eyeGap: [lo], eyeY: [lo, hi] });
  // 鼻が口を押し下げ、口がほくろを押す（いちばん大きく・いちばん低い鼻と、いちばん大きく・いちばん高い口）
  cross('S', { shape: all('shape'), nose: all('nose').slice(1), noseSize: [hi], noseY: [hi], mouth: all('mouth'), mouthSize: [hi], mouthY: [lo], mole: [5, 6, 7] });
  // 目がいちばん上でも、前髪・めがねの下にかくれない
  cross('T', { front: all('front'), eye: all('eye'), eyeY: [lo], eyeSize: [lo, hi], eyeGap: [lo, hi], eyeTilt: [lo, hi], glasses: [0, 6, 7, 12] });
  // 眉をいちばん下・いちばん傾けても、めがね（ハーフリム・小さいまる）をかけても、目がふちの下に入らない
  cross('U', { eye: all('eye'), eyeSize: [lo, hi], brow: all('brow'), browY: [hi], browTilt: [lo, hi], glasses: [0, 6, 12] });
  // 口はひげの紙にのらない・ひげはあごに残る（口を上下の端まで・いちばん大きく／めがねと大きい鼻が口を下へ押すときも）
  const bearded = all('beard').slice(1);
  cross('W', { beard: bearded, mouth: all('mouth'), mouthY: [lo, hi], mouthSize: [lo, hi], shape: [0, 2, 4, 6, 8] });
  cross('W', { beard: bearded, mouth: [2, 9, 10], mouthY: [hi], mouthSize: [hi], glasses: [3, 7], eyeY: [hi], nose: [5, 8], noseY: [hi], noseSize: [hi], shape: all('shape') });
  diceFaces().forEach((face, i) => add('I', face, `おまかせ${i}: `));
  return list;
}

/** 集合 I の顔（乱数。いつも同じ並び）。kinds … パーツごとの種類の数。控えを取った時の数を渡すと、種類を足した後でも、その時と同じ顔の列になる */
export function diceFaces(kinds: Readonly<Record<string, number>> = Object.fromEntries(PARTS)): Face[] {
  let seed = RANDOM_SEED;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: RANDOM_FACES }, () => Object.fromEntries(PARTS.map(([part]) => [part, Math.floor(rand() * kinds[part]!)])) as Face);
}
