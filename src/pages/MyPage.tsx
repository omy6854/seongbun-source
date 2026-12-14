import { useApp } from "../lib/app";
import { PRICE, useStore } from "../lib/store";
import { allergyLabel } from "../lib/allergy";
import { Empty, Icon, PremiumBadge, Thumb } from "../components/ui";
import type { Product } from "../lib/api";

function MiniList({ items, onRemove }: { items: Product[]; onRemove?: (p: Product) => void }) {
  const { open } = useApp();
  return (
    <ul className="mini-list">
      {items.map((p) => (
        <li key={p.code}>
          <button className="mini-main" onClick={() => open(p)}><Thumb p={p} size={40} /><span>{p.name}<small>{p.brand}</small></span></button>
          {onRemove && <button className="mini-x" aria-label="삭제" onClick={() => onRemove(p)}><Icon name="x" size={14} /></button>}
        </li>
      ))}
    </ul>
  );
}

export default function MyPage() {
  const s = useStore();
  const { go, toast } = useApp();
  const sub = s.data.sub;
  const u = s.user;
  if (!u) return null;

  return (
    <div className="page">
      <h1 className="page-title">마이페이지</h1>

      <section className="profile">
        <div className="avatar">{u.nickname.slice(0, 1)}</div>
        <div>
          <h2>{u.nickname} {s.isPremium && <PremiumBadge small />}</h2>
          <p className="muted small">{u.email || "이메일 미등록"} · 가입일 {u.createdAt}</p>
        </div>
      </section>

      <section className="panel">
        <h3 className="panel-title"><Icon name="star" size={18} />멤버십</h3>
        <div className="kv">
          <div><span>현재 등급</span><b>{s.isPremium ? "PREMIUM" : "FREE"}</b></div>
          <div><span>구독 상태</span><b>{!s.isPremium ? "구독 없음" : sub.status === "active" ? "이용 중" : "해지 예정"}</b></div>
          <div><span>요금제</span><b>{s.isPremium ? `월 ${PRICE.toLocaleString()}원` : "무료"}</b></div>
          <div><span>{sub.status === "canceled" ? "이용 종료일" : "다음 갱신일"}</span><b>{s.isPremium ? (sub.status === "canceled" ? sub.endsOn : sub.renewsOn) : "-"}</b></div>
        </div>
        <button className="btn" onClick={() => go("premium")}>구독 관리</button>
        <p className="fine">테스트 모드로 운영 중이며 실제 결제는 이루어지지 않아요.</p>
      </section>

      <section className="panel">
        <div className="sec-head"><h3 className="panel-title"><Icon name="shield" size={18} />알레르기 설정</h3><button className="link-btn" onClick={() => go("allergy")}>수정</button></div>
        {s.data.allergies.length === 0 ? <p className="muted">설정한 알레르기가 없어요.</p> : (
          <div className="chips-row">{s.data.allergies.map((a) => <span key={a} className="gchip mid">{allergyLabel(a)}</span>)}</div>
        )}
      </section>

      <section className="panel">
        <div className="sec-head"><h3 className="panel-title"><Icon name="heart" size={18} />즐겨찾기 ({s.data.favorites.length})</h3><button className="link-btn" onClick={() => go("favorites")}>전체 보기</button></div>
        {s.data.favorites.length === 0 ? <p className="muted">즐겨찾기한 제품이 없어요.</p> : <MiniList items={s.data.favorites.slice(0, 5)} />}
      </section>

      <section className="panel">
        <div className="sec-head">
          <h3 className="panel-title"><Icon name="search" size={18} />최근 검색 기록</h3>
          {s.data.history.length > 0 && <button className="link-btn" onClick={() => { s.clearHistory(); toast("검색 기록을 삭제했어요"); }}>전체 삭제</button>}
        </div>
        <p className="muted small">{s.isPremium ? "최대 50개까지 저장하고 개별 삭제할 수 있어요." : "무료 회원은 최근 5개까지 저장해요. 개별 삭제는 프리미엄 기능이에요."}</p>
        {s.data.history.length === 0
          ? <Empty title="검색 기록이 없어요" />
          : <MiniList items={s.data.history} onRemove={s.isPremium ? (p) => s.removeHistory(p.code) : undefined} />}
      </section>

      <section className="panel">
        <h3 className="panel-title"><Icon name="user" size={18} />계정</h3>
        <div className="btn-row">
          <button className="btn" onClick={s.logout}>프로필 전환 / 로그아웃</button>
          <button className="btn danger" onClick={() => { if (window.confirm("이 프로필과 저장된 데이터를 모두 삭제할까요?")) s.deleteUser(u.id); }}>프로필 삭제</button>
        </div>
        <p className="fine">프로필과 데이터는 이 기기의 브라우저에만 저장돼요. 프로필마다 데이터가 분리돼 있어요.</p>
      </section>
    </div>
  );
}
