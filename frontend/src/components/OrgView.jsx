import { useEffect, useState } from 'react';
import { analyzeOrg, extractErrorMessage } from '../api';
import ProgressLoader from './ProgressLoader';
import LanguageChart from './LanguageChart';
import TechEvolutionTimeline from './TechEvolutionTimeline';
import Icon, { SectionTitle } from './Icon';

const ORG_STEPS = ['Finding the organisation…', 'Reading its repositories…', 'Counting recent activity…', 'Looking at top contributors…', 'Wrapping things up…'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function People({ title, icon, hint, people, valueKey, unit }) {
  if (!people.length) return null;
  const max = Math.max(...people.map((p) => p[valueKey]), 1);
  return (
    <div className="card h-full">
      <SectionTitle icon={icon} hint={hint}>{title}</SectionTitle>
      <ul className="space-y-2.5">
        {people.map((p) => (
          <li key={p.login} className="grid grid-cols-[1.75rem_minmax(0,8rem)_1fr_auto] items-center gap-3 text-sm">
            <img src={p.avatarUrl} alt="" className="w-7 h-7 rounded-full" loading="lazy" />
            <a href={`/profile/${p.login}`} className="truncate hover:text-accent transition">{p.login}</a>
            <div className="h-1.5 rounded-full bg-inset overflow-hidden">
              <div className="h-full bg-accent rounded-full" style={{ width: `${(p[valueKey] / max) * 100}%` }} />
            </div>
            <span className="text-xs text-gray-500 tabular-nums">{p[valueKey]} {unit}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function OrgView({ initialOrg = '', onOrgChange }) {
  const [org, setOrg] = useState(initialOrg);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function run(name) {
    const clean = name.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').replace(/\/.*$/, '');
    if (!clean) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const result = await analyzeOrg(clean);
      setData(result);
      onOrgChange?.(result.profile.login);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialOrg) run(initialOrg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrg]);

  const maxDay = data ? Math.max(...data.weekdayCounts, 1) : 1;

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(org);
        }}
        className="search-bar"
      >
        <Icon name="building" className="text-gray-500 ml-4" />
        <input value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Organisation name, e.g. vercel" aria-label="GitHub organisation" autoComplete="off" className="search-input" />
        <button type="submit" disabled={loading} className="btn-primary rounded-full px-6 disabled:opacity-50">
          {loading ? 'Reading…' : 'Team report'}
        </button>
      </form>

      <ProgressLoader active={loading} steps={ORG_STEPS} label="Building team report" />
      {error && <div className="card border-danger/30 bg-danger/10 text-danger text-sm">{error}</div>}

      {!data && !loading && !error && (
        <div className="card text-center py-10">
          <Icon name="building" size={28} className="text-accent mx-auto" />
          <h2 className="font-bold text-lg mt-3">See how a whole team builds</h2>
          <p className="text-gray-400 text-sm mt-1 max-w-md mx-auto">
            Languages, the most active people, top repos and when the team works — for any public GitHub organisation.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-5">
            {['vercel', 'facebook', 'expo', 'supabase'].map((o) => (
              <button key={o} onClick={() => { setOrg(o); run(o); }} className="chip text-sm px-3 py-1.5 hover:border-accent hover:text-accent transition">
                {o}
              </button>
            ))}
          </div>
        </div>
      )}

      {data && (
        <div className="space-y-5 report-in">
          <section className="card">
            <div className="flex flex-col sm:flex-row gap-5 sm:items-center">
              <img src={data.profile.avatarUrl} alt="" className="w-20 h-20 rounded-[22px] border-4 border-inset" />
              <div className="flex-1 min-w-0">
                <h2 className="text-2xl font-extrabold tracking-tight">{data.profile.name || data.profile.login}</h2>
                <a href={`https://github.com/${data.profile.login}`} target="_blank" rel="noreferrer" className="text-accent font-semibold text-sm hover:underline">
                  github.com/{data.profile.login}
                </a>
                {data.profile.description && <p className="text-gray-400 text-sm mt-1">{data.profile.description}</p>}
              </div>
              <div className="sm:text-right sm:max-w-[16rem]">
                <div className="text-xs text-gray-500">Team archetype</div>
                <div className="text-lg font-bold">{data.archetype.name}</div>
                <div className="text-xs text-gray-400">{data.archetype.description}</div>
              </div>
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-4 mt-5 rounded-2xl bg-inset text-center sm:divide-x divide-border">
              {[
                ['Public repos', data.stats.repos],
                ['Stars', data.stats.totalStars],
                ['Repos pushed this month', data.stats.activeRepos],
                ['Public members', data.stats.publicMembers]
              ].map(([label, v]) => (
                <div key={label} className="px-3 py-3">
                  <dd className="text-xl font-extrabold tabular-nums">{Number(v).toLocaleString()}</dd>
                  <dt className="text-xs text-gray-500">{label}</dt>
                </div>
              ))}
            </dl>
          </section>

          <div className="grid md:grid-cols-2 gap-5">
            <People title="Most active lately" icon="trend" hint="Pushes, PRs and issues in recent public events." people={data.mostActive} valueKey="events" unit="events" />
            <People title="Top contributors" icon="users" hint="Commits on the five most-starred repos." people={data.topContributors} valueKey="contributions" unit="commits" />
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <LanguageChart languages={data.languages} />
            <div className="card h-full">
              <SectionTitle icon="calendar" hint={data.busiestWeekday ? `Busiest day: ${data.busiestWeekday}` : 'Not enough recent activity.'}>
                When the team works
              </SectionTitle>
              <div className="flex items-end gap-2 h-40">
                {data.weekdayCounts.map((c, i) => (
                  <div key={DAYS[i]} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="w-full rounded-t-lg bg-accent/80" style={{ height: `${Math.max(3, (c / maxDay) * 100)}%` }} title={`${DAYS[i]}: ${c}`} />
                    <span className="text-[11px] text-gray-500">{DAYS[i]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <SectionTitle icon="repo">Top repositories</SectionTitle>
            <div className="grid md:grid-cols-2 gap-3">
              {data.topRepos.map((r) => (
                <a key={r.fullName} href={r.url} target="_blank" rel="noreferrer" className="bg-inset border border-border rounded-2xl p-4 hover:border-accent transition">
                  <div className="font-semibold break-all">{r.name}</div>
                  {r.description && <p className="text-gray-400 text-sm mt-1 line-clamp-2">{r.description}</p>}
                  <div className="flex gap-4 text-xs text-gray-500 mt-2">
                    {r.language && <span>{r.language}</span>}
                    <span className="flex items-center gap-1"><Icon name="star" size={13} /> {r.stars.toLocaleString()}</span>
                    <span className="flex items-center gap-1"><Icon name="fork" size={13} /> {r.forks.toLocaleString()}</span>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <TechEvolutionTimeline techEvolution={data.techEvolution} />
        </div>
      )}
    </div>
  );
}
