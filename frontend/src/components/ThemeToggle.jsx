import { useEffect, useState } from 'react';
import { THEME_EVENT } from '../theme';

const THEMES = [
  { id: 'cream', label: '🥛 Cream' },
  { id: 'dark', label: '🌙 Dark' },
  { id: 'light', label: '☀️ Light' },
  { id: 'dracula', label: '🧛 Dracula' },
  { id: 'nord', label: '❄️ Nord' },
  { id: 'synthwave', label: '🌆 Synthwave' },
  { id: 'forest', label: '🌲 Forest' }
];

function getInitialTheme() {
  const stored = localStorage.getItem('theme');
  if (stored && THEMES.some((t) => t.id === stored)) return stored;
  return 'cream';
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, [theme]);

  return (
    <select
      value={theme}
      onChange={(e) => setTheme(e.target.value)}
      title="Choose theme"
      className="text-sm bg-panel border border-border rounded-full px-4 py-2 hover:border-accent transition cursor-pointer"
    >
      {THEMES.map((t) => (
        <option key={t.id} value={t.id}>
          {t.label}
        </option>
      ))}
    </select>
  );
}
