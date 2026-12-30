// 役割: 顔の輪郭10種（base.ts の JAWS）の「形の決まり」の契約テスト。1つの輪郭のあごの線が、現実の顔として変でないことを確かめる。
//   確かめること（輪郭の全部に当てる。④⑤⑨⑩はその輪郭だけ・⑪はしかくとベース型を除く）:
//     輪郭① 耳の上で折れない: 頭の上半分となめらかにつながる・ほおがふくらむ輪郭のいちばん広い所は、耳のまん中より下
//     輪郭② 耳とほおの間に V のすき間をあけない: 耳の下のはしの高さで、輪郭のふちは耳の内のはしより 0.7 をこえて内へ入らない・のぞく背景は耳の 6.5% まで（耳3種）
//     輪郭③ あごの先は、口の幅くらいの丸み（点のようにとがらない）
//     輪郭④ しかくのあごの下はまっすぐな辺にしない（えらから中央へ下がり、首の幅の間でも下がる）・それでもいちばん角ばっている
//     輪郭⑤ ベース型は、口の高さにえらの角があり、そこからあご先へまっすぐめにつながる
//     輪郭⑥ 口の下からあご先までがせまくなりすぎない・あごのほくろと舌は、あごの線にかからない
//     輪郭⑦ どの2つの輪郭も、見分けられる（紙のちがう面積）
//     輪郭⑧ いちばん広い所は x 77 まで（横の髪・帽子からほおがはみ出さない）
//     輪郭⑨ 逆三角は耳の下が張り、そこから速くすぼまって小さいあごへ。斜めの線はわずかにふくらむ（ほっそりより上が広く下が細い。ほっそりはほおから細く、紙のちがう面積で見分けが付く）
//     輪郭⑩ ふっくら・まんまる・しもぶくれは見分けが付く（まんまるはふっくらよりほおが張り、広い所が上で、あごが短い・しもぶくれは口の高さで張り、いちばんきつい丸みはしかくのえらよりゆるい）。まんまる・しもぶくれの下半分は、だ円の弧よりやせない（広い所に角を立てない）
//     輪郭⑪ 角とまっすぐな辺は、しかくとベース型だけ。ほかの8種は1本のなめらかな線
//     輪郭⑫ こめかみで折れない: 外へ開く向きは、こめかみのすぐ下（高さ 50.5 まで）で 5 度まで・その下でも 10 度まで（少しずつ開く長い弧）
//   見た目（1画素ごと）で測る物は、faceArt を auditPaint.ts で塗って測る。線の向き・ふくらみを見る ①⑤⑨⑩⑪⑫ は、パスを細かく分けた点で測る
// 使い方: node --test tests/shape.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { faceArt } = await import('../src/core/draw.ts');
const { BASE, countOf } = await import('../src/core/code.ts');
const { paint, raster } = await import('../src/audit/auditPaint.ts');
const { fill, pathPoints, sym } = await import('../src/core/geom.ts');
const { EAR_NAMES, ears, headPath, HEAD_SX, HEAD_T, headY, hy, SHAPE_NAMES } = await import('../src/core/base.ts');
const { MOUTH_NAMES } = await import('../src/core/features.ts');

