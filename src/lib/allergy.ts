import type { Product } from "./api";

export interface AllergyDef {
  id: string;
  label: string;
  icon: string;
  tags: string[]; // 제품에 직접 표시되는 알레르기 분류 (일치)
  related: string[]; // 더 넓은 분류만 표시된 경우 (관련 가능성)
  keywords: string[]; // 원재료 문구에서 찾을 단어
}

export const ALLERGY_DEFS: AllergyDef[] = [
  { id: "milk", label: "우유", icon: "🥛", tags: ["en:milk"], related: [], keywords: ["우유", "milk", "유청", "whey", "카제인", "casein", "유당", "lactose", "버터", "butter", "치즈", "cheese"] },
  { id: "egg", label: "달걀", icon: "🥚", tags: ["en:eggs"], related: [], keywords: ["달걀", "계란", "egg", "난백", "난황"] },
  { id: "peanut", label: "땅콩", icon: "🥜", tags: ["en:peanuts"], related: [], keywords: ["땅콩", "peanut"] },
  { id: "soy", label: "대두", icon: "🫘", tags: ["en:soybeans"], related: [], keywords: ["대두", "soy"] },
  { id: "wheat", label: "밀", icon: "🌾", tags: ["en:gluten"], related: [], keywords: ["밀가루", "소맥", "wheat", "gluten", "글루텐"] },
  { id: "shrimp", label: "새우", icon: "🦐", tags: [], related: ["en:crustaceans"], keywords: ["새우", "shrimp", "prawn"] },
  { id: "crab", label: "게", icon: "🦀", tags: [], related: ["en:crustaceans"], keywords: ["꽃게", "대게", "게살", "게맛살", "crab"] },
  { id: "mackerel", label: "고등어", icon: "🐟", tags: [], related: ["en:fish"], keywords: ["고등어", "mackerel"] },
  { id: "pork", label: "돼지고기", icon: "🐖", tags: [], related: [], keywords: ["돼지", "pork", "돈육"] },
  { id: "peach", label: "복숭아", icon: "🍑", tags: [], related: [], keywords: ["복숭아", "peach"] },
  { id: "tomato", label: "토마토", icon: "🍅", tags: [], related: [], keywords: ["토마토", "tomato"] },
];

export const allergyLabel = (id: string) => ALLERGY_DEFS.find((a) => a.id === id)?.label ?? id;

/** match: 일치(위험) / related: 관련 분류 표시 / traces: 교차오염 가능 / none: 확인된 범위에서 미발견 / unknown: 정보 부족 */
export type AllergyKind = "match" | "related" | "traces" | "none" | "unknown";

export interface AllergyResult {
  id: string;
  kind: AllergyKind;
  detail: string;
}

const RANK: Record<AllergyKind, number> = { match: 4, related: 3, traces: 2, unknown: 1, none: 0 };

export function evaluateAllergy(p: Product, mine: string[]): AllergyResult[] {
  const text = (p.ingredients ?? "").toLowerCase();
  const hasData = p.allergens.length > 0 || text.length > 0;
  return mine
    .map((id) => ALLERGY_DEFS.find((d) => d.id === id))
    .filter((d): d is AllergyDef => d !== undefined)
    .map((d): AllergyResult => {
      if (d.tags.some((t) => p.allergens.includes(t))) {
        return { id: d.id, kind: "match", detail: "제품에 알레르기 성분으로 표시되어 있어요" };
      }
      const kw = d.keywords.find((k) => text.includes(k.toLowerCase()));
      if (kw) return { id: d.id, kind: "match", detail: `원재료에서 '${kw}'가 확인됐어요` };
      if (d.related.some((t) => p.allergens.includes(t))) {
        return { id: d.id, kind: "related", detail: "관련 분류(갑각류·생선류)가 표시돼 있어요. 포장을 꼭 확인하세요" };
      }
      if (d.tags.some((t) => p.traces.includes(t)) || d.related.some((t) => p.traces.includes(t))) {
        return { id: d.id, kind: "traces", detail: "같은 설비 사용 등 교차오염 가능성이 표시돼 있어요" };
      }
      if (!hasData) return { id: d.id, kind: "unknown", detail: "원재료·알레르기 정보가 없어 확인할 수 없어요" };
      return { id: d.id, kind: "none", detail: "확인된 데이터 범위에서는 발견되지 않았어요" };
    });
}

export function overallKind(results: AllergyResult[]): AllergyKind | null {
  if (results.length === 0) return null;
  return results.reduce<AllergyKind>((a, r) => (RANK[r.kind] > RANK[a] ? r.kind : a), "none");
}

export const isDanger = (k: AllergyKind | null) => k === "match" || k === "related" || k === "traces";
