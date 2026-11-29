export const HUD_REPORT_INTERVAL = 1 / 40;

const immediateFields = [
  'phase', 'weapon', 'mag', 'reserve', 'reloading', 'aiming', 'torch', 'running',
  'cannonAmmo', 'missileAmmo', 'bombAmmo', 'bayOpen', 'kills', 'airHits',
  'gear', 'braking', 'beam', 'boost', 'overdrive', 'autopilot', 'scoped', 'scope', 'message',
];

function sameValue(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => Object.is(a[key], b[key]));
}

// 지도와 네트워크 주기를 유지하면서 HUD의 연속 값과 즉시 반응할 사건을 구분한다.
export function createHudReporter() {
  let lastTime = -Infinity;
  let previous;
  let nextTime = -Infinity;
  return (status, time) => {
    const immediate = !previous || immediateFields.some(key => status[key] !== previous[key])
      || status.hp < previous.hp || status.hull < previous.hull
      || (status.throttle === 0) !== (previous.throttle === 0)
      || (status.throttle === 1) !== (previous.throttle === 1)
      || (status.reloadRemaining > 0) !== (previous.reloadRemaining > 0);
    if (!immediate && time >= lastTime && time + 1e-6 < nextTime) return false;
    if (!immediate && time >= lastTime && Object.keys(status).length === Object.keys(previous).length
      && Object.keys(status).every(key => sameValue(status[key], previous[key]))) return false;
    // 프레임 경계로 늦어진 시간을 누적하지 않아 60Hz 화면에서도 평균 40Hz를 유지한다.
    nextTime = immediate || time < lastTime ? time + HUD_REPORT_INTERVAL
      : nextTime + (Math.floor((time - nextTime + 1e-6) / HUD_REPORT_INTERVAL) + 1) * HUD_REPORT_INTERVAL;
    previous = status;
    lastTime = time;
    return true;
  };
}
