/**
 * 役割: 写す範囲の名前と、viewBox の文字列の読み取り。
 * 入出力: VIEWS … 名前 → viewBox / viewBox(view) → viewBox の文字列（名前でも、'x y 幅 高さ' でもなければ null）
 */
import { VIEW_SMALL, VIEW_STAGE, VIEW_WHOLE } from './spec.ts';

/** portrait: 証明写真（正方形）/ closeup: 顔を大きく（小さいアイコン向き）/ bust: 胸まで（縦長） */
export const VIEWS = { portrait: VIEW_WHOLE, closeup: VIEW_SMALL, bust: VIEW_STAGE } as const;
export type ViewName = keyof typeof VIEWS;

export function viewBox(view: string): string | null {
  const box = Object.hasOwn(VIEWS, view) ? VIEWS[view as ViewName] : view;
  if (typeof box !== 'string') return null;
  // SVG の viewBox と同じく、空白でもカンマでも区切れる
  const nums = box.trim().split(/\s*,\s*|\s+/).map((v) => (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(v) ? Number(v) : Number.NaN));
  return nums.length !== 4 || !nums.every(Number.isFinite) || nums[2] <= 0 || nums[3] <= 0 ? null : nums.join(' ');
}
