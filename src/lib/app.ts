import { createContext, useContext } from "react";
import type { Product } from "./api";

export type View =
  | "home" | "search" | "detail" | "favorites" | "compare"
  | "allergy" | "alternatives" | "premium" | "mypage";

export interface SearchState {
  query: string;
  results: Product[] | null;
  loading: boolean;
  error: string;
  koreaOnly: boolean;
}

export interface AppApi {
  view: View;
  selected: Product | null;
  go: (v: View) => void;
  back: () => void;
  open: (p: Product) => void;
  search: SearchState;
  setQuery: (q: string) => void;
  setKoreaOnly: (b: boolean) => void;
  runSearch: (q?: string) => void;
  upsell: (reason?: string) => void;
  altBase: Product | null;
  findAlternatives: (p: Product) => void;
  toast: (msg: string) => void;
}

export const AppCtx = createContext<AppApi | null>(null);

export function useApp(): AppApi {
  const a = useContext(AppCtx);
  if (!a) throw new Error("AppCtx가 필요합니다");
  return a;
}
