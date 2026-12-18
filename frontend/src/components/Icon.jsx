// One small set of line icons so every heading and button looks the same.
// 24×24 grid, drawn with the current text colour.
const PATHS = {
  score: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l2.5 2.5" /></>,
  bars: <><path d="M5 19V11" /><path d="M10 19V6" /><path d="M15 19v-5" /><path d="M20 19V9" /></>,
  sparkle: <><path d="M12 4l1.8 4.7L18.5 10.5l-4.7 1.8L12 17l-1.8-4.7L5.5 10.5l4.7-1.8z" /><path d="M19 4v3M17.5 5.5h3" /></>,
  badge: <><circle cx="12" cy="9" r="5" /><path d="M9 13.5 8 20l4-2 4 2-1-6.5" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>,
  pie: <><path d="M12 4a8 8 0 1 0 8 8h-8z" /><path d="M15 3.6A8 8 0 0 1 20.4 9H15z" /></>,
  radar: <><path d="M12 3.5 19.5 8v8L12 20.5 4.5 16V8z" /><path d="M12 8.5 15.5 10.5v3L12 15.5l-3.5-2v-3z" /></>,
  layers: <><path d="M12 4 20 8.5 12 13 4 8.5z" /><path d="m4 12.5 8 4.5 8-4.5" /><path d="m4 16.5 8 4.5 8-4.5" /></>,
  route: <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h6.5a3.5 3.5 0 0 0 0-7h-5a3.5 3.5 0 0 1 0-7H16" /></>,
  repo: <><path d="M6 4.5h11.5V19H6.8A1.8 1.8 0 0 1 5 17.2V5.5a1 1 0 0 1 1-1z" /><path d="M5 16.5a1.8 1.8 0 0 1 1.8-1.8h10.7" /></>,
  star: <path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z" />,
  fork: <><circle cx="7" cy="5.5" r="1.8" /><circle cx="17" cy="5.5" r="1.8" /><circle cx="12" cy="18.5" r="1.8" /><path d="M7 7.3v1.2a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3V7.3M12 11.5v5.2" /></>,
  users: <><circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><path d="M15.5 5.6a3.2 3.2 0 0 1 0 6M17 14a5.5 5.5 0 0 1 3.5 5" /></>,
  user: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 19.5a7 7 0 0 1 14 0" /></>,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
  briefcase: <><rect x="3.5" y="7.5" width="17" height="12" rx="2.5" /><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17" /></>,
  trend: <><path d="m4 16 5-5 3.5 3.5L20 7" /><path d="M15 7h5v5" /></>,
  building: <><rect x="5" y="3.5" width="14" height="17" rx="1.5" /><path d="M9 7.5h1.5M13.5 7.5H15M9 11h1.5M13.5 11H15M9 14.5h1.5M13.5 14.5H15M10.5 20.5V18h3v2.5" /></>,
  list: <><path d="M9 6.5h11M9 12h11M9 17.5h11" /><circle cx="5" cy="6.5" r="1" /><circle cx="5" cy="12" r="1" /><circle cx="5" cy="17.5" r="1" /></>,
  share: <><circle cx="17.5" cy="5.5" r="2.3" /><circle cx="6.5" cy="12" r="2.3" /><circle cx="17.5" cy="18.5" r="2.3" /><path d="m8.5 10.8 7-4M8.5 13.2l7 4" /></>,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.2" /><path d="M15.5 8.5V6.2a1.7 1.7 0 0 0-1.7-1.7H6.2a1.7 1.7 0 0 0-1.7 1.7v7.6a1.7 1.7 0 0 0 1.7 1.7h2.3" /></>,
  image: <><rect x="4" y="5" width="16" height="14" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="m20 16-4.5-4.5L7 19" /></>,
  file: <><path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z" /><path d="M14 3.5V8h4.5M9 13h6M9 16.5h4" /></>,
  markdown: <><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M6.5 15V9l2.5 3 2.5-3v6M15.5 9v6M13.5 13l2 2 2-2" /></>,
  card: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="11" r="2.2" /><path d="M13 10h5M13 13.5h3.5M5.5 16.5h13" /></>,
  play: <><circle cx="12" cy="12" r="8.5" /><path d="M10 8.8v6.4l5.2-3.2z" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  checkCircle: <><circle cx="12" cy="12" r="8.5" /><path d="m8.2 12.3 2.6 2.6 5-5.3" /></>,
  xCircle: <><circle cx="12" cy="12" r="8.5" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  chevronDown: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
  chevronLeft: <path d="m14.5 6-6 6 6 6" />,
  chevronRight: <path d="m9.5 6 6 6-6 6" />,
  external: <><path d="M13.5 4.5h6v6" /><path d="M19.5 4.5 11 13" /><path d="M17.5 14v4a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V8A1.5 1.5 0 0 1 6 6.5h4" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 4.5 4.5" /></>,
  compare: <><path d="M7 4.5v15M17 4.5v15" /><path d="M3.5 8 7 4.5 10.5 8M13.5 16l3.5 3.5 3.5-3.5" /></>,
  login: <><path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14" /><path d="M10 8l4 4-4 4M14 12H4.5" /></>,
  logout: <><path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10" /><path d="m15 8 4 4-4 4M19 12H9.5" /></>,
  palette: <><path d="M12 4a8 8 0 1 0 0 16c1.2 0 1.7-.8 1.7-1.6 0-1.4-1.2-1.6-1.2-2.8 0-1 .8-1.6 1.8-1.6H17a3 3 0 0 0 3-3C20 7.3 16.4 4 12 4z" /><circle cx="8" cy="11" r=".9" /><circle cx="10.5" cy="7.8" r=".9" /><circle cx="14.5" cy="7.8" r=".9" /></>,
  download: <><path d="M12 4.5v10M7.5 10.5 12 15l4.5-4.5" /><path d="M5 19.5h14" /></>,
  ai: <><rect x="5" y="7" width="14" height="11" rx="3" /><path d="M12 4v3M9.5 12h.01M14.5 12h.01M9.5 15h5" /></>,
  flag: <><path d="M5.5 20.5v-16" /><path d="M5.5 5h11l-2 3.5 2 3.5h-11" /></>,
  lightbulb: <><path d="M9 17.5h6M10 20.5h4" /><path d="M12 3.5a6 6 0 0 0-3.5 10.9V15.5h7v-1.1A6 6 0 0 0 12 3.5z" /></>,
  pause: <><path d="M9 6.5v11M15 6.5v11" /></>
};

export default function Icon({ name, size = 18, className = '', strokeWidth = 1.75, title }) {
  const content = PATHS[name];
  if (!content) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      {content}
    </svg>
  );
}

// The app's own mark: three commit nodes joined like a tiny graph.
export function LogoMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" className="shrink-0">
      <rect width="36" height="36" rx="10" fill="rgb(var(--color-accent))" />
      <g stroke="rgb(var(--color-on-accent))" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d="M11 24.5 18 11.5l7 13" />
        <path d="M14.5 18h7" opacity="0.55" />
      </g>
      <g fill="rgb(var(--color-on-accent))">
        <circle cx="11" cy="24.5" r="3.2" />
        <circle cx="18" cy="11.5" r="3.2" />
        <circle cx="25" cy="24.5" r="3.2" />
      </g>
    </svg>
  );
}

export function SectionTitle({ icon, children, hint, right }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div>
        <h3 className="font-semibold flex items-center gap-2">
          {icon && <Icon name={icon} className="text-accent" />}
          {children}
        </h3>
        {hint && <p className="text-gray-500 text-xs mt-1">{hint}</p>}
      </div>
      {right}
    </div>
  );
}
