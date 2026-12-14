import { useState, type ReactNode } from "react";
import { useApp } from "../lib/app";
import { useStore } from "../lib/store";
import { AdBanner, AllergyPanel, Empty, Gauge, HeartButton, Icon, Modal, PremiumBadge, Thumb } from "../components/ui";
import { fmt } from "../lib/api";
import { GRADE_INFO } from "../lib/grade";

function Locked({ children, reason }: { children: ReactNode; reason: string }) {
  const s = useStore();
  const { upsell } = useApp();
  if (s.isPremium) return <>{children}</>;
  return (
    <div className="locked">
      <div className="locked-body" aria-hidden="true">{children}</div>
      <button className="locked-cta" onClick={() => upsell(reason)}>
        <Icon name="lock" size={18} /> 프리미엄에서 확인하기
      </button>
    </div>
  );
}

function Donut({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) {
  const kp = protein * 4, kc = carbs * 4, kf = fat * 9;
  const total = kp + kc + kf || 1;
  const parts = [
    { label: "탄수화물", v: kc, color: "#A8C3A0" },
    { label: "단백질", v: kp, color: "#315B43" },
    { label: "지방", v: kf, color: "#E3B978" },
  ];
  const R = 38, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 100 100" width="120" height="120">
        <circle cx="50" cy="50" r={R} fill="none" stroke="#EAF1E6" strokeWidth="14" />
        {parts.map((p) => {
          const len = (p.v / total) * C;
          const el = (
            <circle key={p.label} cx="50" cy="50" r={R} fill="none" stroke={p.color} strokeWidth="14"
              strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 50 50)" />
          );
          acc += len;
          return el;
        })}
      </svg>
      <ul>
        {parts.map((p) => (
          <li key={p.label}><i style={{ background: p.color }} />{p.label} {Math.round((p.v / total) * 100)}%</li>
        ))}
      </ul>
    </div>
  );
}

export default function Detail() {
  const { selected: p, back, go, toast, upsell, findAlternatives } = useApp();
  const s = useStore();
  const [info, setInfo] = useState(false);
  if (!p) return <Empty title="제품을 선택해 주세요" />;
  const n = p.n;
  const comparing = s.inCompare(p.code);

  const row = (label: string, value: string, strong = false) => (
    <tr><th>{label}</th><td className={strong ? "strong" : ""}>{value}</td></tr>
  );
  const donutOk = n.protein !== undefined && n.carbs !== undefined && n.fat !== undefined;

  return (
    <div className="page">
      <button className="back" onClick={back}>← 뒤로</button>
      <section className="dhead">
        <Thumb p={p} size={110} />
        <div className="dhead-main">
          <h1>{p.name}</h1>
          <p className="muted">{p.brand || "브랜드 정보 없음"}{p.quantity ? ` · ${p.quantity}` : ""}</p>
          <p className="muted small">바코드 {p.code}</p>
        </div>
        <HeartButton p={p} />
      </section>

      <div className="btn-row">
        <button className={comparing ? "btn primary" : "btn"} onClick={() => {
          const r = s.toggleCompare(p);
          if (r === "limit") upsell(`무료 회원은 제품을 ${s.limits.compare}개까지 비교할 수 있어요.`);
          else toast(r === "added" ? "비교 목록에 담았어요" : "비교 목록에서 뺐어요");
        }}>
          <Icon name="compare" size={16} />{comparing ? "비교에서 빼기" : "비교에 담기"}
        </button>
        <button className="btn" onClick={() => findAlternatives(p)}><Icon name="refresh" size={16} />대체품 찾기</button>
        {comparing && <button className="btn ghost" onClick={() => go("compare")}>비교 보기</button>}
      </div>

      <AllergyPanel p={p} />

      <section className="panel">
        <div className="sec-head">
          <h3 className="panel-title"><Icon name="leaf" size={18} />당류·나트륨 등급</h3>
          <button className="link-btn" onClick={() => setInfo(true)}>분류 기준</button>
        </div>
        <Gauge k="sugars" v={n.sugars} />
        <Gauge k="sodium" v={n.sodium} />
        <p className="fine">100g(또는 100ml) 기준이며, 성분스캐너의 자체 참고용 등급이에요. 영양정보가 없는 항목은 등급을 매기지 않아요.</p>
      </section>

      <section className="panel">
        <h3 className="panel-title"><Icon name="compare" size={18} />영양성분 <small>(100g 또는 100ml 기준)</small></h3>
        <table className="ntable"><tbody>
          {row("열량", fmt(n.kcal, "kcal", 0))}
          {row("당류", fmt(n.sugars, "g"))}
          {row("나트륨", fmt(n.sodium, "mg", 0))}
          {row("단백질", fmt(n.protein, "g"))}
          {row("지방", fmt(n.fat, "g"))}
        </tbody></table>
      </section>

      <section className="panel">
        <h3 className="panel-title">상세 영양성분 분석 <PremiumBadge small /></h3>
        <Locked reason="상세 영양성분 분석은 프리미엄 회원이 이용할 수 있어요.">
          <table className="ntable"><tbody>
            {row("포화지방", fmt(n.satFat, "g"))}
            {row("탄수화물", fmt(n.carbs, "g"))}
            {row("소금", fmt(n.salt, "g"))}
          </tbody></table>
          {donutOk
            ? <Donut protein={n.protein as number} carbs={n.carbs as number} fat={n.fat as number} />
            : <p className="muted small">탄수화물·단백질·지방 정보가 부족해 열량 비율은 표시할 수 없어요.</p>}
        </Locked>
      </section>

      <section className="panel">
        <h3 className="panel-title">원재료</h3>
        <p className="ingredients">{p.ingredients ?? "등록된 원재료 정보가 없어요."}</p>
      </section>

      <div className="affiliate">
        <span className="ad-tag">제휴</span>
        <div><strong>저당·저나트륨 식품 제휴 구매 연결</strong><p>제휴 준비 중이에요. 실제 제휴가 이루어지면 이 자리에 구매 링크가 표시돼요.</p></div>
      </div>
      <AdBanner />

      {info && (
        <Modal onClose={() => setInfo(false)}>
          <h2>등급 분류 기준</h2>
          <p className="muted">100g(또는 100ml)당 함량 기준이에요. 영국 식품 신호등 표시 기준을 참고한 성분스캐너의 자체 참고용 등급이에요.</p>
          <table className="ntable"><thead><tr><th /><th>낮음</th><th>보통</th><th>높음</th></tr></thead><tbody>
            <tr><th>당류</th><td>{GRADE_INFO.sugars.low}g 이하</td><td>{GRADE_INFO.sugars.low}~{GRADE_INFO.sugars.high}g</td><td>{GRADE_INFO.sugars.high}g 초과</td></tr>
            <tr><th>나트륨</th><td>{GRADE_INFO.sodium.low}mg 이하</td><td>{GRADE_INFO.sodium.low}~{GRADE_INFO.sodium.high}mg</td><td>{GRADE_INFO.sodium.high}mg 초과</td></tr>
          </tbody></table>
        </Modal>
      )}
    </div>
  );
}
