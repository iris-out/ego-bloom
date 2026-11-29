import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import CharacterRail from './CharacterRail';
import Top3Cards, { RankMove } from './Top3Cards';
import { useCreatorRankings } from '../../hooks/useCreatorRankings';
import { formatEloScore, formatNumber, formatFollowers } from '../../utils/tierCalculator';
import { proxyThumbnailUrl } from '../../utils/imageUtils';
import { buildTagCharacterRails, characterZetaUrl } from '../../utils/tagCharacters';
import { tagCollectionPeriod } from '../../utils/tagPeriod';

const rankingDate = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

const BOARDS = [
  { key: 'trendingPlots', label: 'TRENDING', sub: '지금 뜨는', hot: true },
  { key: 'newPlots', label: 'NEW', sub: '새로 나온' },
  { key: 'bestPlots', label: 'BEST', sub: '누적 최고' },
];

// 캐릭터 레어도는 대화 수로 정한다. B, A(1천), S(1만), R(10만), SR(100만), X(1000만).
const RARITY = [[1e7, 'X', 'x'], [1e6, 'SR', 'sr'], [1e5, 'R', 'r'], [1e4, 'S', 's'], [1e3, 'A', 'a'], [0, 'B', 'b']];
function rarityOf(count = 0) {
  const [, label, key] = RARITY.find(([min]) => count >= min);
  return { label, color: `var(--c-${key})` };
}

function plotView(plot) {
  const history = plot.interactionHistory || [];
  const delta = history.length > 1 ? plot.interactionCount - history[0] : 0;
  return { ...plot, delta: delta > 0 ? delta : 0, rarity: rarityOf(plot.interactionCount) };
}

