import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { monthlyCreatorDates } from '../../../shared/monthlyCreators';
import { useHomeEntryState } from '../../hooks/useHomeEntryState';

export default function MonthlyHallOfFame() {
  const latest = monthlyCreatorDates().month;
  const [open, setOpen] = useHomeEntryState('hallOfFameOpen', false);
  const [month, setMonth] = useHomeEntryState('hallOfFameMonth', latest);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch(`/api/get-monthly-creators?${new URLSearchParams({ month })}`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('월간 명예의 전당을 불러오지 못했어요.');
        return response.json();
      })
      .then(data => { if (!controller.signal.aborted) setResult({ month, attempt, data }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ month, attempt, error: true }); });
    return () => controller.abort();
  }, [open, month, attempt]);

  const current = result?.month === month && result?.attempt === attempt ? result : null;
  const data = current?.data;
  const stepMonth = offset => {
    const date = new Date(`${month}-01T00:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + offset);
    setMonth(date.toISOString().slice(0, 7));
  };

  return (
    <section className="eb-panel p-4" aria-labelledby="monthly-hall-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="t-h3" id="monthly-hall-title">월간 명예의 전당</h2>
        <button type="button" className="eb-btn eb-btn-secondary" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '접기' : '월간 기록 보기'}</button>
      </div>
      {open && <div className="mt-3">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <button type="button" className="eb-chip" onClick={() => stepMonth(-1)} disabled={month <= '2000-01'}>이전 달</button>
          <time className="t-small tabular-nums" dateTime={month}>{month.replace('-', '년 ')}월</time>
          <button type="button" className="eb-chip" onClick={() => stepMonth(1)} disabled={month >= latest}>다음 달</button>
        </div>
        {!current && <p className="t-small" role="status">월간 기록을 불러오는 중이에요.</p>}
        {current?.error && <p className="t-small" role="status">월간 기록을 불러오지 못했어요. <button type="button" className="eb-chip" onClick={() => setAttempt(attempt + 1)}>다시 시도</button></p>}
        {data && <>
          <p className="t-small text-fg-2 mb-2">{data.start}부터 {data.end}까지 (한국 시간). 공개 제작자 {data.total.toLocaleString('ko-KR')}명 중 두 날짜의 기록이 있는 {data.eligible.toLocaleString('ko-KR')}명을 집계했어요.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {[['interactions', '대화량 증가', '회'], ['followers', '팔로워 증가', '명']].map(([metric, label, unit]) => {
              const winner = data.winners[metric];
              return <div className="eb-tile p-3" key={metric}>
                <h3 className="t-small">{label} 1위</h3>
                {winner ? <Link className="eb-row flex flex-wrap justify-between gap-2 mt-1" to={`/profile?creator=${encodeURIComponent(winner.id)}`}>
                  <span>{winner.nickname || winner.handle || '제작자'}</span>
                  <span className="tabular-nums">+{winner.growth.toLocaleString('ko-KR')}{unit}</span>
                </Link> : <p className="t-small text-fg-2">비교 가능한 증가 기록 없음</p>}
              </div>;
            })}
          </div>
        </>}
      </div>}
    </section>
  );
}
