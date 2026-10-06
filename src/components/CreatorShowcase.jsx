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
  const growthText = history == null ? '기록 확인 중' : history.error ? '기록 조회 실패' : highlights.sevenDay
    ? `${highlights.sevenDay.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(highlights.sevenDay.delta))}` : '7일 기록 없음';

  return <section className="creator-showcase" aria-label="제작자 활동 요약">
    <div className="creator-showcase-grid">
      <section className="creator-showcase-panel creator-growth-panel">
        <div className="creator-panel-heading"><h2>대화 증가</h2><span>최근 7일</span></div>
        <p className="creator-growth-value" data-direction={highlights.sevenDay ? highlights.sevenDay.delta < 0 ? 'down' : 'up' : 'unknown'}>{growthText}</p>
        {path ? <svg className="creator-growth-chart" data-direction={highlights.sevenDay?.delta < 0 ? 'down' : 'up'} viewBox="0 0 320 88" preserveAspectRatio="none" role="img" aria-label="최근 7일 누적 대화 기록">
          <path className="creator-chart-grid" d="M6 76H314M6 44H314" />
          <path className="creator-chart-line" d={path} />
        </svg> : <p className="creator-chart-empty">기록이 쌓이면 추이를 표시한다.</p>}
        <div className="creator-growth-foot"><span>팔로워</span><strong>{highlights.followerChange
          ? `${highlights.followerChange.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(highlights.followerChange.delta))}명`
          : '7일 기록 없음'}</strong></div>
      </section>

      <section className="creator-showcase-panel creator-plot-panel">
        <div className="creator-panel-heading"><h2>{highlights.plotRowsMeasured ? '플롯별 증가' : '대표 플롯 대화'}</h2><button type="button" onClick={onShowCharacters}>전체 {characters.length}개</button></div>
        {highlights.plotRows.length ? <div className="creator-plot-list">{highlights.plotRows.map(plot => <a key={plot.id} className="creator-plot-row" href={`https://zeta-ai.io/ko/plots/${plot.id}/profile`} target="_blank" rel="noopener noreferrer">
          <span className="creator-plot-cover">{plot.imageUrl ? <img src={proxyThumbnailUrl(plot.imageUrl, 96)} alt="" loading="lazy" /> : [...(plot.name || '?')][0]}</span>
          <span className="creator-plot-name"><strong>{plot.name}</strong><small>누적 {formatNumber(plot.interactionCount || 0)}</small></span>
          <span className="creator-plot-value" data-direction={plot.change ? plot.change.delta < 0 ? 'down' : 'up' : 'unknown'}>{plot.change ? `${plot.change.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(plot.change.delta))}` : formatNumber(plot.interactionCount || 0)}</span>
        </a>)}</div> : <p className="creator-chart-empty">공개 플롯이 없다.</p>}
        {highlights.plotRowsMeasured && <p className="creator-panel-note">7일 전 기록이 있는 TOP 100 플롯 기준</p>}
      </section>
    </div>

    <section className="creator-showcase-panel creator-activity-panel">
      <div className="creator-panel-heading"><h2>태그와 활동</h2><span>현재 공개 플롯</span></div>
      <div className="creator-activity-grid">
        <div>{activity.topTags.length ? activity.topTags.map(([tag, count]) => <p key={tag} className="creator-activity-row"><strong>#{tag}</strong><span>플롯 {count}개</span></p>) : <p className="creator-activity-row"><span>태그 없음</span></p>}</div>
        <div><p className="creator-activity-row"><strong>최근 수정</strong><span>{timeLabel(activity.modified)}</span></p><p className="creator-activity-row"><strong>새 플롯</strong><span>{timeLabel(activity.newest)}</span></p></div>
      </div>
    </section>
  </section>;
}
