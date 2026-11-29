import { useMemo } from 'react';

const clock = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** 순위 변동, 트렌딩 1위, 태그 점수 변화를 한 줄 띠로 만든다. 데이터가 없으면 빈 배열이다. */
function tickerItems(rankingData, creatorRankings) {
  const items = [];
  (creatorRankings || []).forEach((creator, index) => {
    const change = creator.rank_change;
    if (!Number.isFinite(change) || change === 0) return;
    const today = index + 1;
    items.push({ kind: '순위', text: `${change > 0 ? '▲' : '▼'} ${creator.nickname || creator.handle} ${today + change} → ${today}` });
  });
  const lead = rankingData?.trendingPlots?.find(plot => plot.rank === 1) || rankingData?.trendingPlots?.[0];
  if (lead) items.push({ kind: '트렌딩', text: `${lead.name} ${lead.rank ?? 1}위` });
  Object.entries(rankingData?.tagScoresDelta || {})
    .filter(([tag, delta]) => !tag.endsWith('_agg') && Number.isFinite(delta) && delta !== 0)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 4)
    .forEach(([tag, delta]) => items.push({ kind: '태그', text: `#${tag} ${delta > 0 ? '+' : ''}${delta.toLocaleString('ko-KR')}` }));
  return items;
}

export default function LiveTicker({ rankingData, creatorRankings }) {
  const items = useMemo(() => tickerItems(rankingData, creatorRankings), [rankingData, creatorRankings]);
  const updated = rankingData?.updatedAt ? new Date(rankingData.updatedAt) : null;
  const time = updated && Number.isFinite(updated.getTime()) ? clock.format(updated) : null;
  const shown = items.length ? items : [{ kind: '수집', text: '랭킹을 불러오는 중' }];

  return (
    <div className="bc-ticker" aria-label="실시간 소식">
      <span className="bc-ticker-live"><span className="bc-live-dot" aria-hidden="true" />LIVE{time && <time dateTime={updated.toISOString()}>{time} KST</time>}</span>
      <div className="bc-ticker-track">
        <div className="bc-ticker-run">
          {[0, 1].map(copy => shown.map((item, i) => (
            <span key={`${copy}-${i}`} className="bc-ticker-item" aria-hidden={copy === 1 || undefined}>
              <span className="bc-ticker-kind">{item.kind}</span>{item.text}
            </span>
          )))}
        </div>
      </div>
    </div>
  );
}
