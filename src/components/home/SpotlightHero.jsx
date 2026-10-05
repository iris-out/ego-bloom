import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { proxyThumbnailUrl } from '../../utils/imageUtils';
import { formatNumber } from '../../utils/tierCalculator';
import { characterZetaUrl } from '../../utils/tagCharacters';

export default function SpotlightHero({ spotlights = [] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const touch = useRef(null);
  const swiped = useRef(false);
  const count = spotlights.length;
  const activeIndex = count ? index % count : 0;
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    if (paused || stopped || reduced || count < 2) return;
    const timer = setTimeout(() => setIndex(i => (i + 1) % count), 8000);
    return () => clearTimeout(timer);
  }, [index, paused, stopped, reduced, count]);
  if (!count) return null;
  const active = spotlights[activeIndex];
  const href = characterZetaUrl(active.id);
  return (
    <section className="spotlight" aria-label="오늘의 캐릭터" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}
      onTouchStart={e => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; swiped.current = false; setPaused(true); }}
      onTouchCancel={() => { touch.current = null; setPaused(false); }}
      onTouchEnd={e => { const start = touch.current; touch.current = null; setPaused(false); if (!start) return; const dx = e.changedTouches[0].clientX - start.x; const dy = e.changedTouches[0].clientY - start.y; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped.current = true; setIndex(i => (i + (dx < 0 ? 1 : -1) + count) % count); } }}
      onClickCapture={e => { if (swiped.current) { e.preventDefault(); e.stopPropagation(); swiped.current = false; } }}>
      <a className="spotlight-image" href={href} target="_blank" rel="noopener noreferrer" aria-label={`${active.name}, 제타에서 보기`}>
        {active.imageUrl ? <img key={active.id} src={proxyThumbnailUrl(active.imageUrl, 400)} alt={active.name} fetchPriority="high" /> : <span>{active.name}</span>}
      </a>
      <div className="spotlight-copy">
        <small>오늘의 캐릭터</small><h2>{active.name}</h2>
        {active.creatorHandle && <Link className="spotlight-creator" to={`/profile?creator=${encodeURIComponent(active.creatorHandle)}`}>
          {active.creatorImageUrl && <img src={proxyThumbnailUrl(active.creatorImageUrl, 48)} alt="" />}<span className="truncate">{active.creatorNickname || active.creatorHandle}</span>
        </Link>}
        <dl className="spotlight-stats"><div><dt>누적 대화</dt><dd>{formatNumber(active.interactionCount || 0)}</dd></div><div><dt>태그</dt><dd className="t-small">#{active.hashtags?.[0] || active.tagKey}</dd></div></dl>
        <div className="spotlight-bottom"><a className="eb-btn eb-btn-primary" href={href} target="_blank" rel="noopener noreferrer">제타에서 보기</a>
          {count > 1 && <div className="spotlight-pages">{spotlights.map((plot, i) => <button key={plot.id} type="button" aria-label={`${i + 1}번째 캐릭터: ${plot.name}`} aria-current={i === activeIndex} onClick={() => setIndex(i)}>{String(i + 1).padStart(2, '0')}</button>)}
            {!reduced && <button type="button" aria-label={stopped ? '자동 전환 재생' : '자동 전환 일시정지'} onClick={() => setStopped(v => !v)}>{stopped ? <Play size={12} /> : <Pause size={12} />}</button>}
          </div>}
        </div>
      </div>
    </section>
  );
}
