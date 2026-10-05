import { useEffect, useRef } from 'react';
import { Bomb, Crosshair, Eye, Navigation, Repeat, RotateCcw, Rocket } from 'lucide-react';
import { PLANE_META, VEHICLE_META } from '../identity.js';
import { hasOverdrive } from '../flightPhysics.js';
import { useRideStatus } from '../rideStatusStore.js';
import { hudPresentation } from './hudPresentation.js';
import { normalizeHudPreferences } from './hudPreferences.js';
import BoostStages from './BoostStages.jsx';
import Headlights from './Headlights.jsx';
import LockBox from './LockBox.jsx';
import CarGauges from './CarGauges.jsx';
import KillFeed from './KillFeed.jsx';
import SupplyNotice from './SupplyNotice.jsx';
import BoostOverlay from './BoostOverlay.jsx';
import Reticle from './Reticle.jsx';
import WalkHud from './WalkHud.jsx';
import FlightInstruments from './FlightInstruments.jsx';
import HudCompass from './HudCompass.jsx';
import './hybrid-hud.css';

function ThrottleLever({ value, onChange }) {
  const input = useRef(null);
  const dragging = useRef(false);
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  // 물리 보고 사이에도 드래그한 손잡이는 포인터를 따라가야 한다.
  useEffect(() => {
    if (input.current && !dragging.current) input.current.value = String(percent);
  }, [percent]);
  const key = (event) => {
    const step = event.shiftKey ? 25 : 5;
    const delta = Number(['ArrowUp', 'ArrowRight', 'PageUp'].includes(event.key)) - Number(['ArrowDown', 'ArrowLeft', 'PageDown'].includes(event.key));
    const next = delta ? Math.max(0, Math.min(100, Number(event.currentTarget.value) + delta * step))
      : event.key === 'Home' ? 100 : event.key === 'End' ? 0 : null;
    if (next === null) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.value = String(next);
    onChange?.(next);
  };
  return <label className="wui-throttle">
    <span>THR <b>{percent}<small>%</small></b></span>
    <input ref={input} type="range" min="0" max="100" defaultValue={percent}
      aria-label="비행기 스로틀, 올리기 + 또는 위 방향키, 내리기 - 또는 아래 방향키"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
      onChange={event => onChange?.(Number(event.target.value))} onKeyDown={key}
      onPointerDown={() => { dragging.current = true; }} onPointerUp={() => { dragging.current = false; }}
      onPointerCancel={() => { dragging.current = false; }} onBlur={() => { dragging.current = false; }} />
    <span className="wui-throttle-keys" aria-hidden="true">+ / -</span>
  </label>;
}

function HullBar({ value, civilian }) {
  const percent = Math.max(0, Math.min(100, Math.round(value * 100)));
  const level = percent <= 25 ? 'critical' : percent <= 50 ? 'warn' : 'ok';
  return <div className="wui-hull" data-level={level}
    role="meter" aria-label="차체 내구도" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
    <span className="wui-hull-label">{civilian ? '충돌 내구도' : 'HULL'}</span>
    <span className="wui-hull-value"><b>{percent}</b><small>%</small></span>
    <span className="wui-hull-track"><i style={{ width: `${percent}%` }} /></span>
  </div>;
}

/** 누르는 동안 참인 버튼이다. 키보드가 없는 기기에서 유일한 발사 수단이다. */
function HoldButton({ icon, name, hotkey, ammo, onHold, disabled }) {
  const hold = (active) => () => onHold?.(active);
  return <button type="button" className="wui-arm" disabled={disabled}
    aria-label={`${name}${hotkey ? `, 단축키 ${hotkey}` : ''}${Number.isFinite(ammo) ? `, 잔탄 ${ammo}` : ''}`}
    onPointerDown={hold(true)} onPointerUp={hold(false)} onPointerLeave={hold(false)}
    onPointerCancel={hold(false)} onBlur={hold(false)} onContextMenu={(event) => event.preventDefault()}
    onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) onHold?.(true); } }}
    onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); onHold?.(false); } }}>
    {icon}<span>{name}</span>{Number.isFinite(ammo) && <b>{ammo}</b>}{hotkey && <kbd>{hotkey}</kbd>}
  </button>;
}

