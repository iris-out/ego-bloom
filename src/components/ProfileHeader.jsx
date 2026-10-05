import { useState, useCallback, useMemo, useEffect, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { getCreatorTier, calculateCreatorScore, toKST, formatEloScore, formatNumber } from '../utils/tierCalculator';
import { getCreatorTierMeta, formatTierDivision } from '../design/tiers';
import { tierTarget, baselineLabel } from '../utils/creatorGrowth';
import TierMark from './ui/TierMark';
import CharCard from './ui/CharCard';
import CreatorGrowth, { GrowthChange } from './CreatorGrowth';
import { Pin, Check, Pencil, Star, Link2 } from 'lucide-react';
import { computeEarnedTitles, BADGE_COLOR_MAP, FIXED_BADGE_IDS } from '../data/badges';
import Modal from './ui/Modal';
import { proxyThumbnailUrl } from '../utils/imageUtils';
import { getCreatorBadge, saveCreatorBadge, isFavorite, addFavorite, removeFavorite, getFavorites } from '../utils/storage';
import { useCreatorRankings } from '../hooks/useCreatorRankings';
import { lazyWithRetry } from '../utils/lazyWithRetry';
const LiveViewModal = lazyWithRetry(() => import('./LiveViewModal'), 'LiveViewModal');
import './ProfileHeader.css';
const ROMAN = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };

function nextTierLabel(tier) {
  const key = tier.subdivision > 1 ? tier.key : tier.nextTier?.key;
  const meta = getCreatorTierMeta(key);
  if (!meta) return tier.key === 'champion' ? '챔피언 I 완성까지' : '다음 티어까지';
  return `${meta.ko} ${ROMAN[tier.subdivision > 1 ? tier.subdivision - 1 : 4]}까지`;
}

