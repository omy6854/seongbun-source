import type { Product } from "./api";
import { evaluateAllergy, isDanger, overallKind } from "./allergy";

export interface Recommendation {
  product: Product;
  sugarDiff?: number; // 양수 = 기존 제품보다 적음
  sodiumDiff?: number;
  reasons: string[];
  score: number; // 개선율 평균(%)
  partial: boolean; // 일부 영양정보 부족
  allergyUnknown: boolean;
}

const rel = (base: number | undefined, diff: number | undefined) =>
  base !== undefined && diff !== undefined && base > 0 ? diff / base : 0;

export function rankAlternatives(base: Product, pool: Product[], mine: string[], limit: number): Recommendation[] {
  const out: Recommendation[] = [];
  for (const p of pool) {
    if (p.code === base.code) continue;
    const sugarDiff = base.n.sugars !== undefined && p.n.sugars !== undefined ? base.n.sugars - p.n.sugars : undefined;
    const sodiumDiff = base.n.sodium !== undefined && p.n.sodium !== undefined ? base.n.sodium - p.n.sodium : undefined;
    if (sugarDiff === undefined && sodiumDiff === undefined) continue;
    if ((sugarDiff ?? 0) < 0 || (sodiumDiff ?? 0) < 0) continue; // 하나라도 나빠지면 제외
    if ((sugarDiff ?? 0) <= 0 && (sodiumDiff ?? 0) <= 0) continue; // 개선이 없으면 제외
    const kind = overallKind(evaluateAllergy(p, mine));
    if (isDanger(kind)) continue;
    const reasons: string[] = [];
    if ((sugarDiff ?? 0) > 0) reasons.push(`당류가 ${Math.round((sugarDiff as number) * 10) / 10}g 적어요`);
    if ((sodiumDiff ?? 0) > 0) reasons.push(`나트륨이 ${Math.round(sodiumDiff as number)}mg 적어요`);
    if (mine.length > 0 && kind === "none") reasons.push("내 알레르기 성분이 확인되지 않았어요");
    const parts = [rel(base.n.sugars, sugarDiff), rel(base.n.sodium, sodiumDiff)];
    out.push({
      product: p, sugarDiff, sodiumDiff, reasons,
      score: Math.round(((parts[0] + parts[1]) / 2) * 100),
      partial: p.n.sugars === undefined || p.n.sodium === undefined,
      allergyUnknown: mine.length > 0 && kind === "unknown",
    });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** 기준 제품 없이: 당류·나트륨이 모두 낮은 제품을 내 취향 카테고리에서 고른다 */
export function rankPersonal(pool: Product[], mine: string[], limit: number): Recommendation[] {
  const out: Recommendation[] = [];
  for (const p of pool) {
    if (p.n.sugars === undefined || p.n.sodium === undefined) continue;
    if (p.n.sugars > 22.5 || p.n.sodium > 600) continue;
    const kind = overallKind(evaluateAllergy(p, mine));
    if (isDanger(kind)) continue;
    const reasons = [`당류 ${Math.round(p.n.sugars * 10) / 10}g · 나트륨 ${Math.round(p.n.sodium)}mg로 낮은 편이에요`];
    if (mine.length > 0 && kind === "none") reasons.push("내 알레르기 성분이 확인되지 않았어요");
    out.push({
      product: p, reasons, partial: false, allergyUnknown: mine.length > 0 && kind === "unknown",
      score: Math.round(100 - (p.n.sugars / 45 + p.n.sodium / 1200) * 50),
    });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** 제품의 카테고리 후보 (구체적인 것부터) */
export const categoryCandidates = (p: Product) => [...p.categories].reverse().slice(0, 3);
