import Icon, { SectionTitle } from './Icon';

// Badge names come with an emoji from the backend; the report shows them as
// text tiles with the reason underneath instead.
function plain(s) {
  return String(s || '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim();
}

export default function BadgeList({ badges, stats }) {
  return (
    <div className="card h-full">
      <SectionTitle icon="badge">Coding personality</SectionTitle>
      <ul className="grid sm:grid-cols-2 gap-2">
        {badges.map((b) => (
          <li key={b.name} className="bg-inset border border-border rounded-2xl px-3.5 py-2.5 flex gap-2.5">
            <Icon name="sparkle" size={16} className="text-accent mt-0.5" />
            <div className="min-w-0">
              <div className="text-sm font-semibold">{plain(b.name)}</div>
              {b.detail && <div className="text-xs text-gray-500 mt-0.5">{b.detail}</div>}
            </div>
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-3 gap-2 mt-4 text-center">
        <MiniStat label="Docs grade" value={stats.documentationGrade} />
        <MiniStat label="Open source" value={`${stats.openSourceScore}/100`} />
        <MiniStat label="Bug-fix PRs" value={stats.bugFixRatio != null ? `${stats.bugFixRatio}%` : 'n/a'} />
      </dl>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-2xl px-2 py-2.5 border border-border">
      <dd className="font-bold tabular-nums">{value}</dd>
      <dt className="text-gray-500 text-xs">{label}</dt>
    </div>
  );
}
