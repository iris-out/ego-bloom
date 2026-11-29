import { useHomeEntryState } from '../../hooks/useHomeEntryState';
import { useNavigate } from 'react-router-dom';
import { proxyThumbnailUrl } from '../../utils/imageUtils';
import { getCreatorTier, formatEloScore } from '../../utils/tierCalculator';
import { getCreatorTierMeta, formatTierDivision } from '../../design/tiers';
import { useCreatorRankings } from '../../hooks/useCreatorRankings';
import Delta from '../ui/Delta';
import RankMark from '../ui/RankMark';
import PlayerCard from '../ui/PlayerCard';
import TierMark from '../ui/TierMark';
import Num from '../ui/Num';

const PAGE_SIZE = 20;

function getTierKey(tierName = '') {
  const t = tierName.toUpperCase();
  if (t.startsWith('CHAMPION')) return 'champion';
  if (t.startsWith('GRANDMASTER')) return 'grandmaster';
  if (t.startsWith('MASTER')) return 'master';
  if (t.startsWith('DIAMOND')) return 'diamond';
  if (t.startsWith('PLATINUM')) return 'platinum';
  if (t.startsWith('GOLD')) return 'gold';
  if (t.startsWith('SILVER')) return 'silver';
  if (t.startsWith('BRONZE')) return 'bronze';
  return 'unranked';
}

// 서버가 내려주는 tier_name(등급) 과 elo_score(세분화) 를 합쳐 TierMark/PlayerCard 에 필요한
// 메타를 한 번에 만든다. 랭킹 행 / 시상대 공용.
function deriveTierMeta(creator) {
  const tierKey = getTierKey(creator.tier_name);
  const division = getCreatorTier(creator.elo_score ?? 0).subdivision;
  const meta = getCreatorTierMeta(tierKey);
  return { tierKey: tierKey === 'unranked' ? undefined : tierKey, division, label: formatTierDivision(meta, division) };
}

function creatorStats(creator) {
  return [
    { label: '대화량', value: creator.plot_interaction_count ?? 0 },
    { label: '팔로워', value: creator.follower_count ?? 0 },
  ];
}

