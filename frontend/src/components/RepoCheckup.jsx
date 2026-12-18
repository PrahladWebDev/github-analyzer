import { useEffect, useState } from 'react';
import { getRepoCheckup, extractErrorMessage } from '../api';
import Icon from './Icon';

function scoreTone(score) {
  if (score >= 80) return 'text-accent2';
  if (score >= 55) return 'text-info';
  if (score >= 35) return 'text-warn';
  return 'text-danger';
}

// A plain checklist for one repo: what it has, what it is missing, and a
// direct link to fix each missing item on GitHub.
export default function RepoCheckup({ owner, repo, onClose }) {
  const [state, setState] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    let alive = true;
    setState({ loading: true, data: null, error: null });
    getRepoCheckup(owner, repo)
      .then((data) => alive && setState({ loading: false, data, error: null }))
      .catch((err) => alive && setState({ loading: false, data: null, error: extractErrorMessage(err) }));
    return () => {
      alive = false;
    };
  }, [owner, repo]);

  const { loading, data, error } = state;

  return (
    <div className="mt-3 rounded-2xl border border-border bg-panel p-4" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs text-gray-500">Repo check-up</div>
          <div className="font-semibold break-all">{repo}</div>
        </div>
        <div className="flex items-center gap-3">
          {data && (
            <div className="text-right">
              <div className={`text-2xl font-extrabold tabular-nums leading-none ${scoreTone(data.score)}`}>
                {data.passed}/{data.total}
              </div>
              <div className="text-[11px] text-gray-500">checks passed</div>
            </div>
          )}
          {onClose && (
            <button onClick={onClose} className="icon-btn" aria-label="Close check-up">
              <Icon name="x" size={16} />
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="space-y-2 mt-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-9 w-full" />
          ))}
        </div>
      )}
      {error && <p className="text-danger text-sm mt-3">{error}</p>}

      {data && (
        <ul className="mt-4 divide-y divide-border">
          {[...data.checks].sort((a, b) => Number(a.ok) - Number(b.ok)).map((c) => (
            <li key={c.key} className="py-2.5 flex gap-3">
              <Icon
                name={c.ok ? 'checkCircle' : 'xCircle'}
                size={18}
                className={`mt-0.5 ${c.ok ? 'text-accent2' : 'text-danger'}`}
                title={c.ok ? 'Passed' : 'Missing'}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-sm font-medium">{c.label}</span>
                  <span className="text-xs text-gray-500 truncate max-w-[60%]">{c.detail}</span>
                </div>
                {!c.ok && (
                  <p className="text-xs text-gray-400 mt-0.5">
                    {c.fix}{' '}
                    {c.fixUrl && (
                      <a href={c.fixUrl} target="_blank" rel="noreferrer" className="text-accent font-semibold hover:underline">
                        Fix on GitHub
                      </a>
                    )}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
