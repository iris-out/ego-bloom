export function tapeMarks(value, step) {
  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0) return [];
  const middle = Math.floor(value / step) * step;
  return Array.from({ length: 7 }, (_, index) => middle + (index - 3) * step)
    .filter(mark => mark >= 0)
    .map(mark => ({ value: mark, offset: value - mark }));
}

export function compassMarks(heading) {
  if (!Number.isFinite(heading)) return [];
  const middle = Math.round(heading / 15) * 15;
  return Array.from({ length: 7 }, (_, index) => middle + (index - 3) * 15)
    .filter(mark => Math.abs(mark - heading) <= 45)
    .map(mark => {
      const degrees = ((mark % 360) + 360) % 360;
      return { offset: mark - heading, label: { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[degrees] || String(degrees) };
    });
}
