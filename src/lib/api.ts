export interface Nutrition {
  kcal?: number; // 열량(kcal)
  protein?: number; // 단백질(g)
  fat?: number; // 지방(g)
  satFat?: number; // 포화지방(g)
  carbs?: number; // 탄수화물(g)
  sugars?: number; // 당류(g)
  sodium?: number; // 나트륨(mg)
  salt?: number; // 소금(g)
}

export interface Product {
  code: string;
  name: string;
  brand: string;
  quantity?: string;
  image?: string;
  ingredients?: string;
  categories: string[];
  allergens: string[];
  traces: string[];
  n: Nutrition; // 100g(또는 100ml)당
}

const num = (v: unknown): number | undefined => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return undefined;
};

const FIELDS = [
  "code", "product_name", "product_name_ko", "brands", "quantity",
  "image_front_small_url", "image_front_url", "ingredients_text", "ingredients_text_ko",
  "categories_tags", "nutriments", "allergens_tags", "traces_tags",
].join(",");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseProduct(raw: any): Product | null {
  if (!raw || !raw.code) return null;
  const name = String(raw.product_name_ko || raw.product_name || "").trim();
  if (!name) return null;
  const nm = raw.nutriments ?? {};
  const sodiumG = num(nm["sodium_100g"]);
  const saltG = num(nm["salt_100g"]);
  const kj = num(nm["energy_100g"]);
  return {
    code: String(raw.code),
    name,
    brand: String(raw.brands ?? "").split(",")[0].trim(),
    quantity: raw.quantity ? String(raw.quantity) : undefined,
    image: raw.image_front_small_url || raw.image_front_url || undefined,
    ingredients: String(raw.ingredients_text_ko || raw.ingredients_text || "").trim() || undefined,
    categories: Array.isArray(raw.categories_tags) ? raw.categories_tags : [],
    allergens: Array.isArray(raw.allergens_tags) ? raw.allergens_tags : [],
    traces: Array.isArray(raw.traces_tags) ? raw.traces_tags : [],
    n: {
      kcal: num(nm["energy-kcal_100g"]) ?? (kj !== undefined ? Math.round(kj / 4.184) : undefined),
      protein: num(nm["proteins_100g"]),
      fat: num(nm["fat_100g"]),
      satFat: num(nm["saturated-fat_100g"]),
      carbs: num(nm["carbohydrates_100g"]),
      sugars: num(nm["sugars_100g"]),
      sodium: sodiumG !== undefined ? sodiumG * 1000 : saltG !== undefined ? saltG * 400 : undefined,
      salt: saltG ?? (sodiumG !== undefined ? sodiumG * 2.5 : undefined),
    },
  };
}

const BASE = "https://world.openfoodfacts.org";

async function getJson(url: string, signal?: AbortSignal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("요청 실패");
  return res.json();
}

const toProducts = (list: unknown): Product[] =>
  (Array.isArray(list) ? list : [])
    .map(parseProduct)
    .filter((p): p is Product => p !== null);

/** 제품명 또는 바코드 번호(숫자 8~14자리)로 검색 */
export async function searchProducts(query: string, koreaOnly: boolean, signal?: AbortSignal): Promise<Product[]> {
  const q = query.trim();
  if (/^\d{8,14}$/.test(q)) {
    const json = await getJson(`${BASE}/api/v2/product/${q}.json?fields=${FIELDS}`, signal);
    const p = json.status === 1 ? parseProduct(json.product) : null;
    return p ? [p] : [];
  }
  const params = new URLSearchParams({
    search_terms: q, search_simple: "1", action: "process", json: "1", page_size: "20", fields: FIELDS,
  });
  if (koreaOnly) {
    params.set("tagtype_0", "countries");
    params.set("tag_contains_0", "contains");
    params.set("tag_0", "south-korea");
  }
  const json = await getJson(`${BASE}/cgi/search.pl?${params.toString()}`, signal);
  return toProducts(json.products);
}

/** 같은 카테고리의 제품 목록 (대체 식품 후보) */
export async function fetchCategoryProducts(tag: string, signal?: AbortSignal): Promise<Product[]> {
  const params = new URLSearchParams({
    action: "process", json: "1", page_size: "50", fields: FIELDS, sort_by: "unique_scans_n",
    tagtype_0: "categories", tag_contains_0: "contains", tag_0: tag,
  });
  const json = await getJson(`${BASE}/cgi/search.pl?${params.toString()}`, signal);
  return toProducts(json.products);
}

export const hasNutrition = (p: Product) =>
  p.n.sugars !== undefined || p.n.sodium !== undefined || p.n.kcal !== undefined;

export const fmt = (v: number | undefined, unit: string, digits = 1) => {
  if (v === undefined) return "정보 없음";
  const f = 10 ** digits;
  return `${Math.round(v * f) / f}${unit}`;
};
