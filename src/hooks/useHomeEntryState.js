import { useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const entries = new Map();

function homeEntry(key) {
  if (!entries.has(key)) {
    entries.set(key, {});
    if (entries.size > 20) entries.delete(entries.keys().next().value);
  }
  return entries.get(key);
}

export function useHomeEntryState(name, initialValue) {
  const { key } = useLocation();
  const [value, setValue] = useState(() => homeEntry(key)[name] ?? initialValue);
  useLayoutEffect(() => {
    homeEntry(key)[name] = value;
  }, [key, name, value]);
  return [value, setValue];
}

export function useHomeScrollRestoration() {
  const { key } = useLocation();
  useLayoutEffect(() => {
    const entry = homeEntry(key);
    const top = entry.scroll || 0;
    const scroll = () => window.scrollTo({ top, behavior: 'instant' });
    const stop = () => {
      observer.disconnect();
      clearTimeout(timeout);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('keydown', stop);
    };
    const observer = new ResizeObserver(() => {
      if (document.documentElement.scrollHeight - window.innerHeight >= top) {
        scroll();
        stop();
      }
    });
    const timeout = setTimeout(() => { scroll(); stop(); }, 2000);
    window.addEventListener('wheel', stop, { passive: true, once: true });
    window.addEventListener('touchstart', stop, { passive: true, once: true });
    window.addEventListener('keydown', stop, { once: true });
    scroll();
    if (top > window.scrollY) observer.observe(document.body);
    else stop();

    return () => {
      entry.scroll = window.scrollY;
      stop();
    };
  }, [key]);
}