function LeadCard({ plot, eager }) {
  return (
    <a className="bc-lead" style={{ '--rar': plot.rarity.color }} href={characterZetaUrl(plot.id)} target="_blank" rel="noopener noreferrer">
      {plot.imageUrl && <img src={proxyThumbnailUrl(plot.imageUrl, 600)} alt="" loading={eager ? 'eager' : 'lazy'} />}
      <span className="bc-lead-rank">{plot.rank}</span>
      <span className="bc-lead-body">
        <span className="bc-tags">
          <span className="bc-tier" style={{ '--rar': plot.rarity.color }}>{plot.rarity.label}</span>
          {(plot.hashtags || []).slice(0, 2).map(tag => <span key={tag} className="bc-tag">#{tag}</span>)}
        </span>
        <span className="bc-lead-name">{plot.name}</span>
        <span className="bc-lead-meta">
          <span className="truncate">{plot.creatorNickname || plot.creatorHandle || '제타'}</span>
          <span className="flex shrink-0 items-center gap-2"><strong>{plot.interactionCount.toLocaleString('ko-KR')}</strong>{plot.delta > 0 && <span className="bc-delta">+{plot.delta.toLocaleString('ko-KR')}</span>}</span>
        </span>
      </span>
    </a>
  );
}

function PlotRow({ plot }) {
  return (
    <a className="bc-row" href={characterZetaUrl(plot.id)} target="_blank" rel="noopener noreferrer">
      <span className="bc-row-rank">{plot.rank}</span>
      <span className="bc-thumb" style={{ '--rar': plot.rarity.color }}>{plot.imageUrl && <img src={proxyThumbnailUrl(plot.imageUrl, 96)} alt="" loading="lazy" />}</span>
      <span className="bc-row-name"><strong>{plot.name}</strong><span>{plot.creatorNickname || plot.creatorHandle}</span></span>
      <span className="bc-row-num"><strong>{formatNumber(plot.interactionCount)}</strong>{plot.delta > 0 && <span>+{plot.delta.toLocaleString('ko-KR')}</span>}</span>
    </a>
  );
}

function NowOnZeta({ rankingData, error }) {
  const [mobileBoard, setMobileBoard] = useState(0);
  const boards = useMemo(() => BOARDS.map(board => ({
    ...board,
    plots: [...(rankingData?.[board.key] || [])].sort((a, b) => a.rank - b.rank).slice(0, 4).map(plotView),
  })), [rankingData]);
  const date = rankingData?.updatedAt ? new Date(rankingData.updatedAt) : null;

  if (error) return <p className="t-body" role="status">캐릭터 랭킹을 불러오지 못했어요. <button type="button" className="underline" onClick={() => location.reload()}>다시 불러오기</button></p>;
  if (!rankingData) return <div className="eb-skel eb-bone" style={{ height: 520 }} role="status" aria-label="캐릭터 랭킹 불러오는 중" />;

  return (
    <section aria-labelledby="now-zeta" className="flex flex-col gap-4">
      <div className="bc-head">
        <h1 id="now-zeta">지금 제타</h1>
        {date && Number.isFinite(date.getTime()) && <small>{rankingDate.format(date)} 수집 / 매시 갱신</small>}
      </div>
      <div className="bc-zeta">
        {boards.map(board => (
          <div className="bc-board" key={board.key}>
            <div className="bc-board-head" data-hot={board.hot || undefined}><strong>{board.label}</strong><span>{board.sub}</span></div>
            {board.plots[0] ? <LeadCard plot={board.plots[0]} eager /> : <p className="t-small">아직 표시할 캐릭터가 없어요.</p>}
            {board.plots.slice(1).map(plot => <PlotRow key={plot.id} plot={plot} />)}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 min-[901px]:hidden">
        <div className="eb-seg w-full" role="tablist" aria-label="캐릭터 랭킹 종류">
          {boards.map((board, i) => <button key={board.key} type="button" role="tab" className="flex-1" aria-selected={mobileBoard === i} onClick={() => setMobileBoard(i)}>{board.label}</button>)}
        </div>
        <div className="bc-carousel">{boards[mobileBoard].plots.map((plot, i) => <LeadCard key={plot.id} plot={plot} eager={i === 0} />)}</div>
        <div className="flex items-center justify-between">
          <span className="flex gap-1" aria-hidden="true">{boards[mobileBoard].plots.map((plot, i) => <span key={plot.id} style={{ width: i === 0 ? 22 : 8, height: 4, background: i === 0 ? 'var(--accent)' : 'var(--line)' }} />)}</span>
          <span className="t-small text-fg-3">옆으로 넘겨 2-4위</span>
        </div>
      </div>
    </section>
  );
}

function tagLeague(rankingData) {
  const scores = rankingData?.tagScores || {};
  const deltas = rankingData?.tagScoresDelta || {};
  const rows = Object.entries(scores)
    .filter(([tag, score]) => !tag.endsWith('_agg') && Number.isFinite(score))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const top = rows[0]?.[1] || 1;
  return rows.map(([tag, score]) => ({ tag, width: `${Math.round(score / top * 100)}%`, delta: deltas[tag] ?? 0 }));
}

function Standings({ sectionRef, rankingData, onShowRankings }) {
  const navigate = useNavigate();
  const { data, loading, error } = useCreatorRankings();
  const creators = data?.rankings || [];
  const tags = useMemo(() => tagLeague(rankingData), [rankingData]);
  const period = tagCollectionPeriod(rankingData?.tagTrend);
  const open = key => key && navigate(`/profile?creator=${encodeURIComponent(key)}`);

  return (
    <section ref={sectionRef} className="bc-standings" aria-labelledby="standings">
      <div className="flex min-w-0 flex-col gap-3.5">
        <div className="bc-head"><h2 id="standings">제작자 순위표</h2><button type="button" onClick={onShowRankings}>STANDINGS 전체</button></div>
        {loading ? <div className="eb-skel eb-bone" style={{ height: 340 }} role="status" aria-label="제작자 랭킹 불러오는 중" />
          : error ? <p className="t-body" role="status">제작자 랭킹을 불러오지 못했어요.</p>
          : creators.length === 0 ? <p className="t-body">아직 등록된 제작자 랭킹이 없어요.</p>
          : <>
            <Top3Cards creators={creators.slice(0, 3)} onSelect={open} />
            <div>
              <div className="bc-table-row bc-table-head" aria-hidden="true"><span>POS</span><span /><span>제작자</span><span className="text-right">ELO</span><span className="bc-hide-m text-right">대화</span><span className="bc-hide-m text-right">팔로워</span><span className="text-right">변동</span></div>
              {creators.slice(3, 10).map((creator, i) => (
                <button type="button" key={creator.id} className="bc-table-row" onClick={() => open(creator.handle || creator.id)}>
                  <span className="bc-row-rank">{i + 4}</span>
                  <span className="bc-avatar" style={{ width: 30, height: 30 }}>{creator.profile_image_url && <img src={proxyThumbnailUrl(creator.profile_image_url, 64)} alt="" loading="lazy" />}</span>
                  <span className="truncate font-bold">{creator.nickname || creator.handle}</span>
                  <span className="bc-num">{formatEloScore(creator.elo_score)}</span>
                  <span className="bc-num-soft bc-hide-m">{formatNumber(creator.plot_interaction_count ?? 0)}</span>
                  <span className="bc-num-soft bc-hide-m">{formatFollowers(creator.follower_count ?? 0)}</span>
                  <span className="text-right"><RankMove change={creator.rank_change} /></span>
                </button>
              ))}
            </div>
          </>}
      </div>
      <div className="flex flex-col gap-3.5">
        <div className="bc-head"><h2>태그 리그</h2><small>최근 {period ? '수집 구간' : '48시간'}</small></div>
        {period && <p className="t-small text-fg-3">{period}</p>}
        {tags.map(row => (
          <div className="bc-tagrow" key={row.tag}>
            <strong>#{row.tag}</strong>
            <span className="bc-bar"><span style={{ width: row.width }} /></span>
            <span className="bc-move text-right" data-dir={row.delta > 0 ? 'up' : 'down'}>{row.delta > 0 ? '+' : ''}{row.delta.toLocaleString('ko-KR')}</span>
          </div>
        ))}
        <p className="t-small text-fg-3">태그 점수는 TOP 100 순위마다 101 - 순위를 더하고 트렌딩은 3배, 베스트는 2배로 합쳐요.</p>
      </div>
    </section>
  );
}

/** 모바일 첫 화면에서 아래에 순위표가 더 있다는 걸 알리는 칩이다. 순위표가 보이면 사라진다. */
function ScrollCue({ targetRef, label }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const target = targetRef.current;
    if (!target) return undefined;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting || entry.boundingClientRect.top < 0));
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetRef]);
  const jump = () => targetRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  return <>
    <div className="bc-scroll-fade" data-hidden={hidden || undefined} aria-hidden="true" />
    <button type="button" className="bc-scroll-cue" data-hidden={hidden || undefined} tabIndex={hidden ? -1 : 0} onClick={jump}>{label}<ChevronDown size={16} strokeWidth={3} aria-hidden="true" /></button>
  </>;
}

export default function MainHall({ rankingData, focusTag, onShowRankings, error }) {
  const rails = useMemo(() => buildTagCharacterRails(rankingData), [rankingData]);
  const standingsRef = useRef(null);

  useEffect(() => {
    if (!focusTag) return;
    document.getElementById(`rail-${focusTag}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  }, [focusTag, rails]);

  return (
    <div className="flex flex-col gap-10">
      <NowOnZeta rankingData={rankingData} error={error} />
      <Standings sectionRef={standingsRef} rankingData={rankingData} onShowRankings={onShowRankings} />
      {rails.length > 0 && <section className="bloom-genre-list" aria-labelledby="tag-rails">
        <div className="bc-head"><h2 id="tag-rails">태그별 추천</h2></div>
        <nav className="edition-genres" aria-label="장르별 캐릭터">{rails.map(tag => <a key={tag.key} href={`#rail-${tag.key}`}>{tag.match?.[0] || tag.key}</a>)}</nav>
        {rails.map(tag => <CharacterRail key={tag.key} tag={tag} />)}
      </section>}
      <ScrollCue targetRef={standingsRef} label="제작자 순위표" />
    </div>
  );
}
