import { useEffect, useRef, useState } from 'react';
import { X, Plus, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PlayerCard from '../ui/PlayerCard';
import { getFavorites, addFavorite, removeFavorite } from '../../utils/storage';
import { useCreatorRankings } from '../../hooks/useCreatorRankings';
import { proxyThumbnailUrl } from '../../utils/imageUtils';
import { getCreatorTier } from '../../utils/tierCalculator';

export default function FavoritesPanel() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [favorites, setFavorites] = useState(() => getFavorites());
  const [profiles, setProfiles] = useState({});
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { data } = useCreatorRankings();
  useEffect(() => {
    const controller = new AbortController();
    const ids = favorites.map(c => c.id).filter(Boolean);
    Promise.all(ids.map(async id => {
      try {
        const response = await fetch(`/api/zeta/users/${encodeURIComponent(id)}`, { signal: controller.signal });
        return [id, response.ok ? await response.json() : null];
      } catch { return [id, null]; }
    })).then(entries => { if (!controller.signal.aborted) setProfiles(Object.fromEntries(entries)); });
    return () => controller.abort();
  }, [favorites]);
  async function handleAdd(event) {
    event.preventDefault();
    const handle = input.trim().replace(/^@/, '');
    if (!handle || loading) return;
    if (favorites.some(f => f.handle?.toLowerCase() === handle.toLowerCase())) { setError('이미 저장한 제작자예요.'); return; }
    if (favorites.length >= 20) { setError('최대 20명까지 저장할 수 있어요. 기존 제작자를 지운 뒤 추가해 주세요.'); return; }
    setLoading(true); setError('');
    try {
      const response = await fetch(`/api/resolve-handle?handle=${encodeURIComponent(handle)}`);
      if (!response.ok) throw new Error();
      const { id } = await response.json();
      if (!id) throw new Error();
      addFavorite(id, handle, handle);
      setFavorites(getFavorites()); setInput('');
    } catch { setError('제작자를 찾지 못했어요. 핸들을 확인하고 다시 시도해 주세요.'); }
    finally { setLoading(false); }
  }
  return <div className="flex flex-col gap-5">
    <form onSubmit={handleAdd} className="flex gap-2 max-w-lg">
      <input ref={inputRef} aria-label="저장할 제작자 핸들" value={input} onChange={e => { setInput(e.target.value); setError(''); }} placeholder="@handle로 제작자 추가" className="eb-input flex-1 min-w-0" />
      <button type="submit" disabled={loading || !input.trim()} className="eb-btn eb-btn-secondary">{loading ? <Loader2 size={15} /> : <Plus size={15} />}추가</button>
    </form>
    {error && <p role="alert" className="t-small" style={{ color: 'var(--down)' }}>{error}</p>}
    {!favorites.length ? <div className="eb-panel p-6"><h2 className="t-h3 mb-2">다음 기록이 궁금한 제작자를 담아 보세요.</h2><p className="t-body mb-4" style={{ color: 'var(--fg-2)' }}>최대 20명을 이 브라우저에 저장해요. 프로필에서 즐겨찾기를 눌러도 추가돼요.</p><button className="eb-btn eb-btn-primary" onClick={() => inputRef.current?.focus()}>첫 제작자 추가하기</button></div>
      : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{favorites.map(creator => {
        const ranked = data?.rankings?.find(r => r.id === creator.id);
        const profile = profiles[creator.id];
        const avatar = ranked?.profile_image_url || profile?.profileImageUrl;
        const tier = ranked ? getCreatorTier(ranked.elo_score) : null;
        const name = ranked?.nickname || profile?.nickname || creator.nickname || creator.handle;
        return <div className="relative" key={creator.id}>
          <button className="eb-btn-icon absolute -right-2 -top-2 z-10" aria-label={`${name} 즐겨찾기에서 제거`} onClick={() => { removeFavorite(creator.id); setFavorites(getFavorites()); }}><X size={14} /></button>
          <PlayerCard name={name} handle={profile?.username || creator.handle} avatarUrl={avatar ? proxyThumbnailUrl(avatar, 100) : undefined} tier={tier?.key} division={tier?.subdivision} eloRaw={ranked?.elo_score} compact onClick={() => navigate(`/profile?creator=${encodeURIComponent(creator.handle || creator.id)}`)}>
            {!ranked && <p className="t-small mt-3" style={{ color: 'var(--fg-3)' }}>프로필에서 최신 지표 보기</p>}
          </PlayerCard>
        </div>;
      })}</div>}
  </div>;
}
