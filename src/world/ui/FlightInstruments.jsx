function Readout({ label, unit, value }) {
  const valid = Number.isFinite(value);
  return <div className="wui-readout" role="meter" aria-label={label} aria-valuemin={0}
    aria-valuemax={Math.max(label === '속도' ? 1600 : 1000, value || 0)}
    aria-valuenow={valid ? Math.round(value) : undefined}
    aria-valuetext={valid ? `${Math.round(value)} ${unit}` : '확인 중'}>
    <b>{valid ? Math.round(value) : '-'}</b><span>{unit}</span>
  </div>;
}

export default function FlightInstruments({ status }) {
  const heading = Number.isFinite(status.heading) ? ((Math.round(status.heading) % 360) + 360) % 360 : null;
  return <section className="wui-hud-centre wui-flight-panel" aria-label="비행 계기">
    <Readout label="속도" unit="km/h" value={status.speed} />
    <Readout label="고도" unit="ALT m" value={status.altitude} />
    <div className="wui-flight-heading" aria-label={heading === null ? '방위 확인 중' : `방위 ${heading}도`}>
      <b>{heading === null ? '-' : String(heading).padStart(3, '0')}</b><span>HDG</span>
    </div>
    {Number.isFinite(status.fuel) && <div className="wui-flight-fuel">
      <span>FUEL % {status.overdrive ? (status.boost ? 'OVERDRIVE' : 'OD READY') : status.boost ? 'BOOST' : ''}</span>
      <b>{Math.round(status.fuel * 100)}</b>
    </div>}
  </section>;
}