export default function ProfileHeader({ profile, stats, characters = [], growthHistory, editing: editingProp, setEditing: setEditingProp, navigation, children, onShowCharacters }) {
  const [showRecap, setShowRecap] = useState(false);
  const [editingInternal, setEditingInternal] = useState(false);
  const [saved, setSaved] = useState(() => isFavorite(profile?.id));
  const [saveMessage, setSaveMessage] = useState('');
  const [shareMessage, setShareMessage] = useState('');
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
  const score = useMemo(() => calculateCreatorScore(stats, characters), [stats, characters]);
  const tier = useMemo(() => getCreatorTier(score), [score]);
  const topCharacters = useMemo(() => [...characters].sort((a, b) => (b.interactionCount || 0) - (a.interactionCount || 0)).slice(0, 3), [characters]);
  const dates = characters.map(c => c.createdAt || c.createdDate).filter(Boolean).map(d => toKST(d).getTime()).filter(Number.isFinite);
  const days = dates.length ? Math.max(0, Math.floor((toKST().getTime() - Math.min(...dates)) / 86400000)) : null;
  if (!profile || !stats) return null;
  const rankIndex = rankingsData?.rankings?.findIndex(r => r.id === profile.id) ?? -1;
  const globalRank = rankIndex >= 0 ? rankIndex + 1 : null;
  const goal = tierTarget(tier, score);
  const nextLabel = nextTierLabel(tier);
  const comparison = growthHistory == null ? '이전 기록 확인 중' : growthHistory.error ? '이전 기록 조회 실패' : baselineLabel(growthHistory);
  return <>
    <div className="creator-layout">
      <aside className="creator-sidebar" aria-label="제작자 프로필">
        <div className="creator-identity-block">
          <div className="creator-identity">
            <span className="creator-avatar">{profile.profileImageUrl && !avatarFailed
              ? <img src={proxyThumbnailUrl(profile.profileImageUrl, 160)} alt="" onError={() => setAvatarFailed(true)} />
              : [...(profile.nickname || '?')][0]}</span>
            <div><h1>{profile.nickname}</h1><p>@{(profile.username || '').replace(/^@/, '')}</p></div>
          </div>
          <div className="creator-tier-score">
            <a className="creator-tier" href={`/tier?creator=${encodeURIComponent(profile.username || profile.id)}`}>
              <TierMark tier={tier.key} division={tier.subdivision} size={32} />
              <span>{formatTierDivision(getCreatorTierMeta(tier.key), tier.subdivision)}</span>
            </a>
            <div className="creator-score"><p className="creator-number">{formatEloScore(score)}<small>ELO</small></p><GrowthChange value={score} baseline={growthHistory?.baseline?.elo_score} format={formatEloScore} percent /></div>
          </div>
          <div className="creator-goal">
            <p><span>{goal ? nextLabel : '최고 티어 도달'}</span>{goal && <strong>{formatEloScore(goal.remaining)} ELO</strong>}</p>
            <div className="growth-progress" role="progressbar" aria-label="티어 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal ? Math.round(goal.progress) : 100}><span style={{ width: `${goal ? goal.progress : 100}%` }} /></div>
          </div>
        </div>
        <div className="creator-titles"><CreatorPills key={profile.id || profile.username} characters={characters} stats={stats} creatorId={profile.id || profile.username} editing={editing} setEditing={setEditing} /></div>
        <div className="creator-facts">
          <span>캐릭터 <strong>{characters.length.toLocaleString('ko-KR')}개</strong></span>
          {days != null && <span>활동 <strong>{days + 1}일째</strong></span>}
          {characters.length > 0 && <span>평균 대화 <strong>{formatNumber(Math.round((stats.plotInteractionCount || 0) / characters.length))}</strong></span>}
        </div>
        <div className="creator-actions">
          <button type="button" className="eb-btn eb-btn-primary creator-save" aria-pressed={saved} onClick={() => {
            if (saved) removeFavorite(profile.id);
            else {
              if (getFavorites().length >= 20) { setSaveMessage('즐겨찾기는 최대 20명까지 저장한다.'); return; }
              addFavorite(profile.id, profile.nickname, profile.username);
            }
            setSaved(isFavorite(profile.id));
            setSaveMessage('');
          }}><Star size={16} fill={saved ? 'currentColor' : 'none'} />{saved ? '저장됨' : '즐겨찾기'}</button>
          <button type="button" className="eb-btn-icon" aria-label="대표 칭호 변경" title="대표 칭호 변경" onClick={() => setEditing(true)}><Pencil size={16} /></button>
          <button type="button" className="eb-btn-icon" aria-label="프로필 공유" title="프로필 공유" onClick={async () => {
            try {
              const url = new URL(window.location.href);
              url.hash = '';
              await navigator.clipboard.writeText(url.href);
              setShareMessage('프로필 링크를 복사했다.');
            } catch { setShareMessage('링크를 복사하지 못했다. 주소창의 링크를 복사하면 된다.'); }
          }}><Link2 size={16} /></button>
          {(saveMessage || shareMessage) && <p role="status">{saveMessage || shareMessage}</p>}
        </div>
      </aside>
      <CreatorGrowth stats={stats} growthHistory={growthHistory} rank={globalRank} rankingsLoading={rankingsLoading} rankingsAvailable={Boolean(rankingsData?.rankings)} />
      <div className="creator-navigation">{navigation}<p className="creator-comparison" role="status">{comparison}</p></div>
      {topCharacters.length > 0 && <section className="creator-works" aria-label="대표 캐릭터">
        <div className="creator-section-heading"><h2>대표 캐릭터</h2><button type="button" onClick={onShowCharacters}>전체 {characters.length}개</button></div>
        <div className="creator-work-grid">{topCharacters.map(c => <article key={c.id}>
          <CharCard name={c.name} imageUrl={c.imageUrl ? proxyThumbnailUrl(c.imageUrl, 640) : undefined} size="grid" showRarity={false} frame="theme" hideInfo href={`https://zeta-ai.io/ko/plots/${c.id}/profile`} target="_blank" className="creator-work-image" />
          <h3><a href={`https://zeta-ai.io/ko/plots/${c.id}/profile`} target="_blank" rel="noopener noreferrer">{c.name}</a></h3><p>{formatNumber(c.interactionCount || 0)} 대화</p>
        </article>)}</div>
      </section>}
      <div className="creator-tab-content">{children}</div>
    </div>
    {showRecap && createPortal(<Suspense fallback={null}><LiveViewModal isOpen={showRecap} onClose={closeRecap} characters={characters} stats={stats} profile={profile} tier={tier} score={score} globalRank={globalRank} /></Suspense>, document.body)}
  </>;
}

