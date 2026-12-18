import { useEffect, useRef, useState } from 'react';
import { THEME_EVENT } from '../theme';
import Icon from './Icon';

// Each theme shows as a swatch: its page colour with its accent dot.
const THEMES = [
  { id: 'cream', label: 'Cream', base: '#F5EFE3', accent: '#4E6E52' },
  { id: 'light', label: 'Light', base: '#FFFFFF', accent: '#0969DA' },
  { id: 'dark', label: 'Dark', base: '#0D1117', accent: '#58A6FF' },
  { id: 'dracula', label: 'Dracula', base: '#282A36', accent: '#BD93F9' },
  { id: 'nord', label: 'Nord', base: '#2E3440', accent: '#88C0D0' },
  { id: 'synthwave', label: 'Synthwave', base: '#241B2F', accent: '#FF7EDB' },
  { id: 'forest', label: 'Forest', base: '#1B2B1F', accent: '#7FBF7F' }
];

function getInitialTheme() {
  try {
    const stored = localStorage.getItem('theme');
    if (stored && THEMES.some((t) => t.id === stored)) return stored;
  } catch {
    /* ignore */
  }
  return 'cream';
}

function Swatch({ theme, size = 22 }) {
  return (
    <span
      className="relative inline-block rounded-full border border-border shrink-0"
      style={{ width: size, height: size, backgroundColor: theme.base }}
      aria-hidden="true"
    >
      <span
        className="absolute rounded-full"
        style={{ width: size * 0.42, height: size * 0.42, right: size * 0.12, bottom: size * 0.12, backgroundColor: theme.accent }}
      />
    </span>
  );
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* ignore */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    const t = THEMES.find((x) => x.id === theme);
    if (meta && t) meta.setAttribute('content', t.base);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, [theme]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const current = THEMES.find((t) => t.id === theme) || THEMES[0];

  return (
    <div className="relative" ref={rootRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="btn-ghost"
        aria-haspopup="true"
        aria-expanded={open}
        title="Change theme"
      >
        <Swatch theme={current} size={18} />
        <span className="hidden sm:inline">{current.label}</span>
        <Icon name="chevronDown" size={14} className="text-gray-500" />
      </button>
      {open && (
        <div className="popover right-0 w-56 p-3" role="dialog" aria-label="Choose a theme">
          <div className="text-xs text-gray-500 mb-2 px-1">Theme</div>
          <div className="grid grid-cols-4 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  setOpen(false);
                }}
                className={`flex flex-col items-center gap-1 rounded-xl p-1.5 text-[11px] transition hover:bg-inset ${
                  t.id === theme ? 'bg-inset text-ink font-semibold' : 'text-gray-400'
                }`}
                aria-pressed={t.id === theme}
              >
                <Swatch theme={t} size={28} />
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
