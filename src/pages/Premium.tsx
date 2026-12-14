import { useState } from "react";
import { useApp } from "../lib/app";
import { PRICE, useStore } from "../lib/store";
import { Icon, Modal, PremiumBadge } from "../components/ui";

const FREE = [
  "제품명·바코드 검색 (하루 10회)",
  "기본 영양성분 확인",
  "기본 알레르기 경고",
  "즐겨찾기 (10개까지)",
  "기본 제품 비교 (2개)",
  "기본 대체품 추천 (3개)",
  "최근 검색 5개 저장",
  "광고 표시",
];
const PREMIUM = [
  "제품 검색 무제한",
  "상세 영양성분 분석 (포화지방·탄수화물·소금·열량 비율)",
  "확장된 대체 식품 추천 (최대 12개)",
  "개인 맞춤형 식품 추천",
  "상세 제품 비교 (최대 4개)",
  "검색 기록 관리 (50개·개별 삭제)",
  "즐겨찾기 무제한",
  "광고 제거",
];

export default function Premium() {
  const s = useStore();
  const { toast } = useApp();
  const [confirm, setConfirm] = useState(false);
  const sub = s.data.sub;

  return (
    <div className="page">
      <section className="plans-head">
        <h1>더 똑똑한 식품 선택, 프리미엄으로 시작하세요.</h1>
        <p className="muted">알레르기 관련 기본 안전정보는 무료 회원에게도 동일하게 제공돼요.</p>
      </section>

      <div className="plans">
        <section className={`plan ${!s.isPremium ? "current" : ""}`}>
          <h2>FREE</h2>
          <p className="price"><b>0원</b><span>/ 월</span></p>
          <ul>{FREE.map((f) => <li key={f}><Icon name="check" size={16} />{f}</li>)}</ul>
          {s.isPremium
            ? <button className="btn" onClick={() => { s.backToFree(); toast("무료 회원으로 되돌렸어요 (테스트)"); }}>무료로 되돌리기 (테스트)</button>
            : <span className="plan-state">현재 이용 중</span>}
        </section>

        <section className="plan premium">
          <div className="plan-ribbon"><PremiumBadge /></div>
          <h2>PREMIUM</h2>
          <p className="price"><b>{PRICE.toLocaleString()}원</b><span>/ 월</span></p>
          <ul>{PREMIUM.map((f) => <li key={f}><Icon name="check" size={16} />{f}</li>)}</ul>
          {!s.isPremium && <button className="btn gold" onClick={() => setConfirm(true)}>프리미엄 시작하기 (테스트)</button>}
          {s.isPremium && sub.status === "active" && <span className="plan-state">이용 중 · 다음 갱신일 {sub.renewsOn}</span>}
          {s.isPremium && sub.status === "canceled" && <span className="plan-state">해지 예정 · {sub.endsOn}까지 이용</span>}
        </section>
      </div>

      <p className="fine center">현재는 테스트 모드예요. 실제 결제는 이루어지지 않으며, 프리미엄 기능을 체험하기 위한 전환이에요. 실제 서비스에서는 결제 승인과 서버에서의 구독 상태 검증이 필요해요.</p>

      {s.isPremium && (
        <section className="panel">
          <h3 className="panel-title">구독 관리 (테스트)</h3>
          <p className="muted small">시작일 {sub.since} · 요금 월 {PRICE.toLocaleString()}원 · 상태 {sub.status === "active" ? "이용 중" : "해지 예정"}</p>
          <div className="btn-row">
            {sub.status === "active"
              ? <button className="btn" onClick={() => { s.cancelPremium(); toast("구독 해지를 신청했어요 (테스트)"); }}>구독 해지</button>
              : <button className="btn" onClick={() => { s.resumePremium(); toast("구독을 다시 이용해요 (테스트)"); }}>해지 취소</button>}
            <button className="btn ghost" onClick={() => { s.backToFree(); toast("무료 회원으로 되돌렸어요 (테스트)"); }}>무료 회원으로 되돌리기</button>
          </div>
        </section>
      )}

      <section className="panel">
        <h3 className="panel-title">성분스캐너는 이렇게 운영돼요</h3>
        <div className="biz">
          <div><b>① 프리미엄 구독</b><p>월 4,900원의 구독료로 상세 분석과 맞춤 추천을 제공해요.</p></div>
          <div><b>② 건강식품 제휴</b><p>저당·저나트륨 식품 구매 연결로 제휴 수수료를 받는 구조예요. (제휴 준비 중)</p></div>
          <div><b>③ 광고</b><p>무료 회원에게 건강·식품 관련 광고를 표시해요. 분석 결과와 구분해서 보여줘요.</p></div>
        </div>
      </section>

      {confirm && (
        <Modal onClose={() => setConfirm(false)}>
          <h2>프리미엄을 체험해 볼까요?</h2>
          <p className="muted">월 {PRICE.toLocaleString()}원 프리미엄을 <b>테스트용</b>으로 켜요. 실제 결제는 이루어지지 않아요.</p>
          <div className="btn-row">
            <button className="btn gold" onClick={() => { s.startPremium(); setConfirm(false); toast("프리미엄 체험이 시작됐어요 (테스트)"); }}>테스트로 시작</button>
            <button className="btn ghost" onClick={() => setConfirm(false)}>취소</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
