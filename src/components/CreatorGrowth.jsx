import { formatNumber } from '../utils/tierCalculator';
import { metricChange } from '../utils/creatorGrowth';

export function GrowthChange({ value, baseline, format = formatNumber, percent = false }) {
  const change = metricChange(value, baseline);
  const direction = !change ? 'unknown' : change.delta > 0 ? 'up' : change.delta < 0 ? 'down' : 'flat';
  return <p className="creator-change" data-direction={direction}>
    {!change ? '비교 기록 없음' : change.delta === 0 ? '변동 없음' : <>
      {change.delta > 0 ? '+' : '-'}{format(Math.abs(change.delta))}
      {percent && change.percent != null && <small> ({change.percent > 0 ? '+' : ''}{change.percent.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}%)</small>}
    </>}
  </p>;
}

export default function CreatorGrowth({ stats, growthHistory, rank, rankingsLoading, rankingsAvailable }) {
  return <section className="creator-metrics" aria-label="제작자 핵심 지표">
    <div className="creator-metric"><h2>제작자 순위</h2>
      <p className={`creator-number${rank ? '' : ' creator-rank-status'}`}>{rank ? <>{rank}<small>위</small></> : rankingsLoading ? '확인 중' : rankingsAvailable ? '100위 밖' : '정보 없음'}</p>
      <p className="creator-metric-note">공개 랭킹</p>
    </div>
    {[['누적 대화', stats.plotInteractionCount, growthHistory?.baseline?.plot_interaction_count], ['팔로워', stats.followerCount, growthHistory?.baseline?.follower_count]].map(([label, value, baseline]) => <div className="creator-metric" key={label}>
      <h2>{label}</h2><p className="creator-number" title={Number.isFinite(value) ? value.toLocaleString('ko-KR') : undefined}>{Number.isFinite(value) ? formatNumber(value) : '집계 대기'}</p>
      <GrowthChange value={value} baseline={baseline} />
    </div>)}
  </section>;
}
