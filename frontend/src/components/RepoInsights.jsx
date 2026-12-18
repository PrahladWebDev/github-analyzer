import { useState } from 'react';
import Icon, { SectionTitle } from './Icon';
import RepoCheckup from './RepoCheckup';
import { themeColor, useThemeVersion } from '../theme';

const DAY_MS = 1000 * 60 * 60 * 24;

// Lightweight, client-side heuristics for tagging a repo's "personality" —
// mirrors the spirit of the backend badge engine but scoped to one repo,
// using only fields already present in `topRepos`.
function getRepoTags(repo) {
  const tags = [];
  const daysSinceUpdate = (Date.now() - new Date(repo.updatedAt).getTime()) / DAY_MS;

  if (repo.description && repo.description.trim().length > 40) tags.push('Well documented');
  if (repo.stars >= 100) tags.push('Popular');
  else if (repo.stars >= 20) tags.push('Gaining traction');
  if (daysSinceUpdate <= 30) tags.push('Actively maintained');
  else if (daysSinceUpdate >= 365) tags.push('Stale');
  if (repo.forks > 0 && repo.forks >= repo.stars && repo.stars > 0) tags.push('Fork magnet');

  return tags;
}

function healthTone(score) {
  if (score >= 80) return 'text-accent2 border-accent2/40';
  if (score >= 60) return 'text-info border-info/40';
  if (score >= 40) return 'text-warn border-warn/40';
  return 'text-danger border-danger/40';
}

function HealthBadge({ health }) {
  if (!health) return null;
  return (
    <span
      title={[
        `Popularity ${health.breakdown.popularity}`,
        `Freshness ${health.breakdown.freshness}`,
        `Community ${health.breakdown.community}`,
        `Issue hygiene ${health.breakdown.issueHygiene}`,
        `Documentation ${health.breakdown.documentation}`,
        `Maturity ${health.breakdown.maturity}`,
        `Shipping ${health.breakdown.shipping}`
      ].join(' · ')}
      className={`shrink-0 border rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${healthTone(health.score)}`}
    >
      Health {health.score}
    </span>
  );
}

export default function RepoInsights({ repos, timeline, owner, repoNames = [], languages = [] }) {
  useThemeVersion();
  const [openRepo, setOpenRepo] = useState(null);
  const [picked, setPicked] = useState('');
  const [pickedOpen, setPickedOpen] = useState(null);
  const tokens = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-6', 'chart-7', 'chart-8'];
  const langColor = (lang) => {
    const i = languages.findIndex((l) => l.language === lang);
    return themeColor(tokens[(i < 0 ? 7 : i) % tokens.length]);
  };

  return (
    <div className="card">
      <SectionTitle icon="repo" hint="Health is a 0–100 mix of popularity, freshness, docs, releases and community.">
        Top repositories
      </SectionTitle>

      <div className="grid md:grid-cols-2 gap-3">
        {repos.map((r) => {
          const tags = getRepoTags(r);
          const open = openRepo === r.name;
          return (
            <article key={r.fullName} className={`bg-inset border rounded-2xl p-4 flex flex-col ${open ? 'border-accent md:col-span-2' : 'border-border'}`}>
              <div className="flex justify-between items-start gap-2">
                <a href={r.url} target="_blank" rel="noreferrer" className="font-semibold break-all hover:text-accent transition">
                  {r.name}
                </a>
                <HealthBadge health={r.health} />
              </div>
              {r.description && <p className="text-gray-400 text-sm mt-1 line-clamp-2">{r.description}</p>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mt-3 mb-3">
                {r.language && (
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: langColor(r.language) }} />
                    {r.language}
                  </span>
                )}
                <span className="flex items-center gap-1"><Icon name="star" size={13} /> {r.stars}</span>
                <span className="flex items-center gap-1"><Icon name="fork" size={13} /> {r.forks}</span>
                {r.health && <span className="flex items-center gap-1"><Icon name="users" size={13} /> {r.health.contributors ?? '?'}</span>}
                <span>Updated {new Date(r.updatedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 mt-auto pt-3 border-t border-border">
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <span key={t} className="chip text-[11px]">{t}</span>
                  ))}
                </div>
                <button onClick={() => setOpenRepo(open ? null : r.name)} className="btn-soft text-xs ml-auto" aria-expanded={open}>
                  <Icon name="list" size={14} /> {open ? 'Hide check-up' : 'Check-up'}
                </button>
              </div>
              {open && <RepoCheckup owner={owner} repo={r.name} onClose={() => setOpenRepo(null)} />}
            </article>
          );
        })}
      </div>
      {repos.length === 0 && <p className="text-gray-500 text-sm">No public repositories found.</p>}

      {repoNames.length > 0 && (
        <form
          className="mt-5 pt-4 border-t border-border flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (picked) setPickedOpen(picked);
          }}
        >
          <label htmlFor="repo-pick" className="text-sm text-gray-400">Check any repo:</label>
          <select id="repo-pick" value={picked} onChange={(e) => setPicked(e.target.value)} className="field flex-1 min-w-[12rem]">
            <option value="">Choose a repository…</option>
            {repoNames.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <button type="submit" disabled={!picked} className="btn-primary disabled:opacity-50">Run check-up</button>
        </form>
      )}
      {pickedOpen && <RepoCheckup key={pickedOpen} owner={owner} repo={pickedOpen} onClose={() => setPickedOpen(null)} />}

      {timeline?.firstRepo && (
        <p className="text-gray-500 text-xs mt-4">
          First repo:{' '}
          <a href={timeline.firstRepo.url} target="_blank" rel="noreferrer" className="text-accent">
            {timeline.firstRepo.name}
          </a>{' '}
          ({new Date(timeline.firstRepo.createdAt).toLocaleDateString()})
        </p>
      )}
    </div>
  );
}