const RES = 8;
const SIZE = 100 * RES;
const every = (part) => Array.from({ length: countOf(part) }, (_, i) => i);
const [HOSSORI, FUKKURA, SHIKAKU, BASE_GATA, GYAKU, MANMARU, SHIMOBUKURE] = [2, 3, 4, 5, 6, 8, 9];
/** 頭の上半分はどの輪郭でも同じ。右の (75, 48) からあごの中心までの線だけを渡して、輪郭のパスを作る（反例用） */
const headOf = (jaw) => sym(`M50 22 C63.8 22 75 33.6 75 48 ${jaw}`);
/** 反例: 直す前の形（決まりを破る形）。base.ts を変えても変わらない */
const OLD = {
  hossori: headOf('C74 58 58.5 80 50 80'),
  shikaku: headOf('C75.6 60 75.4 67 73 71 C71 74.6 67 76 61 76 L50 76'),
  base: headOf('C75.4 57 75 63 71.4 67.6 C67.5 72.6 59 78 50 78'),
  gyaku: headOf('C74.6 59 62 73 53.4 78.6 C52 79.6 51 80 50 80'),
  manmaru: headOf('C76.5 62 67 72 50 72'),
  shimobukure: headOf('C79 60 74 76 50 76'),
  maru: headOf('C75 64 64.5 75 50 75'),
};
/** 反例: 第1案の形（折れ・すき間は無いが、あごの下がほぼ水平・ほっそりと逆三角、ふっくらとまんまるが似ている・しもぶくれが台形） */
const ONCE = {
  hossori: headOf('C75 58.4 73 62.6 70.2 66.4 C65.6 72.8 58.6 80 50 80'),
  fukkura: headOf('C75 52.3 75.4 55.8 75.4 60.2 C75.4 69.3 64.2 76.5 50 76.5'),
  shikaku: headOf('C75 56 75.4 62.2 73.4 67.2 C71.4 72.2 67.4 74.9 61.2 75.4 C57.4 75.72 53.6 76 50 76'),
  gyaku: headOf('C75 56.6 73.8 60.2 71 63.8 C67.8 68.6 63.2 72.8 59.1 76.5 C56.5 78.8 53.8 80 50 80'),
  manmaru: headOf('C75 51.2 75.6 53.2 75.6 57 C75.6 66.4 64 74.5 50 74.5'),
  shimobukure: headOf('C75 53.6 75.9 58.6 75.9 63.6 C75.9 70.8 65.2 76 50 76'),
};
/** 反例: 第2案の形（逆三角は角と定規の線・ふっくらは真下の線と角・まんまるとしもぶくれはこめかみで折れる） */
const TWICE = {
  fukkura: headOf('C75 51.8 75.03 53.6 75.05 55.4 C75.09 57.8 75.15 60 75.15 62 C75.15 69.7 62.9 76.5 50 76.5'),
  gyaku: headOf('C75 56.6 74.2 60.8 71.8 63.4 C67.8 67.7 63.3 72.2 59.2 76.3 C56.7 78.8 54.1 80 50 80'),
  manmaru: headOf('C75 50.6 76 52.6 76 57 C76 66.4 64.4 74 50 74'),
  shimobukure: headOf('C75 49.6 75.4 51 75.58 52.8 C75.8 55.2 75.95 59.4 75.95 63.2 C75.95 70.5 66 76 50 76'),
};
/** 反例: 第3案の形（折れは無いが、まんまるはほおの張りが足りずふっくらと同じ横の線・しもぶくれは角の丸い箱でしかくと見分けられない） */
const THRICE = {
  manmaru: headOf('C75 49.3 75.05 50.2 75.12 51.3 C75.26 53.6 75.35 55.6 75.35 57.4 C75.35 66.5 64.2 74 50 74'),
  shimobukure: headOf('C75 49.17 75.04 50.33 75.12 51.5 C75.45 56.3 75.61 61.15 75.61 66 C75.61 74.6 61 78 50 78'),
};
/** 反例: 第4案の形（まんまるは広い所が耳たぶの横まで下がってほおに角・しもぶくれは広い所からあごまでがまっすぐな斜め＝えらの張った顔・ほっそりは逆三角とほとんど同じ） */
const FOURTH = {
  hossori: headOf('C75 54.17 73.35 58.72 70.22 63.96 C68.07 67.56 65.52 70.93 62.64 73.98 C58.84 78 55 80 50 80'),
  manmaru: headOf('C75 52.8 75.4 55.4 75.7 57.8 C75.84 59 75.9 59.5 75.9 60.2 C75.9 67.82 64.3 74 50 74'),
  shimobukure: headOf('C75 53.4 75.45 57.6 75.8 61 C76.05 63.2 76.35 64.2 76.35 65.6 C76.35 71 68.5 73.2 61 75 C57 75.96 54 76.6 50 76.6'),
};
/** 第5案のしもぶくれ（広い所からあごまでがだ円よりふくらんだ弧で、口の高さにきつい丸みが残る） */
const FIFTH = { shimobukure: headOf('C75 54.56 76.62 59.39 76.62 64.31 C76.62 71.5 65.44 76.7 50 76.7') };
/** 頭の紙を塗った画素 */
const masks = new Map();
const headMask = (d) => {
  let m = masks.get(d);
  if (!m) masks.set(d, (m = raster([fill(d, '#000')], HEAD_T, RES)));
  return m;
};
/** 画素の行 → 頭の座標の高さ / 頭の座標の高さ → 画素の行 */
const rowOf = (y) => Math.floor(hy(y) * RES);
/** 行 row で、紙の右のはしの x（枠の座標）。紙が無ければ 50 */
const rightAt = (mask, row) => {
  for (let x = SIZE - 1; x >= 0; x--) if (mask[row * SIZE + x]) return (x + 1) / RES;
  return 50;
};
/** 紙のいちばん下の行 */
const lastRow = (mask) => {
  for (let p = mask.length - 1; p >= 0; p--) if (mask[p]) return Math.floor(p / SIZE);
  return -1;
};
/** 頭の紙の、高さ y（頭の座標）での幅（頭の座標） */
const widthAt = (d, y) => ((rightAt(headMask(d), rowOf(y)) - 50) * 2) / HEAD_SX;
const chinOf = (d) => headY((lastRow(headMask(d)) + 1) / RES);

// ---- 輪郭①
/** 右の (75, 48) のすぐ上・すぐ下の線の向きの差（度） */
const foldAt = (d) => {
  const pts = pathPoints(d, 512)[0];
  const i = pts.findIndex(([x, y]) => x > 50 && Math.abs(x - 75) < 1e-6 && Math.abs(y - 48) < 1e-6);
  assert.ok(i > 0, 'つなぎ目 (75, 48) が見つからない');
  const dir = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  return Math.abs(dir(pts[i], pts[i + 1]) - dir(pts[i - 1], pts[i]));
};
/** いちばん広い所 [x, y]（頭の座標） */
const widest = (d) => pathPoints(d, 256)[0].reduce((a, b) => (b[0] > a[0] ? b : a));
const FOLD_MAX = 1;
/** 頭の上半分の幅（x 75）よりこれだけ外へ出ていたら「ふくらむ輪郭」。そのいちばん広い所は、この高さより下（耳のまん中 56.4） */
const PUFF = 0.1;
const PUFF_Y = 56.4;
const foldBad = (d) => {
  const [x, y] = widest(d);
  return [foldAt(d) > FOLD_MAX && `つなぎ目で ${foldAt(d).toFixed(2)} 度 折れている`, x > 75 + PUFF && y < PUFF_Y && `いちばん広い所が 高さ ${y.toFixed(1)}（耳の横）`].filter(Boolean);
};

