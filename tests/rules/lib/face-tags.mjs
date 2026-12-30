// 役割: 「形の決まり」のテストが使う札。どの決まりを、どの番号のパーツに当てるかを決める（番号の一覧を、テストの中に手で書かない）。
// 入出力:
//   ひげ: 全部、形から測って分ける（ひげを足すと、札を書かなくても自動で対象に入る）… STUBBLES・LIP_BEARDS・STRAND_BEARDS・CHEEK_BEARDS・HANG_BEARDS・CHIN_BEARDS・AROUND_BEARDS・FULL_BEARDS
//   服・目・鼻・口: 形からは決めきれないので、番号ごとに札を書く（WEAR_TAGS・EYE_TAGS・NOSE_TAGS・MOUTH_TAGS）。書き忘れは face-tags.part.test.mjs が止める
//   めがね・耳かざり・ほくろ: 名前・図形から決まる … SUNGLASSES・HOOPS・MOUTH_MOLES
import { paint } from '../../../src/audit/auditPaint.ts';
import { BEARD_NAMES, EARRING_NAMES, glasses, GLASSES_NAMES, JAW_BEARDS, lipReach, MOLE_NAMES, MOUTH_BEARDS } from '../../../src/core/details.ts';
import { WHITE } from '../../../src/core/palette.ts';
import { wear, WEAR_NAMES } from '../../../src/core/wear.ts';
import { beardFace } from './face-beard.mjs';
import { every, RES, SIZE } from './face-paint.mjs';

// ---- ひげ（形から測る） ----
const groupsOf = (kind) => beardFace({ beard: kind }).groups.filter((g) => /^beard/.test(g.key) && g.shapes.length);
/** ほお・もみあげと見なす高さ（枠の座標）。ひげの紙の上のはしが、これより上なら「ほおから続くひげ」 */
const CHEEK_TOP = 50;
const topOf = (kind) => {
  const p = paint(beardFace({ beard: kind }), RES);
  return Math.min(...['beard', 'beardOut'].map((key) => p.masks[p.keys.indexOf(key)]?.findIndex(Boolean) ?? -1).map((q) => (q < 0 ? Infinity : Math.floor(q / SIZE) / RES)));
};
const beards = every('beard').slice(1);

/** 無精ひげ: 短い毛を、線で散らしたひげ */
export const STUBBLES = beards.filter((kind) => groupsOf(kind).some((g) => g.shapes.some((s) => s.s && !s.f && /M\S+ \S+l/.test(s.d ?? ''))));
/** 口ひげの紙があるひげ */
export const LIP_BEARDS = beards.filter((kind) => lipReach(kind).pts.length);
/** 塗った毛束があるひげ */
export const STRAND_BEARDS = beards.filter((kind) => groupsOf(kind).some((g) => /Flow$/.test(g.key) && g.shapes.some((s) => s.f && s.f !== 'none')));
/** うすい口ひげ（土台も毛束も うすく短い、まばらな口ひげ） */
export const THIN_STACHE = BEARD_NAMES.indexOf('うすい口ひげ');
/** ほおから続くひげ */
export const CHEEK_BEARDS = beards.filter((kind) => topOf(kind) < CHEEK_TOP);
/** あごだけのひげ（ほおへ続かない） */
export const CHIN_BEARDS = JAW_BEARDS.filter((kind) => !CHEEK_BEARDS.includes(kind));
/** あごだけのひげのうち、あごの下へ紙が出るひげ（無精ひげは、肌の上だけ） */
export const HANG_BEARDS = CHIN_BEARDS.filter((kind) => groupsOf(kind).some((g) => g.key === 'beardOut'));
const DOTTED_MOUTH = BEARD_NAMES.indexOf('無精ひげ（口のまわり）');
const FAINT = BEARD_NAMES.indexOf('無精ひげ');
/** 口をひとまわり囲むひげ（無精ひげ（口のまわり）は、鼻の下と あごの 2 つの面に分かれるので、のぞく） */
export const AROUND_BEARDS = MOUTH_BEARDS.filter((kind) => kind !== DOTTED_MOUTH);
/** 口を囲むひげのうち、毛束のひげ */
export const FULL_BEARDS = AROUND_BEARDS.filter((kind) => !STUBBLES.includes(kind));
/** 口を囲むひげのうち、肌との差がはっきりしているひげ（うすい無精ひげは、口のまわりが すけて見えるので のぞく） */
export const DARK_AROUND = AROUND_BEARDS.filter((kind) => kind !== FAINT);
/** 顔の全体に散る無精ひげ */
export const WIDE_STUBBLES = STUBBLES.filter((kind) => kind !== DOTTED_MOUTH);

// ---- 服（番号ごとの札） ----
/**
 * marks = 地と はっきり違う色で見えるはずの紙の数（柄・ボタン・えり・ネクタイ。無地は 0）
 * rib = えりのふち（リブ）がある ／ round = 首に沿う 丸首・V の服 ／ seam = 前の合わせ目の線が 柄（on）の 1 枚目
 * button = 前に ボタンの並びがある
 * rim = えりの内のふちの影を見る高さ [上, 下]（体を下げる前） ／ tie = ネクタイの紙（服 → 紙の列。最後が結び目）
 */
