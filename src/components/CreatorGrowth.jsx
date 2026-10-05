import { formatNumber, formatEloScore } from '../utils/tierCalculator';
import { metricChange, nextMilestone, baselineLabel, tierTarget } from '../utils/creatorGrowth';

function GrowthMetric({ label, value, baseline, format = formatNumber, goal, goalLabel }) {
  const change = metricChange(value, baseline);
  const direction = !change ? 'unknown' : change.delta > 0 ? 'up' : change.delta < 0 ? 'down' : 'flat';
  const crossed = goal?.previous > 0 && baseline != null && baseline < goal.previous && value >= goal.previous;
  return <section className="growth-metric">
    <h3>{label}</h3>
    <div className="growth-number" title={Number.isFinite(value) ? value.toLocaleString('ko-KR') : undefined}>{Number.isFinite(value) ? format(value) : '집계 대기'}</div>
    <div className="growth-change" data-direction={direction}>
      {!change ? '비교 기록 없음' : change.delta === 0 ? '변동 없음' : <><span>{change.delta > 0 ? '+' : '-'}{format(Math.abs(change.delta))}</span>{change.percent != null && <small>({change.percent > 0 ? '+' : ''}{change.percent.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}%)</small>}</>}
    </div>
    {goal ? <div className="milestone"><strong>{goalLabel || `${format(goal.target)}까지`}</strong>
      <div className="growth-progress" role="progressbar" aria-label={`${label} 다음 목표 진행률`} aria-valuenow={Math.round(goal.progress)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${goal.progress}%` }} /></div>
      <span>{format(goal.remaining)} 남음</span>
      {crossed && <p className="mt-1" style={{ color: 'var(--up)' }}>{format(goal.previous)} 달성</p>}
    </div> : <div className="milestone">{Number.isFinite(value) ? '지금까지 쌓아온 기록' : '공개 지표를 기다리는 중'}</div>}
  </section>;
}

export default function CreatorGrowth({ stats, score, tier, growthHistory, nextLabel }) {
  const base = growthHistory?.baseline;
  return <section aria-labelledby="growth-title">
    <div className="growth-head"><h2 id="growth-title">기록이 자라는 중</h2><p>{growthHistory == null ? '이전 기록 확인 중' : growthHistory.error ? '이전 기록 조회 실패' : baselineLabel(growthHistory)}</p></div>
    <div className="growth-grid">
      <GrowthMetric label="ELO" value={score} baseline={base?.elo_score} format={formatEloScore} goal={tierTarget(tier, score)} goalLabel={nextLabel} />
      <GrowthMetric label="누적 대화" value={stats.plotInteractionCount} baseline={base?.plot_interaction_count} goal={nextMilestone(stats.plotInteractionCount)} />
      <GrowthMetric label="팔로워" value={stats.followerCount} baseline={base?.follower_count} goal={nextMilestone(stats.followerCount)} />
    </div>
    <p className="growth-note">{growthHistory == null ? '이전 기록을 불러오는 중이다.' : growthHistory.error ? '이전 기록을 불러오지 못했다. 현재 수치는 정상적으로 표시한다.' : base ? '이전 저장 기록과 현재 공개 지표를 비교한다. 목표 막대는 직전 구간부터 다음 목표까지의 진행률이다.' : '첫 기록을 남기는 중이다. 다음 일별 기록이 쌓이면 변화량이 함께 표시된다.'}</p>
  </section>;
}
