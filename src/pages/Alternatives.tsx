import { useEffect, useMemo, useState } from "react";
import { useApp } from "../lib/app";
import { useStore } from "../lib/store";
import { AdBanner, Empty, Icon, Loader, PremiumBadge, Thumb, HeartButton } from "../components/ui";
import { fetchCategoryProducts, fmt, type Product } from "../lib/api";
import { categoryCandidates, rankAlternatives, rankPersonal, type Recommendation } from "../lib/recommend";

function RecCard({ r, base }: { r: Recommendation; base?: Product }) {
  const { open } = useApp();
  const p = r.product;
  return (
    <article className="rcard" onClick={() => open(p)}>
      <Thumb p={p} size={76} />
      <div className="rcard-main">
        <h3>{p.name}</h3>
        <p className="muted">{p.brand || "브랜드 정보 없음"}</p>
        <div className="rvals">
          <span>당류 <b>{fmt(p.n.sugars, "g")}</b>{r.sugarDiff !== undefined && r.sugarDiff > 0 && <em>▼{Math.round(r.sugarDiff * 10) / 10}g</em>}</span>
          <span>나트륨 <b>{fmt(p.n.sodium, "mg", 0)}</b>{r.sodiumDiff !== undefined && r.sodiumDiff > 0 && <em>▼{Math.round(r.sodiumDiff)}mg</em>}</span>
        </div>
        {base && <p className="small muted">기존 제품({base.name}) 대비</p>}
        <ul className="reasons">{r.reasons.map((x) => <li key={x}><Icon name="check" size={12} />{x}</li>)}</ul>
        {r.partial && <p className="warn-line">일부 영양정보가 부족한 제품이에요</p>}
        {r.allergyUnknown && <p className="warn-line">알레르기 정보가 부족해요. 포장을 확인하세요</p>}
      </div>
      <HeartButton p={p} />
    </article>
  );
}

