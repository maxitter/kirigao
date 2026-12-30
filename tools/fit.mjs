// 役割: 型紙の決まり（src/core/pattern/）のとおりに、全部の組の置き場所・おさめ方を測って、src/core/pattern/readyData.ts に書き出す。
//   パーツを足した・形や札を直した時に流す: pnpm fit（約10秒）。描く時は、この結果を読むだけ（pattern/ready.ts）
// 入出力: fitted() → 書き出す文字列（点検 tests/rules/ready.part.test.mjs も使う。呼んだ後は、そのプロセスではいつも測るようになる）
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../src/core/pattern/readyData.ts', import.meta.url));

export async function fitted() {
  const { measureLive, wayOf } = await import('../src/core/pattern/ready.ts');
  const { BASE, countOf } = await import('../src/core/code.ts');
  const { faceArt, tuckOf } = await import('../src/core/draw.ts');
  const { cradleOf, seatFront } = await import('../src/core/hairBack.ts');
  const { seatOf: ballAt, BALLS } = await import('../src/core/hairBack/buns.ts');
  const { hoodFit } = await import('../src/core/hoodFit.ts');
  const { seatOf } = await import('../src/core/pattern/seat.ts');
  const [hats, fronts, backs, wears, shapes] = ['hat', 'front', 'back', 'wear', 'shape'].map(countOf);

  // かぶり物の置き方（横をおろした髪か・頭に面があるか…）のうち、本当に起きる物だけを書き出す: 全部のかぶり物×前髪×うしろ髪を1回ずつ描いて、聞かれた置き方に印を付ける
  const ways = Array.from({ length: fronts }, () => 0);
  measureLive(true, (name, at) => name === 'seat' && (ways[at[1]] |= 1 << wayOf(at)));
  for (let hat = 0; hat < hats; hat++) for (let front = 0; front < fronts; front++) for (let back = 0; back < backs; back++) faceArt({ ...BASE, hat, front, back });
  measureLive(true);

  /** 全部の番号の組を回って、none とちがう物だけを残す */
  const table = (size, none, measure, only) => {
    const at = {};
    const walk = (nums) => {
      if (nums.length < size.length) for (let v = 0; v < size[nums.length]; v++) walk([...nums, v]);
      else {
        if (only && !((only[nums[1]] >> wayOf(nums)) & 1)) return;
        const value = measure(...nums);
        if (JSON.stringify(value ?? null) !== JSON.stringify(none ?? null)) at[nums.join(' ')] = value;
      }
    };
    walk([]);
    return { size, none, ways: only, at };
  };
  const tables = {
    tuck: table([hats, fronts], null, (hat, front) => tuckOf(hat, front) ?? null),
    seat: table([hats, fronts, 2, 2, 2, 2], null, (hat, front, joined, crown, low, bare) => seatOf(hat, front, !!joined, !!crown, !!low, !!bare) ?? null, ways),
    ball: table([backs, fronts, 2], null, (back, front, row) => {
      const cradle = row ? cradleOf(back, front) : 0;
      const at = row && !cradle ? -1 : seatFront(back, front, cradle);
      return at < 0 ? null : BALLS[back].map((_, i) => ballAt(at, i));
    }),
    hood: table([wears, backs, shapes], 0, hoodFit),
  };
  const rows = Object.entries(tables).map(([name, { size, none, ways: only, at }]) => `  ${name}: {\n    size: ${JSON.stringify(size)},\n    none: ${JSON.stringify(none)},\n${only ? `    ways: ${JSON.stringify(only)},\n` : ''}    at: {\n${Object.entries(at).map(([key, value]) => `      '${key}': ${JSON.stringify(value)},\n`).join('')}    },\n  },\n`);
  return `/**
 * 役割: 型紙の決まりで測った結果（純粋なデータ）。手で書きかえない。pnpm fit（tools/fit.mjs）が書き出す。
 * 入出力: READY.tuck[かぶり物 前髪] … 前髪のおさめ方（worn.ts）/ seat[かぶり物 前髪 横をおろした髪か 頭に面があるか 低い髪か 髪の無い頭か] … かぶり物の置き場所（seat.ts）
 *   ball[うしろ髪 前髪 毛先を分けたか] … 頭の上の玉のずれ（topSeat.ts）/ hood[服 うしろ髪 輪郭] … うしろの布のしまい方（strandCloth.ts）
 *   どれも、いつもの値（none）とちがう組だけを書く
 */
export const READY = {
${rows.join('')}} as const;
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = await fitted();
  writeFileSync(OUT, text);
  console.log(`readyData.ts: ${text.length} 文字`);
}
