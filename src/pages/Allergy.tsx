import { ALLERGY_DEFS } from "../lib/allergy";
import { useStore } from "../lib/store";
import { Icon } from "../components/ui";

export default function Allergy() {
  const s = useStore();
  return (
    <div className="page">
      <h1 className="page-title">내 알레르기 설정</h1>
      <p className="muted">선택한 성분이 제품에 들어 있는지 검색할 때마다 자동으로 확인해요. 설정은 자동으로 저장돼요.</p>
      <div className="agrid">
        {ALLERGY_DEFS.map((a) => {
          const on = s.data.allergies.includes(a.id);
          return (
            <button key={a.id} className={on ? "acard on" : "acard"} onClick={() => s.toggleAllergy(a.id)} aria-pressed={on}>
              <span className="aico">{a.icon}</span>
              <span>{a.label}</span>
              {on && <i className="acheck"><Icon name="check" size={14} /></i>}
            </button>
          );
        })}
      </div>
      <p className="state-line">{s.data.allergies.length === 0 ? "선택한 성분이 없어요." : `${s.data.allergies.length}개 성분을 확인 중이에요.`}</p>
      <div className="panel soft">
        <h3 className="panel-title"><Icon name="shield" size={18} />확인 결과는 이렇게 표시돼요</h3>
        <ul className="legend">
          <li><span className="abadge match">위험</span>제품 표시나 원재료에서 해당 성분이 확인됨</li>
          <li><span className="abadge related">관련</span>갑각류·생선류처럼 넓은 분류만 표시됨</li>
          <li><span className="abadge traces">교차오염</span>같은 설비 사용 등 혼입 가능성이 표시됨</li>
          <li><span className="abadge none">미발견</span>확인된 데이터 범위에서는 발견되지 않음 (안전을 보장하지 않아요)</li>
          <li><span className="abadge unknown">확인 불가</span>원재료·알레르기 정보가 없음</li>
        </ul>
        <p className="fine">알레르기 관련 기본 안전정보는 무료·프리미엄 회원 모두 동일하게 제공해요. 반드시 실제 포장지의 알레르기 표시를 확인하세요.</p>
      </div>
    </div>
  );
}
