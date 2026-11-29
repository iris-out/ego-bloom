import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { getCharacterTier, formatNumber } from '../utils/tierCalculator';
import { proxyThumbnailUrl } from '../utils/imageUtils';
import { characterZetaUrl } from '../utils/tagCharacters';
import { useMediaQuery } from '../hooks/useMediaQuery';
import CharacterDetailModal from './CharacterDetailModal';

const PAGE = 24;
const MAX_MONTHS = 30;
const SORTS = [{ value: 'chats', label: '대화 수' }, { value: 'new', label: '최신' }, { value: 'name', label: '이름' }];
const RARITY_FILTERS = [
  { value: 'all', label: '전체' }, { value: 'x', label: 'X' }, { value: 'sr', label: 'SR' },
  { value: 'r', label: 'R' }, { value: 's', label: 'S' }, { value: 'low', label: 'A 이하' },
];
const kstDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });

const createdOf = char => char.createdAt || char.createdDate || null;
const dayOf = value => (value ? kstDate.format(new Date(value)) : null);
const rarityGroup = key => (key === 'a' || key === 'b' ? 'low' : key);

/** 첫 제작 달부터 이번 달까지 달마다 만든 캐릭터 수다. 너무 길면 최근 30개월만 남긴다. */
function monthlyCounts(characters, now) {
  const days = characters.map(c => dayOf(createdOf(c))).filter(Boolean).sort();
  if (!days.length) return { months: [], first: null };
  const counts = new Map();
  days.forEach(day => counts.set(day.slice(0, 7), (counts.get(day.slice(0, 7)) || 0) + 1));
  const months = [];
  const cursor = new Date(`${days[0].slice(0, 7)}-01T00:00:00Z`);
  const last = dayOf(now).slice(0, 7);
  while (cursor.toISOString().slice(0, 7) <= last) {
    const key = cursor.toISOString().slice(0, 7);
    months.push({ key, count: counts.get(key) || 0 });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return { months: months.slice(-MAX_MONTHS), first: days[0] };
}

function CharacterPanel({ char, total, onOpen }) {
  if (!char) return null;
  const tier = getCharacterTier(char.interactionCount || 0);
  const share = total ? (char.interactionCount || 0) / total * 100 : 0;
  return (
    <aside className="bc-char-panel" aria-label="선택한 캐릭터">
      <div className="bc-char-panel-img">
        {char.imageUrl && <img src={proxyThumbnailUrl(char.imageUrl, 720)} alt="" />}
        <span className="bc-lead-rank" style={{ background: 'var(--accent)', color: 'var(--accent-fg)', fontSize: 32 }}>{char.rank}</span>
        <h3>{char.name}</h3>
      </div>
      <div className="flex flex-col gap-3.5 p-4">
        <div className="bc-tags">
          <span className="bc-tier" style={{ '--rar': `var(--c-${tier.key})` }}>{tier.name}</span>
          {(char.hashtags || []).slice(0, 3).map(tag => <span key={tag} className="bc-tag">#{tag}</span>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><span className="t-small" style={{ color: 'var(--fg-3)' }}>대화</span><strong className="t-figure block" style={{ fontSize: 28 }}>{(char.interactionCount || 0).toLocaleString('ko-KR')}</strong></div>
          <div><span className="t-small" style={{ color: 'var(--fg-3)' }}>제작자 전체 대화 중</span><strong className="t-figure block" style={{ fontSize: 28, color: 'var(--accent-ink)' }}>{share.toFixed(1)}%</strong></div>
        </div>
        {dayOf(createdOf(char)) && <p className="t-small" style={{ color: 'var(--fg-2)' }}>{dayOf(createdOf(char))} 공개</p>}
        <div className="grid grid-cols-2 gap-2">
          <a className="eb-btn eb-btn-primary" href={characterZetaUrl(char.id) || undefined} target="_blank" rel="noopener noreferrer">제타에서 대화</a>
          <button type="button" className="eb-btn eb-btn-secondary" onClick={onOpen}>자세히</button>
        </div>
      </div>
    </aside>
  );
}

export default function CharactersTab({ characters = [] }) {
  const wide = useMediaQuery('(min-width: 1101px)');
  const [now] = useState(() => Date.now());
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('chats');
  const [rarity, setRarity] = useState('all');
  const [limit, setLimit] = useState(PAGE);
  const [selectedId, setSelectedId] = useState(null);
  const [modalChar, setModalChar] = useState(null);

  const ranked = useMemo(() => [...characters]
    .sort((a, b) => (b.interactionCount || 0) - (a.interactionCount || 0))
    .map((char, i) => ({ ...char, rank: i + 1, tier: getCharacterTier(char.interactionCount || 0) })), [characters]);
  const total = useMemo(() => ranked.reduce((sum, c) => sum + (c.interactionCount || 0), 0), [ranked]);
  const { months, first } = useMemo(() => monthlyCounts(characters, now), [characters, now]);
  const peak = Math.max(1, ...months.map(m => m.count));
  const counts = useMemo(() => {
    const map = { all: ranked.length };
    ranked.forEach(c => { const g = rarityGroup(c.tier.key); map[g] = (map[g] || 0) + 1; });
    return map;
  }, [ranked]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    const list = ranked.filter(c => (rarity === 'all' || rarityGroup(c.tier.key) === rarity)
      && (!q || (c.name || '').toLowerCase().includes(q) || (c.hashtags || []).some(tag => tag?.toLowerCase().includes(q))));
    if (sort === 'new') return [...list].sort((a, b) => (createdOf(b) || '').localeCompare(createdOf(a) || ''));
    if (sort === 'name') return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko'));
    return list;
  }, [ranked, query, rarity, sort]);

  const selected = filtered.find(c => c.id === selectedId) || filtered[0] || null;
  const days = first ? Math.floor((now - new Date(first).getTime()) / 86400000) : null;
  const pick = char => (wide ? setSelectedId(char.id) : setModalChar(char));

  return (
    <div className="flex flex-col gap-5 pb-8">
      {months.length > 0 && (
        <section className="bc-months" aria-label="월별 제작">
          <div className="flex flex-col gap-1">
            <span className="t-label" style={{ color: 'var(--fg-3)' }}>월별 제작</span>
            <span className="t-figure" style={{ fontSize: 44, lineHeight: 1 }}>{ranked.length}<small className="t-small" style={{ color: 'var(--fg-3)' }}> 캐릭터</small></span>
            <span className="t-small" style={{ color: 'var(--fg-3)' }}>첫 제작 {first}{days != null && `, ${days}일째`}</span>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="bc-months-bars">{months.map(m => <span key={m.key} title={`${m.key} ${m.count}개`} data-on={m.count > 0 || undefined} style={{ height: m.count ? `${m.count / peak * 100}%` : undefined }} />)}</div>
            <div className="flex justify-between t-label" style={{ color: 'var(--fg-3)' }}><span>{months[0].key}</span><span>최다 {peak}개</span><span>{months.at(-1).key}</span></div>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <label htmlFor="char-search" className="relative min-w-[200px] flex-1 sm:max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--fg-3)' }} aria-hidden="true" />
          <input id="char-search" type="search" value={query} onChange={e => { setQuery(e.target.value); setLimit(PAGE); }} placeholder="캐릭터 이름, #태그" className="eb-input w-full pl-9" />
        </label>
        <div className="eb-seg" role="tablist" aria-label="정렬">
          {SORTS.map(o => <button key={o.value} type="button" role="tab" aria-selected={sort === o.value} onClick={() => setSort(o.value)}>{o.label}</button>)}
        </div>
        <div className="eb-scroll-x" style={{ gap: 6 }}>
          {RARITY_FILTERS.map(o => <button key={o.value} type="button" className="eb-chip" aria-pressed={rarity === o.value} onClick={() => { setRarity(o.value); setLimit(PAGE); }}>{o.label} {counts[o.value] || 0}</button>)}
        </div>
      </div>

      {filtered.length === 0 ? <p className="t-body" style={{ color: 'var(--fg-3)' }}>조건에 맞는 캐릭터가 없어요.</p> : (
        <div className="bc-chars">
          <div className="flex flex-col gap-4">
            <div className="bc-char-grid">
              {filtered.slice(0, limit).map((char, i) => (
                <button key={char.id} type="button" className="bc-char" aria-pressed={wide && selected?.id === char.id} onClick={() => pick(char)}>
                  <span className="bc-char-img" style={{ '--rar': `var(--c-${char.tier.key})` }}>
                    {char.imageUrl && <img src={proxyThumbnailUrl(char.imageUrl, 360)} alt="" loading={i < 4 ? 'eager' : 'lazy'} />}
                    <b>{char.rank}</b><i>{char.tier.name}</i>
                  </span>
                  <strong>{char.name}</strong>
                  <span className="bc-char-foot"><b>{formatNumber(char.interactionCount || 0)}</b><small>{dayOf(createdOf(char))}</small></span>
                </button>
              ))}
            </div>
            {filtered.length > limit && <button type="button" className="eb-btn eb-btn-secondary self-center" onClick={() => setLimit(n => n + PAGE)}>더 보기 ({filtered.length - limit}개 남음)</button>}
          </div>
          {wide && <CharacterPanel char={selected} total={total} onOpen={() => setModalChar(selected)} />}
        </div>
      )}

      <CharacterDetailModal char={modalChar} isOpen={!!modalChar} onClose={() => setModalChar(null)} />
    </div>
  );
}