test('輪郭①耳の上で折れない（頭の上半分となめらかにつながる）・ふくらむ輪郭のいちばん広い所は耳のまん中より下', () => {
  assert.deepEqual(every('shape').flatMap((s) => foldBad(headPath(s)).map((b) => `${SHAPE_NAMES[s]}: ${b}`)), []);
});
test('検査が効いている輪郭①: 耳の上で折れた形・耳の横がいちばん広い形は出る', () => {
  for (const d of [OLD.shimobukure, OLD.hossori, OLD.gyaku, OLD.manmaru]) assert.match(foldBad(d).join(), /折れている/);
  assert.match(foldBad(headOf('C75 50 76.5 51 76.5 53 C76.5 66 66 75 50 75')).join(), /耳の横/);
});

// ---- 輪郭②
/** 耳の下のはしの行で、輪郭のふちが耳の内のはしよりどれだけ外か（枠の座標。負なら V のすき間）と、耳とほおの間にのぞく背景の面積（耳1つの面積を 1 として） */
const earGap = (d, kind) => {
  const head = headMask(d);
  const ear = raster([ears(kind, '#000', '#000')[1]], HEAD_T, RES);
  let inner = SIZE;
  let gap = 0;
  let size = 0;
  for (let i = 0; i < ear.length; i++) size += ear[i];
  const bottom = lastRow(ear);
  for (let row = 0; row <= bottom; row++) for (let x = SIZE / 2; x < SIZE; x++) if (ear[row * SIZE + x]) {
    inner = Math.min(inner, x);
    const edge = rightAt(head, row) * RES;
    if (x > edge) gap += x - edge;
    break;
  }
  return { out: rightAt(head, bottom) - inner / RES, gap: gap / size };
};
/**
 * 耳とほおの間にのぞいてよい背景（耳たぶの丸みの横の、小さな三角だけ）と、耳の下のはしの高さで輪郭のふちが耳の内のはしより内へ入ってよい量（枠の座標）。
 *   耳の下に V のすき間が見える形（直す前のほっそり・逆三角）は背景 0.082〜0.119・内へ 1.13〜1.88。見えない形は背景 0.055 まで・内へ 0.38 まで。しきい値はそのまん中
 */
const EAR_GAP_MAX = 0.065;
const EAR_IN_MAX = 0.7;
const earBad = (d) => every('ear').flatMap((kind) => {
  const { out, gap } = earGap(d, kind);
  return out < -EAR_IN_MAX || gap > EAR_GAP_MAX ? [`耳 ${EAR_NAMES[kind]}: 耳の内のはしより ${out.toFixed(2)}・すき間 ${gap.toFixed(3)}`] : [];
});

test('輪郭②耳とほおの間に V のすき間をあけない（耳の下のはしの高さで、輪郭のふちは耳の内のはしより 0.7 をこえて内へ入らない・のぞく背景は耳の 6.5% まで。輪郭の全部 × 耳3種）', () => {
  assert.deepEqual(every('shape').flatMap((s) => earBad(headPath(s)).map((b) => `${SHAPE_NAMES[s]} × ${b}`)), []);
});
test('検査が効いている輪郭②: 耳の横からすぐ細くなる形は、耳3種ともすき間が出る', () => {
  for (const d of [OLD.hossori, OLD.gyaku]) assert.equal(earBad(d).length, 3);
  // ほおをもう一段細くした形（耳の下のはしで 0.75 内・背景 7%）も落ちる
  assert.equal(earBad(headOf('C75 52.37 73.05 55.95 71.36 59.57 C68.98 64.69 66.53 70.16 62.75 74.36 C59.02 78.5 55.02 80 50 80')).length, 3);
});

// ---- 輪郭③
/** あごの先から上へ 2（頭の座標）の高さでの幅の下限。ふつうの口（幅 10 前後）より広い */
const CHIN_WIDE = 12.5;
const chinWide = (d) => widthAt(d, chinOf(d) - 2);

test('輪郭③あごの先は、口の幅くらいの丸み（点のようにとがらない）。輪郭の全部', () => {
  assert.deepEqual(every('shape').filter((s) => chinWide(headPath(s)) < CHIN_WIDE).map((s) => `${SHAPE_NAMES[s]}: ${chinWide(headPath(s))}`), []);
});
test('検査が効いている輪郭③: 先がとがったあごは出る', () => {
  for (const d of [OLD.gyaku, OLD.hossori]) assert.ok(chinWide(d) < CHIN_WIDE * 0.9, `${chinWide(d)}`);
});

// ---- 輪郭④
/** まん中から dx 横の、輪郭の下のふちの高さ（頭の座標）。画素の列のいちばん下 */
const lowAt = (d, dx) => {
  const mask = headMask(d);
  const x = Math.floor((50 + dx * HEAD_SX) * RES);
  for (let row = SIZE - 1; row >= 0; row--) if (mask[row * SIZE + x]) return headY((row + 1) / RES);
  return -Infinity;
};
/** あごの下が平らな所の幅（いちばん低い所から 0.35 まで。頭の座標） */
const flatWide = (d) => {
  let dx = 0;
  while (dx < 25 && lowAt(d, dx) > chinOf(d) - 0.35) dx += 0.1;
  return dx * 2;
};
/** しかく: えら（まん中から 18 横）より、あごの中央がこれ以上低い・首の幅の間（まん中から 10 横まで）でもこれ以上下がる・平らな所の幅の上限 */
const JAW_DX = 18;
const DIP_MIN = 3.2;
const NECK_DX = 10;
const NECK_DIP_MIN = 1.2;
const FLAT_WIDE_MAX = 14;
/** えらの角のすぐ下（高さ 72）の幅が、ほかのどの輪郭よりこれ倍以上広い（しもぶくれは口の高さがいちばん広い形なので比べない。見分けは ⑦） */
const JAW_Y = 72;
const SQUARE = 1.06;
const dip = (d, dx) => chinOf(d) - lowAt(d, dx);
const restWide = () => Math.max(...every('shape').filter((s) => s !== SHIKAKU && s !== SHIMOBUKURE).map((s) => widthAt(headPath(s), JAW_Y)));

