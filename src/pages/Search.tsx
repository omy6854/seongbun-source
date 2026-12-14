import { useApp } from "../lib/app";
import { useStore } from "../lib/store";
import { AdBanner, Empty, Icon, Loader, ProductCard } from "../components/ui";

export default function Search() {
  const { search, setQuery, setKoreaOnly, runSearch } = useApp();
  const s = useStore();
  const { query, results, loading, error, koreaOnly } = search;

  return (
    <div className="page">
      <h1 className="page-title">제품 검색</h1>
      <form className="searchbar" onSubmit={(e) => { e.preventDefault(); runSearch(); }}>
        <Icon name="search" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="제품명 또는 바코드 번호 (예: 신라면)" />
        <button className="btn primary" type="submit">검색</button>
      </form>
      <div className="search-meta">
        <label className="check">
          <input type="checkbox" checked={koreaOnly} onChange={(e) => setKoreaOnly(e.target.checked)} />
          한국에서 판매되는 제품만
        </label>
        <span className="muted">
          오늘 남은 검색 {s.searchesLeft === Infinity ? "무제한" : `${s.searchesLeft}회`}
        </span>
      </div>

      {loading && <Loader text="제품을 찾는 중이에요..." />}
      {!loading && error && (
        <Empty icon="alert" title="정보를 불러올 수 없어요" text={error}>
          <button className="btn primary" onClick={() => runSearch()}>다시 시도</button>
        </Empty>
      )}
      {!loading && !error && results !== null && results.length === 0 && (
        <Empty title="검색 결과가 없어요" text="Open Food Facts에 등록되지 않은 제품일 수 있어요. 다른 이름이나 영문 이름, 바코드 번호로 검색해 보세요." />
      )}
      {!loading && !error && results === null && (
        <Empty icon="leaf" title="어떤 제품이 궁금하세요?" text="제품명이나 바코드 번호를 입력해 검색해 보세요." />
      )}
      {!loading && results && results.length > 0 && (
        <>
          <p className="muted">{results.length}개의 제품을 찾았어요 · 영양정보는 100g(또는 100ml) 기준이에요</p>
          <div className="grid">{results.map((p) => <ProductCard key={p.code} p={p} />)}</div>
        </>
      )}
      <AdBanner />
    </div>
  );
}