function rideLabel(kind, rideKey) {
  if (kind === 'walk') return '도보';
  const meta = kind === 'flight' ? PLANE_META[rideKey] : VEHICLE_META[rideKey];
  return meta?.ko || rideKey;
}

export default function RideHud({
  kind, rideKey, pilotName, view, onView, onThrottle, onBrake,
  onFire, onAim, onReset, onExit, onMenu, onAutopilot, autopilot, onWeapon, onReload, minimap, canSwap, onSwap, peers, help,
  hudScale = 1, highContrast = false, reducedMotion = false,
}) {
  // RideHud 는 DOM 이라 탈것 상태 전체를 구독해도 R3F 트리에는 영향이 없다.
  // throttle 도 별도 state 가 아니라 status.throttle 에서 뽑는다.
  const status = useRideStatus();
  const throttle = Math.round((status.throttle || 0) * 100);
  const presentation = hudPresentation(kind, rideKey, view, status);
  const { walking: fps, showCarGauges: dials, combatCar: combat, showCannon: armed,
    showBombs: bombing, showRange } = presentation;
  // 부스트 단계가 있는 기종만 Shift 와 Q 안내를 단다. 차량과 도보는 kind 에서 걸린다.
  const staged = kind === 'flight' && hasOverdrive(rideKey);
  // 조준선은 aria-hidden 이므로 사거리는 계기 줄에도 넣어 스크린 리더가 읽게 한다.
  const range = showRange ? Math.round(status.range) : null;
  const preferences = normalizeHudPreferences({ hudScale, highContrast, reducedMotion });

  const unavailable = status.phase === 'crashed' || status.phase === 'sinking';

  return <div className="wui-hybrid" data-kind={kind} data-view={view} data-layout={presentation.layout}
    data-hud-contrast={preferences.highContrast ? 'high' : 'normal'}
    data-hud-motion={preferences.reducedMotion ? 'reduce' : 'normal'}
    style={{ '--wui-hud-scale': preferences.hudScale }}>
    <div className="wui-hud-top">
      <div className="wui-hud-identity">
        {Number.isFinite(peers) && <span className="wui-hud-peers" aria-label={`같은 도시에 ${peers}명`}>접속 {peers}</span>}
      </div>
      <span className="wui-tabs-spacer" />
      <div className="wui-hud-actions">
      {canSwap && <button type="button" className="wui-tab" aria-label="기종 바꾸기" onClick={onSwap}>
        <Repeat size={14} aria-hidden="true" />기종 바꾸기
      </button>}
      {kind === 'flight' && <button type="button" className="wui-tab" aria-pressed={!!autopilot}
        aria-label={`자동 비행 ${autopilot ? '끄기' : '켜기'}, 단축키 P`}
        onClick={() => onAutopilot?.(!autopilot)}><Navigation size={14} aria-hidden="true" />자동 비행<kbd>P</kbd></button>}
      {kind !== 'walk' && <button type="button" className="wui-tab" aria-pressed={view === 'first'}
        aria-label={`${view === 'first' ? '3인칭' : '1인칭'} 시점, 단축키 C`}
        onClick={() => onView?.(view === 'first' ? 'third' : 'first')}>
        <Eye size={14} aria-hidden="true" />{view === 'first' ? '3인칭' : '1인칭'}<kbd>C</kbd>
      </button>}
      {/* 도보는 R 이 재장전이라 복귀 단축키를 알리지 않는다. 버튼은 그대로 둔다. */}
      <button type="button" className="wui-tab" aria-label="출발 지점으로 돌아가기" onClick={onReset}>
        <RotateCcw size={14} aria-hidden="true" />{!fps && <kbd>R</kbd>}
      </button>
      {/* 도움말은 이 줄 안에 둔다. 화면 구석에 띄우면 계기나 스로틀 레버와 겹친다. */}
      {help}
      <button type="button" className="wui-tab wui-hud-menu" onClick={onMenu || onExit}>{onMenu ? '메뉴' : '종료'}<kbd>ESC</kbd></button>
      </div>
    </div>

    <Reticle kind={kind} rideKey={rideKey} status={status} />
    {/* 미사일을 든 기종만 포착 네모를 띄운다. 자리와 진행도는 lockStore 가 들고 있다. */}
    <LockBox active={kind === 'flight' && rideKey === 'fighter'} />

    {/* 전투 차량이 AI 차량을 부수면 도보와 같은 자리에 같은 줄이 뜬다. */}
    {!fps && <KillFeed kills={status.kills || 0} weapon={rideLabel(kind, rideKey)} label={status.killLabel}
      verb={kind === 'flight' ? '격추' : '파괴'} />}
    {presentation.combatFlight && <SupplyNotice status={status} />}
    <BoostOverlay active={!!status.boost} overdrive={!!status.overdrive} mach={Number(status.mach) || 0} />

    {fps && <WalkHud status={status} onFire={onFire} onAim={onAim} onWeapon={onWeapon} onReload={onReload} />}

    {!fps && <section className="wui-vehicle-status" aria-label="탑승 상태">
      <div className="wui-status-identity"><span className="wui-hud-ride" aria-label={`탑승 중 ${rideLabel(kind, rideKey)}`}>{rideLabel(kind, rideKey)}</span>
        {pilotName && <span className="wui-hud-pilot">{pilotName}</span>}</div>
      <div className="wui-status-readings">
        {combat && <div className="wui-combat-speed" role="meter" aria-label="속도" aria-valuemin={0}
          aria-valuemax={Math.max(200, status.speed || 0)} aria-valuenow={status.speed || 0}>
          <b>{Math.round(status.speed || 0)}</b><small>km/h</small>
        </div>}
        {presentation.showHull && <div className="wui-hud-hull"><HullBar value={status.hull} civilian={presentation.layout === 'drive'} /></div>}
      </div>
    </section>}
    {range !== null && <span className="wui-sr">{`탄착 거리 ${range}미터`}</span>}
    {presentation.showFlightReadouts && <FlightInstruments status={status} />}
    {combat && <HudCompass heading={status.heading} />}
    {dials && <CarGauges status={status} />}
    {minimap && (fps ? <details className="wui-hud-map wui-hud-map-walk"><summary>지도</summary>{minimap}</details>
      : <div className="wui-hud-map">{minimap}</div>)}

    {!fps && <div className="wui-hud-arms">
      {kind === 'flight' && <ThrottleLever value={throttle} onChange={onThrottle} />}
      {kind === 'car' && <Headlights beam={status.beam} />}
      {staged && <BoostStages plane={rideKey} boost={!!status.boost} overdrive={!!status.overdrive} />}
      {armed && <>
        <HoldButton icon={<Crosshair size={14} />} name="기관총" hotkey="SPACE"
          ammo={status.cannonAmmo ?? 0} disabled={!status.cannonAmmo}
          onHold={(active) => onFire?.('cannon', active)} />
        {presentation.showMissiles && <HoldButton icon={<Rocket size={14} />} name="미사일" hotkey="V"
          ammo={status.missileAmmo ?? 0} disabled={!status.missileAmmo}
          onHold={(active) => onFire?.('missile', active)} />}
      </>}
      {bombing && <HoldButton icon={<Bomb size={14} />} name={status.bayOpen ? '투하 중' : '폭탄'} hotkey="SPACE"
        ammo={status.bombAmmo ?? 0} disabled={!status.bombAmmo}
        onHold={(active) => onFire?.('bomb', active)} />}
      {combat && <>
        <div className="wui-combat-readout" data-loading={status.reloadRemaining > 0}>
          <span>{range === null ? '거리 확인 중' : `${range} m`}</span>
          <b>{unavailable ? '사용 불가' : !Number.isFinite(status.reloadRemaining) ? '무장 확인 중' : status.reloadRemaining > 0 ? `장전 ${status.reloadRemaining.toFixed(1)} s` : '발사 준비'}</b>
          {Number.isFinite(status.reloadProgress) && <span className="wui-reload-track" role="meter" aria-label="주포 장전"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(status.reloadProgress * 100)}>
            <i style={{ transform: `scaleX(${status.reloadProgress})` }} />
          </span>}
        </div>
        <HoldButton icon={<Crosshair size={14} />} name="발사" hotkey="SPACE" disabled={unavailable}
          onHold={(active) => onFire?.(active)} />
      </>}
      {kind === 'car' && !combat && <HoldButton name={rideKey === 'drift' ? '드리프트' : '브레이크'} hotkey="SPACE"
        onHold={(active) => onBrake?.(active)} />}
    </div>}

    <p className="wui-hud-message" aria-live="polite">{status.message || ''}</p>
  </div>;
}