test('輪郭④しかくのあごの下はまっすぐな辺でなく、えらから中央へ下がる（首の幅の間でも）。それでも（しもぶくれを除く）どの輪郭より角ばっている', () => {
  const d = headPath(SHIKAKU);
  assert.ok(dip(d, JAW_DX) >= DIP_MIN, `えらと 中央の差 ${dip(d, JAW_DX)}`);
  assert.ok(dip(d, NECK_DX) >= NECK_DIP_MIN, `首の幅の間で 下がる量 ${dip(d, NECK_DX)}`);
  assert.ok(flatWide(d) <= FLAT_WIDE_MAX, `平らな所の幅 ${flatWide(d)}`);
  assert.ok(widthAt(d, JAW_Y) >= restWide() * SQUARE, `しかく ${widthAt(d, JAW_Y)}・ほかの いちばん広い輪郭 ${restWide()}`);
});
test('検査が効いている輪郭④: 下がまっすぐな箱・首の上がほぼ水平な形は出る。丸いあごは角ばっていない', () => {
  for (const d of [OLD.shikaku, ONCE.shikaku]) assert.ok(dip(d, JAW_DX) < DIP_MIN && dip(d, NECK_DX) < NECK_DIP_MIN * 0.7 && flatWide(d) > FLAT_WIDE_MAX, `${dip(d, JAW_DX)} ${dip(d, NECK_DX)} ${flatWide(d)}`);
  assert.ok(widthAt(OLD.maru, JAW_Y) < restWide() * SQUARE);
});

// ---- 輪郭⑤
/** 高さ y0〜y1 の間で、右の線の向きが変わる量（度） */
const turnIn = (d, y0, y1) => {
  const pts = pathPoints(d, 256)[0].filter(([x], i, all) => x >= 50 && i < all.length / 2 + 1);
  const at = (y) => {
    const i = pts.findIndex((p) => p[1] >= y);
    return (Math.atan2(pts[i - 1][0] - pts[i + 1][0], pts[i + 1][1] - pts[i - 1][1]) * 180) / Math.PI;
  };
  return at(y1) - at(y0);
};
/** 高さ y0〜y1 の間で、線がまっすぐからふくらむ量（頭の座標）。既定は、えらの角の下（69.5）からあご先の丸み（75.5）まで */
const bulge = (d, y0 = 69.5, y1 = 75.5) => {
  const pts = pathPoints(d, 256)[0].filter(([x, y], i, all) => i < all.length / 2 + 1 && x > 50 && y >= y0 && y <= y1);
  const [[ax, ay], [bx, by]] = [pts[0], pts.at(-1)];
  const len = Math.hypot(bx - ax, by - ay);
  return Math.max(...pts.map(([x, y]) => Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / len));
};
/** 角（高さ 63〜70 で曲がる量）の下限・そこから下のふくらみの上限 */
const CORNER_MIN = 36;
const BULGE_MAX = 0.55;

test('輪郭⑤ベース型は、口の高さに丸めたえらの角があり、そこからあご先へまっすぐめにつながる', () => {
  const d = headPath(BASE_GATA);
  assert.ok(turnIn(d, 63, 70) >= CORNER_MIN, `えらで曲がる量 ${turnIn(d, 63, 70)}`);
  assert.ok(bulge(d) <= BULGE_MAX, `えらの下の ふくらみ ${bulge(d)}`);
});
test('検査が効いている輪郭⑤: 卵形（直す前のベース型・まる）は、角が無いか、えらの下がふくらむ', () => {
  for (const d of [OLD.base, OLD.maru]) assert.ok(turnIn(d, 63, 70) < CORNER_MIN || bulge(d) > BULGE_MAX, `${turnIn(d, 63, 70)} ${bulge(d)}`);
});

// ---- 輪郭⑥
/** 層 key のいちばん下から、その列のあごの線までのいちばん小さい余白（頭の座標） */
const roomUnder = (art, key, d) => {
  const p = paint(art, RES);
  const mask = p.masks[p.keys.indexOf(key)];
  let room = Infinity;
  for (let x = 0; x < SIZE; x++) for (let row = SIZE - 1; row >= 0; row--) if (mask[row * SIZE + x]) {
    room = Math.min(room, lowAt(d, (x / RES - 50) / HEAD_SX) - headY((row + 1) / RES));
    break;
  }
  return room;
};
/** 口のいちばん下から、あごの先までの長さ（頭の座標） */
const underMouth = (art, d) => {
  const p = paint(art, RES);
  return chinOf(d) - headY((lastRow(p.masks[p.keys.indexOf('mouth')]) + 1) / RES);
};
/** 口の下からあごの先まで: どの口でもこれ以上。ふつうの口（0）ではこれ以上 */
const UNDER_MIN = 2;
const UNDER_PLAIN = 4.5;
/** あごのほくろ・舌を出す口（ぺろり）から、あごの線までの余白の下限 */
const EDGE_MIN = 0.6;
const [CHIN_MOLE, TONGUE] = [7, 9];

