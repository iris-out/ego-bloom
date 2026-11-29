import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import SpotlightHero from './SpotlightHero';
import CharacterRail from './CharacterRail';
import RankMark from '../ui/RankMark';
import { useCreatorRankings } from '../../hooks/useCreatorRankings';
import { formatEloScore, formatNumber } from '../../utils/tierCalculator';
import { proxyThumbnailUrl } from '../../utils/imageUtils';
import { buildTagCharacterRails, characterZetaUrl, pickSpotlights } from '../../utils/tagCharacters';

const rankingDate = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export default function MainHall({ rankingData, focusTag, onShowRankings, onShowTop, error }) {
  const rails = useMemo(() => buildTagCharacterRails(rankingData), [rankingData]);
  const spotlights = useMemo(() => pickSpotlights(rankingData, rails, { count: 4 }), [rankingData, rails]);
  const { data: creatorData, loading: creatorsLoading, error: creatorsError } = useCreatorRankings();
  const trending = (rankingData?.trendingPlots || []).slice(0, 5);
  const creators = (creatorData?.rankings || []).slice(0, 5);
  const date = rankingData?.updatedAt ? new Date(rankingData.updatedAt) : null;

  useEffect(() => {
    if (!focusTag) return;
    document.getElementById(`rail-${focusTag}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  }, [focusTag, rails]);

  return (
    <div className="bloom-dashboard">
      <section className="bloom-scoreboard" aria-labelledby="bloom-trending">
        <div className="bloom-section-head">
          <div>
            <h1 id="bloom-trending">트렌딩 캐릭터</h1>
            {date && Number.isFinite(date.getTime()) && <time dateTime={date.toISOString()}>{rankingDate.format(date)} 기준</time>}
          </div>
          <button type="button" onClick={onShowTop}>TOP 100 보기</button>
        </div>
        {error ? <p role="status">캐릭터 랭킹을 불러오지 못했어요. <button type="button" onClick={() => location.reload()}>다시 불러오기</button></p>
          : !rankingData ? <div className="bloom-score-grid eb-skel" role="status" aria-label="캐릭터 랭킹 불러오는 중">{Array.from({ length: 5 }, (_, i) => <div className="bloom-score eb-bone" key={i} />)}</div>
          : trending.length ? <ol className="bloom-score-grid eb-scroll-x">
            {trending.map((plot, i) => (
              <li key={plot.id}>
                <a className="bloom-score" href={characterZetaUrl(plot.id)} target="_blank" rel="noopener noreferrer">
                  <div className="bloom-score-meta"><RankMark rank={plot.rank ?? i + 1} /><span className="truncate">{plot.creatorNickname || plot.creatorHandle || '제타'}</span></div>
                  <div className="bloom-score-plot">
                    {plot.imageUrl ? <img src={proxyThumbnailUrl(plot.imageUrl, 96)} alt="" loading={i < 2 ? 'eager' : 'lazy'} /> : <span className="bloom-score-placeholder" aria-hidden="true" />}
                    <div><strong className="bloom-score-name">{plot.name}</strong><span className="bloom-score-count">{formatNumber(plot.interactionCount)}<small>대화</small></span></div>
                  </div>
                </a>
              </li>
            ))}
          </ol> : <p>아직 표시할 캐릭터가 없어요.</p>}
      </section>

      <div className="bloom-overview">
        {spotlights.length > 0 && <div className="bloom-module bloom-spotlight"><SpotlightHero spotlights={spotlights} /></div>}
        <section className="bloom-module" aria-labelledby="bloom-creators">
          <div className="bloom-section-head"><h2 id="bloom-creators">제작자 랭킹</h2><button type="button" onClick={onShowRankings}>전체 보기</button></div>
          <div className="bloom-creator-list">
            {creatorsLoading ? <div className="eb-skel eb-bone h-40" role="status" aria-label="제작자 랭킹 불러오는 중" />
              : creatorsError ? <p role="status">제작자 랭킹을 불러오지 못했어요.</p>
              : creators.length ? creators.map((creator, i) => (
                <Link className="edition-creator" to={`/profile?creator=${encodeURIComponent(creator.id || creator.handle)}`} key={creator.id}>
                  <RankMark rank={i + 1} />
                  {creator.profile_image_url ? <img className="edition-avatar" src={proxyThumbnailUrl(creator.profile_image_url, 80)} alt="" loading="lazy" /> : <span className="edition-avatar" aria-hidden="true">{[...(creator.nickname || '?')][0]}</span>}
                  <strong className="truncate">{creator.nickname || creator.handle}</strong>
                  <span className="bloom-elo">{formatEloScore(creator.elo_score)} <small>ELO</small></span>
                </Link>
              )) : <p>아직 등록된 제작자 랭킹이 없어요.</p>}
          </div>
        </section>
      </div>

      {rails.length > 0 && <div className="bloom-genre-list">
        <nav className="edition-genres" aria-label="장르별 캐릭터">{rails.map(tag => <a key={tag.key} href={`#rail-${tag.key}`}>{tag.match?.[0] || tag.key}</a>)}</nav>
        {rails.map(tag => <CharacterRail key={tag.key} tag={tag} />)}
      </div>}
    </div>
  );
}
