const SEEN_KEY = 'eb-intro-seen';

/**
 * 프로필 주소 입력(@handle, UUID, 제타 URL)에 맞는 상위 100위 행과 순위를 찾는다.
 * @param {Array<{id: string, handle?: string}>|undefined} rankings
 * @param {string|null} input
 * @returns {{ row: object, rank: number } | null}
 */
export function findRankedCreator(rankings, input) {
  if (!Array.isArray(rankings) || !input) return null;
  let key = String(input).trim();
  try {
    const parts = new URL(key).pathname.split('/');
    key = parts.find(part => part.startsWith('@')) ?? parts[parts.indexOf('creators') + 1] ?? key;
    key = decodeURIComponent(key);
  } catch { /* 핸들과 UUID 는 URL 이 아니다. */ }
  const handle = key.replace(/^@/, '').toLowerCase();
  const index = rankings.findIndex(row => row.id === key || row.handle?.toLowerCase() === handle);
  return index < 0 ? null : { row: rankings[index], rank: index + 1 };
}

/** 1~3위는 금은동, 4~10위는 주황 A, 그 아래는 C(decode) 다. */
export function introVariant(rank) {
  if (rank <= 3) return ['gold', 'silver', 'bronze'][rank - 1];
  return rank <= 10 ? 'orange' : 'decode';
}

function readSeen() {
  try { return JSON.parse(sessionStorage.getItem(SEEN_KEY) || '[]'); } catch { return []; }
}

/** 같은 제작자의 입장 모션은 세션에 한 번만 로딩 화면에 띄운다. 리캡에서는 언제든 다시 본다. */
export function introSeen(id) {
  return readSeen().includes(id);
}

export function markIntroSeen(id) {
  try { sessionStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...readSeen(), id])].slice(-100))); } catch { /* 저장소가 막혀 있으면 다음에 다시 본다. */ }
}
