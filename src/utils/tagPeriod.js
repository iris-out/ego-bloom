const stamp = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** 태그 점수 추이의 첫 수집과 마지막 수집 시각, 수집 횟수를 문장으로 만든다. 추이가 없으면 null 이다. */
export function tagCollectionPeriod(tagTrend) {
  const times = [...new Set(Object.values(tagTrend || {}).flat().map(point => point?.ts).filter(Boolean))]
    .map(ts => new Date(ts)).filter(date => Number.isFinite(date.getTime())).sort((a, b) => a - b);
  if (times.length < 2) return null;
  const hours = Math.round((times.at(-1) - times[0]) / 3600000);
  return `${stamp.format(times[0])} ~ ${stamp.format(times.at(-1))} KST, ${hours}시간 동안 ${times.length}회 수집`;
}
