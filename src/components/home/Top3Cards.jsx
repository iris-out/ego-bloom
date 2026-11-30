import { proxyThumbnailUrl } from '../../utils/imageUtils';
import { formatEloScore, formatNumber, formatFollowers } from '../../utils/tierCalculator';

function Photo({ creator, className }) {
  const src = creator.profile_image_url ? proxyThumbnailUrl(creator.profile_image_url, 480) : null;
  return (
    <span className={`bc-photo ${className}`}>
      {src ? <img src={src} alt="" loading="lazy" /> : <span className="t-display">{[...(creator.nickname || '?')][0]}</span>}
    </span>
  );
}

export function RankMove({ change }) {
  if (!Number.isFinite(change) || change === 0) return <span className="bc-move" data-dir="flat">-</span>;
  return <span className="bc-move" data-dir={change > 0 ? 'up' : 'down'}>{change > 0 ? '▲' : '▼'}{Math.abs(change)}</span>;
}

/** 1위가 왼쪽 절반, 2위와 3위가 오른쪽 위아래로 4분의 1씩 차지한다. */
export default function Top3Cards({ creators, onSelect, height }) {
  const [first, ...rest] = creators;
  if (!first) return null;
  const open = creator => onSelect(creator.handle || creator.id);

  return (
    <div className="bc-top3" style={height ? { '--top3-h': `${height}px` } : undefined} aria-label="1, 2, 3위 제작자">
      <button type="button" className="bc-top3-first" onClick={() => open(first)}>
        <Photo creator={first} className="bc-photo-first" />
        <span className="bc-top3-info">
          <span className="flex items-start justify-between gap-2"><span className="bc-big">01</span><span className="bc-champ">NO.1</span></span>
          <span className="bc-top3-who"><strong>{first.nickname || first.handle}</strong><small>@{first.handle}</small></span>
          <span className="bc-top3-stats">
            <span><span>ELO</span><strong>{Math.round((first.elo_score ?? 0) / 1000).toLocaleString('ko-KR')}</strong></span>
            <span><span>대화</span><strong>{formatNumber(first.plot_interaction_count ?? 0)}</strong></span>
            <span><span>팔로워</span><strong>{formatFollowers(first.follower_count)}</strong></span>
          </span>
        </span>
      </button>
      {rest.slice(0, 2).map((creator, i) => (
        <button type="button" key={creator.id} className="bc-top3-side" onClick={() => open(creator)}>
          <Photo creator={creator} className="bc-photo-side" />
          <span className="flex min-w-0 flex-col justify-between gap-2 self-stretch">
            <span className="flex min-w-0 items-baseline gap-2.5"><span className="bc-big">{String(i + 2).padStart(2, '0')}</span><strong className="bc-name">{creator.nickname || creator.handle}</strong></span>
            <span className="flex items-baseline justify-between gap-2"><span className="bc-elo">{formatEloScore(creator.elo_score)}<small>ELO</small></span><RankMove change={creator.rank_change} /></span>
            <span className="bc-side-stats"><span>대화 <strong>{formatNumber(creator.plot_interaction_count ?? 0)}</strong></span><span>팔로워 <strong>{formatFollowers(creator.follower_count)}</strong></span></span>
          </span>
        </button>
      ))}
    </div>
  );
}
