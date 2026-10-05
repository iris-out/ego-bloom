import { useState, useCallback, useMemo, useEffect, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { getCreatorTier, calculateCreatorScore, toKST, formatEloScore, formatNumber } from '../utils/tierCalculator';
import { getCreatorTierMeta } from '../design/tiers';
import { tierTarget } from '../utils/creatorGrowth';
import PlayerCard from './ui/PlayerCard';
import CharCard from './ui/CharCard';
import RankMark from './ui/RankMark';
import CreatorGrowth from './CreatorGrowth';
import { Pin, Check, Pencil, Star } from 'lucide-react';
import { computeEarnedTitles, BADGE_COLOR_MAP, FIXED_BADGE_IDS } from '../data/badges';
import Modal from './ui/Modal';
import { proxyThumbnailUrl } from '../utils/imageUtils';
import { getCreatorBadge, saveCreatorBadge, isFavorite, addFavorite, removeFavorite, getFavorites } from '../utils/storage';
import { useCreatorRankings } from '../hooks/useCreatorRankings';
import { lazyWithRetry } from '../utils/lazyWithRetry';
const LiveViewModal = lazyWithRetry(() => import('./LiveViewModal'), 'LiveViewModal');
const ROMAN = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };

function nextTierLabel(tier) {
  const key = tier.subdivision > 1 ? tier.key : tier.nextTier?.key;
  const meta = getCreatorTierMeta(key);
  if (!meta) return tier.key === 'champion' ? '챔피언 I 완성까지' : '다음 티어까지';
  return `${meta.ko} ${ROMAN[tier.subdivision > 1 ? tier.subdivision - 1 : 4]}까지`;
}