// ── 일반 랭킹 행 (rank 4+ 또는 후속 페이지 전체) ──────────────
function CreatorRow({ creator, globalRank, onClick }) {
  const meta = deriveTierMeta(creator);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!creator.handle && !creator.id}
      className="eb-row flex w-full items-center gap-3 px-3 text-left"
      style={{ height: 56, borderBottom: '1px solid var(--line)' }}
    >
      <span
        className="shrink-0 text-right tabular-nums"
        style={{ width: 32, fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--fg-2)' }}
      >
        <RankMark rank={globalRank + 1} />
      </span>

      <div className="shrink-0 rounded-full overflow-hidden" style={{ width: 36, height: 36, background: 'var(--surface-2)' }}>
        {creator.profile_image_url && (
          <img
            src={proxyThumbnailUrl(creator.profile_image_url, 64)}
            alt=""
            width={36}
            height={36}
            loading="lazy"
            className="w-full h-full object-cover"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="t-body truncate" style={{ color: 'var(--fg)' }}>{creator.nickname}</p>
        <div className="flex items-center gap-2"><p className="t-small truncate" style={{ color: 'var(--fg-2)' }}>@{creator.handle}</p><Delta value={creator.rank_change} format={n => `${n}위`} /></div>
      </div>

      <div className="hidden sm:flex shrink-0 items-center gap-1.5">
        <TierMark tier={meta.tierKey} division={meta.division} size={24} />
        <span className="t-small whitespace-nowrap" style={{ color: 'var(--fg-2)' }}>{meta.label}</span>
      </div>

      <div className="shrink-0 text-right" style={{ width: 88 }}>
        <p className="t-label" style={{ color: 'var(--fg-2)' }}>ELO</p>
        <span className="t-figure">{formatEloScore(creator.elo_score)}</span>
      </div>

      <div className="hidden md:block shrink-0 text-right" style={{ width: 64 }}>
        <p className="t-label" style={{ color: 'var(--fg-2)' }}>대화량</p>
        <Num value={creator.plot_interaction_count ?? 0} size="body" />
      </div>
      <div className="hidden md:block shrink-0 text-right" style={{ width: 64 }}>
        <p className="t-label" style={{ color: 'var(--fg-2)' }}>팔로워</p>
        <Num value={creator.follower_count ?? 0} size="body" />
      </div>
    </button>
  );
}

function Podium({ creators, onSelect }) {
  return <div className="creator-podium" aria-label="상위 3위 제작자">
    {creators.map((creator, index) => <PlayerCard key={creator.id}
      name={creator.nickname} handle={creator.handle}
      avatarUrl={creator.profile_image_url ? proxyThumbnailUrl(creator.profile_image_url, 160) : null}
      tier={deriveTierMeta(creator).tierKey} division={deriveTierMeta(creator).division}
      eloRaw={creator.elo_score} stats={creatorStats(creator)} rank={index + 1}
      onClick={() => onSelect(creator.handle || creator.id)}
    ><div className="mt-2"><Delta value={creator.rank_change} format={n => `${n}위`} /></div></PlayerCard>)}
  </div>;
}

export default function CreatorRankingList() {
  const navigate = useNavigate();
  const { data, loading, error } = useCreatorRankings();
  const [savedPage, setPage] = useHomeEntryState('creatorPage', 0);

  const creators = data?.rankings || [];
  const page = Math.min(savedPage, Math.max(0, Math.ceil(creators.length / PAGE_SIZE) - 1));

  const goToProfile = (handle) => {
    if (handle) navigate(`/profile?creator=${encodeURIComponent(handle)}`);
  };

  if (loading) {
    return (
      <div className="eb-skel eb-panel overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-3" style={{ height: 56, borderBottom: i < 7 ? '1px solid var(--line)' : 'none' }}>
            <div className="eb-bone" style={{ width: 24, height: 18 }} />
            <div className="eb-bone rounded-full" style={{ width: 36, height: 36 }} />
            <div className="flex-1 space-y-1.5">
              <div className="eb-bone h-4 w-1/2" />
              <div className="eb-bone h-3 w-1/3" />
            </div>
            <div className="eb-bone h-4 w-14" />
          </div>
        ))}
      </div>
    );
  }

  if (error) return <div className="eb-panel p-6 t-body" role="status">제작자 랭킹을 불러오지 못했어요. <button className="eb-btn eb-btn-secondary" onClick={() => location.reload()}>다시 불러오기</button></div>;
  if (!creators.length) return <p className="t-body py-6">아직 등록된 제작자 랭킹이 없어요.</p>;

  const pageCreators = creators.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const globalOffset = page * PAGE_SIZE;
  const showPodium = page === 0 && pageCreators.length >= 3;

  const podiumCreators = showPodium ? pageCreators.slice(0, 3) : [];
  const listCreators = showPodium ? pageCreators.slice(3) : pageCreators;
  const listStartRank = showPodium ? globalOffset + 3 : globalOffset;

  return (
    <div className="flex flex-col gap-4">
      {/* 페이지네이션 */}
      <div className="flex items-center gap-1">
        {Array.from({ length: Math.ceil(creators.length / PAGE_SIZE) }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setPage(i)}
            aria-pressed={page === i}
            className="eb-chip"
            data-selected={page === i ? true : undefined}
          >
            {i + 1}
          </button>
        ))}
        <span className="ml-2 t-small" style={{ color: 'var(--fg-3)' }}>
          {globalOffset + 1} - {Math.min(globalOffset + PAGE_SIZE, creators.length)}위
        </span>
      </div>

      <div key={page} className="eb-page-enter flex flex-col gap-4">
        {showPodium && <Podium creators={podiumCreators} onSelect={goToProfile} />}

        <div className="eb-panel overflow-hidden">
          {listCreators.map((creator, i) => (
            <CreatorRow
              key={creator.id}
              creator={creator}
              globalRank={listStartRank + i}
              onClick={() => goToProfile(creator.handle || creator.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