test('輪郭⑥口の下からあごの先までがせまくなりすぎない（口の全部 × 輪郭の全部）・あごのほくろと舌はあごの線にかからない', () => {
  const bad = [];
  for (const shape of every('shape')) {
    const d = headPath(shape);
    for (const mouth of every('mouth')) {
      const room = underMouth(faceArt({ ...BASE, shape, mouth }), d);
      if (room < (mouth ? UNDER_MIN : UNDER_PLAIN)) bad.push(`${SHAPE_NAMES[shape]} × 口 ${MOUTH_NAMES[mouth]}: あご先まで ${room.toFixed(2)}`);
    }
    for (const [key, face] of [['mole', { mole: CHIN_MOLE }], ['mouth', { mouth: TONGUE }], ['mole', { mole: CHIN_MOLE, mouth: TONGUE }]]) {
      const room = roomUnder(faceArt({ ...BASE, shape, ...face }), key, d);
      if (room < EDGE_MIN) bad.push(`${SHAPE_NAMES[shape]} × ${JSON.stringify(face)}: ${key} から あごの線まで ${room.toFixed(2)}`);
    }
  }
  assert.deepEqual(bad, []);
});
test('検査が効いている輪郭⑥: あごの先を上げた形（直す前のまんまる）では、ふつうの口の下がせまい・舌があごの線にかかる', () => {
  const plain = faceArt({ ...BASE, shape: 0 });
  assert.ok(underMouth(plain, OLD.manmaru) < UNDER_PLAIN, `${underMouth(plain, OLD.manmaru)}`);
  assert.ok(roomUnder(faceArt({ ...BASE, shape: 0, mouth: TONGUE }), 'mouth', headOf('C75 60 66 70 50 70')) < EDGE_MIN);
});

// ---- 輪郭⑦
/** 2つの輪郭の紙の、重ならない面積（枠の座標の平方。アイコン 100 × 100 の中） */
const differ = (a, b) => {
  const [m, n] = [headMask(a), headMask(b)];
  let count = 0;
  for (let i = 0; i < m.length; i++) if (m[i] !== n[i]) count++;
  return count / (RES * RES);
};
const DIFFER_MIN = 38;

test('輪郭⑦どの2つの輪郭も見分けられる（紙のちがう面積。45組の全部）', () => {
  const bad = [];
  for (const a of every('shape')) for (const b of every('shape')) if (a < b) {
    const area = differ(headPath(a), headPath(b));
    if (area < DIFFER_MIN) bad.push(`${SHAPE_NAMES[a]} × ${SHAPE_NAMES[b]}: ${area.toFixed(1)}`);
  }
  assert.deepEqual(bad, []);
});
test('検査が効いている輪郭⑦: 直す前のほっそりと逆三角は、見分けられない', () => {
  assert.ok(differ(OLD.hossori, OLD.gyaku) < DIFFER_MIN * 0.85, `${differ(OLD.hossori, OLD.gyaku)}`);
});

// ---- 輪郭⑧
const WIDE_MAX = 77;
test('輪郭⑧ほおは横の髪・帽子からはみ出さない（いちばん広い所が x 77 まで）', () => {
  assert.deepEqual(every('shape').filter((s) => widest(headPath(s))[0] > WIDE_MAX).map((s) => SHAPE_NAMES[s]), []);
  assert.ok(widest(headOf('C75 52 79 56 79 61 C79 70 66 76 50 76'))[0] > WIDE_MAX);
});

// ---- 輪郭⑨
/** 斜めの線（高さ 63〜75.5）のふくらみの範囲。下だと定規の線（けずった鉛筆）、上だと卵形 */
const [CHEEK_Y, CHIN_Y] = [63, 75.5];
const BOW = [0.4, 0.7];
/** 逆三角 − ほっそり: 耳の下のはし（62）の幅・そこから 72 までにすぼまる量の差の下限。あごの先（−1.8）の幅は逆三角が細い */
const EAR_LOW = 62;
const SHOULDER_GAP = 2.4;
const TAPER_GAP = 2;
const tipWide = (d) => widthAt(d, chinOf(d) - 1.8);
/** 逆三角とほっそりの紙のちがう面積の下限（第4案のほっそりは、ほおが広く、名前をかくすと逆三角に見えた） */
const SLIM_DIFFER = 70;
const taper = (d) => widthAt(d, EAR_LOW) - widthAt(d, JAW_Y);
const gyakuBad = (gyaku, hossori) => {
  const bow = bulge(gyaku, CHEEK_Y, CHIN_Y);
  return [
    (bow < BOW[0] || bow > BOW[1]) && `斜めの線の ふくらみ ${bow.toFixed(2)}`,
    widthAt(gyaku, EAR_LOW) - widthAt(hossori, EAR_LOW) < SHOULDER_GAP && `耳の下の張りの差 ${(widthAt(gyaku, EAR_LOW) - widthAt(hossori, EAR_LOW)).toFixed(2)}`,
    taper(gyaku) - taper(hossori) < TAPER_GAP && `すぼまる量の差 ${(taper(gyaku) - taper(hossori)).toFixed(2)}`,
    tipWide(gyaku) >= tipWide(hossori) && `あごの先の幅 ${tipWide(gyaku).toFixed(2)}`,
    differ(gyaku, hossori) < SLIM_DIFFER && `ほっそり との ちがう面積 ${differ(gyaku, hossori).toFixed(1)}`,
  ].filter(Boolean);
};

test('輪郭⑨逆三角は耳の下が張り、そこから速くすぼまって小さいあごへ（斜めの線はわずかにふくらむ。ほっそりと見分けられる）', () => {
  assert.deepEqual(gyakuBad(headPath(GYAKU), headPath(HOSSORI)), []);
});
test('検査が効いている輪郭⑨: 第2案の逆三角は定規の線・ほっそりをそのまま置くと張りもすぼまりも足りない', () => {
  assert.match(gyakuBad(TWICE.gyaku, headPath(HOSSORI)).join(), /ふくらみ/);
  const same = gyakuBad(headPath(HOSSORI), headPath(HOSSORI)).join();
  for (const word of [/張りの差/, /すぼまる量の差/, /あごの先の幅/]) assert.match(same, word);
  assert.match(gyakuBad(headPath(GYAKU), FOURTH.hossori).join(), /ちがう面積/);
});

