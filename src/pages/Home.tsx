import { useState } from "react";
import { useApp } from "../lib/app";
import { useStore } from "../lib/store";
import { Icon, PremiumBadge, ProductCard, AdBanner } from "../components/ui";
import { allergyLabel } from "../lib/allergy";

const SAMPLES = ["신라면", "seoul milk", "korean milk"];

export default function Home() {
  const { go, runSearch } = useApp();
  const s = useStore();
  const [q, setQ] = useState("");
  const left = s.searchesLeft;

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <span className="eyebrow"><Icon name="leaf" size={14} />식품 성분 분석 서비스</span>
          <h1>{s.user?.nickname}님, 오늘은 어떤 식품을<br />확인해 볼까요?</h1>
          <p>제품 이름이나 바코드만 입력하면 당류·나트륨 등급과 내 알레르기 위험을 한눈에 보여드려요.</p>
          <form className="hero-search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) runSearch(q); }}>
            <Icon name="search" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="제품명 또는 바코드 번호를 입력하세요" />
            <button type="submit" className="btn primary">검색</button>
          </form>
          <div className="sample-row">
            <span>바로 해보기</span>
            {SAMPLES.map((x) => <button key={x} className="sample" onClick={() => runSearch(x)}>{x}</button>)}
          </div>
        </div>
      </section>

      <section className="stats">
        <button className="stat" onClick={() => go("favorites")}>
          <Icon name="heart" /><b>{s.data.favorites.length}</b><span>즐겨찾기</span>
        </button>
        <button className="stat" onClick={() => go("allergy")}>
          <Icon name="shield" /><b>{s.data.allergies.length}</b><span>내 알레르기</span>
        </button>
        <button className="stat" onClick={() => go("premium")}>
          <Icon name="search" /><b>{left === Infinity ? "무제한" : `${left}회`}</b><span>오늘 남은 검색</span>
        </button>
        <button className="stat" onClick={() => go("premium")}>
          <Icon name="star" /><b>{s.isPremium ? "PREMIUM" : "FREE"}</b><span>멤버십</span>
        </button>
      </section>

      {s.data.allergies.length > 0 && (
        <p className="my-allergy">내 알레르기: {s.data.allergies.map(allergyLabel).join(", ")} — 검색할 때마다 자동으로 확인해요.</p>
      )}

      <section>
        <h2 className="sec-title">성분스캐너가 도와드려요</h2>
        <div className="feature-grid">
          <div className="feature"><span className="f-ico"><Icon name="search" /></span><h3>성분 한눈에</h3><p>복잡한 성분표를 당류·나트륨 게이지로 쉽게 확인해요.</p></div>
          <div className="feature"><span className="f-ico"><Icon name="shield" /></span><h3>알레르기 자동 확인</h3><p>미리 설정한 성분이 들어 있으면 바로 경고해요.</p></div>
          <div className="feature"><span className="f-ico"><Icon name="refresh" /></span><h3>대체 식품 추천</h3><p>당류·나트륨이 더 낮은 제품을 찾아드려요.</p></div>
        </div>
      </section>

      {s.data.history.length > 0 && (
        <section>
          <div className="sec-head">
            <h2 className="sec-title">최근 검색한 제품</h2>
            <button className="link-btn" onClick={() => go("mypage")}>기록 관리</button>
          </div>
          <div className="grid">{s.data.history.slice(0, 3).map((p) => <ProductCard key={p.code} p={p} />)}</div>
        </section>
      )}

      {!s.isPremium && (
        <section className="promo" onClick={() => go("premium")}>
          <div>
            <PremiumBadge />
            <h3>더 똑똑한 식품 선택, 프리미엄으로 시작하세요.</h3>
            <p>월 4,900원 · 검색 무제한 · 상세 분석 · 광고 제거</p>
          </div>
          <span className="btn light">멤버십 보기</span>
        </section>
      )}
      <AdBanner />
    </div>
  );
}