export const WEAR_TAGS = {
  0: { marks: 0, rib: true, round: true },
  1: { marks: 0, rib: true, round: true },
  2: { marks: 1, rib: true, round: true },
  3: { marks: 1, button: true },
  4: { marks: 2, tie: (w) => w.front.slice(0, 2) },
  5: { marks: 1 },
  6: { marks: 0 },
  7: { marks: 1, button: true, seam: true },
  8: { marks: 3, rim: [81, 85] },
  9: { marks: 5, button: true, rim: [80, 92], tie: (w) => w.under.slice(2, 5) },
  10: { marks: 4 },
  11: { marks: 2, button: true, rim: [80, 92], tie: (w) => w.under.slice(2, 4) },
  12: { marks: 1, button: true, rib: true },
  13: { marks: 2, rib: true, round: true },
  14: { marks: 2, rib: true, round: true },
  15: { marks: 0, rib: true, rim: [83, 90] },
  16: { marks: 0, rib: true, round: true },
  17: { marks: 0 },
  18: { marks: 1 },
  19: { marks: 0, button: true, rim: [80, 92] },
  20: { marks: 1, button: true, seam: true },
  21: { marks: 1, button: true },
};
const tagged = (tags, name) => Object.keys(tags).map(Number).filter((kind) => tags[kind][name]);
const picked = (name) => Object.fromEntries(tagged(WEAR_TAGS, name).map((kind) => [kind, WEAR_TAGS[kind][name]]));
export const MARKS = picked('marks');
export const RIMMED = picked('rim');
export const TIED = picked('tie');
export const RIBBED = tagged(WEAR_TAGS, 'rib');
export const ROUND_NECKS = tagged(WEAR_TAGS, 'round');
export const BUTTONED = tagged(WEAR_TAGS, 'button');
export const SEAMED = tagged(WEAR_TAGS, 'seam');
/** 折りえりの上着（深い V の切りこみ）・フードの服。切りこみの種類から決まる */
const withNeck = (neckline) => WEAR_NAMES.flatMap((_, kind) => (wear(kind, '#3b5b8c', 0).neckline === neckline ? [kind] : []));
export const JACKETS = withNeck('deep');
export const HOODS = withNeck('hood');

// ---- 目・鼻・口（番号ごとの札。決まりの無い物は 空の札 {}） ----
/** lash = まつ毛・アイラインの まぶたが 1 枚の紙 ／ bow = 閉じた弓なりの目 */
export const EYE_TAGS = {
  0: {}, 1: {}, 2: {}, 3: {}, 4: {}, 5: { bow: true }, 6: { bow: true }, 7: { lash: true }, 8: { lash: true }, 9: {}, 10: {}, 11: {},
  12: {}, 13: {}, 14: {}, 15: {}, 16: { bow: true }, 17: {}, 18: { lash: true }, 19: {}, 20: {}, 21: {}, 22: {}, 23: {},
};
export const LASH_EYES = tagged(EYE_TAGS, 'lash');
export const BOW_EYES = tagged(EYE_TAGS, 'bow');
/** front = 正面から見た鼻（鼻すじ・小鼻・鼻先が 1 つの形） */
export const NOSE_TAGS = { 0: {}, 1: {}, 2: {}, 3: {}, 4: {}, 5: { front: true }, 6: { front: true }, 7: { front: true }, 8: {}, 9: {} };
export const FRONT_NOSES = tagged(NOSE_TAGS, 'front');
/** tongue = 開いた口の中に 舌が見える ／ shade = 口のまわりに 肌の影（えくぼ・下くちびる）を描く */
export const MOUTH_TAGS = {
  0: {}, 1: {}, 2: { tongue: true }, 3: {}, 4: {}, 5: {}, 6: { tongue: true }, 7: {}, 8: {}, 9: {},
  10: {}, 11: {}, 12: { shade: true }, 13: {}, 14: {}, 15: {}, 16: {}, 17: {}, 18: { tongue: true }, 19: { shade: true },
};
export const TONGUE_MOUTHS = tagged(MOUTH_TAGS, 'tongue');
export const SHADE_MOUTHS = tagged(MOUTH_TAGS, 'shade');

// ---- めがね・耳かざり・ほくろ（図形・名前から決まる） ----
/** サングラス: 白でない、すける紙（レンズの色）がある */
export const SUNGLASSES = GLASSES_NAMES.flatMap((_, kind) => (glasses(kind, '#112233').frame.some((s) => s.o && s.o < 1 && s.f !== WHITE) ? [kind] : []));
export const HOOPS = EARRING_NAMES.flatMap((name, kind) => (name.includes('リング') ? [kind] : []));
export const MOUTH_MOLES = MOLE_NAMES.flatMap((name, kind) => (name.startsWith('口の') ? [kind] : []));
