import { useEffect, useState } from 'react';

const TOKEN_NAMES = {
  primary: '--color-primary',
  text: '--color-text',
  textMuted: '--color-text-muted',
  border: '--color-border',
  surface: '--color-surface',
  page: '--color-page',
};

export function useThemeVersion() {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      const classChanged = mutations.some((mutation) => mutation.attributeName === 'class');
      if (classChanged) setVersion((current) => current + 1);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return version;
}

export function useChartColors() {
  const version = useThemeVersion();
  const [colors, setColors] = useState({
    primary: 'oklch(0.53 0.16 264)',
    text: 'oklch(0.25 0.014 264)',
    textMuted: 'oklch(0.51 0.015 264)',
    border: 'oklch(0.915 0.006 264)',
    surface: 'oklch(1 0 0)',
    page: 'oklch(0.972 0.004 264)',
  });

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const next = {};
    Object.entries(TOKEN_NAMES).forEach(([key, token]) => {
      const value = styles.getPropertyValue(token).trim();
      if (value) next[key] = value;
    });
    if (Object.keys(next).length > 0) {
      setColors((current) => ({ ...current, ...next }));
    }
  }, [version]);

  return colors;
}