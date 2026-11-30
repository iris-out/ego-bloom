import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, RefreshCw, Archive, ChevronLeft, IdCard } from 'lucide-react';
import ProfileHeader from '../components/ProfileHeader';
import CharactersTab from '../components/CharactersTab';
import ZetaSpotlightCard from '../components/ZetaSpotlightCard';
import SkeletonUI from '../components/SkeletonUI';
import ChangelogModal from '../components/ChangelogModal';
import { proxyImageUrl, getPlotImageUrl, getPlotImageUrls } from '../utils/imageUtils';
import BirthdayBanner from '../components/BirthdayBanner';
import Segmented from '../components/ui/Segmented';
import Logo from '../components/ui/Logo';
import ThemeToggle from '../components/ui/ThemeToggle';
import { useRankingData } from '../hooks/useRankingData';
import { useCreatorRankings } from '../hooks/useCreatorRankings';
import ProfileIntro from '../components/intro/ProfileIntro';
import { findRankedCreator, introSeen, markIntroSeen } from '../utils/profileIntro';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const AchievementsTab = lazyWithRetry(() => import('../components/AchievementsTab'), 'AchievementsTab');
const CreatorTagStats = lazyWithRetry(() => import('../components/CreatorTagStats'), 'CreatorTagStats');
const StatsTab = lazyWithRetry(() => import('../components/StatsTab'), 'StatsTab');

const CACHE_KEY_PREFIX = 'zeta_cache_v2_';
const CACHE_DURATION = 30 * 60 * 1000;

function mapPlots(rawPlots) {
  return (rawPlots || []).map(p => ({
    ...p,
    originalInteractionCount: p.interactionCount ?? 0,
    interactionCount: p.interactionCountWithRegen ?? p.interactionCount ?? 0,
  }));
}

async function fetchAllPlots(creatorId, signal) {
  const limit = 200;
  const baseUrl = `/api/zeta/plots?creatorId=${creatorId}&limit=${limit}` +
    `&orderBy.property=INTERACTION_COUNT_WITH_REGEN&orderBy.direction=DESC`;

  const firstRes = await fetch(`${baseUrl}&offset=0`, { signal });
  if (!firstRes.ok) throw new Error('작품 목록을 불러오지 못했어요.');
  const firstData = await firstRes.json();
  const firstPlots = mapPlots(firstData.plots);
  if (firstPlots.length < limit) return firstPlots;

  const seenIds = new Set(firstPlots.map(p => p.id));
  let all = [...firstPlots];
  let offset = limit;
  const MAX_PLOTS = 2000;

  while (offset < MAX_PLOTS) {
    const batchOffsets = [
      offset,
      offset + limit,
      offset + limit * 2,
      offset + limit * 3,
      offset + limit * 4,
      offset + limit * 5,
    ].filter(next => next < MAX_PLOTS);
    const batchResults = await Promise.allSettled(
      batchOffsets.map(o =>
        fetch(`${baseUrl}&offset=${o}`, { signal })
          .then(r => {
            if (!r.ok) throw new Error('작품 목록을 불러오지 못했어요.');
            return r.json();
          })
          .then(d => mapPlots(d.plots))
      )
    );
    let done = false;
    for (const result of batchResults) {
      if (result.status === 'rejected') throw result.reason;
      const plots = result.value;
      if (plots.length < limit) { done = true; }
      for (const p of plots) {
        if (seenIds.has(p.id)) { done = true; break; }
        seenIds.add(p.id);
        all.push(p);
      }
      if (done) break;
    }
    if (done) break;
    offset += limit * 6;
  }
  return all;
}

const TABS = [
  { value: 'stats',        label: '통계'   },
  { value: 'achievements', label: '업적'   },
  { value: 'characters',   label: '캐릭터' },
];

function ProfilePageHeader({ onBack }) {
  return (
    <header className="flex justify-between items-center px-4 pt-5 pb-2 lg:px-12">
      <button type="button" onClick={onBack} className="eb-btn-icon" aria-label="뒤로가기">
        <ChevronLeft size={20} strokeWidth={2} />
      </button>
      <span className="flex items-center"><Logo size={26} onClick={onBack} /></span>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <button
          type="button"
          onClick={() => { window.location.hash = 'recap'; }}
          className="eb-btn-icon sm:hidden"
          aria-label="카드 보기"
        >
          <IdCard size={16} strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => { window.location.hash = 'recap'; }}
          className="hidden sm:inline-flex eb-btn eb-btn-secondary"
        >
          리캡 카드
        </button>
      </div>
    </header>
  );
}

