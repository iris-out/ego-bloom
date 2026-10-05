import { getCreatorTierMeta, formatTierDivision } from '../../design/tiers';
import './TierMark.css';

const GEMS = {
  bronze: { outline: '38,24 61,29 68,43 61,67 47,82 33,61 32,39', left: '32 39', right: '68 43', topLeft: '38 24', topRight: '61 29', center: '50 42', tip: '47 82' },
  silver: { outline: '38,25 62,25 70,39 63,65 50,82 37,65 30,39', left: '30 39', right: '70 39', topLeft: '38 25', topRight: '62 25', center: '50 42', tip: '50 82' },
  gold: { outline: '34,24 66,24 77,39 68,65 50,84 32,65 23,39', left: '23 39', right: '77 39', topLeft: '34 24', topRight: '66 24', center: '50 42', tip: '50 84' },
  platinum: { outline: '41,17 59,17 73,31 76,56 62,75 50,87 38,75 24,56 27,31', left: '27 31', right: '73 31', topLeft: '41 17', topRight: '59 17', center: '50 43', tip: '50 87' },
  diamond: { outline: '34,23 66,23 81,39 69,61 50,85 31,61 19,39', left: '19 39', right: '81 39', topLeft: '34 23', topRight: '66 23', center: '50 42', tip: '50 85' },
  master: { outline: '35,24 65,24 76,38 68,64 50,84 32,64 24,38', left: '24 38', right: '76 38', topLeft: '35 24', topRight: '65 24', center: '50 42', tip: '50 84' },
  grandmaster: { outline: '35,26 65,26 76,39 68,64 50,84 32,64 24,39', left: '24 39', right: '76 39', topLeft: '35 26', topRight: '65 26', center: '50 46', tip: '50 84' },
  champion: { outline: '35,28 65,28 76,41 68,65 50,83 32,65 24,41', left: '24 41', right: '76 41', topLeft: '35 28', topRight: '65 28', center: '50 46', tip: '50 83' },
};
const CROWNS = {
  master: 'm38 25 12-12 12 12Z',
  grandmaster: 'm31 29-3-13 14 7 8-16 8 16 14-7-3 13Z',
  champion: 'm30 30-6-18 17 10L50 3l9 19 17-10-6 18Z',
};

export default function TierMark({ tier, division, size = 40, showPips = false, className = '', ...rest }) {
  const meta = getCreatorTierMeta(tier);
  const key = meta?.key;
  const gem = GEMS[key];
  const crown = CROWNS[key];
  const filledPips = meta ? Math.max(0, Math.min(4, 5 - (division ?? 4))) : 0;
  const { style, ...attributes } = rest;

  return <div className={`tier-mark ${className}`} role="img" aria-label={meta ? formatTierDivision(meta, division) : '언랭크'}
    style={{ '--gem-ink': meta ? `var(${meta.cssVar})` : 'var(--line)', ...style }} {...attributes}>
    {/* 기존 호출부의 1.2배 너비를 유지하고 정사각 보석을 가운데에 둔다. */}
    <svg width={size * 1.2} height={size} viewBox="0 0 120 100" aria-hidden="true" className="tier-mark-svg">
      <g transform="translate(10 0)" fill="var(--gem-ink)" strokeLinejoin="round">
        {gem ? <>
          {crown && <path d="m18 36-7 22 18 20-7-23 4-11Zm64 0 7 22-18 20 7-23-4-11Z" />}
          {(key === 'grandmaster' || key === 'champion') && <path d="m9 35-5 27 17 17-10-23 6-17Zm82 0 5 27-17 17 10-23-6-17Z" className="tier-gem-shade" />}
          {crown && <path d={crown} className="tier-gem-light" />}
          {key === 'champion' && <path d="m28 82 22 9 22-9-5 9-17 7-17-7Z" />}
          <polygon points={gem.outline} />
          <path d={`M${gem.left} ${gem.topLeft} ${gem.center}Z M${gem.topRight} ${gem.right} ${gem.center}Z`} className="tier-gem-light" />
          <path d={`M${gem.left} ${gem.center} ${gem.tip}Z`} className="tier-gem-shade" />
          {key !== 'bronze' && key !== 'silver' && <path d={`M${gem.center} ${gem.right} ${gem.tip}Z`} opacity=".58" />}
          {key === 'platinum' && <><path d="m41 17 9 26 9-26Z" className="tier-gem-shade" /><path d="m50 43-12 32 12 12Z" className="tier-gem-light" opacity=".5" /></>}
          {(key === 'diamond' || crown) && <><path d={`M${gem.left} ${gem.right}`} className="tier-gem-cut" /><path d="m50 37 8 9-8 13-8-13Z" className="tier-gem-light" /></>}
        </> : <polygon points={GEMS.diamond.outline} className="tier-gem-unranked" />}
      </g>
    </svg>
    {showPips && meta && key !== 'champion' && <div className="tier-mark-pips" aria-hidden="true">
      {[0, 1, 2, 3].map(index => <span key={index} data-filled={index < filledPips} />)}
    </div>}
  </div>;
}
