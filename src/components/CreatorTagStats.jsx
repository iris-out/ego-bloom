import { useMemo, useState } from 'react';
import { creatorTagStats } from '../utils/creatorGoals';
import { formatNumber } from '../utils/tierCalculator';

export default function CreatorTagStats({ characters, tagScores }) {
  const { tags, unused } = useMemo(() => creatorTagStats(characters, tagScores), [characters, tagScores]);
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="creator-showcase-panel mb-4" aria-labelledby="creator-tag-stats">
      <div className="creator-panel-heading"><h2 id="creator-tag-stats">태그별 대화량</h2><span>공개 작품 기준</span></div>
      {tags.length ? (
        <table className="w-full text-left t-small">
          <thead><tr className="text-fg-2"><th scope="col">태그</th><th scope="col" className="text-right">작품 수</th><th scope="col" className="text-right">대화량</th></tr></thead>
          <tbody>
            {(expanded ? tags : tags.slice(0, 6)).map(({ tag, plots, interactions }) => (
              <tr key={tag} className="border-t border-line">
                <th scope="row" className="py-2 break-all">#{tag}</th>
                <td className="text-right whitespace-nowrap">{plots.toLocaleString('ko-KR')}개</td>
                <td className="text-right whitespace-nowrap" title={interactions.toLocaleString('ko-KR')}>{formatNumber(interactions)}회</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="t-small text-fg-2">공개 작품에 집계할 태그가 없어요.</p>}
      {tags.length > 0 && <p className="t-small text-fg-2 mt-2">여러 태그가 붙은 작품은 각 태그에 한 번씩 포함해요.</p>}
      {tags.length > 6 && <button type="button" className="eb-chip mt-2" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? '접기' : `태그 ${tags.length}개 모두 보기`}</button>}
      {unused.length > 0 && (
        <div className="mt-4">
          <h3 className="t-small">아직 쓰지 않은 인기 태그</h3>
          <ul className="flex flex-wrap gap-2 mt-2">{unused.map(tag => <li className="eb-chip" key={tag}>#{tag}</li>)}</ul>
        </div>
      )}
    </section>
  );
}