export default function ProfilePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialCreator = searchParams.get('creator');
  const onBack = () => window.history.state?.idx > 0 ? navigate(-1) : navigate('/');
  const request = useRef(null);
  const [plotsError, setPlotsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('stats');
  const [cacheInfo, setCacheInfo] = useState(null);
  const [cacheRemaining, setCacheRemaining] = useState(null);
  const [showChangelog, setShowChangelog] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [history, setHistory] = useState(null);

  const { data: rankingLatest } = useRankingData();
  const { data: rankingsData } = useCreatorRankings();
  const ranked = useMemo(() => findRankedCreator(rankingsData?.rankings, initialCreator), [rankingsData, initialCreator]);
  const [intro, setIntro] = useState(null);
  // 상위 100위 제작자를 불러오는 동안 skeleton 대신 입장 모션을 띄운다. 이전 렌더 기준으로 한 번만 시작한다.
  if (loading && ranked && intro?.id !== ranked.row.id && !introSeen(ranked.row.id)) {
    setIntro({ id: ranked.row.id, done: false });
  }
  const showIntro = ranked && intro?.id === ranked.row.id && !(intro.done && !loading);

  useEffect(() => {
    if (!data?.profile?.id || !data.characters) return;
    const controller = new AbortController();
    const plotIds = (data.characters || []).map(plot => plot.id)
      .filter(id => /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(id)).slice(0, 20);
    const query = new URLSearchParams({ id: data.profile.id });
    if (plotIds.length) query.set('plotIds', plotIds.join(','));
    fetch(`/api/get-creator-history?${query}`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('history unavailable'); return response.json(); })
      .then(result => { if (!controller.signal.aborted) setHistory(result); })
      .catch(() => { if (!controller.signal.aborted) setHistory({ error: true }); });
    return () => controller.abort();
  }, [data?.profile?.id, data?.characters]);

  // ranking_latest.json → 캐릭터 id 로 찾는 전역 랭킹 맵. useRankingData 가 파일을 한 번만 받아오고,
  // 여기서는 매번 파생만 한다.
  const rankingMap = useMemo(() => {
    const map = {};
    if (!rankingLatest) return map;
    (rankingLatest.trendingPlots || []).forEach(p => {
      map[p.id] = { ...map[p.id], trendingRank: p.rank, rankDiff: p.rankChange ?? 0 };
    });
    (rankingLatest.bestPlots || []).forEach(p => {
      map[p.id] = { ...map[p.id], bestRank: p.rank };
    });
    (rankingLatest.newPlots || []).forEach(p => {
      map[p.id] = { ...map[p.id], newRank: p.rank };
    });
    Object.values(map).forEach(r => {
      const ranks = [r.trendingRank, r.bestRank, r.newRank].filter(x => x != null);
      r.globalRank = ranks.length > 0 ? Math.min(...ranks) : null;
      r.rankDiff = r.rankDiff ?? 0;
      r.isNew = r.isNew ?? false;
    });
    return map;
  }, [rankingLatest]);

  const characters = useMemo(() => {
    if (!data?.characters) return [];
    return data.characters.map(c => ({ ...c, ...(rankingMap[c.id] || {}) }));
  }, [data, rankingMap]);

  const rankedCharacters = useMemo(() => {
    return characters
      .filter(c => c.globalRank != null)
      .sort((a, b) => a.globalRank - b.globalRank);
  }, [characters]);

  useEffect(() => {
    if (!initialCreator) { navigate('/', { replace: true }); }
  }, [initialCreator, navigate]);

  useEffect(() => {
    if (!cacheInfo) { setCacheRemaining(null); return; }
    const update = () => {
      const elapsed = Date.now() - cacheInfo.cachedAt;
      setCacheRemaining(Math.max(0, Math.ceil((CACHE_DURATION - elapsed) / 60000)));
    };
    update();
    const interval = setInterval(update, 30000);
    return () => clearInterval(interval);
  }, [cacheInfo]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [initialCreator]);

  useEffect(() => {
    if (initialCreator) {
      fetchData(initialCreator);
    }
    return () => request.current?.abort();
  }, [initialCreator]);

  const fetchData = async (inputStr, forceRefresh = false) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    let id = inputStr.trim();
    try {
      const url = new URL(id);
      if (['zeta-ai.io', 'www.zeta-ai.io'].includes(url.hostname)) {
        const handle = url.pathname.split('/').find(part => part.startsWith('@'));
        if (handle) id = decodeURIComponent(handle);
        else if (url.pathname.includes('/creators/')) id = url.pathname;
      }
    } catch { /* 핸들과 UUID는 URL이 아니다. */ }
    setPlotsError(false);
    setLoading(true); setError(null); setData(null); setCacheInfo(null); setTab('stats'); setHistory(null);

    try {
      // UUID 형식이 아니면서, URL 형태도 아니라면 핸들(@) 검색으로 간주함
      const isUUID = /^[0-9a-fA-F-]{36}$/.test(id);
      const isURL = id.includes('/creators/');

      if (!isUUID && !isURL && !id.startsWith('@')) {
        id = '@' + id;
      }

      if (id.startsWith('@')) {
        const handleCacheKey = 'HANDLE_MAP_' + id;
        const HANDLE_TTL_MS = 1 * 24 * 60 * 60 * 1000;
        let cachedHandleId = null;
        try {
          const raw = localStorage.getItem(handleCacheKey);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object' && parsed.id && parsed.ts) {
              if (Date.now() - parsed.ts < HANDLE_TTL_MS) cachedHandleId = parsed.id;
              else localStorage.removeItem(handleCacheKey);
            } else if (typeof parsed === 'string') {
              cachedHandleId = parsed;
              localStorage.setItem(handleCacheKey, JSON.stringify({ id: parsed, ts: Date.now() }));
            }
          }
        } catch { localStorage.removeItem(handleCacheKey); }

        if (cachedHandleId && !forceRefresh) {
          id = cachedHandleId;
        } else {
          const res = await fetch(`/api/resolve-handle?handle=${encodeURIComponent(id)}`, { signal });
          if (!res.ok) throw new Error('사용자를 찾을 수 없어요.');
          const fetchedId = (await res.json()).id;
          localStorage.setItem(handleCacheKey, JSON.stringify({ id: fetchedId, ts: Date.now() }));
          id = fetchedId;
        }
      } else if (isURL) {
        const parts = id.split('/creators/');
        if (parts[1]) id = parts[1].split('/')[0];
      }

      if (!id.match(/^[0-9a-fA-F-]{36}$/)) throw new Error('올바른 Creator ID 또는 @핸들이 아니에요.');

      // 차단된 사용자 확인
      try {
        const blockedRes = await fetch(`/api/check-blocked?id=${id}`, { signal });
        if (blockedRes.ok) {
          const { blocked } = await blockedRes.json();
          if (blocked) throw new Error('존재하지 않는 사용자예요.');
        }
      } catch (e) {
        if (e.message === '존재하지 않는 사용자예요.') throw e;
      }

      if (signal.aborted) return;
      const cacheKey = CACHE_KEY_PREFIX + id;
      if (!forceRefresh) {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (Date.now() - parsed.timestamp < CACHE_DURATION) {
              setData(parsed.data); setCacheInfo({ cachedAt: parsed.timestamp }); setLoading(false);
              return;
            }
          } catch { localStorage.removeItem(cacheKey); }
        }
      }

      const plotsRequest = fetchAllPlots(id, signal).then(
        plots => ({ plots }),
        () => ({ plots: null }),
      );
      const [profileRes, statsRes] = await Promise.all([
        fetch(`/api/zeta/users/${id}`, { signal }),
        fetch(`/api/zeta/creators/${id}/stats`, { signal }),
      ]);
      if (!profileRes.ok) throw new Error('사용자를 찾을 수 없어요.');
      if (!statsRes.ok) throw new Error('통계 정보를 불러올 수 없어요.');

      const [profile, stats] = await Promise.all([profileRes.json(), statsRes.json()]);
      if (signal.aborted) return;
      if (stats.voicePlaySeconds != null && stats.voicePlayCount == null) {
        stats.voicePlayCount = Math.round(stats.voicePlaySeconds);
        stats.voicePlayUnit = '초';
      } else {
        stats.voicePlayUnit = '회';
      }
      if (profile.profileImageUrl) profile.profileImageUrl = proxyImageUrl(profile.profileImageUrl);
      setData({ profile, stats, characters: null });
      setLoading(false);

      fetch('/api/update-creator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
        signal,
      }).catch(err => { if (!signal.aborted) console.error('[Ranking Update Error]:', err); });

      const { plots: allPlots } = await plotsRequest;
      if (signal.aborted) return;
      if (!allPlots) {
        setPlotsError(true);
        return;
      }

      // 전역 랭킹 필드(trendingRank 등)는 저장하지 않는다. 렌더 시 rankingMap 에서 파생한다.
      const rawCharacters = allPlots.map(p => ({
        ...p,
        imageUrl: getPlotImageUrl(p),
        imageUrls: getPlotImageUrls(p),
      }));

      const minimalCharacters = rawCharacters.map(c => ({
        id: c.id, name: c.name,
        interactionCount: c.interactionCount,
        originalInteractionCount: c.originalInteractionCount,
        imageUrl: c.imageUrl, imageUrls: c.imageUrls,
        hashtags: c.hashtags, tags: c.tags,
        createdAt: c.createdAt, createdDate: c.createdDate,
        updatedAt: c.updatedAt,
        unlimitedAllowed: c.unlimitedAllowed, starCount: c.starCount,
        isLongDescriptionPublic: c.isLongDescriptionPublic,
        shortDescription: c.shortDescription,
      }));
      const finalData = { profile, stats: { ...stats, plotCount: allPlots.length }, characters: rawCharacters };
      setData(finalData); setCacheInfo(null);
      try { localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: { ...finalData, characters: minimalCharacters } })); }
      catch { /* QuotaExceededError 무시 */ }
    } catch (err) {
      if (!signal.aborted) setError(err.message || '오류가 발생했어요.');
    } finally { if (!signal.aborted) setLoading(false); }
  };

  if (showIntro) {
    const { row, rank } = ranked;
    return (
      <div className="min-h-[100dvh]">
        <ProfilePageHeader onBack={onBack} />
        <main className="max-w-[1200px] mx-auto px-4 py-4 lg:px-8">
          <ProfileIntro
            key={row.id}
            rank={rank}
            creator={{ nickname: row.nickname || row.handle, handle: row.handle, imageUrl: row.profile_image_url, conversations: row.plot_interaction_count, followers: row.follower_count, elo: row.elo_score }}
            ready={!loading}
            onDone={() => { markIntroSeen(row.id); setIntro(current => ({ ...current, done: true })); }}
          />
        </main>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[100dvh]">
        <ProfilePageHeader onBack={onBack} />
        <main className="max-w-[1200px] mx-auto px-4 py-4 lg:px-8"><SkeletonUI /></main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[100dvh]">
        <ProfilePageHeader onBack={onBack} />
        <main className="max-w-[1200px] mx-auto px-4 py-8 flex flex-col items-center gap-4 lg:px-8">
          <div className="flex items-center gap-2 t-body eb-panel px-4 py-3" style={{ color: 'var(--down)' }}>
            <AlertCircle size={16} strokeWidth={2} /><span>{error}</span>
          </div>
          <button type="button" onClick={onBack} className="eb-btn eb-btn-secondary">
            ← 홈으로 돌아가기
          </button>
        </main>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-[100dvh]">
      <ProfilePageHeader onBack={onBack} />

      <main className="creator-page">
        {cacheInfo && cacheRemaining !== null && (
          <div className="eb-panel flex items-center justify-between px-4 py-2.5 mt-4 t-small" style={{ color: 'var(--fg-2)' }}>
            <span className="flex items-center gap-1.5">
              <Archive size={13} strokeWidth={2} style={{ color: 'var(--fg-3)' }} />
              <span>저장 기록,</span>
              <span style={{ fontWeight: 700, color: cacheRemaining <= 5 ? 'var(--warn)' : 'var(--fg-2)' }}>
                {cacheRemaining}분 후 만료
              </span>
            </span>
            <button type="button" onClick={() => fetchData(initialCreator, true)} className="eb-chip inline-flex items-center gap-1">
              <RefreshCw size={11} strokeWidth={2} />새로고침
            </button>
          </div>
        )}

        <BirthdayBanner characters={characters} creatorName={data.profile?.nickname} />

        <ProfileHeader
            key={data.profile.id}
            profile={data.profile}
            stats={data.stats}
            characters={characters}
            growthHistory={history}
            plotsPending={!data.characters}
            plotsError={plotsError}
            onShowAchievements={() => setTab('achievements')}
            editing={editingTitle}
            setEditing={setEditingTitle}
            navigation={<Segmented options={TABS} value={tab} onChange={setTab} aria-label="프로필 탭" />}
            onShowCharacters={() => setTab('characters')}
          >
          <Suspense fallback={<div className="flex justify-center py-10"><Loader2 size={24} className="animate-spin" style={{ color: 'var(--fg-3)' }} /></div>}>
            {!data.characters ? (
              <p className="eb-panel p-4 t-body" role="status">{plotsError ? <>작품 목록을 불러오지 못했어요. <button type="button" className="eb-btn eb-btn-secondary" onClick={() => fetchData(initialCreator, true)}>다시 불러오기</button></> : '작품 목록을 불러오는 중이에요.'}</p>
            ) : <div key={tab} className="eb-page-enter">
            {tab === 'characters' && <>{rankedCharacters.length > 0 && <div className="mb-5"><ZetaSpotlightCard characters={rankedCharacters} /></div>}<CharactersTab characters={characters} /></>}
            {tab === 'stats' && (
              <><CreatorTagStats characters={characters} tagScores={rankingLatest?.tagScores} /><StatsTab stats={data.stats} characters={characters} /></>
            )}
            {tab === 'achievements' && (
              <AchievementsTab stats={data.stats} characters={characters} creatorId={data.profile?.id || data.profile?.username} />
            )}
            </div>}
          </Suspense>
        </ProfileHeader>
      </main>

      <ChangelogModal isOpen={showChangelog} onClose={() => setShowChangelog(false)} />
    </div>
  );
}
