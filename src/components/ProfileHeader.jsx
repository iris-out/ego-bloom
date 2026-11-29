import { useState, useCallback, useMemo, useEffect, useRef, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { Check, Pencil, Pin, Star } from 'lucide-react';
import { getCreatorTier, calculateCreatorScore, formatEloScore, formatNumber } from '../utils/tierCalculator';
import { getCreatorTierMeta, formatTierDivision } from '../design/tiers';
import { tierTarget, baselineLabel } from '../utils/creatorGrowth';
import { nextAchievementGoals } from '../utils/creatorGoals';
import { creatorHighlights } from '../utils/creatorShowcase';
import { computeEarnedTitles, BADGE_COLOR_MAP, FIXED_BADGE_IDS } from '../data/badges';
import { getCreatorBadge, saveCreatorBadge, isFavorite, addFavorite, removeFavorite, getFavorites } from '../utils/storage';
import { proxyThumbnailUrl } from '../utils/imageUtils';
import { useCreatorRankings } from '../hooks/useCreatorRankings';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import TierMark from './ui/TierMark';
import Modal from './ui/Modal';
import { GrowthChange } from './CreatorGrowth';
import CreatorShowcase from './CreatorShowcase';
import ProfileShareDialog from './ProfileShareDialog';
import './ProfileHeader.css';

const LiveViewModal = lazyWithRetry(() => import('./LiveViewModal'), 'LiveViewModal');
const ROMAN = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };

function nextTierLabel(tier) {
  const key = tier.subdivision > 1 ? tier.key : tier.nextTier?.key;
  const meta = getCreatorTierMeta(key);
  if (!meta) return tier.key === 'champion' ? '챔피언 I 완성까지' : '다음 티어까지';
  return `${meta.ko} ${ROMAN[tier.subdivision > 1 ? tier.subdivision - 1 : 4]}까지`;
}