// ---- 輪郭⑩
/** 頭の紙のたて ÷ 横（枠の座標。1 が円。まるは 1.25） */
const tall = (d) => (hy(chinOf(d)) - hy(22)) / ((widest(d)[0] - 50) * 2 * HEAD_SX);
const TALL_MAX = 1.22;
/** いちばん広い所の高さ: ふっくらは耳の下・まんまるはそれよりこれ以上上（耳たぶの横まで下げると、ほおに角が立つ）・しもぶくれは口の高さ */
const UNDER_EAR_Y = [58, 62];
const ROUND_UP = 1.5;
const SHIMO_Y = [63.8, 68];
/** まんまるのほおは、ふっくらよりこれ以上外へ張り、あごはこれ以上短い（張りもあごの長さも近いと、同じ顔に見える） */
const ROUND_OUT = 0.4;
const ROUND_SHORT = 2;
/** ふっくらは、口の高さ（67）ではもうこれ以上すぼまっている（片側）。しもぶくれは、口の高さでこめかみ（x 75）よりこれ以上広い（下ぶくれ） */
const MOUTH_Y = 67;
const NARROW_MIN = 1.5;
const PEAR_MIN = 0.8;
/**
 * しもぶくれのあごの線の、いちばんきつい丸みは、しかくのえらよりゆるい（きついと、ほおの肉が下がった顔でなく、えらの張った横に広いあごに見える）。
 *   丸みの半径（枠の座標）= 線に沿って BEND_SPAN ずつ離れた 3 点を通る円の半径の、いちばん小さい値。あごの中心のすぐ横（x 52 まで）は見ない
 */
const BEND_SPAN = 1.6;
const tightest = (d) => {
  const all = pathPoints(d, 512)[0];
  const from = all.findIndex(([x, y]) => x > 50 && Math.abs(x - 75) < 1e-6 && Math.abs(y - 48) < 1e-6);
  const to = all.findIndex(([x], i) => i > from && x <= 52);
  const line = all.slice(from, to + 1).map(([x, y]) => [50 + (x - 50) * HEAD_SX, hy(y)]);
  const along = [0];
  for (let i = 1; i < line.length; i++) along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  let [least, j, k] = [Infinity, 0, 0];
  for (let i = 0; i < line.length; i++) {
    while (j < line.length - 1 && along[j] - along[i] < BEND_SPAN) j++;
    while (k < line.length - 1 && along[k] - along[j] < BEND_SPAN) k++;
    if (along[k] - along[j] < BEND_SPAN) break;
    const [[ax, ay], [bx, by], [cx, cy]] = [line[i], line[j], line[k]];
    const twice = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
    if (twice > 1e-9) least = Math.min(least, (Math.hypot(bx - ax, by - ay) * Math.hypot(cx - bx, cy - by) * Math.hypot(cx - ax, cy - ay)) / (2 * twice));
  }
  return least;
};
/**
 * まんまる・しもぶくれの下半分は、いちばん広い所からあごの先まで、だ円の弧よりやせない。
 *   やせると、広い所に角が立ち、そこからあごまでがまっすぐな斜めの線（浅い V 字・えらの張った顔）になる。広い所 → あごの先のこの割合の高さで、だ円の弧との差（片側）を測る
 */
const FULL_AT = [0.5, 0.75];
const FULL_MIN = -0.15;
const lean = (d) => {
  const [[x, y], c] = [widest(d), chinOf(d)];
  return Math.min(...FULL_AT.map((f) => widthAt(d, y + f * (c - y)) / 2 - (x - 50) * Math.sqrt(1 - f * f)));
};
/** ふっくら・まんまる・しもぶくれ・しかくの見分け（紙のちがう面積の下限。第3案のしもぶくれ × しかくはこれより小さい） */
const PLUMP_DIFFER = 70;
/** しもぶくれ: 耳たぶの高さ（62 まで）の x の上限（耳かざりにほおがかからない）・いちばん広い所の x の上限 */
const LOBE_X = 76.6;
const SHIMO_X = 76.8;
const inRange = (v, [a, b]) => v >= a && v <= b;
const plumpBad = ({ fukkura, manmaru, shimobukure, shikaku = headPath(SHIKAKU) }) => {
  const narrow = widest(fukkura)[0] - 50 - widthAt(fukkura, MOUTH_Y) / 2;
  const pear = widthAt(shimobukure, MOUTH_Y) / 2 - 25;
  const out = widest(manmaru)[0] - widest(fukkura)[0];
  const up = widest(fukkura)[1] - widest(manmaru)[1];
  const short = chinOf(fukkura) - chinOf(manmaru);
  const lobe = Math.max(...pathPoints(shimobukure, 256)[0].filter(([, y]) => y <= EAR_LOW).map(([x]) => x));
  const far = (a, b, name) => differ(a, b) < PLUMP_DIFFER && `${name}: ちがう面積 ${differ(a, b).toFixed(1)}`;
  return [
    tall(manmaru) > TALL_MAX && `まんまる: たて ÷ 横 ${tall(manmaru).toFixed(3)}`,
    up < ROUND_UP && `まんまる: 広い所の高さ（ふっくら との差）${up.toFixed(2)}`,
    out < ROUND_OUT && `まんまる: ほおの張り（ふっくら との差）${out.toFixed(2)}`,
    short < ROUND_SHORT && `まんまる: あごの短さ（ふっくら との差）${short.toFixed(2)}`,
    lean(manmaru) < FULL_MIN && `まんまる: 下半分が だ円より やせる ${lean(manmaru).toFixed(2)}`,
    !inRange(widest(fukkura)[1], UNDER_EAR_Y) && `ふっくら: 広い所の高さ ${widest(fukkura)[1].toFixed(1)}`,
    narrow < NARROW_MIN && `ふっくら: 口の高さで すぼまる量 ${narrow.toFixed(2)}`,
    !inRange(widest(shimobukure)[1], SHIMO_Y) && `しもぶくれ: 広い所の高さ ${widest(shimobukure)[1].toFixed(1)}`,
    pear < PEAR_MIN && `しもぶくれ: 口の高さの 張り ${pear.toFixed(2)}`,
    (lobe > LOBE_X || widest(shimobukure)[0] > SHIMO_X) && `しもぶくれ: 耳たぶの高さの x ${lobe.toFixed(2)}・いちばん広い x ${widest(shimobukure)[0].toFixed(2)}`,
    tightest(shimobukure) < tightest(shikaku) && `しもぶくれ: いちばん きつい丸み ${tightest(shimobukure).toFixed(2)}（しかく の えら ${tightest(shikaku).toFixed(2)}）`,
    lean(shimobukure) < FULL_MIN && `しもぶくれ: 下半分が だ円より やせる ${lean(shimobukure).toFixed(2)}`,
    far(fukkura, manmaru, 'ふっくら と まんまる'),
    far(shimobukure, fukkura, 'しもぶくれ と ふっくら'),
    far(shimobukure, shikaku, 'しもぶくれ と しかく'),
  ].filter(Boolean);
};