export default function Alternatives() {
  const { altBase, go, open, upsell } = useApp();
  const s = useStore();
  const [base, setBase] = useState<Product | null>(altBase);
  const [recs, setRecs] = useState<Recommendation[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [personal, setPersonal] = useState<Recommendation[] | null>(null);
  const [pLoading, setPLoading] = useState(false);
  const [pMsg, setPMsg] = useState("");

  const mine = s.data.allergies;
  const limit = s.limits.alternatives;

  useEffect(() => {
    if (!base) return;
    const ctrl = new AbortController();
    setLoading(true); setError(""); setRecs(null);
    (async () => {
      try {
        if (base.n.sugars === undefined && base.n.sodium === undefined) {
          setRecs([]); return;
        }
        const pool = new Map<string, Product>();
        for (const tag of categoryCandidates(base)) {
          const list = await fetchCategoryProducts(tag, ctrl.signal);
          list.forEach((p) => pool.set(p.code, p));
          if (rankAlternatives(base, [...pool.values()], mine, 12).length >= 4) break;
        }
        setRecs(rankAlternatives(base, [...pool.values()], mine, 12));
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setError("대체 식품을 불러올 수 없어요. 잠시 후 다시 시도해 주세요.");
      } finally {
        setLoading(false);
      }
    })();
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base?.code, mine.join(",")]);

  const candidates = useMemo(() => {
    const m = new Map<string, Product>();
    [...s.data.favorites, ...s.data.history].forEach((p) => m.set(p.code, p));
    return [...m.values()];
  }, [s.data.favorites, s.data.history]);

  const loadPersonal = async () => {
    if (!s.isPremium) { upsell("개인 맞춤형 식품 추천은 프리미엄 회원이 이용할 수 있어요."); return; }
    const count = new Map<string, number>();
    candidates.forEach((p) => { const t = categoryCandidates(p)[0]; if (t) count.set(t, (count.get(t) ?? 0) + 1); });
    const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (!top) { setPMsg("즐겨찾기나 검색 기록이 쌓이면 취향에 맞는 제품을 추천해 드려요."); return; }
    setPLoading(true); setPMsg("");
    try {
      const list = await fetchCategoryProducts(top);
      const r = rankPersonal(list, mine, 6);
      setPersonal(r);
      if (r.length === 0) setPMsg("조건에 맞는 제품을 찾지 못했어요.");
    } catch {
      setPMsg("추천을 불러올 수 없어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setPLoading(false);
    }
  };

  const shown = recs ? recs.slice(0, limit) : [];
  const hidden = recs ? Math.max(0, recs.length - limit) : 0;

  return (
    <div className="page">
      <h1 className="page-title">맞춤형 대체품 추천</h1>
      <p className="muted">선택한 제품보다 당류·나트륨이 낮고, 내 알레르기 성분이 확인되지 않은 제품을 실제 Open Food Facts 데이터에서 찾아요.</p>

      {candidates.length > 0 && (
        <div className="picker">
          <span className="muted small">기준 제품 선택</span>
          <div className="picker-row">
            {candidates.slice(0, 8).map((p) => (
              <button key={p.code} className={base?.code === p.code ? "pick on" : "pick"} onClick={() => setBase(p)}>
                <Thumb p={p} size={36} /><span>{p.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {!base && (
        <Empty icon="refresh" title="기준 제품을 선택해 주세요" text="제품 상세의 '대체품 찾기'를 누르거나, 위 목록에서 즐겨찾기·최근 검색 제품을 골라 보세요.">
          <button className="btn primary" onClick={() => go("search")}>제품 검색하러 가기</button>
        </Empty>
      )}

      {base && (
        <div className="basebox" onClick={() => open(base)}>
          <Thumb p={base} size={56} />
          <div><strong>{base.name}</strong><p className="muted small">당류 {fmt(base.n.sugars, "g")} · 나트륨 {fmt(base.n.sodium, "mg", 0)}</p></div>
        </div>
      )}

      {loading && <Loader text="대체 식품을 찾는 중이에요..." />}
      {error && <Empty icon="alert" title="추천을 불러올 수 없어요" text={error} />}
      {base && !loading && !error && recs !== null && recs.length === 0 && (
        <Empty title="추천할 수 있는 제품을 찾지 못했어요" text="영양정보가 부족하거나, 같은 분류에서 더 나은 제품이 확인되지 않았어요." />
      )}
      {shown.length > 0 && (
        <div className="rlist">{shown.map((r) => <RecCard key={r.product.code} r={r} base={base ?? undefined} />)}</div>
      )}
      {hidden > 0 && (
        <div className="panel soft locked-note">
          <PremiumBadge small />
          <p>더 낮은 당류·나트륨 제품이 {hidden}개 더 있어요. 프리미엄에서는 확장된 추천을 볼 수 있어요.</p>
          <button className="link-btn" onClick={() => upsell("확장된 대체 식품 추천은 프리미엄 회원이 이용할 수 있어요.")}>더 보기</button>
        </div>
      )}

      <section className="panel">
        <h3 className="panel-title"><Icon name="star" size={18} />내 취향 맞춤 추천 <PremiumBadge small /></h3>
        <p className="muted small">즐겨찾기와 검색 기록에서 자주 본 분류를 찾아, 당류·나트륨이 모두 낮은 제품을 추천해요.</p>
        <button className="btn primary" onClick={loadPersonal} disabled={pLoading}>
          {s.isPremium ? "내 취향 추천 받기" : <><Icon name="lock" size={14} />프리미엄 기능</>}
        </button>
        {pLoading && <Loader text="추천을 만드는 중이에요..." />}
        {pMsg && <p className="muted small">{pMsg}</p>}
        {personal && personal.length > 0 && <div className="rlist">{personal.map((r) => <RecCard key={r.product.code} r={r} />)}</div>}
      </section>

      <div className="affiliate">
        <span className="ad-tag">제휴</span>
        <div><strong>건강식품 제휴 상품</strong><p>제휴 준비 중이에요. 추천 결과와 구분해서 별도로 표시할 예정이에요.</p></div>
      </div>
      <AdBanner />
    </div>
  );
}
