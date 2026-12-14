import { useState } from "react";
import { useStore } from "../lib/store";
import { Icon } from "../components/ui";

export default function Auth() {
  const s = useStore();
  const [nick, setNick] = useState("");
  const [email, setEmail] = useState("");

  return (
    <div className="auth">
      <div className="auth-card">
        <div className="logo big"><Icon name="leaf" size={28} /></div>
        <h1>성분스캐너</h1>
        <p className="muted">식품 성분을 한눈에 분석하고, 내 알레르기와 영양 목표에 맞는 제품을 찾아보세요.</p>

        {s.users.length > 0 && (
          <div className="auth-users">
            <span className="muted small">저장된 프로필로 시작</span>
            {s.users.map((u) => (
              <button key={u.id} className="btn" onClick={() => s.login(u.id)}>
                <span className="avatar sm">{u.nickname.slice(0, 1)}</span>{u.nickname}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={(e) => { e.preventDefault(); if (nick.trim()) s.createUser(nick, email); }}>
          <label>닉네임<input value={nick} onChange={(e) => setNick(e.target.value)} placeholder="예: 민영" maxLength={12} /></label>
          <label>이메일 (선택)<input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@email.com" type="email" /></label>
          <button className="btn primary full" type="submit" disabled={!nick.trim()}>시작하기</button>
        </form>
        <button className="link-btn" onClick={() => s.createUser("게스트")}>가입 없이 게스트로 체험하기</button>
        <p className="fine">프로필은 이 기기의 브라우저에만 저장돼요. 별도의 서버 계정이 아니며, 프로필마다 즐겨찾기·알레르기·검색 기록이 분리돼요.</p>
      </div>
    </div>
  );
}
