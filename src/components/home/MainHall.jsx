import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import SpotlightHero from './SpotlightHero';
import CharacterRail from './CharacterRail';
import RankMark from '../ui/RankMark';
import { useCreatorRankings } from '../../hooks/useCreatorRankings';
import { formatEloScore } from '../../utils/tierCalculator';
import { proxyThumbnailUrl } from '../../utils/imageUtils';
import { buildTagCharacterRails, pickSpotlights } from '../../utils/tagCharacters';

export default function MainHall({ rankingData, focusTag, onShowRankings, onSearch, error }) {
  const rails = useMemo(() => buildTagCharacterRails(rankingData), [rankingData]);
  const spotlights = useMemo(() => pickSpotlights(rankingData, rails, { count: 4 }), [rankingData, rails]);
  const { data: creatorData, loading: creatorsLoading, error: creatorsError } = useCreatorRankings();
  useEffect(() => {
    if (!focusTag) return;
    document.getElementById(`rail-${focusTag}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  }, [focusTag, rails]);
  const date = rankingData?.updatedAt ? new Date(rankingData.updatedAt) : null;
  return (
    <>
      <div className="edition-masthead">
        <div><h1>The Bloom Edition</h1><p>이야기를 발견하고, 창작의 성장을 기록한다.</p></div>
        {date && !Number.isNaN(date.getTime()) && <time className="edition-date" dateTime={date.toISOString()}>{date.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' })} 공개 랭킹</time>}
      </div>
      <div className="edition-layout">
        <div className="edition-main">
          {rails.length > 0 && <nav className="edition-genres" aria-label="장르별 캐릭터">{rails.map(tag => <a key={tag.key} href={`#rail-${tag.key}`}>{tag.match?.[0] || tag.key}</a>)}</nav>}
          {error ? <div className="eb-panel p-5 t-body" role="status">캐릭터 랭킹을 불러오지 못했다. <button className="eb-btn eb-btn-secondary" onClick={() => location.reload()}>다시 불러오기</button></div>
            : !rankingData ? <div className="eb-skel" aria-label="캐릭터 랭킹 불러오는 중"><div className="eb-bone h-48 mb-6" /><div className="eb-bone h-64" /></div>
              : !rails.length ? <p className="t-body">아직 표시할 캐릭터가 없다.</p> : <>
                <SpotlightHero spotlights={spotlights} />
                {rails.map(tag => <CharacterRail key={tag.key} tag={tag} />)}
              </>}
        </div>
        <aside className="edition-sidebar" aria-label="제작자 둘러보기">
          <div className="edition-side-head"><h2>제작자 랭킹</h2><button onClick={onShowRankings}>전체 보기</button></div>
          {creatorsLoading ? <div className="eb-skel eb-bone h-40" aria-label="제작자 랭킹 불러오는 중" />
            : creatorsError ? <p>제작자 랭킹을 불러오지 못했다.</p>
              : (creatorData?.rankings || []).slice(0, 5).map((creator, i) => <Link className="edition-creator" to={`/profile?creator=${encodeURIComponent(creator.handle || creator.id)}`} key={creator.id}>
                <RankMark rank={i + 1} />
                {creator.profile_image_url ? <img className="edition-avatar" src={proxyThumbnailUrl(creator.profile_image_url, 80)} alt="" loading="lazy" /> : <span className="edition-avatar">{[...(creator.nickname || '?')][0]}</span>}
                <span className="edition-creator-name"><strong className="truncate">{creator.nickname}</strong><small>{formatEloScore(creator.elo_score)} ELO</small></span>
              </Link>)}
          <div className="edition-growth"><h2>나의 다음 기록은?</h2><p>제작자 프로필에서 지난 기록과 지금을 비교하고, 다음 티어와 목표까지 남은 수치를 확인한다.</p><button className="eb-btn eb-btn-primary" onClick={onSearch}>내 프로필 찾기</button></div>
          <p className="mt-5">EGO-BLOOM은 제타 공개 지표를 보여주는 비공식 서비스다.</p>
        </aside>
      </div>
    </>
  );
}
