import { useApp } from "../lib/app";
import { useStore } from "../lib/store";
import { AdBanner, Empty, Icon, PremiumBadge, Thumb } from "../components/ui";
import { fmt, type Nutrition } from "../lib/api";

interface Row { key: keyof Nutrition; label: string; unit: string; digits: number; best: "min" | "max" | "none"; premium?: boolean }

const ROWS: Row[] = [
  { key: "sugars", label: "당류", unit: "g", digits: 1, best: "min" },
  { key: "sodium", label: "나트륨", unit: "mg", digits: 0, best: "min" },
  { key: "kcal", label: "열량", unit: "kcal", digits: 0, best: "min" },
  { key: "protein", label: "단백질", unit: "g", digits: 1, best: "max" },
  { key: "fat", label: "지방", unit: "g", digits: 1, best: "min" },
  { key: "satFat", label: "포화지방", unit: "g", digits: 1, best: "min", premium: true },
  { key: "carbs", label: "탄수화물", unit: "g", digits: 1, best: "none", premium: true },
  { key: "salt", label: "소금", unit: "g", digits: 1, best: "min", premium: true },
];

export default function Compare() {
  const { go, upsell } = useApp();
  const s = useStore();
  const list = s.data.compare;

  if (list.length < 2) {
    return (
      <div className="page">
        <h1 className="page-title">제품 비교</h1>
        <Empty icon="compare" title="비교할 제품을 2개 이상 담아 주세요" text={`제품 상세에서 '비교에 담기'를 누르면 여기에 모여요. (${list.length}/${s.limits.compare}개 담김)`}>
          {list.length === 1 && <p className="muted">담긴 제품: {list[0].name}</p>}
          <button className="btn primary" onClick={() => go("search")}>제품 검색하러 가기</button>
        </Empty>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="sec-head">
        <h1 className="page-title">제품 비교</h1>
        <button className="link-btn" onClick={() => s.clearCompare()}>모두 비우기</button>
      </div>
      <p className="muted">100g(또는 100ml) 기준 · 초록색이 가장 좋은 값이에요 ({list.length}/{s.limits.compare}개)</p>

      <div className="tscroll">
        <table className="ctable">
          <thead>
            <tr>
              <th />
              {list.map((p) => (
                <th key={p.code}>
                  <div className="chead"><Thumb p={p} size={56} /><span>{p.name}</span>
                    <button className="mini-x" aria-label="빼기" onClick={() => s.toggleCompare(p)}><Icon name="x" size={14} /></button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.filter((r) => s.isPremium || !r.premium).map((r) => {
              const vals = list.map((p) => p.n[r.key]);
              const defined = vals.filter((v): v is number => v !== undefined);
              const max = Math.max(...defined, 0);
              const bestV = defined.length < 2 || r.best === "none" ? undefined : r.best === "min" ? Math.min(...defined) : Math.max(...defined);
              return (
                <tr key={r.key}>
                  <th>{r.label}</th>
                  {list.map((p, i) => {
                    const v = vals[i];
                    const isBest = v !== undefined && bestV !== undefined && v === bestV && defined.some((d) => d !== bestV);
                    const diff = v !== undefined && bestV !== undefined && v !== bestV ? v - bestV : undefined;
                    return (
                      <td key={p.code} className={isBest ? "best" : ""}>
                        <div className="cval">{fmt(v, r.unit, r.digits)}</div>
                        {v !== undefined && max > 0 && (
                          <div className="cbar"><i style={{ width: `${(v / max) * 100}%` }} /></div>
                        )}
                        {diff !== undefined && (
                          <small className="muted">{diff > 0 ? "+" : ""}{Math.round(diff * 10) / 10}{r.unit}</small>
                        )}
                        {isBest && <small className="bestmark"><Icon name="check" size={12} />가장 좋음</small>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!s.isPremium && (
        <div className="panel soft locked-note">
          <PremiumBadge small />
          <p>포화지방·탄수화물·소금 비교와 최대 4개 제품 비교는 프리미엄에서 이용할 수 있어요.</p>
          <button className="link-btn" onClick={() => upsell("상세 제품 비교는 프리미엄 회원이 이용할 수 있어요.")}>자세히 보기</button>
        </div>
      )}
      <AdBanner />
    </div>
  );
}
