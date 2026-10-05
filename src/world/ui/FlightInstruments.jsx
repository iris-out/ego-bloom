import HudCompass from './HudCompass.jsx';
import { tapeMarks } from './hudInstruments.js';

function Tape({ label, unit, value, step, side }) {
  const valid = Number.isFinite(value);
  return <div className={`wui-flight-tape wui-flight-tape-${side}`}>
    <span className="wui-tape-unit">{unit}</span>
    <svg viewBox="0 0 90 200" aria-hidden="true">
      {tapeMarks(value, step).map(mark => <g key={mark.value} transform={`translate(0, ${100 + mark.offset / step * 34})`}>
        <line x1={side === 'left' ? 70 : 7} x2={side === 'left' ? 83 : 20} />
        <text x={side === 'left' ? 61 : 29} y="4" textAnchor={side === 'left' ? 'end' : 'start'}>{mark.value}</text>
      </g>)}
    </svg>
    <div className="wui-readout" role="meter" aria-label={label} aria-valuemin={0}
      aria-valuemax={Math.max(side === 'left' ? 1600 : 1000, value || 0)} aria-valuenow={valid ? Math.round(value) : undefined}
      aria-valuetext={valid ? `${Math.round(value)} ${unit}` : '확인 중'}>
      <b>{valid ? Math.round(value) : '-'}</b><span className="wui-sr">{label} {unit}</span>
    </div>
  </div>;
}

export default function FlightInstruments({ status }) {
  return <section className="wui-hud-centre wui-flight-panel" aria-label="비행 계기">
    <Tape label="속도" unit="km/h" value={status.speed} step={50} side="left" />
    <Tape label="고도" unit="ALT m" value={status.altitude} step={50} side="right" />
    <HudCompass heading={status.heading} />
    {Number.isFinite(status.pitch) && Number.isFinite(status.roll) && <svg className="wui-flight-attitude" viewBox="0 0 200 160"
      role="img" aria-label={`기수 ${status.pitch}도, 기울기 ${status.roll}도`}>
      <g transform={`rotate(${status.roll}, 100, 80)`}>
        {[-20, -10, 0, 10, 20].map(offset => {
          const pitch = Math.round(status.pitch / 10) * 10 + offset;
          if (Math.abs(pitch) > 90) return null;
          const y = 80 + (status.pitch - pitch) * 3;
          return <g key={pitch} transform={`translate(0, ${y})`} data-below={pitch < 0}>
            <path d="M35 3 V0 H77 M123 0 H165 V3" />
            <text x="24" y="4" textAnchor="end">{pitch}</text>
            <text x="176" y="4">{pitch}</text>
          </g>;
        })}
      </g>
    </svg>}
    {Number.isFinite(status.fuel) && <div className="wui-flight-fuel">
      <span>FUEL % {status.overdrive ? (status.boost ? 'OVERDRIVE' : 'OD READY') : status.boost ? 'BOOST' : ''}</span>
      <b>{Math.round(status.fuel * 100)}</b>
    </div>}
  </section>;
}