export default function ProfileHeader({ profile, stats, characters = [], growthHistory, editing: editingProp, setEditing: setEditingProp }) {
  const [showRecap, setShowRecap] = useState(false);
  const [editingInternal, setEditingInternal] = useState(false);
  const [saved, setSaved] = useState(() => isFavorite(profile?.id));
  const [saveMessage, setSaveMessage] = useState('');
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
  return <>
    <div className="profile-overview">
      <PlayerCard name={profile.nickname} handle={profile.username}
        avatarUrl={profile.profileImageUrl ? proxyThumbnailUrl(profile.profileImageUrl, 160) : undefined}
        tier={getCreatorTierMeta(tier.key) ? tier.key : undefined}
        tierHref={`/tier?creator=${encodeURIComponent(profile.username || profile.id)}`}
        division={tier.subdivision} eloRaw={score} rank={globalRank}>
        <div className="profile-tier-progress">
          <p>{goal ? nextLabel : '최고 티어 도달'} <strong>{goal ? `${formatEloScore(goal.remaining)} ELO` : ''}</strong></p>
          <div className="growth-progress" role="progressbar" aria-label="티어 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal ? Math.round(goal.progress) : 100}><span style={{ width: `${goal ? goal.progress : 100}%` }} /></div>
          <p>{globalRank ? `공개 제작자 랭킹 ${globalRank}위` : rankingsData?.rankings ? '공개 제작자 랭킹 TOP 100 밖' : rankingsLoading ? '랭킹 확인 중' : '랭킹 정보 없음'}</p>
          <button type="button" className="eb-btn eb-btn-secondary mt-3 w-full" aria-pressed={saved} onClick={() => {
            if (saved) removeFavorite(profile.id);
            else {
              if (getFavorites().length >= 20) { setSaveMessage('즐겨찾기는 최대 20명까지 저장한다.'); return; }
              addFavorite(profile.id, profile.nickname, profile.username);
            }
            setSaved(isFavorite(profile.id));
            setSaveMessage('');
          }}><Star size={14} fill={saved ? 'currentColor' : 'none'} />{saved ? '즐겨찾기에 저장됨' : '즐겨찾기에 저장'}</button>
          {saveMessage && <p role="status">{saveMessage}</p>}
        </div>
      </PlayerCard>
      <div className="profile-details">
        <CreatorGrowth stats={stats} score={score} tier={tier} growthHistory={growthHistory} nextLabel={nextLabel} />
        <div className="profile-facts">
          <span>캐릭터<strong>{characters.length.toLocaleString('ko-KR')}개</strong></span>
          {days != null && <span>창작 여정<strong>{days + 1}일째</strong></span>}
          {characters.length > 0 && <span>캐릭터당 대화<strong>{formatNumber(Math.round((stats.plotInteractionCount || 0) / characters.length))}</strong></span>}
          {stats.voicePlayCount != null && <span>음성 재생<strong>{formatNumber(stats.voicePlayCount)}{stats.voicePlayUnit || '회'}</strong></span>}
        </div>
        <CreatorPills key={profile.id || profile.username} characters={characters} stats={stats} creatorId={profile.id || profile.username} editing={editing} setEditing={setEditing} />
      </div>
    </div>
    {topCharacters.length > 0 && <section className="profile-top-plots eb-tile">
      <h2 className="t-h3 mb-3">함께 쌓아온 이야기</h2>
      <div className="gap-4">{topCharacters.map(c => <a key={c.id} href={`https://zeta-ai.io/ko/plots/${c.id}/profile`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 min-w-0">
        <CharCard name={c.name} imageUrl={c.imageUrl ? proxyThumbnailUrl(c.imageUrl, 80) : undefined} size="mini" interactive={false} showRarity={false} />
        <div className="flex-1 min-w-0"><p className="t-h3 truncate">{c.name}</p><p className="t-small" style={{ color: 'var(--fg-3)' }}>{formatNumber(c.interactionCount || 0)} 대화</p></div>
        {c.globalRank && <RankMark rank={c.globalRank} />}
      </a>)}</div>
    </section>}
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
      if (stored && Array.isArray(stored) && stored.length > 0) return stored;
    }
    return null; // null → defaultIds 사용
  });

  useEffect(() => {
    if (!creatorId) return;
    const storedIds = getCreatorBadge(creatorId);
    if (storedIds && Array.isArray(storedIds) && storedIds.length > 0) {
      const validIds = storedIds.filter((id) => allEarned.some((e) => e.id === id));
      // localStorage 는 React 밖의 저장소이므로, 로드 후 한 번 동기화하는 것은 정당한 이펙트다.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (validIds.length > 0) setSelected(validIds);
    }
  }, [creatorId, allEarned]);

  const activeIds = useMemo(() => {
    const base = selected ?? defaultIds;
    const presentFixed = allEarned.filter((p) => fixedIds.includes(p.id)).map((p) => p.id);
    const unified = Array.from(new Set([...presentFixed, ...base]));
    return unified.slice(0, 4);
  }, [selected, defaultIds, allEarned, fixedIds]);

  const toggleId = (id) => {
    if (fixedIds.includes(id)) return;
    setSelected((prev) => {
      const cur = prev ?? defaultIds;
      let newSel;
      if (cur.includes(id)) {
        newSel = cur.filter((x) => x !== id);
      } else if (cur.length >= 4) {
        newSel = cur; // 4개 꽉 찼을 때는 교체 불가 (체크박스 disabled 로 처리)
      } else {
        newSel = [...cur, id];
      }
      if (creatorId) saveCreatorBadge(creatorId, newSel);
      return newSel;
    });
  };

  const visible = allEarned.filter((p) => activeIds.includes(p.id));
  if (allEarned.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {visible.map((p) => (
        <span
          key={p.id}
          title={p.desc}
          className="t-ui inline-flex items-center gap-1.5 shrink-0"
          style={{
            height: 32, padding: '0 12px', borderRadius: 'var(--radius-pill)',
            background: 'var(--surface-2)', border: '1px solid var(--line)', fontWeight: 700, fontSize: 13,
          }}
        >
          <span style={{ fontSize: 16, lineHeight: 1 }} aria-hidden="true">{p.emoji}</span>
          {p.title}
        </span>
      ))}

      <button
        type="button"
        onClick={() => setEditing(true)}
        className="eb-btn-icon shrink-0"
        style={{ width: 30, height: 30 }}
        aria-label="칭호 변경"
      >
        <Pencil size={14} strokeWidth={2} />
      </button>

      <Modal open={editing} onClose={() => setEditing(false)} title="칭호 설정">
        <p className="t-small mb-3" style={{ color: 'var(--fg-2)' }}>
          최대 4개까지 표시됩니다 ({activeIds.length} / 4)
        </p>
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
                disabled={disabled && !checked}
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
