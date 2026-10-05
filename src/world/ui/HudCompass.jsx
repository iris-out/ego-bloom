import { compassMarks } from './hudInstruments.js';

export default function HudCompass({ heading }) {
  if (!Number.isFinite(heading)) return null;
  const degrees = ((Math.round(heading) % 360) + 360) % 360;
  return <div className="wui-compass" aria-label={`방위 ${degrees}도`}>
    <svg viewBox="0 0 300 44" aria-hidden="true">
      {compassMarks(heading).map(mark => <g key={mark.label} transform={`translate(${150 + mark.offset * 3}, 0)`}>
        <text y="13" textAnchor="middle">{mark.label}</text>
        <line y1="20" y2="27" />
      </g>)}
      <path d="M145 36 L150 30 L155 36" />
    </svg>
    <span className="wui-compass-value">{String(degrees).padStart(3, '0')}<small>HDG</small></span>
  </div>;
}
