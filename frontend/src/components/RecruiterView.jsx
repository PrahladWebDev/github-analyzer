import { useMemo, useState } from 'react';
import { analyzeBatch, extractErrorMessage } from '../api';
import ProgressLoader from './ProgressLoader';
import Icon from './Icon';

const STEPS = ['Reading each profile…', 'Scoring repositories…', 'Checking activity…', 'Ranking everyone…'];
const MAX = 10;

const COLUMNS = [
  { key: 'overall', label: 'Score', num: true },
  { key: 'topRole', label: 'Best role' },
  { key: 'codeQuality', label: 'Quality', num: true, cat: true },
  { key: 'consistency', label: 'Consistency', num: true, cat: true },
  { key: 'collaboration', label: 'Collab.', num: true, cat: true },
  { key: 'contributions', label: 'Contrib. (yr)', num: true },
  { key: 'stars', label: 'Stars', num: true },
  { key: 'repos', label: 'Repos', num: true }
];

function valueOf(row, col) {
  if (col.cat) return row.categories?.[col.key] ?? null;
  return row[col.key];
}

function parseNames(text) {
  return [
    ...new Set(
      text
        .split(/[\s,;]+/)
        .map((u) => u.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').replace(/\/.*$/, ''))
        .filter(Boolean)
        .map((u) => u.toLowerCase())
    )
  ];
}

function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function RecruiterView() {
  const [text, setText] = useState('');
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sort, setSort] = useState({ key: 'overall', dir: 'desc' });
  const names = parseNames(text);
  const tooMany = names.length > MAX;

  async function run(e) {
    e.preventDefault();
    if (!names.length || tooMany) return;
    setLoading(true);
    setError(null);
    setRows(null);
    try {
      setRows(await analyzeBatch(names));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const sorted = useMemo(() => {
    if (!rows) return [];
    const ok = rows.filter((r) => !r.error);
    const col = COLUMNS.find((c) => c.key === sort.key) || COLUMNS[0];
    ok.sort((a, b) => {
      const va = valueOf(a, col);
      const vb = valueOf(b, col);
      if (va == null) return 1;
      if (vb == null) return -1;
      const cmp = col.num ? va - vb : String(va).localeCompare(String(vb));
      return sort.dir === 'asc' ? cmp : -cmp;
    });
    return ok;
  }, [rows, sort]);
  const failed = rows ? rows.filter((r) => r.error) : [];

  function toggleSort(key) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }));
  }

  function downloadCsv() {
    const header = ['Rank', 'Username', 'Name', 'Location', 'Score', 'Archetype', 'Best role', 'Role fit %', 'Code quality', 'Consistency', 'Learning', 'Collaboration', 'Activity', 'Complexity', 'Contributions (last year)', 'Followers', 'Stars', 'Repos', 'Top languages', 'Profile'];
    const lines = sorted.map((r, i) => [
      i + 1, r.login, r.name, r.location, r.overall, r.archetype.replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim(), r.topRole, r.topRoleScore,
      r.categories.codeQuality, r.categories.consistency, r.categories.learning, r.categories.collaboration, r.categories.activity, r.categories.complexity,
      r.contributions, r.followers, r.stars, r.repos, r.topLanguages.join(' / '), r.url
    ]);
    const csv = [header, ...lines].map((l) => l.map(csvCell).join(',')).join('\n');
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `developer-shortlist-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <form onSubmit={run} className="card">
        <label htmlFor="recruiter-names" className="font-semibold flex items-center gap-2">
          <Icon name="users" className="text-accent" /> Rank up to {MAX} developers
        </label>
        <p className="text-xs text-gray-500 mt-1">Paste usernames or github.com links — one per line, or separated by commas.</p>
        <textarea
          id="recruiter-names"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder={'torvalds\ngaearon, sindresorhus\nhttps://github.com/yyx990803'}
          className="field w-full mt-3 font-mono text-sm resize-y"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
          <span className={`text-xs ${tooMany ? 'text-danger font-semibold' : 'text-gray-500'}`}>
            {names.length} of {MAX}{tooMany ? ` — remove ${names.length - MAX}` : ''}
          </span>
          <button type="submit" disabled={loading || !names.length || tooMany} className="btn-primary disabled:opacity-50">
            {loading ? 'Ranking…' : `Rank ${names.length || ''} profile${names.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </form>

      <ProgressLoader active={loading} steps={STEPS} label="Ranking profiles" />
      {error && <div className="card border-danger/30 bg-danger/10 text-danger text-sm">{error}</div>}

      {rows && (
        <div className="card report-in">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-semibold flex items-center gap-2"><Icon name="list" className="text-accent" /> Shortlist</h3>
            {sorted.length > 0 && (
              <button onClick={downloadCsv} className="btn-ghost">
                <Icon name="download" size={16} /> Download CSV
              </button>
            )}
          </div>
          <div className="overflow-x-auto -mx-2">
            <table className="w-full text-sm min-w-[760px]">
              <thead>
                <tr className="text-left text-xs text-gray-500 border-b border-border">
                  <th className="py-2 px-2 font-medium">#</th>
                  <th className="py-2 px-2 font-medium">Developer</th>
                  {COLUMNS.map((c) => (
                    <th key={c.key} className={`py-2 px-2 font-medium ${c.num ? 'text-right' : ''}`} aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button onClick={() => toggleSort(c.key)} className={`hover:text-ink ${sort.key === c.key ? 'text-ink font-semibold' : ''}`}>
                        {c.label}{sort.key === c.key ? (sort.dir === 'desc' ? ' ↓' : ' ↑') : ''}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((r, i) => (
                  <tr key={r.login} className="border-b border-border last:border-0 hover:bg-inset/60">
                    <td className="py-2.5 px-2 text-gray-500 tabular-nums">{i + 1}</td>
                    <td className="py-2.5 px-2">
                      <a href={`/profile/${r.login}`} className="flex items-center gap-2.5 group">
                        <img src={r.avatarUrl} alt="" className="w-8 h-8 rounded-full" loading="lazy" />
                        <span className="min-w-0">
                          <span className="block font-semibold group-hover:text-accent transition truncate">{r.name || r.login}</span>
                          <span className="block text-xs text-gray-500 truncate">@{r.login} · {r.topLanguages.join(', ')}</span>
                        </span>
                      </a>
                    </td>
                    {COLUMNS.map((c) => {
                      const v = valueOf(r, c);
                      return (
                        <td key={c.key} className={`py-2.5 px-2 tabular-nums ${c.num ? 'text-right' : ''} ${c.key === 'overall' ? 'font-bold' : ''}`}>
                          {v == null ? <span className="text-gray-600">—</span> : c.key === 'topRole' ? `${v} ${r.topRoleScore}%` : Number.isFinite(v) ? v.toLocaleString() : v}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {failed.length > 0 && (
            <ul className="mt-4 text-xs text-danger space-y-1">
              {failed.map((f) => (
                <li key={f.login}>@{f.login}: {f.error}</li>
              ))}
            </ul>
          )}
          <p className="text-xs text-gray-500 mt-4">Scores come from public GitHub activity only. Use them to start a conversation, not to make a decision.</p>
        </div>
      )}
    </div>
  );
}
