import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Product } from "./api";

export type Tier = "free" | "premium";

export interface Subscription {
  tier: Tier;
  status: "active" | "canceled"; // canceled: 해지 예정(종료일까지 이용)
  since?: string;
  renewsOn?: string;
  endsOn?: string;
}

export interface UserData {
  allergies: string[];
  favorites: Product[];
  history: Product[];
  compare: Product[];
  sub: Subscription;
  usage: { date: string; searches: number };
}

export interface User {
  id: string;
  nickname: string;
  email?: string;
  createdAt: string;
}

export const PRICE = 4900;

export const LIMITS = {
  free: { favorites: 10, history: 5, compare: 2, searches: 10, alternatives: 3 },
  premium: { favorites: Infinity, history: 50, compare: 4, searches: Infinity, alternatives: 12 },
} as const;

const KEY = "sc:v2";
const today = () => new Date().toLocaleDateString("sv-SE");
const addDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("sv-SE");
};

const blank = (): UserData => ({
  allergies: [], favorites: [], history: [], compare: [],
  sub: { tier: "free", status: "active" },
  usage: { date: today(), searches: 0 },
});

interface Persisted {
  users: User[];
  current: string | null;
  data: Record<string, UserData>;
}

function load(): Persisted {
  try {
    const s = localStorage.getItem(KEY);
    if (s) {
      const p = JSON.parse(s) as Persisted;
      for (const id of Object.keys(p.data)) {
        p.data[id] = { ...blank(), ...p.data[id] };
        const sub = p.data[id].sub;
        if (sub.status === "canceled" && sub.endsOn && sub.endsOn < today()) {
          p.data[id].sub = { tier: "free", status: "active" };
        }
      }
      return p;
    }
  } catch {
    /* 저장소를 읽을 수 없으면 새로 시작 */
  }
  return { users: [], current: null, data: {} };
}

export type ToggleResult = "added" | "removed" | "limit";

export interface Store {
  users: User[];
  user: User | null;
  data: UserData;
  isPremium: boolean;
  limits: (typeof LIMITS)[Tier];
  createUser: (nickname: string, email?: string) => void;
  login: (id: string) => void;
  logout: () => void;
  deleteUser: (id: string) => void;
  toggleAllergy: (id: string) => void;
  toggleFavorite: (p: Product) => ToggleResult;
  isFavorite: (code: string) => boolean;
  toggleCompare: (p: Product) => ToggleResult;
  inCompare: (code: string) => boolean;
  clearCompare: () => void;
  addHistory: (p: Product) => void;
  removeHistory: (code: string) => void;
  clearHistory: () => void;
  useSearch: () => boolean; // 오늘 검색 횟수 사용 (false면 한도 초과)
  searchesLeft: number;
  startPremium: () => void;
  cancelPremium: () => void;
  resumePremium: () => void;
  backToFree: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [all, setAll] = useState<Persisted>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      /* 저장 실패해도 계속 동작 */
    }
  }, [all]);

  const user = all.users.find((u) => u.id === all.current) ?? null;
  const rawData = user ? all.data[user.id] ?? blank() : blank();
  const data: UserData = rawData.usage.date === today() ? rawData : { ...rawData, usage: { date: today(), searches: 0 } };
  const isPremium = data.sub.tier === "premium";
  const limits = LIMITS[data.sub.tier];

  const update = useCallback(
    (fn: (d: UserData) => UserData) =>
      setAll((prev) => {
        if (!prev.current) return prev;
        const cur = prev.data[prev.current] ?? blank();
        const base = cur.usage.date === today() ? cur : { ...cur, usage: { date: today(), searches: 0 } };
        return { ...prev, data: { ...prev.data, [prev.current]: fn(base) } };
      }),
    []
  );

  const store = useMemo<Store>(() => {
    const toggleList = (key: "favorites" | "compare", p: Product, max: number): ToggleResult => {
      const exists = data[key].some((x) => x.code === p.code);
      if (exists) {
        update((d) => ({ ...d, [key]: d[key].filter((x) => x.code !== p.code) }));
        return "removed";
      }
      if (data[key].length >= max) return "limit";
      update((d) => ({ ...d, [key]: [p, ...d[key]] }));
      return "added";
    };
    return {
      users: all.users, user, data, isPremium, limits,
      createUser: (nickname, email) =>
        setAll((prev) => {
          const id = `u${Date.now().toString(36)}`;
          const u: User = { id, nickname: nickname.trim() || "게스트", email: email?.trim() || undefined, createdAt: today() };
          return { users: [...prev.users, u], current: id, data: { ...prev.data, [id]: blank() } };
        }),
      login: (id) => setAll((prev) => ({ ...prev, current: id })),
      logout: () => setAll((prev) => ({ ...prev, current: null })),
      deleteUser: (id) =>
        setAll((prev) => {
          const rest = { ...prev.data };
          delete rest[id];
          return { users: prev.users.filter((u) => u.id !== id), current: prev.current === id ? null : prev.current, data: rest };
        }),
      toggleAllergy: (id) =>
        update((d) => ({ ...d, allergies: d.allergies.includes(id) ? d.allergies.filter((a) => a !== id) : [...d.allergies, id] })),
      toggleFavorite: (p) => toggleList("favorites", p, limits.favorites),
      isFavorite: (code) => data.favorites.some((f) => f.code === code),
      toggleCompare: (p) => toggleList("compare", p, limits.compare),
      inCompare: (code) => data.compare.some((c) => c.code === code),
      clearCompare: () => update((d) => ({ ...d, compare: [] })),
      addHistory: (p) =>
        update((d) => ({ ...d, history: [p, ...d.history.filter((h) => h.code !== p.code)].slice(0, limits.history) })),
      removeHistory: (code) => update((d) => ({ ...d, history: d.history.filter((h) => h.code !== code) })),
      clearHistory: () => update((d) => ({ ...d, history: [] })),
      useSearch: () => {
        if (data.usage.searches >= limits.searches) return false;
        update((d) => ({ ...d, usage: { date: today(), searches: d.usage.searches + 1 } }));
        return true;
      },
      searchesLeft: limits.searches === Infinity ? Infinity : Math.max(0, limits.searches - data.usage.searches),
      // 테스트용 전환: 실제 결제는 일어나지 않는다
      startPremium: () =>
        update((d) => ({ ...d, sub: { tier: "premium", status: "active", since: today(), renewsOn: addDays(30) } })),
      cancelPremium: () =>
        update((d) => ({ ...d, sub: { ...d.sub, status: "canceled", endsOn: d.sub.renewsOn ?? addDays(30) } })),
      resumePremium: () => update((d) => ({ ...d, sub: { ...d.sub, status: "active", endsOn: undefined } })),
      backToFree: () => update((d) => ({ ...d, sub: { tier: "free", status: "active" } })),
    };
  }, [all.users, user, data, isPremium, limits, update]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider가 필요합니다");
  return s;
}