test('輪郭⑩ふっくら・まんまる・しもぶくれは見分けが付く（まんまるはふっくらよりほおが張り、広い所が上で、あごが短い。しもぶくれは口の高さで張り、いちばんきつい丸みはしかくのえらよりゆるい）。まんまる・しもぶくれの下半分はだ円の弧よりやせない', () => {
  assert.deepEqual(plumpBad({ fukkura: headPath(FUKKURA), manmaru: headPath(MANMARU), shimobukure: headPath(SHIMOBUKURE) }), []);
});
test('検査が効いている輪郭⑩: 第1〜5案の形は落ちる（第1・2案は口より上が広いしもぶくれ。第3案は張りの足りないまんまると、しかくと見分けられない箱のしもぶくれ。第4案は広い所が低いまんまると、下がやせたしもぶくれ。第5案は口の高さの丸みがしかくのえらよりきついしもぶくれ）。たてに長いまんまる・耳たぶの高さで張り出す形も出る', () => {
  assert.match(plumpBad({ ...ONCE, manmaru: OLD.maru }).join(), /たて ÷ 横/);
  for (const set of [ONCE, TWICE]) assert.match(plumpBad(set).join(), /しもぶくれ: 広い所/);
  const thrice = plumpBad({ fukkura: headPath(FUKKURA), ...THRICE }).join();
  for (const word of [/まんまる: ほおの張り/, /しもぶくれ: 口の高さの 張り/, /しもぶくれ: いちばん きつい丸み/, /しもぶくれ と しかく/]) assert.match(thrice, word);
  const fourth = plumpBad({ fukkura: headPath(FUKKURA), ...FOURTH }).join();
  for (const word of [/まんまる: 広い所の高さ/, /しもぶくれ: 下半分が だ円より やせる/, /しもぶくれ: いちばん きつい丸み/]) assert.match(fourth, word);
  assert.match(plumpBad({ fukkura: headPath(FUKKURA), manmaru: headPath(MANMARU), ...FIFTH }).join(), /しもぶくれ: いちばん きつい丸み/);
  // あごをふっくらに近づけたまんまる（広い所は上のまま）は、あごの短さで落ちる
  assert.match(plumpBad({ fukkura: headPath(FUKKURA), manmaru: headOf('C75 52.38 75.95 54.96 75.95 57.68 C75.95 67.6 64.33 75.2 50 75.2'), shimobukure: headPath(SHIMOBUKURE) }).join(), /まんまる: あごの短さ/);
  assert.match(plumpBad({ ...TWICE, shimobukure: headOf('C75 52 76.9 58 76.9 66 C76.9 73 64 77 50 77') }).join(), /耳たぶの高さ/);
});

// ---- 輪郭⑪⑫ の測り方
const STEP = 0.1;
/** 点の列を 0.1 おきに打ち直して、[高さ, 向き（真下 0・内へすぼまる向きが正。度）] の列にする */
const headingsOf = (line) => {
  const pts = [];
  let rest = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i], line[i + 1]];
    const len = Math.hypot(bx - ax, by - ay);
    let t = rest;
    for (; t < len; t += STEP) pts.push([ax + ((bx - ax) * t) / len, ay + ((by - ay) * t) / len]);
    rest = t - len;
  }
  return pts.slice(1).map(([x, y], i) => [y, (Math.atan2(pts[i][0] - x, y - pts[i][1]) * 180) / Math.PI]);
};
/** 輪郭の右の線（(75, 48) からあごの中心まで）の向きの列 */
const headings = (d) => {
  const all = pathPoints(d, 512)[0];
  const from = all.findIndex(([x, y]) => x > 50 && Math.abs(x - 75) < 1e-6 && Math.abs(y - 48) < 1e-6);
  const to = all.findIndex(([x], i) => i > from && x <= 50 + 1e-6);
  return headingsOf(all.slice(from, to + 1));
};
/** 長さ size の窓をずらして、窓の中の向きのはば（最大 − 最小）の列を出す */
const spans = (list, size) => {
  const n = Math.round(size / STEP);
  return list.slice(0, Math.max(0, list.length - n)).map((_, i) => {
    const part = list.slice(i, i + n + 1).map((v) => v[1]);
    return Math.max(...part) - Math.min(...part);
  });
};

