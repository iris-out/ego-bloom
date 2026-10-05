const MEDALS = { 1: 'gold', 2: 'silver', 3: 'bronze' };
const LABELS = { 1: '금', 2: '은', 3: '동' };

export default function RankMark({ rank, className = '' }) {
  if (!Number.isInteger(rank) || rank < 1) return null;
  return (
    <span className={`rank-mark ${className}`} data-medal={MEDALS[rank]} aria-label={`${rank}위${LABELS[rank] ? `, ${LABELS[rank]} 메달` : ''}`}>
      <span aria-hidden="true">{String(rank).padStart(2, '0')}</span>
    </span>
  );
}
