export type Level = "low" | "mid" | "high" | "none";
export type GradeKey = "sugars" | "sodium";

// 100g(또는 100ml)당 자체 참고용 등급 기준 (영국 식품 신호등 표시 기준을 참고)
export const GRADE_INFO = {
  sugars: { label: "당류", unit: "g", low: 5, high: 22.5, max: 45 },
  sodium: { label: "나트륨", unit: "mg", low: 120, high: 600, max: 1200 },
} as const;

export const LEVEL_LABEL: Record<Level, string> = {
  low: "낮음", mid: "보통", high: "높음", none: "정보 없음",
};

export function gradeOf(key: GradeKey, v?: number): Level {
  if (v === undefined) return "none";
  const { low, high } = GRADE_INFO[key];
  if (v <= low) return "low";
  if (v <= high) return "mid";
  return "high";
}
