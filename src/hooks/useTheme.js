import { useEffect, useState } from 'react';
import { updateSettings } from '../store/trackerStore.js';

const QUERY = '(prefers-color-scheme: dark)';

function systemPrefersDark() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(QUERY).matches;
}

export function applyTheme(theme) {
  if (typeof document === 'undefined') return;
  const dark = theme === 'dark' || (theme === 'system' && systemPrefersDark());
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
}

export function useTheme(theme) {
  const [resolved, setResolved] = useState(() =>
    theme === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : theme
  );

  useEffect(() => {
    applyTheme(theme);
    setResolved(theme === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : theme);

    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) return undefined;

    const media = window.matchMedia(QUERY);
    const onChange = () => {
      applyTheme('system');
      setResolved(media.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = (next) => {
    updateSettings({ theme: next });
    applyTheme(next);
  };

  return { theme, resolvedTheme: resolved, setTheme };
}