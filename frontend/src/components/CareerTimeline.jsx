import Icon, { SectionTitle } from './Icon';

// Builds a chronological "career" story purely from dates the GitHub API
// actually gives us (account creation, repo creation dates). We never invent
// a date for things like "crossed 100 stars" since GitHub doesn't expose when
// that happened — instead we surface the real repo that carries those stars.
function buildMilestones({ profile, timeline, topRepos, stats }) {
  const milestones = [];

  if (profile?.createdAt) {
    milestones.push({
      date: profile.createdAt,
      icon: 'user',
      title: 'Joined GitHub',
      detail: `@${profile.login}`
    });
  }

  if (timeline?.firstRepo) {
    milestones.push({
      date: timeline.firstRepo.createdAt,
      icon: 'repo',
      title: 'First public repo',
      detail: timeline.firstRepo.name,
      url: timeline.firstRepo.url
    });
  }

  const firstRepoName = timeline?.firstRepo?.name;
  const dated = (topRepos || [])
    .filter((r) => r.createdAt && r.name !== firstRepoName)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  // Earliest repo that actually gained real traction (20+ stars) — the closest
  // honest stand-in for a "took off" moment, since GitHub only gives us the
  // repo's creation date, not the date it crossed any star threshold.
  const tookOff = dated.find((r) => r.stars >= 20);
  if (tookOff) {
    milestones.push({
      date: tookOff.createdAt,
      icon: 'trend',
      title: 'Created a repo that took off',
      detail: `${tookOff.name} · ${tookOff.stars} stars`,
      url: tookOff.url
    });
  }

  const mostStarred = [...(topRepos || [])].sort((a, b) => b.stars - a.stars)[0];
  if (mostStarred && mostStarred.createdAt && mostStarred.name !== tookOff?.name && mostStarred.name !== firstRepoName) {
    milestones.push({
      date: mostStarred.createdAt,
      icon: 'star',
      title: 'Created their most-starred repo',
      detail: `${mostStarred.name} · ${mostStarred.stars} stars`,
      url: mostStarred.url
    });
  }

  milestones.push({
    date: new Date().toISOString(),
    icon: 'flag',
    title: 'Today',
    detail: `${stats?.totalRepos ?? 0} repos · ${stats?.totalStars ?? 0} stars total`
  });

  return milestones
    .filter((m) => m.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

export default function CareerTimeline({ profile, timeline, topRepos, stats }) {
  const milestones = buildMilestones({ profile, timeline, topRepos, stats });

  if (milestones.length < 2) return null;

  return (
    <div className="card h-full">
      <SectionTitle icon="route">Career timeline</SectionTitle>
      <ol className="timeline">
        {milestones.map((m, i) => (
          <li key={`${m.title}-${i}`} className="timeline-item">
            <span className="timeline-dot" aria-hidden="true">
              <Icon name={m.icon} size={14} />
            </span>
            <div className="text-xs text-gray-500 tabular-nums">
              {new Date(m.date).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
            </div>
            <div className="font-semibold text-sm mt-0.5">{m.title}</div>
            {m.detail && (
              <div className="text-sm text-gray-400 mt-0.5">
                {m.url ? (
                  <a href={m.url} target="_blank" rel="noreferrer" className="hover:text-accent transition">
                    {m.detail}
                  </a>
                ) : (
                  m.detail
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
