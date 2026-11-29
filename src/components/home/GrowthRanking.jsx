import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import { proxyThumbnailUrl } from '../../utils/imageUtils';
import { formatEloScore, formatNumber } from '../../utils/tierCalculator';

const WINDOWS = [7, 30];
const cache = new Map();

function useGrowth(days) {
  const [errors, setErrors] = useState({});
  const [, setLoaded] = useState(0);
  useEffect(() => {
    if (cache.has(days)) return undefined;
    const controller = new AbortController();
    fetch(`/api/get-growth-ranking?days=${days}`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`get-growth-ranking ${r.status}`); return r.json(); })
      .then(data => { cache.set(days, data); setLoaded(n => n + 1); })
      .catch(error => { if (error.name !== 'AbortError') setErrors(prev => ({ ...prev, [days]: error })); });
    return () => controller.abort();
  }, [days]);
  return { data: cache.get(days) ?? null, error: errors[days] ?? null };
}

const plus = n => (n > 0 ? '+' : '') + n.toLocaleString('ko-KR');
const rate = r => (r == null ? '-' : `+${(r * 100).toFixed(1)}%`);

export default function GrowthRanking() {
  const navigate = useNavigate();
  const [days, setDays] = useState(7);
  const { data, error } = useGrowth(days);
  const open = row => navigate(`/profile?creator=${encodeURIComponent(row.handle || row.id)}`);
  const rows = data?.rankings || [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="eb-seg" role="tablist" aria-label="기간">
          {WINDOWS.map(value => <button key={value} type="button" role="tab" aria-selected={days === value} onClick={() => setDays(value)}>{value}일</button>)}
        </div>
        {data && <span className="t-small text-fg-3">{data.start} 스냅샷 대비 {data.end}</span>}
      </div>

      {data && <p className="bc-note" role="note"><span aria-hidden="true" className="mt-1.5 shrink-0 rounded-full" style={{ width: 8, height: 8, background: 'var(--accent)' }} />
        {days}일 안에 값이 새로 읽힌 제작자는 {data.pairs.toLocaleString('ko-KR')}명 중 {data.measured.toLocaleString('ko-KR')}명이에요. 나머지는 아직 측정 중이라 순위에서 빠져요.</p>}

      {error ? <p className="t-body" role="status">성장세 랭킹을 불러오지 못했어요.</p>
        : !data ? <div className="eb-skel eb-bone" style={{ height: 320 }} role="status" aria-label="성장세 랭킹 불러오는 중" />
        : rows.length === 0 ? <p className="t-body">이 기간에 대화가 늘어난 제작자가 아직 없어요.</p>
        : <>
          <div className="bc-growth-top">
            {rows.slice(0, 3).map((row, i) => (
              <button type="button" key={row.id} className="bc-growth-card" data-first={i === 0 || undefined} onClick={() => open(row)}>
                <span className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-3"><span className="bc-big">{i + 1}</span><span className="t-h2 truncate">{row.nickname || row.handle}</span></span>
                  <TrendingUp size={34} strokeWidth={2.5} aria-hidden="true" />
                </span>
                <span><span className="t-small block opacity-75">{days}일 대화 증가</span><span className="bc-value">+{formatNumber(row.chats)}</span></span>
                <dl>
                  <div><dt>증가율</dt><dd>{rate(row.rate)}</dd></div>
                  <div><dt>팔로워</dt><dd>{row.followers == null ? '-' : plus(row.followers)}</dd></div>
                </dl>
              </button>
            ))}
          </div>

          <div className="bc-standings">
            <div className="min-w-0">
              <div className="bc-table-row bc-table-head" aria-hidden="true"><span>#</span><span /><span>제작자</span><span className="text-right">대화 증가</span><span className="bc-hide-m text-right">증가율</span><span className="bc-hide-m text-right">ELO</span><span /></div>
              {rows.slice(3, 20).map((row, i) => (
                <button type="button" key={row.id} className="bc-table-row" onClick={() => open(row)}>
                  <span className="bc-row-rank">{i + 4}</span>
                  <span className="bc-avatar" style={{ width: 30, height: 30 }}>{row.profile_image_url && <img src={proxyThumbnailUrl(row.profile_image_url, 64)} alt="" loading="lazy" />}</span>
                  <span className="truncate font-bold">{row.nickname || row.handle}</span>
                  <span className="bc-num" style={{ color: 'var(--accent-ink)' }}>+{formatNumber(row.chats)}</span>
                  <span className="bc-num-soft bc-hide-m">{rate(row.rate)}</span>
                  <span className="bc-num-soft bc-hide-m">{row.elo == null ? '-' : `+${formatEloScore(row.elo)}`}</span>
                  <span />
                </button>
              ))}
            </div>
            <section className="flex flex-col gap-3" aria-labelledby="growth-rookies">
              <div className="bc-head"><h2 id="growth-rookies">급상승 신예</h2><small>기준 5만 이상</small></div>
              {(data.rookies || []).slice(0, 6).map((row, i) => (
                <button type="button" key={row.id} className="bc-tagrow text-left" onClick={() => open(row)}>
                  <span className="truncate font-bold">{i + 1}. {row.nickname || row.handle}</span>
                  <span className="t-small text-fg-3 text-right">{formatNumber(row.base)} → {formatNumber(row.base + row.chats)}</span>
                  <span className="bc-num text-right" style={{ color: 'var(--accent-ink)' }}>{rate(row.rate)}</span>
                </button>
              ))}
            </section>
          </div>
        </>}
    </div>
  );
}
