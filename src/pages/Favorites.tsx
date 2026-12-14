import { useApp } from "../lib/app";
import { useStore } from "../lib/store";
import { AdBanner, Empty, ProductCard } from "../components/ui";

export default function Favorites() {
  const { go } = useApp();
  const s = useStore();
  const max = s.limits.favorites;
  return (
    <div className="page">
      <div className="sec-head">
        <h1 className="page-title">즐겨찾기</h1>
        <span className="muted">{s.data.favorites.length}{max === Infinity ? "개" : ` / ${max}개`}</span>
      </div>
      {s.data.favorites.length === 0 ? (
        <Empty icon="heart" title="아직 즐겨찾기한 제품이 없어요" text="제품의 하트 버튼을 눌러 저장해 보세요.">
          <button className="btn primary" onClick={() => go("search")}>제품 검색하러 가기</button>
        </Empty>
      ) : (
        <div className="grid">{s.data.favorites.map((p) => <ProductCard key={p.code} p={p} />)}</div>
      )}
      <AdBanner />
    </div>
  );
}
