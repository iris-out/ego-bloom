import { useState } from 'react';
import TierMark from './TierMark';
import RankMark from './RankMark';
import { formatEloScore, formatNumber } from '../../utils/tierCalculator';
import { getCreatorTierMeta, formatTierDivision } from '../../design/tiers';
import './PlayerCard.css';

export default function PlayerCard({ name, handle, avatarUrl, tier, division, eloRaw, stats = [], rank,
  compact = false, tierHref, children, onClick, className = '' }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const tierLabel = formatTierDivision(getCreatorTierMeta(tier), division);
  const medal = { 1: 'gold', 2: 'silver', 3: 'bronze' }[rank];
  const identity = (
    <>
      <span className="player-avatar">
        {avatarUrl && failedUrl !== avatarUrl
          ? <img src={avatarUrl} alt="" loading="lazy" onError={() => setFailedUrl(avatarUrl)} />
          : <span>{[...(name || '?')][0]}</span>}
      </span>
      <span className="player-name">
        <span className="t-h3 truncate">{name}</span>
        {handle && <span className="t-small truncate">@{handle.replace(/^@/, '')}</span>}
      </span>
      <RankMark rank={rank} />
    </>
  );
  return (
    <article className={`player-card ${compact ? 'player-card-compact' : ''} ${className}`} data-medal={medal}>
      {onClick
        ? <button type="button" className="player-identity" onClick={onClick} aria-label={`${name} 프로필 보기`}>{identity}</button>
        : <div className="player-identity">{identity}</div>}
      {tier && <div className="player-tier">
        <TierMark tier={tier} division={division} size={28} />
        {tierHref ? <a href={tierHref} className="t-small">{tierLabel}</a> : <span className="t-small">{tierLabel}</span>}
      </div>}
      {Number.isFinite(eloRaw) && <div className="player-score"><strong>{formatEloScore(eloRaw)}</strong><span>ELO</span></div>}
      {children}
      {stats.length > 0 && <dl className="player-stats">{stats.map(s => <div key={s.label}>
        <dt>{s.label}</dt><dd title={typeof s.value === 'number' ? s.value.toLocaleString('ko-KR') : undefined}>{typeof s.value === 'number' ? formatNumber(s.value) : s.value}</dd>
      </div>)}</dl>}
    </article>
  );
}
