import React, { useRef } from 'react';
import RailCharacterCard from './RailCharacterCard';
import ScrollArrows from '../ui/ScrollArrows';

export default function CharacterRail({ tag }) {
  const scrollerRef = useRef(null);
  const characters = tag.characters;

  return (
    <section id={`rail-${tag.key}`} className="character-rail scroll-mt-24">
      <div className="flex items-center justify-between gap-3 mb-3 px-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h2 className="t-h2">{tag.label}</h2>
          <span className="t-small shrink-0" style={{ color: 'var(--fg-3)' }}>{characters.length}개</span>
          <span className="t-small" style={{ color: 'var(--fg-3)' }}>장르 내 대화 수순</span>
          {tag.match?.length > 0 && !tag.hideMatch && (
            <div className="flex flex-wrap items-center gap-x-1.5 t-small" style={{ color: 'var(--fg-3)' }}>
              {tag.match.slice(0, 3).map((m) => (
                <span key={m}>#{m}</span>
              ))}
            </div>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <ScrollArrows targetRef={scrollerRef} placement="inline" />
        </div>
      </div>

      <div ref={scrollerRef} className="eb-scroll-x character-rail-track">
        {characters.map((character, i) => (
          <RailCharacterCard key={character.id || i} rank={i + 1} character={character} />
        ))}
      </div>
    </section>
  );
}