export default function ProfileHeader({ profile, stats, characters = [], growthHistory, plotsPending, plotsError, onShowAchievements, editing: editingProp, setEditing: setEditingProp, navigation, children, onShowCharacters }) {
  const navigationRef = useRef(null);
  const [showRecap, setShowRecap] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [editingInternal, setEditingInternal] = useState(false);
  const [saved, setSaved] = useState(() => isFavorite(profile?.id));
  const [saveMessage, setSaveMessage] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const editing = editingProp !== undefined ? editingProp : editingInternal;
  const setEditing = setEditingProp || setEditingInternal;
  const { data: rankingsData, loading: rankingsLoading } = useCreatorRankings();

  useEffect(() => {
    const sync = () => setShowRecap(window.location.hash === '#recap');
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const closeRecap = useCallback(() => { if (window.location.hash === '#recap') history.back(); else setShowRecap(false); }, []);
  const allTitles = useMemo(() => plotsPending ? [] : computeEarnedTitles({ characters, stats }), [plotsPending, characters, stats]);
  const nextGoals = useMemo(() => nextAchievementGoals(allTitles), [allTitles]);
  const score = useMemo(() => calculateCreatorScore(stats, characters), [stats, characters]);
  const tier = useMemo(() => getCreatorTier(score), [score]);
  const highlights = useMemo(() => creatorHighlights(stats, characters, growthHistory), [stats, characters, growthHistory]);
  if (!profile || !stats) return null;

  const rankIndex = rankingsData?.rankings?.findIndex(row => row.id === profile.id) ?? -1;
  const globalRank = rankIndex >= 0 ? rankIndex + 1 : null;
  const rankText = globalRank ? `${globalRank}위` : rankingsLoading ? '확인 중' : rankingsData?.rankings ? '100위 밖' : '정보 없음';
  const tierLabel = formatTierDivision(getCreatorTierMeta(tier.key), tier.subdivision);
  const goal = tierTarget(tier, score);
  const comparison = growthHistory == null ? plotsError ? '이전 기록 조회 대기' : '이전 기록 확인 중' : growthHistory.error ? '이전 기록 조회 실패' : baselineLabel(growthHistory);
  const sevenDay = highlights.sevenDay;
  const sevenDayText = sevenDay ? `${sevenDay.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(sevenDay.delta))}` : growthHistory == null ? '확인 중' : growthHistory.error ? '조회 실패' : '비교 기록 없음';

  const showAchievements = () => {
    onShowAchievements();
    navigationRef.current?.scrollIntoView({ block: 'start' });
    requestAnimationFrame(() => navigationRef.current?.querySelector('button[aria-selected="true"]')?.focus({ preventScroll: true }));
  };

  const toggleFavorite = () => {
    if (saved) removeFavorite(profile.id);
    else {
      if (getFavorites().length >= 20) { setSaveMessage('즐겨찾기는 최대 20명까지 저장할 수 있어요.'); return; }
      addFavorite(profile.id, profile.nickname, profile.username);
    }
    setSaved(isFavorite(profile.id));
    setSaveMessage('');
  };

  return <>
    <div className="creator-layout">
      <section className="creator-hero" aria-label="제작자 대표 지표">
        <div className="creator-banner" aria-hidden="true">{highlights.topPlot?.imageUrl && <img src={proxyThumbnailUrl(highlights.topPlot.imageUrl, 900)} alt="" />}</div>
        <div className="creator-hero-top">
          <div className="creator-identity">
            <span className="creator-avatar">{profile.profileImageUrl && !avatarFailed
              ? <img src={proxyThumbnailUrl(profile.profileImageUrl, 160)} alt="" onError={() => setAvatarFailed(true)} />
              : [...(profile.nickname || '?')][0]}</span>
            <div><h1>{profile.nickname}</h1><p>@{(profile.username || '').replace(/^@/, '')}</p></div>
          </div>
          <div className="creator-hero-actions">
            <button type="button" className="eb-btn-icon creator-favorite" aria-label={saved ? '즐겨찾기 해제' : '즐겨찾기'} aria-pressed={saved} title={saved ? '즐겨찾기 해제' : '즐겨찾기'} onClick={toggleFavorite}><Star size={16} fill={saved ? 'currentColor' : 'none'} /></button>
            <button type="button" className="eb-btn eb-btn-secondary creator-share-open" disabled={plotsPending} onClick={() => setShowShare(true)}>공유</button>
          </div>
        </div>
        <div className="creator-hero-main">
          <div><p className="creator-hero-label">총 대화</p><strong className="creator-hero-total" title={highlights.total?.toLocaleString('ko-KR')}>{highlights.total == null ? '집계 대기' : formatNumber(highlights.total)}{highlights.total != null && <small>회</small>}</strong></div>
          <div className="creator-hero-tier">{plotsPending ? <span className="t-small text-fg-2">{plotsError ? '티어 집계 대기' : '티어 계산 중'}</span> : <><TierMark tier={tier.key} division={tier.subdivision} size={54} /><div className="creator-tier-copy"><a style={{ color: `var(--t-${tier.key})` }} href={`/tier?creator=${encodeURIComponent(profile.username || profile.id)}`}>{tierLabel}</a><span>제작자 랭킹 {rankText}</span></div></>}</div>
        </div>
        <div className="creator-hero-metrics">
          <div><span>7일 증가</span><strong data-direction={sevenDay ? sevenDay.delta < 0 ? 'down' : 'up' : 'unknown'}>{sevenDayText}</strong><small>{growthHistory?.sevenDayBaseline?.record_date || '스냅샷 기준'}</small></div>
          <div><span>팔로워</span><strong>{Number.isFinite(stats.followerCount) ? stats.followerCount.toLocaleString('ko-KR') : '집계 대기'}</strong><small>{highlights.followerChange ? `7일 ${highlights.followerChange.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(highlights.followerChange.delta))}명` : '현재 공개 수치'}</small></div>
          <div><span>100만 플롯</span><strong>{plotsPending ? '집계 대기' : `${highlights.millionCount}개`}</strong><small>공개 플롯 기준</small></div>
          <div><span>최고 플롯</span><strong>{plotsPending ? '집계 대기' : highlights.topPlot ? formatNumber(highlights.topPlot.interactionCount || 0) : '없음'}</strong><small title={highlights.topPlot?.name}>{plotsPending ? '공개 플롯 기준' : highlights.topPlot?.name || '공개 플롯 없음'}</small></div>
        </div>
        {!plotsPending && <><div className="creator-titles"><CreatorPills key={profile.id || profile.username} allTitles={allTitles} creatorId={profile.id || profile.username} editing={editing} setEditing={setEditing} /></div>
        <div className="creator-hero-elo">
          <div className="creator-elo-value"><span>ELO <strong>{formatEloScore(score)}</strong></span><GrowthChange value={score} baseline={growthHistory?.baseline?.elo_score} format={formatEloScore} /></div>
          <div className="creator-goal"><div><span>{goal ? nextTierLabel(tier) : '최고 티어 도달'}</span>{goal && <strong>{formatEloScore(goal.remaining)} ELO</strong>}</div><div className="growth-progress" role="progressbar" aria-label="티어 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal ? Math.round(goal.progress) : 100}><span style={{ width: `${goal ? goal.progress : 100}%` }} /></div></div>
        </div>
        </>}
        {saveMessage && <p className="creator-save-message" role="status">{saveMessage}</p>}
      </section>

      <div className="min-w-0 mt-4 min-[1100px]:mt-0 min-[1100px]:[grid-area:showcase]">
      {nextGoals.length > 0 && onShowAchievements && (
        <section className="creator-showcase-panel" aria-labelledby="creator-next-goals">
          <div className="creator-panel-heading"><h2 id="creator-next-goals">다음 업적</h2><button type="button" onClick={showAchievements}>업적 보기</button></div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {nextGoals.map(({ id, title, progress }) => (
              <li key={id} className="min-w-0">
                <button type="button" className="eb-tile w-full p-3 text-left" onClick={showAchievements}>
                  <span className="t-small block">{title}</span>
                  <span className="t-small text-fg-2 block">{progress.label} {formatNumber(progress.max - progress.current)} 남음</span>
                  <span className="growth-progress mt-2 block" aria-hidden="true"><span style={{ width: `${progress.current / progress.max * 100}%` }} /></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!plotsPending && <CreatorShowcase stats={stats} characters={characters} history={growthHistory} onShowCharacters={onShowCharacters} />}
      </div>
      <div className="creator-navigation" ref={navigationRef}>{navigation}<p className="creator-comparison" role="status">{comparison}</p></div>
      <div className="creator-tab-content">{children}</div>
    </div>

    <ProfileShareDialog open={showShare} onClose={() => setShowShare(false)} profile={profile} tierLabel={plotsPending ? null : tierLabel} rank={globalRank} highlights={highlights} onShowRecap={plotsPending ? undefined : () => { setShowShare(false); window.location.hash = 'recap'; }} />
    {showRecap && !plotsPending && createPortal(<Suspense fallback={null}><LiveViewModal isOpen={showRecap} onClose={closeRecap} characters={characters} stats={stats} profile={profile} tier={tier} score={score} globalRank={globalRank} /></Suspense>, document.body)}
  </>;
}

function CreatorPills({ allTitles, creatorId, editing, setEditing }) {
  const allEarned = useMemo(() => allTitles.filter(title => title.earned), [allTitles]);
  const defaultIds = useMemo(() => {
    const lastIn = category => allEarned.filter(title => title.category === category).at(-1)?.id;
    return [lastIn('interaction'), lastIn('char_interaction'), lastIn('follower'), ...allEarned.map(title => title.id)]
      .filter((id, index, ids) => id && ids.indexOf(id) === index).slice(0, 3);
  }, [allEarned]);
  const [selected, setSelected] = useState(() => {
    const stored = creatorId ? getCreatorBadge(creatorId) : null;
    return Array.isArray(stored) ? stored : null;
  });
  const activeIds = useMemo(() => {
    const earnedIds = new Set(allEarned.map(title => title.id));
    const fixed = FIXED_BADGE_IDS.filter(id => earnedIds.has(id));
    const chosen = (selected ?? defaultIds).filter(id => earnedIds.has(id));
    return [...new Set([...fixed, ...chosen])].slice(0, 3);
  }, [selected, defaultIds, allEarned]);
  const visible = activeIds.map(id => allEarned.find(title => title.id === id)).filter(Boolean);

  const toggleId = id => {
    if (FIXED_BADGE_IDS.includes(id) || !allEarned.some(title => title.id === id)) return;
    const next = activeIds.includes(id) ? activeIds.filter(value => value !== id) : activeIds.length < 3 ? [...activeIds, id] : activeIds;
    setSelected(next);
    if (creatorId) saveCreatorBadge(creatorId, next);
  };

  return <div className="creator-title-strip">
    <div className="creator-title-pills" aria-label="대표 칭호">
      {visible.length ? visible.map(title => <span key={title.id} title={title.desc} className="creator-title-pill"><span aria-hidden="true">{title.emoji}</span>{title.title}</span>) : <span className="creator-title-empty">대표 칭호 없음</span>}
    </div>
    <button type="button" className="eb-btn-icon creator-title-edit" aria-label="대표 칭호 편집" title="대표 칭호 편집" onClick={() => setEditing(true)}><Pencil size={16} /></button>

    <Modal open={editing} onClose={() => setEditing(false)} title="대표 칭호 편집">
      <p className="creator-picker-count">대표 칭호는 최대 3개까지 표시해요. ({activeIds.length} / 3)</p>
      {allEarned.length === 0 && <p className="t-small">아직 획득한 칭호가 없어요.</p>}
      <div className="creator-picker-list">{allEarned.map(title => {
        const fixed = FIXED_BADGE_IDS.includes(title.id);
        const checked = activeIds.includes(title.id);
        const disabled = fixed || (!checked && activeIds.length >= 3);
        const style = BADGE_COLOR_MAP[title.color] || BADGE_COLOR_MAP.slate;
        return <button key={title.id} type="button" onClick={() => toggleId(title.id)} disabled={disabled} aria-pressed={checked} className="creator-picker-choice">
          <span className="creator-picker-check" data-checked={checked}>{checked && <Check size={12} strokeWidth={3} />}</span>
          <span className="creator-picker-pill" style={{ background: style.bg, borderColor: style.border }}>{title.emoji} {title.title}</span>
          <span className="creator-picker-desc">{title.desc}</span>
          {fixed && <Pin size={12} aria-label="고정 칭호" />}
        </button>;
      })}</div>
    </Modal>
  </div>;
}
