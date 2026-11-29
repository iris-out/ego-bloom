/** L2 RANK STACK: E 자를 1, 2, 3위 막대로 쌓았다. 1위 막대만 앰버다. */
export function LogoMark({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <polygon points="8,8 42,8 37,13 8,13" fill="var(--accent)" />
      <polygon points="8,13 13,13 13,40 8,40" fill="currentColor" />
      <polygon points="13,21.5 34,21.5 29,26.5 13,26.5" fill="currentColor" />
      <polygon points="13,35 26,35 21,40 13,40" fill="currentColor" />
    </svg>
  );
}

export default function Logo({ size = 30, onClick }) {
  return (
    <button type="button" className="bc-logo shrink-0" onClick={onClick} aria-label="EGO-BLOOM 홈">
      <LogoMark size={size} />
      <span className="bc-logo-word" aria-hidden="true">EGO-BLOOM</span>
    </button>
  );
}
