import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppCtx, type AppApi, type SearchState, type View } from "./lib/app";
import { searchProducts, type Product } from "./lib/api";
import { PRICE, useStore } from "./lib/store";
import { Icon, Modal, PremiumBadge } from "./components/ui";
import Auth from "./pages/Auth";
import Home from "./pages/Home";
import Search from "./pages/Search";
import Detail from "./pages/Detail";
import Favorites from "./pages/Favorites";
import Compare from "./pages/Compare";
import Allergy from "./pages/Allergy";
import Alternatives from "./pages/Alternatives";
import Premium from "./pages/Premium";
import MyPage from "./pages/MyPage";

const NAV: { view: View; label: string; icon: string }[] = [
  { view: "home", label: "홈", icon: "home" },
  { view: "search", label: "제품 검색", icon: "search" },
  { view: "favorites", label: "즐겨찾기", icon: "heart" },
  { view: "compare", label: "제품 비교", icon: "compare" },
  { view: "allergy", label: "내 알레르기", icon: "shield" },
  { view: "alternatives", label: "대체품 추천", icon: "refresh" },
  { view: "premium", label: "멤버십", icon: "star" },
  { view: "mypage", label: "마이페이지", icon: "user" },
];
const BOTTOM: View[] = ["home", "search", "favorites", "compare"];

export default function App() {
  const store = useStore();
  const [view, setView] = useState<View>("home");
  const stackRef = useRef<View[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [altBase, setAltBase] = useState<Product | null>(null);
  const [search, setSearch] = useState<SearchState>({ query: "", results: null, loading: false, error: "", koreaOnly: false });
  const [upsellMsg, setUpsellMsg] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const go = useCallback((v: View) => {
    stackRef.current = [...stackRef.current, view].slice(-20);
    setView(v);
    setMore(false);
    window.scrollTo({ top: 0 });
  }, [view]);

  const back = useCallback(() => {
    const prev = stackRef.current[stackRef.current.length - 1];
    stackRef.current = stackRef.current.slice(0, -1);
    setView(prev ?? "home");
    window.scrollTo({ top: 0 });
  }, []);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(""), 2200);
  }, []);

  const upsell = useCallback((reason?: string) => setUpsellMsg(reason ?? ""), []);

  const open = useCallback((p: Product) => {
    setSelected(p);
    store.addHistory(p);
    go("detail");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, store.addHistory]);

  const runSearch = useCallback((q?: string) => {
    const query = (q ?? search.query).trim();
    if (!query) {
      setSearch((s) => ({ ...s, error: "검색어를 입력해 주세요", results: null }));
      return;
    }
    if (!store.useSearch()) {
      upsell(`무료 회원은 하루 ${store.limits.searches}회까지 검색할 수 있어요. 오늘 검색 횟수를 모두 사용했어요.`);
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setSearch((s) => ({ ...s, query, loading: true, error: "" }));
    if (view !== "search") go("search");
    searchProducts(query, search.koreaOnly, ctrl.signal)
      .then((results) => setSearch((s) => ({ ...s, results, loading: false })))
      .catch((e: Error) => {
        if (e.name === "AbortError") return;
        setSearch((s) => ({ ...s, results: null, loading: false, error: "잠시 후 다시 시도해 주세요. 네트워크 상태를 확인해 주세요." }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.query, search.koreaOnly, view, go, store.useSearch, store.limits.searches, upsell]);

  const api = useMemo<AppApi>(() => ({
    view, selected, go, back, open, search,
    setQuery: (q) => setSearch((s) => ({ ...s, query: q })),
    setKoreaOnly: (b) => setSearch((s) => ({ ...s, koreaOnly: b })),
    runSearch, upsell, altBase,
    findAlternatives: (p) => { setAltBase(p); go("alternatives"); },
    toast,
  }), [view, selected, go, back, open, search, runSearch, upsell, altBase, toast]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [store.user?.id]);

  if (!store.user) return <Auth />;

  const page = (() => {
    switch (view) {
      case "home": return <Home />;
      case "search": return <Search />;
      case "detail": return <Detail />;
      case "favorites": return <Favorites />;
      case "compare": return <Compare />;
      case "allergy": return <Allergy />;
      case "alternatives": return <Alternatives />;
      case "premium": return <Premium />;
      case "mypage": return <MyPage />;
    }
  })();
  const active: View = view === "detail" ? "search" : view;

  return (
    <AppCtx.Provider value={api}>
      <div className="shell">
        <header className="topbar">
          <button className="brand" onClick={() => go("home")}>
            <span className="logo"><Icon name="leaf" size={20} /></span>
            <span>성분스캐너</span>
          </button>
          <nav className="tabs" aria-label="주요 메뉴">
            {NAV.map((n) => (
              <button key={n.view} className={active === n.view ? "tab on" : "tab"} onClick={() => go(n.view)}>
                <Icon name={n.icon} size={16} />{n.label}
              </button>
            ))}
          </nav>
          <button className="me" onClick={() => go("mypage")}>
            {store.isPremium ? <PremiumBadge small /> : <span className="freebadge">FREE</span>}
            <span className="avatar sm">{store.user.nickname.slice(0, 1)}</span>
          </button>
        </header>

        <main key={view} className="view">{page}</main>

        <footer className="foot">
          <p>성분스캐너 · 만든 사람 오민영 (20261341)</p>
          <p>식품 정보는 Open Food Facts의 사용자 등록 데이터이며 참고용입니다. 알레르기 확인은 반드시 실제 포장지를 확인하세요.</p>
        </footer>

        <nav className="bottom" aria-label="하단 메뉴">
          {BOTTOM.map((v) => {
            const n = NAV.find((x) => x.view === v)!;
            return (
              <button key={v} className={active === v ? "on" : ""} onClick={() => go(v)}>
                <Icon name={n.icon} /><span>{n.label}</span>
              </button>
            );
          })}
          <button className={more ? "on" : ""} onClick={() => setMore(true)}><Icon name="menu" /><span>더보기</span></button>
        </nav>

        {more && (
          <Modal onClose={() => setMore(false)}>
            <h2>메뉴</h2>
            <div className="more-list">
              {NAV.filter((n) => !BOTTOM.includes(n.view)).map((n) => (
                <button key={n.view} onClick={() => go(n.view)}><Icon name={n.icon} />{n.label}</button>
              ))}
            </div>
          </Modal>
        )}

        {upsellMsg !== null && (
          <Modal onClose={() => setUpsellMsg(null)}>
            <div className="upsell">
              <PremiumBadge />
              <h2>나에게 맞는 더 스마트한 식품 분석을 경험해 보세요!</h2>
              {upsellMsg && <p className="muted">{upsellMsg}</p>}
              <p>월 <b>{PRICE.toLocaleString()}원</b>으로 프리미엄 기능을 이용할 수 있어요.</p>
              <div className="btn-row">
                <button className="btn gold" onClick={() => { setUpsellMsg(null); go("premium"); }}>프리미엄 알아보기</button>
                <button className="btn ghost" onClick={() => setUpsellMsg(null)}>나중에</button>
              </div>
            </div>
          </Modal>
        )}

        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      </div>
    </AppCtx.Provider>
  );
}