// ---- 輪郭⑪
/** 角: 長さ 2 の間で曲がる量の上限（まるは 5.0・おもながは 5.8。角のあった第2案の逆三角 13.6・ふっくら 15.1 が落ちる所） */
const CORNER_MAX = 12;
/** まっすぐな辺: 長さ 8 の間で、向きがこれ以上変わる。角ばったベース型は 1.5・第2案のふっくらは 0.6・第3案のしもぶくれ（角の丸い箱）は 1.8 */
const TURN_MIN = 2;
const sharpest = (list) => Math.max(...spans(list, 2));
const straightest = (list) => Math.min(...spans(list, 8));
/** いちばん広い所からあごの中心までを、だ円の弧1本でつないだときの向きの列 */
const ovalLine = (d) => {
  const [x, y] = widest(d);
  const [a, b] = [x - 50, chinOf(d) - y];
  return headingsOf(Array.from({ length: 1025 }, (_, i) => (i / 1024) * (Math.PI / 2)).map((t) => [50 + a * Math.cos(t), y + b * Math.sin(t)]));
};
/** ほおが張る2つ（まんまる・しもぶくれ）は、いちばん広い所からあごまでが短く、どう描いても CORNER_MAX をこえる。だ円の弧よりきつくないこと（箱の角でない）を上限にする */
const cornerMax = (s) => (s === SHIMOBUKURE || s === MANMARU ? Math.max(CORNER_MAX, sharpest(ovalLine(headPath(s)))) : CORNER_MAX);
const smoothBad = (d, max = CORNER_MAX) => {
  const list = headings(d);
  return [
    sharpest(list) > max && `角（長さ 2 で ${sharpest(list).toFixed(1)} 度・上限 ${max.toFixed(1)}）`,
    straightest(list) < TURN_MIN && `まっすぐな辺（長さ 8 で ${straightest(list).toFixed(1)} 度）`,
  ].filter(Boolean);
};
const SMOOTH = every('shape').filter((s) => s !== SHIKAKU && s !== BASE_GATA);

test('輪郭⑪角とまっすぐな辺はしかく・ベース型だけ（ほかの8種は、こめかみからあごの先まで1本のなめらかな線）', () => {
  assert.deepEqual(SMOOTH.flatMap((s) => smoothBad(headPath(s), cornerMax(s)).map((b) => `${SHAPE_NAMES[s]}: ${b}`)), []);
});
test('検査が効いている輪郭⑪: 第2案の逆三角・ふっくらは、角もまっすぐな辺も出る。しかく・ベース型も出る。第3案のしもぶくれ（角の丸い箱）はまっすぐな辺が出る', () => {
  for (const d of [TWICE.gyaku, TWICE.fukkura, headPath(SHIKAKU), headPath(BASE_GATA)]) {
    assert.match(smoothBad(d).join(), /角/);
    assert.match(smoothBad(d).join(), /まっすぐな辺/);
  }
  const box = headOf('C75 49.6 75.7 60 75.7 66 L75.7 73 C75.7 76 74 78 70 78 L50 78');
  assert.match(smoothBad(box, sharpest(ovalLine(box))).join(), /角/);
  assert.match(smoothBad(THRICE.shimobukure, sharpest(ovalLine(THRICE.shimobukure))).join(), /まっすぐな辺/);
});

// ---- 輪郭⑫
/**
 * こめかみのすぐ下（高さ TEMPLE_Y まで）で外へ開く向きの上限（度）。その下は、少しずつ開く長い弧なら折れに見えない（上限 OPEN_FAR）。
 *   こめかみがくびれて見えるのは、ここで 8 度開いた形（第2案）。4〜5 度の形（第1案）では見えない
 */
const TEMPLE_Y = 50.5;
const OPEN_MAX = 5;
const OPEN_FAR = 10;
const opening = (d, to = Infinity) => Math.max(...headings(d).filter(([y]) => y <= to).map(([, deg]) => -deg));
const openBad = (d) => [
  opening(d, TEMPLE_Y) > OPEN_MAX && `こめかみの下で ${opening(d, TEMPLE_Y).toFixed(1)} 度`,
  opening(d) > OPEN_FAR && `いちばん開く所で ${opening(d).toFixed(1)} 度`,
].filter(Boolean);

test('輪郭⑫こめかみで折れない（75 より広くなる輪郭も、外へ開く向きはこめかみのすぐ下で 5 度まで・その下でも 10 度まで）', () => {
  assert.deepEqual(every('shape').flatMap((s) => openBad(headPath(s)).map((b) => `${SHAPE_NAMES[s]}: ${b}`)), []);
});
test('検査が効いている輪郭⑫: 第2案のまんまる・しもぶくれは、こめかみのすぐ下で 8 度以上外へ折れる。下で急に開く形も出る', () => {
  for (const d of [TWICE.manmaru, TWICE.shimobukure]) assert.ok(opening(d, TEMPLE_Y) > OPEN_MAX * 1.6, `${opening(d, TEMPLE_Y)}`);
  assert.match(openBad(headOf('C75 54 75 58 77 62 C77 70 64 76 50 76')).join(), /いちばん開く/);
});
