import { useCountUp, useMounted } from '../motion';
import { themeColor, useThemeVersion } from '../theme';
import Icon from './Icon';

const PALETTE_TOKENS = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'];

// Strips the emoji the backend puts on archetype names; the card uses line icons instead.
function plain(s) {
  return String(s || '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim();
}

function ScoreRing({ score }) {
  const shown = useCountUp(score);
  const mounted = useMounted();
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - ((mounted ? score : 0) / 100) * c;
  return (
    <div className="relative w-[150px] h-[150px] shrink-0 self-center md:self-auto" role="img" aria-label={`Profile score ${score} out of 100`}>
      <svg width="150" height="150" viewBox="0 0 120 120" className="-rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(var(--color-inset))" strokeWidth="11" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="rgb(var(--color-accent))"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="ring-progress"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[2.6rem] leading-none font-extrabold tracking-tight tabular-nums">{shown}</span>
        <span className="text-[11px] text-gray-500 mt-1">profile score</span>
      </div>
    </div>
  );
}

export default function HeroCard({ data, viewer, onOpenTeam }) {
  useThemeVersion();
  const { profile, stats, scorecard, languages, calendar } = data;
  const archetype = scorecard?.archetype;
  const topLangs = languages.slice(0, 5);
  const isSelf = viewer && viewer.login.toLowerCase() === profile.login.toLowerCase();

  const facts = [
    { label: 'Followers', value: profile.followers },
    { label: 'Repos', value: stats.totalRepos },
    { label: 'Stars', value: stats.totalStars },
    calendar ? { label: 'Contributions this year', value: calendar.total } : { label: 'Following', value: profile.following }
  ];

  return (
    <section className="card hero-card relative overflow-hidden" aria-label="Developer card">
      {profile.type === 'Organization' && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-inset border border-border px-4 py-3 text-sm">
          <span className="flex items-center gap-2 text-gray-300">
            <Icon name="building" className="text-accent" /> This is an organisation, not a person.
          </span>
          <button onClick={() => onOpenTeam?.(profile.login)} className="btn-soft">
            Open the team report <Icon name="chevronRight" size={16} />
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-6 md:items-center">
        <img
          src={profile.avatarUrl}
          alt=""
          width="112"
          height="112"
          className="w-24 h-24 md:w-28 md:h-28 rounded-[28px] border-4 border-inset shrink-0 object-cover"
        />

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="text-3xl md:text-[2.15rem] font-extrabold tracking-tight leading-tight break-words">
              {profile.name || profile.login}
            </h2>
            <a
              href={`https://github.com/${profile.login}`}
              target="_blank"
              rel="noreferrer"
              className="text-accent font-semibold hover:underline underline-offset-4"
            >
              @{profile.login}
            </a>
          </div>
          {profile.bio && <p className="text-gray-400 mt-1.5 text-sm leading-relaxed max-w-prose">{profile.bio}</p>}

          {archetype && (
            <div className="mt-4">
              <div className="text-xs text-gray-500">Developer archetype</div>
              <div className="text-xl font-bold text-ink mt-0.5">{plain(archetype.name)}</div>
              <p className="text-gray-400 text-sm mt-0.5 max-w-prose">{archetype.description}</p>
            </div>
          )}
        </div>

        {scorecard && <ScoreRing score={scorecard.overall} />}
      </div>

      {topLangs.length > 0 && (
        <div className="mt-6">
          <div className="flex h-2.5 rounded-full overflow-hidden bg-inset" aria-hidden="true">
            {topLangs.map((l, i) => (
              <div
                key={l.language}
                style={{ width: `${l.percentage}%`, backgroundColor: themeColor(PALETTE_TOKENS[i]) }}
                className="h-full border-r-2 border-panel last:border-r-0"
              />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-400">
            {topLangs.map((l, i) => (
              <li key={l.language} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: themeColor(PALETTE_TOKENS[i]) }} />
                {l.language} <span className="text-gray-500">{l.percentage}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="grid grid-cols-2 sm:grid-cols-4 mt-6 rounded-2xl bg-inset text-center divide-border sm:divide-x">
        {facts.map((f) => (
          <div key={f.label} className="px-3 py-3">
            <dd className="text-xl font-extrabold tabular-nums">{Number(f.value || 0).toLocaleString()}</dd>
            <dt className="text-gray-500 text-xs">{f.label}</dt>
          </div>
        ))}
      </dl>

      {(data.history?.length ?? 0) < 2 && profile.type !== 'Organization' && (
        <p className="text-xs text-gray-500 mt-3 flex items-center gap-1.5">
          <Icon name="trend" size={14} className="text-accent" /> Today’s score is saved. Check again in a few days to see what changed.
        </p>
      )}
      {isSelf && calendar?.includesPrivate && (
        <p className="text-xs text-gray-500 mt-3 flex items-center gap-1.5">
          <Icon name="checkCircle" size={14} className="text-accent" /> Signed in as you — the contribution count includes your private work.
        </p>
      )}
    </section>
  );
}
