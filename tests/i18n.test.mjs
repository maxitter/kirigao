/**
 * src/i18n.ts の契約テスト: すべてのラベルに英語がある / 余った訳が無い / 同じページの中で英語名が重ならない / partName。
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PARTS } from '../src/core/parts.ts';
import { CATEGORIES } from '../src/core/spec.ts';
import { EN, EN_BY_PART, partName, tr } from '../src/i18n.ts';

const JAPANESE = /[぀-ヿ㐀-鿿]/;

/** 画面に並ぶ言葉を、一緒に並ぶまとまりごとに集める: { where, part?, words } */
const groups = [{ where: 'カテゴリ', words: CATEGORIES.map((c) => c.label) }];
for (const c of CATEGORIES) {
  groups.push({ where: `${c.label} のページ`, words: c.pages.map((p) => p.title) });
  for (const p of c.pages) {
    if (p.kind === 'adjust') {
      groups.push({ where: `${c.label} の微調整`, words: p.rows.map((r) => r.label) });
      for (const r of p.rows) groups.push({ where: `${c.label} の ${r.label} の両端`, words: [r.lo, r.hi] });
    } else groups.push({ where: `${c.label} › ${p.title}`, part: p.part, words: p.names });
  }
  for (const s of c.colors) {
    groups.push({ where: `${c.label} の色の列`, words: [s.title] });
    groups.push({ where: s.title, part: s.part, words: s.names });
  }
}

test('すべてのラベルに英語がある', () => {
  for (const { where, part, words } of groups) {
    for (const ja of words) {
      const en = tr(ja, 'en', part);
      assert.ok(en !== ja && en.trim() !== '' && !JAPANESE.test(en), `${where}:「${ja}」の英語が無い（src/i18n.ts の EN に足す）`);
      assert.ok(!JAPANESE.test(tr(ja, 'en')), `${where}:「${ja}」は、パーツを渡さなくても英語になる`);
      assert.equal(tr(ja, 'ja', part), ja);
    }
  }
});

test('余った訳が無い', () => {
  const used = new Set(groups.flatMap((g) => g.words));
  assert.deepEqual(Object.keys(EN).filter((ja) => !used.has(ja)), []);
  for (const [part, table] of Object.entries(EN_BY_PART)) {
    const words = new Set(groups.filter((g) => g.part === part).flatMap((g) => g.words));
    assert.deepEqual(Object.keys(table).filter((ja) => !words.has(ja)), [], `${part} の訳し分け`);
  }
});

test('一緒に並ぶ言葉の中で、英語名が重ならない', () => {
  for (const { where, part, words } of groups) {
    const seen = new Map();
    for (const ja of words) {
      const en = tr(ja, 'en', part);
      assert.ok(!seen.has(en), `${where}:「${seen.get(en)}」と「${ja}」が、どちらも ${en}`);
      seen.set(en, ja);
    }
  }
});

test('partName: 形と色のパーツはすべての番号に名前があり、微調整と範囲の外は空文字', () => {
  for (const [part, count] of PARTS) {
    const adjust = /(Y|Gap|Size|Tilt)$/.test(part);
    for (let i = 0; i < count; i++) {
      assert.equal(partName(part, i) === '', adjust, `${part} ${i}`);
      assert.equal(partName(part, i, 'ja') === '', adjust, `${part} ${i}`);
    }
    assert.equal(partName(part, count), '');
  }
  assert.equal(partName('front', 25), 'Undercut');
  assert.equal(partName('front', 25, 'ja'), 'ツーブロック');
  assert.equal(partName('mouth', 10), 'Big smile');
  assert.equal(partName('eye', 5), 'Happy');
  assert.equal(tr('表に無い言葉', 'en'), '表に無い言葉');
});
