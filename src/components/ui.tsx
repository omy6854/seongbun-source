import type { ReactNode } from "react";
import { fmt, type Product } from "../lib/api";
import { GRADE_INFO, LEVEL_LABEL, gradeOf, type GradeKey } from "../lib/grade";
import { allergyLabel, evaluateAllergy, overallKind, isDanger } from "../lib/allergy";
import { useApp } from "../lib/app";
import { useStore } from "../lib/store";

const PATHS: Record<string, ReactNode> = {
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.5-4.5" /></>,
  heart: <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />,
  compare: <><path d="M18 20V10" /><path d="M12 20V4" /><path d="M6 20v-6" /></>,
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  refresh: <><path d="M23 4v6h-6" /><path d="M1 20v-6h6" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></>,
  star: <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />,
  user: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
  lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
  x: <><path d="M18 6L6 18" /><path d="M6 6l12 12" /></>,
  check: <path d="M20 6L9 17l-5-5" />,
  menu: <><path d="M3 6h18" /><path d="M3 12h18" /><path d="M3 18h18" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  alert: <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4" /><path d="M12 17h.01" /></>,
  leaf: <><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" /><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" /></>,
};

export function Icon({ name, size = 20 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

export function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={onClose} aria-label="닫기"><Icon name="x" /></button>
        {children}
      </div>
    </div>
  );
}

export function PremiumBadge({ small }: { small?: boolean }) {
  return <span className={small ? "pbadge small" : "pbadge"}><Icon name="star" size={small ? 11 : 13} />PREMIUM</span>;
}

export function Loader({ text = "불러오는 중..." }: { text?: string }) {
  return (
    <div className="loader" role="status">
      <div className="spinner" />
      <p>{text}</p>
    </div>
  );
}

export function Empty({ icon = "search", title, text, children }: { icon?: string; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={30} /></div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

/** 무료 회원에게만 보이는 광고 영역 (실제 광고가 아닌 예시 영역) */
export function AdBanner() {
  const { isPremium } = useStore();
  const { go } = useApp();
  if (isPremium) return null;
  return (
    <div className="ad">
      <span className="ad-tag">광고</span>
      <div>
        <strong>건강 식품 광고 영역 (예시)</strong>
        <p>무료 회원에게 표시되는 광고 자리예요. 분석 결과와 구분해서 표시돼요.</p>
      </div>
      <button className="link-btn" onClick={() => go("premium")}>광고 없이 쓰기</button>
    </div>
  );
}

export function Thumb({ p, size = 72 }: { p: Product; size?: number }) {
  return p.image ? (
    <img className="thumb" style={{ width: size, height: size }} src={p.image} alt="" loading="lazy" />
  ) : (
    <div className="thumb ph" style={{ width: size, height: size }}><Icon name="leaf" size={size / 3} /></div>
  );
}

export function GradeChip({ k, v }: { k: GradeKey; v?: number }) {
  const lv = gradeOf(k, v);
  return <span className={`gchip ${lv}`}>{GRADE_INFO[k].label} {LEVEL_LABEL[lv]}</span>;
}

/** 당류·나트륨 게이지 */
export function Gauge({ k, v }: { k: GradeKey; v?: number }) {
  const info = GRADE_INFO[k];
  const lv = gradeOf(k, v);
  const w1 = (info.low / info.max) * 100;
  const w2 = ((info.high - info.low) / info.max) * 100;
  const pos = v === undefined ? 0 : Math.min(100, (v / info.max) * 100);
  return (
    <div className="gauge">
      <div className="gauge-top">
        <span>{info.label}</span>
        <strong>{fmt(v, info.unit, k === "sodium" ? 0 : 1)}</strong>
        <span className={`gchip ${lv}`}>{LEVEL_LABEL[lv]}</span>
      </div>
      <div className="gauge-bar">
        <i className="seg low" style={{ width: `${w1}%` }} />
        <i className="seg mid" style={{ width: `${w2}%` }} />
        <i className="seg high" style={{ width: `${100 - w1 - w2}%` }} />
        {v !== undefined && <b className="pin" style={{ left: `${pos}%` }} />}
      </div>
      <div className="gauge-scale">
        <span>0</span><span>{info.low}</span><span>{info.high}</span><span>{info.max}+</span>
      </div>
    </div>
  );
}

export function HeartButton({ p, onChange }: { p: Product; onChange?: () => void }) {
  const store = useStore();
  const { upsell, toast } = useApp();
  const on = store.isFavorite(p.code);
  return (
    <button
      className={on ? "heart on" : "heart"}
      aria-label={on ? "즐겨찾기 해제" : "즐겨찾기 추가"}
      onClick={(e) => {
        e.stopPropagation();
        const r = store.toggleFavorite(p);
        if (r === "limit") upsell(`무료 회원은 즐겨찾기를 ${store.limits.favorites}개까지 저장할 수 있어요.`);
        else toast(r === "added" ? "즐겨찾기에 추가했어요" : "즐겨찾기에서 뺐어요");
        onChange?.();
      }}
    >
      <Icon name="heart" size={20} />
    </button>
  );
}

export function ProductCard({ p, extra }: { p: Product; extra?: ReactNode }) {
  const { open } = useApp();
  const { data } = useStore();
  const kind = overallKind(evaluateAllergy(p, data.allergies));
  return (
    <article className="pcard" onClick={() => open(p)}>
      <Thumb p={p} />
      <div className="pcard-main">
        <h3>{p.name}</h3>
        <p className="muted">{p.brand || "브랜드 정보 없음"}</p>
        <div className="chips-row">
          <GradeChip k="sugars" v={p.n.sugars} />
          <GradeChip k="sodium" v={p.n.sodium} />
          {isDanger(kind) && <span className="gchip danger"><Icon name="alert" size={12} />알레르기 주의</span>}
        </div>
        {extra}
      </div>
      <HeartButton p={p} />
    </article>
  );
}

export function AllergyPanel({ p }: { p: Product }) {
  const { data } = useStore();
  const { go } = useApp();
  if (data.allergies.length === 0) {
    return (
      <div className="panel soft">
        <strong>내 알레르기를 설정하면 자동으로 확인해 드려요</strong>
        <button className="link-btn" onClick={() => go("allergy")}>알레르기 설정하기 →</button>
      </div>
    );
  }
  const results = evaluateAllergy(p, data.allergies);
  return (
    <div className="panel">
      <h3 className="panel-title"><Icon name="shield" size={18} />내 알레르기 확인</h3>
      <ul className="alist">
        {results.map((r) => (
          <li key={r.id} className={`akind ${r.kind}`}>
            <span className="abadge">
              {r.kind === "match" ? "위험" : r.kind === "related" ? "관련" : r.kind === "traces" ? "교차오염" : r.kind === "unknown" ? "확인 불가" : "미발견"}
            </span>
            <div><strong>{allergyLabel(r.id)}</strong><p>{r.detail}</p></div>
          </li>
        ))}
      </ul>
      <p className="fine">알레르기 정보가 확인되지 않았다고 해서 안전하다는 뜻이 아니에요. 교차오염과 정보 누락 가능성이 있으니 실제 포장지의 알레르기 표시를 꼭 확인하세요.</p>
    </div>
  );
}
