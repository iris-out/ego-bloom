import { useMemo } from 'react';
import { formatNumber } from '../utils/tierCalculator';
import { proxyThumbnailUrl } from '../utils/imageUtils';
import { creatorActivity, creatorHighlights, sparklinePath } from '../utils/creatorShowcase';

function timeLabel(timestamp) {
  if (!timestamp) return '기록 없음';
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86400000));
  return days === 0 ? '오늘' : days === 1 ? '어제' : `${days}일 전`;
}

export default function CreatorShowcase({ stats, characters, history, onShowCharacters }) {
  const highlights = useMemo(() => creatorHighlights(stats, characters, history), [stats, characters, history]);
  const activity = useMemo(() => creatorActivity(characters), [characters]);
  const path = sparklinePath(highlights.series);
  const intervals = highlights.series.slice(1).map((point, index) => ({
    date: point.date.slice(5).replace('-', '/'),
    delta: point.value - highlights.series[index].value,
  })).slice(-5);
  const largestInterval = Math.max(1, ...intervals.map(point => Math.abs(point.delta)));
  const largestPlot = Math.max(1, ...highlights.plotRows.map(plot => Math.abs(highlights.plotRowsMeasured ? plot.change?.delta || 0 : plot.interactionCount || 0)));
  const publicInteractions = characters.reduce((sum, plot) => sum + Math.max(0, plot.interactionCount || 0), 0);
  const topThreeInteractions = [...characters].sort((a, b) => (b.interactionCount || 0) - (a.interactionCount || 0)).slice(0, 3)
    .reduce((sum, plot) => sum + Math.max(0, plot.interactionCount || 0), 0);
  const topThreeShare = publicInteractions > 0 ? Math.round(topThreeInteractions / publicInteractions * 100) : null;
  const growthText = history == null ? '기록 확인 중' : history.error ? '기록 조회 실패' : highlights.sevenDay
    ? `${highlights.sevenDay.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(highlights.sevenDay.delta))}` : '7일 기록 없음';

  return <section className="creator-showcase" aria-label="제작자 활동 요약">
    <div className="creator-showcase-grid">
      <section className="creator-showcase-panel creator-growth-panel">
        <div className="creator-panel-heading"><h2>대화 증가</h2><span>최근 7일</span></div>
        <p className="creator-growth-value" data-direction={highlights.sevenDay ? highlights.sevenDay.delta < 0 ? 'down' : 'up' : 'unknown'}>{growthText}</p>
        {path ? <>
          <svg className="creator-growth-chart" data-direction={highlights.sevenDay?.delta < 0 ? 'down' : 'up'} viewBox="0 0 320 88" preserveAspectRatio="none" role="img" aria-label="최근 7일 누적 대화 기록">
            <path className="creator-chart-grid" d="M6 76H314M6 44H314M6 12H314" />
            <path className="creator-chart-line" d={path} />
          </svg>
          <div className="creator-chart-axis"><span>{highlights.series[0]?.date.slice(5)}</span><span>누적 {formatNumber(highlights.total || 0)}</span><span>{highlights.series.at(-1)?.date.slice(5)}</span></div>
        </> : <p className="creator-chart-empty">기록이 쌓이면 추이를 보여 드려요.</p>}
        {intervals.length > 0 && <div className="creator-intervals" aria-label="기록 간 대화 증가">
          <span className="creator-chart-caption">기록 간 증가</span>
          <div className="creator-interval-bars">{intervals.map(point => <div className="creator-interval" key={point.date} title={`${point.date} ${point.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(point.delta))}`}>
            <span className="creator-interval-track"><span data-direction={point.delta < 0 ? 'down' : 'up'} style={{ height: `${Math.max(3, Math.abs(point.delta) / largestInterval * 100)}%` }} /></span>
            <span>{point.date}</span>
          </div>)}</div>
        </div>}
        <div className="creator-growth-foot"><span>팔로워 7일 <strong>{highlights.followerChange
          ? `${highlights.followerChange.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(highlights.followerChange.delta))}명`
          : '기록 없음'}</strong></span><span>음성 재생 <strong>{formatNumber(stats?.voicePlayCount || 0)}</strong></span></div>
      </section>

      <section className="creator-showcase-panel creator-plot-panel">
        <div className="creator-panel-heading"><h2>{highlights.plotRowsMeasured ? '플롯별 증가' : '대표 플롯 대화'}</h2><button type="button" onClick={onShowCharacters}>전체 {characters.length}개</button></div>
        {highlights.plotRows.length ? <div className="creator-plot-list">{highlights.plotRows.map(plot => {
          const value = highlights.plotRowsMeasured ? plot.change?.delta || 0 : plot.interactionCount || 0;
          return <a key={plot.id} className="creator-plot-row" href={`https://zeta-ai.io/ko/plots/${plot.id}/profile`} target="_blank" rel="noopener noreferrer">
            <span className="creator-plot-cover">{plot.imageUrl ? <img src={proxyThumbnailUrl(plot.imageUrl, 96)} alt="" loading="lazy" /> : [...(plot.name || '?')][0]}</span>
            <span className="creator-plot-body"><span className="creator-plot-name"><strong>{plot.name}</strong><small>누적 {formatNumber(plot.interactionCount || 0)}</small></span><span className="creator-bar-track"><span data-direction={value < 0 ? 'down' : 'up'} style={{ width: `${Math.abs(value) / largestPlot * 100}%` }} /></span></span>
            <span className="creator-plot-value" data-direction={plot.change ? plot.change.delta < 0 ? 'down' : 'up' : 'unknown'}>{plot.change ? `${plot.change.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(plot.change.delta))}` : formatNumber(plot.interactionCount || 0)}</span>
          </a>;
        })}</div> : <p className="creator-chart-empty">공개 플롯이 없어요.</p>}
        {topThreeShare != null && <div className="creator-contribution">
          <div><strong>상위 3개 비중</strong><span>공개 플롯 대화 기준</span></div>
          <svg viewBox="0 0 72 72" role="img" aria-label={`상위 3개 플롯 대화 비중 ${topThreeShare}%`}>
            <circle className="creator-ring-track" cx="36" cy="36" r="27" />
            <circle className="creator-ring-value" cx="36" cy="36" r="27" pathLength="100" strokeDasharray={`${topThreeShare} 100`} />
            <text x="36" y="40" textAnchor="middle">{topThreeShare}%</text>
          </svg>
        </div>}
        {highlights.plotRowsMeasured && <p className="creator-panel-note">7일 전 기록이 있는 TOP 100 플롯 기준</p>}
      </section>
    </div>

    <section className="creator-showcase-panel creator-activity-panel">
      <div className="creator-panel-heading"><h2>태그와 활동</h2><span>현재 공개 플롯</span></div>
      <div className="creator-activity-grid">
        <div className="creator-tag-chart">{activity.topTags.length ? activity.topTags.map(([tag, count]) => <div key={tag} className="creator-tag-row"><div><strong>#{tag}</strong><span>{count}개</span></div><span className="creator-bar-track"><span style={{ width: `${count / Math.max(1, characters.length) * 100}%` }} /></span></div>) : <p className="creator-activity-row"><span>태그 없음</span></p>}</div>
        <div className="creator-activity-events"><p className="creator-activity-row"><strong>최근 수정</strong><span>{timeLabel(activity.modified)}</span></p><p className="creator-activity-row"><strong>새 플롯</strong><span>{timeLabel(activity.newest)}</span></p><p className="creator-activity-row"><strong>공개 플롯</strong><span>{characters.length}개</span></p></div>
      </div>
    </section>
  </section>;
}