// ===== 크리에이터 특성 Pill 뱃지(칭호 스티커) =====
function CreatorPills({ characters, stats, creatorId, editing, setEditing }) {
  const allTitles = useMemo(() => computeEarnedTitles({ characters, stats }), [characters, stats]);
  const allEarned = useMemo(() => allTitles.filter((t) => t.earned), [allTitles]);
  const fixedIds = FIXED_BADGE_IDS;

  // 초기값: 대화량 최고 칭호 + 캐릭터 최고 칭호 + 태그 칭호 2개 (순애/NTR 있으면 0개)
  const defaultIds = useMemo(() => {
    const interactionEarned = allEarned.filter((p) => p.category === 'interaction');
    const highestInteraction = interactionEarned[interactionEarned.length - 1];

    const charEarned = allEarned.filter((p) => p.category === 'char_interaction');
    const highestChar = charEarned[charEarned.length - 1];

    const hasSpecialTag = allEarned.some((p) => p.id === 'sunae' || p.id === 'ntr');
    const tagEarned = allEarned.filter((p) => p.category === 'tag' && p.id !== 'sunae' && p.id !== 'ntr');
    const topTags = hasSpecialTag ? [] : tagEarned.slice(0, 2);

    return [highestInteraction, highestChar, ...topTags].filter(Boolean).map((p) => p.id);
  }, [allEarned]);

  const [selected, setSelected] = useState(() => {
    if (creatorId) {
      const stored = getCreatorBadge(creatorId);
      if (Array.isArray(stored)) return stored;
    }
    return null; // null → defaultIds 사용
  });

  const activeIds = useMemo(() => {
    const earnedIds = new Set(allEarned.map(title => title.id));
    const base = (selected ?? defaultIds).filter(id => earnedIds.has(id));
    const presentFixed = allEarned.filter((p) => fixedIds.includes(p.id)).map((p) => p.id);
    const unified = Array.from(new Set([...presentFixed, ...base]));
    return unified.slice(0, 4);
  }, [selected, defaultIds, allEarned, fixedIds]);

  const toggleId = (id) => {
    if (fixedIds.includes(id)) return;
    if (!allEarned.some(title => title.id === id)) return;
    const next = activeIds.includes(id) ? activeIds.filter(value => value !== id) : activeIds.length < 4 ? [...activeIds, id] : activeIds;
    setSelected(next);
    if (creatorId) saveCreatorBadge(creatorId, next);
  };

  const visible = allEarned.filter((p) => activeIds.includes(p.id));

  return (
    <div className="creator-title-pills">
      {visible.map((p) => (
        <span
          key={p.id}
          title={p.desc}
          className="creator-title-pill"
        >
          <span style={{ fontSize: 16, lineHeight: 1 }} aria-hidden="true">{p.emoji}</span>
          {p.title}
        </span>
      ))}

      <Modal open={editing} onClose={() => setEditing(false)} title="칭호 설정">
        <p className="t-small mb-3" style={{ color: 'var(--fg-2)' }}>
          대표 칭호는 최대 4개까지 표시한다. ({activeIds.length} / 4)
        </p>
        {allEarned.length === 0 && <p className="t-small">아직 획득한 칭호가 없다.</p>}
        <div className="flex flex-col gap-1 max-h-[60vh] overflow-y-auto -mx-2">
          {allEarned.map((p) => {
            const isFixed = fixedIds.includes(p.id);
            const checked = activeIds.includes(p.id);
            const disabled = isFixed || (!checked && activeIds.length >= 4);
            const style = BADGE_COLOR_MAP[p.color] || BADGE_COLOR_MAP.slate;

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => !disabled && toggleId(p.id)}
                disabled={disabled}
                aria-pressed={checked}
                className="flex items-center gap-3 px-2 py-2.5 text-left"
                style={{ borderRadius: 'var(--radius-m)', background: checked ? 'var(--surface-2)' : 'transparent', opacity: disabled && !checked ? 0.4 : 1 }}
              >
                <span
                  className="flex items-center justify-center shrink-0"
                  style={{ width: 20, height: 20, borderRadius: 'var(--radius-s)', background: checked ? 'var(--accent)' : 'transparent', border: checked ? 'none' : '2px solid var(--line)' }}
                >
                  {checked && <Check size={12} strokeWidth={3} style={{ color: 'var(--accent-fg)' }} />}
                </span>

                <span
                  className="t-ui shrink-0"
                  style={{ padding: '2px 10px', borderRadius: 'var(--radius-pill)', background: style.bg, border: `1px solid ${style.border}`, fontSize: 12 }}
                >
                  {p.emoji} {p.title}
                </span>

                <span className="t-small truncate flex-1" style={{ color: 'var(--fg-2)' }}>{p.desc}</span>

                {isFixed && <Pin size={12} strokeWidth={2} className="shrink-0" style={{ color: 'var(--fg-3)' }} />}
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
