import { Moon, Sun, SunMoon } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

const ORDER = ['system', 'light', 'dark'];
const ICON = { system: SunMoon, light: Sun, dark: Moon };
const LABEL = { system: '자동', light: '라이트', dark: '다크' };

/**
 * 자동(기기 설정) -> 라이트 -> 다크 순으로 순환한다. 아이콘만으로는 자동 모드가 무엇인지
 * 알기 어려워 넓은 화면에서는 지금 모드를 글자로 함께 보여 준다.
 * @param {object} props
 * @param {string} [props.className]
 */
export default function ThemeToggle({ className = '' }) {
  const { pref, setPref } = useTheme();
  const Icon = ICON[pref];
  const next = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length];
  const label = pref === 'system' ? '테마: 자동, 기기 설정을 따름' : `테마: ${LABEL[pref]}`;

  return (
    <button type="button" className={`eb-btn-icon gap-1.5 sm:w-auto sm:px-3 ${className}`} onClick={() => setPref(next)}
      aria-label={`${label}. 누르면 ${LABEL[next]}`} title={`${label}. 누르면 ${LABEL[next]}`}>
      <Icon size={18} strokeWidth={2} aria-hidden="true" />
      <span className="hidden sm:inline t-label" aria-hidden="true">{LABEL[pref]}</span>
    </button>
  );
}
