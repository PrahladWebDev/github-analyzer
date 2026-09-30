import { useEffect, useState } from 'react';

// Charts and the WebGL backdrop need concrete colors, so they read the active theme's CSS tokens.
export const THEME_EVENT = 'gh-theme-change';

export function themeRgb(token) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim();
  const parts = raw.split(/\s+/).map(Number);
  return parts.length === 3 && parts.every((n) => !Number.isNaN(n)) ? parts : [128, 128, 128];
}

export function themeColor(token, alpha) {
  const [r, g, b] = themeRgb(token);
  return alpha == null ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Re-renders the caller whenever the user switches theme.
export function useThemeVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(THEME_EVENT, bump);
    return () => window.removeEventListener(THEME_EVENT, bump);
  }, []);
  return version;
}
