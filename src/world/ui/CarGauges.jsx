import { memo } from 'react';
import { MAX_RPM, REDLINE_RPM, gaugeTicks, needleAngle, tachometer } from '../carGauges.js';

const point = (angle, radius) => {
  const radians = angle * Math.PI / 180;
  return { x: 120 + Math.cos(radians) * radius, y: 118 + Math.sin(radians) * radius };
};

function arc(from, to, radius = 101) {
  const start = point(from, radius), end = point(to, radius);
  return `M${start.x},${start.y} A${radius},${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${end.x},${end.y}`;
}

const GaugeFace = memo(function GaugeFace({ electric, dialMaxRpm, redlineRpm }) {
  const ticks = gaugeTicks(electric ? 100 : dialMaxRpm, electric ? 5 : Math.round(dialMaxRpm / 1000) + 1);
  return <>
      <path className="wui-dial-track" d={arc(-215, 35)} />
      {!electric && <path className="wui-dial-redline" d={arc(needleAngle(redlineRpm, dialMaxRpm), 35)} />}
      {ticks.map((tick, index) => {
        const start = point(tick.angle, 90), end = point(tick.angle, 99), label = point(tick.angle, 73);
        return <g key={index} data-redline={!electric && tick.value >= redlineRpm}>
          <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
          <text x={label.x} y={label.y + 4} textAnchor="middle">{electric ? ['-100', '-50', '0', '50', '100'][index] : Math.round(tick.value / 1000)}</text>
        </g>;
      })}
  </>;
});

/** Third-person drive readout. RPM and gear come from physics when available. */
export default function CarGauges({ status = {} }) {
  const speed = Math.max(0, Math.round(Number(status.speed) || 0));
  const top = Math.max(40, Math.round((Number(status.top) || 62) * 3.6));
  const fallback = tachometer(speed, top);
  const maxRpm = Number.isFinite(status.maxRpm) && status.maxRpm > 0 ? status.maxRpm : MAX_RPM;
  const dialMaxRpm = Number.isFinite(status.dialMaxRpm) && status.dialMaxRpm >= maxRpm ? status.dialMaxRpm : maxRpm;
  const redlineRpm = Math.min(dialMaxRpm, Number.isFinite(status.redlineRpm) && status.redlineRpm > 0 ? status.redlineRpm : REDLINE_RPM);
  const rpm = Number.isFinite(status.rpm) ? Math.max(0, Math.min(maxRpm, status.rpm)) : fallback.rpm;
  const gear = status.gear === 'R' ? 'R' : (Number.isInteger(status.gear) ? status.gear : fallback.gear);
  const electric = status.powertrain === 'electric';
  const power = Math.max(-1, Math.min(1, Number(status.power) || 0));
  const needle = needleAngle(electric ? (power + 1) / 2 : rpm, electric ? 1 : dialMaxRpm);

  return <section className="wui-gauges" aria-label="주행 계기" data-electric={electric} data-braking={!!status.braking}>
    <svg className="wui-drive-dial" viewBox="0 0 240 230" aria-hidden="true">
      <GaugeFace electric={electric} dialMaxRpm={dialMaxRpm} redlineRpm={redlineRpm} />
      <line className="wui-dial-needle" x1="197" y1="118" x2="216" y2="118" style={{ transform: `rotate(${needle}deg)`, transformOrigin: '120px 118px' }} />
    </svg>
    <span className="wui-drive-state">{status.braking ? 'BRAKE' : status.drift ? 'DRIFT' : electric ? 'ELECTRIC' : 'RPM ×1000'}</span>
      <div className="wui-drive-speed" role="meter" aria-label="속도" aria-valuemin={0}
        aria-valuemax={Math.max(top, speed)} aria-valuenow={speed}>
        <b>{speed}</b><span>km/h</span>
      </div>
      <div className="wui-drive-gear" aria-label={`기어 ${electric ? (gear === 'R' ? 'R' : 'D') : gear}`}><b>{electric ? (gear === 'R' ? 'R' : 'D') : gear}</b><span>{electric ? 'DRIVE' : 'GEAR'}</span></div>
    {electric ? <div className="wui-drive-rpm" role="meter" aria-label="구동 및 회생 제동" aria-valuemin={-100}
      aria-valuemax={100} aria-valuenow={Math.round(power * 100)}>
      <span>{power < 0 ? 'REGEN' : 'POWER'}</span><b>{Math.round(Math.abs(power) * 100)}<small>%</small></b>
    </div> : <div className="wui-drive-rpm" role="meter" aria-label="회전수" aria-valuemin={0}
      aria-valuemax={dialMaxRpm} aria-valuenow={rpm}>
      <b>{Math.round(rpm).toLocaleString('en-US')}<small>RPM</small></b>
    </div>}
  </section>;
}
