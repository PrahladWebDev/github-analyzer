/**
 * Builds a short, concrete improvement plan from data already fetched.
 * Each step names the exact repos to fix. A points gain is shown only where
 * it can be worked out exactly from the score formula (repo descriptions);
 * nothing else gets an invented number.
 */

const DAY_MS = 1000 * 60 * 60 * 24;

function byStars(a, b) {
  return (b.stargazers_count || 0) - (a.stargazers_count || 0);
}

function repoItem(r) {
  return { name: r.name, url: r.html_url };
}

function buildImprovementPlan({ profile, repos, topRepos, scorecard, doc, issues, languages, calendar, heatmap }) {
  const scores = Object.fromEntries((scorecard?.categories || []).map((c) => [c.key, c.score]));
  const live = repos.filter((r) => !r.archived);
  const steps = [];

  // 1. Repo descriptions — feeds Code Quality directly (half its weight).
  const noDesc = live.filter((r) => !r.description || r.description.trim().length <= 10).sort(byStars);
  if (noDesc.length && repos.length) {
    const withDesc = repos.length - noDesc.length;
    const newRatio = Math.round(((withDesc + noDesc.length) / repos.length) * 100);
    const gain = Math.round((newRatio - doc.ratio) * 0.5);
    steps.push({
      id: 'descriptions',
      category: 'codeQuality',
      title: `Add a one-line description to ${noDesc.length} repo${noDesc.length === 1 ? '' : 's'}`,
      detail: 'Say what it does and who it is for. It shows up in search and on your profile.',
      items: noDesc.slice(0, 6).map(repoItem),
      more: Math.max(0, noDesc.length - 6),
      impact: gain > 0 ? `up to +${gain} Code Quality` : null
    });
  }

  // 2. READMEs on top repos.
  const noReadme = (topRepos || []).filter((r) => r.health && !r.health.hasReadme);
  if (noReadme.length) {
    steps.push({
      id: 'readme',
      category: 'codeQuality',
      title: `Write a README for ${noReadme.length} of your top repos`,
      detail: 'Cover what it is, a screenshot, how to run it, and how to use it.',
      items: noReadme.map((r) => ({ name: r.name, url: r.url })),
      more: 0,
      impact: null
    });
  }

  // 3. Licences.
  const noLicense = live.filter((r) => !r.license).sort(byStars);
  if (noLicense.length) {
    steps.push({
      id: 'license',
      category: 'collaboration',
      title: `Add a licence to ${noLicense.length} repo${noLicense.length === 1 ? '' : 's'}`,
      detail: 'Without a licence, nobody may legally reuse your code. MIT is the common simple choice.',
      items: noLicense.slice(0, 6).map(repoItem),
      more: Math.max(0, noLicense.length - 6),
      impact: null
    });
  }

  // 4. Topics.
  const noTopics = live.filter((r) => !(r.topics || []).length).sort(byStars);
  if (noTopics.length >= 3) {
    steps.push({
      id: 'topics',
      category: 'collaboration',
      title: `Add topics to ${noTopics.length} repos`,
      detail: 'Topics like "react" or "cli" help people find your work in GitHub search.',
      items: noTopics.slice(0, 6).map(repoItem),
      more: Math.max(0, noTopics.length - 6),
      impact: null
    });
  }

  // 5. Releases for repos people actually use.
  const noRelease = (topRepos || []).filter((r) => r.health && r.health.releases === 0 && r.stars >= 5);
  if (noRelease.length) {
    steps.push({
      id: 'releases',
      category: 'complexity',
      title: `Tag a release on ${noRelease.length} popular repo${noRelease.length === 1 ? '' : 's'}`,
      detail: 'A tagged version (v1.0.0) with short notes shows the project is finished and usable.',
      items: noRelease.map((r) => ({ name: r.name, url: r.url })),
      more: 0,
      impact: null
    });
  }

  // 6. Stale popular repos.
  const stale = (topRepos || []).filter((r) => r.health && r.health.daysSinceLastPush > 365);
  if (stale.length) {
    steps.push({
      id: 'stale',
      category: 'activity',
      title: `Refresh or archive ${stale.length} old top repo${stale.length === 1 ? '' : 's'}`,
      detail: 'Update dependencies, or archive it so visitors know it is no longer maintained.',
      items: stale.map((r) => ({ name: r.name, url: r.url })),
      more: 0,
      impact: null
    });
  }

  // 7. Consistency.
  if ((scores.consistency ?? 100) < 70) {
    const streak = calendar?.longestStreak ?? heatmap?.longestStreak ?? 0;
    const active = calendar ? `You contributed on ${calendar.activeDays} days in the last year. ` : '';
    steps.push({
      id: 'consistency',
      category: 'consistency',
      title: 'Commit a little, more often',
      detail: `${active}Your longest streak is ${streak} day${streak === 1 ? '' : 's'}. Small daily commits beat one big weekly push.`,
      items: [],
      more: 0,
      impact: null
    });
  }

  // 8. Collaboration.
  if ((scores.collaboration ?? 100) < 60) {
    const prs = issues?.mergedPRs;
    steps.push({
      id: 'collaboration',
      category: 'collaboration',
      title: 'Open pull requests on other projects',
      detail: `${prs != null ? `You have ${prs} merged PR${prs === 1 ? '' : 's'}. ` : ''}Start with "good first issue" labels on tools you already use.`,
      items: [],
      more: 0,
      impact: null
    });
  }

  // 9. Learning.
  if ((scores.learning ?? 100) < 60) {
    steps.push({
      id: 'learning',
      category: 'learning',
      title: 'Build one small project in a new language',
      detail: `You use ${languages.length} language${languages.length === 1 ? '' : 's'} so far. A weekend CLI tool is enough.`,
      items: [],
      more: 0,
      impact: null
    });
  }

  // 10. Profile basics.
  const missing = [];
  if (!profile.bio) missing.push('a bio');
  if (!profile.blog) missing.push('a website link');
  if (!profile.location) missing.push('a location');
  if (missing.length) {
    steps.push({
      id: 'profile',
      category: 'collaboration',
      title: 'Fill in your GitHub profile',
      detail: `Add ${missing.join(', ')} so visitors know who you are.`,
      items: [{ name: 'Edit profile', url: 'https://github.com/settings/profile' }],
      more: 0,
      impact: null
    });
  }

  // Weakest categories first, then keep it short.
  steps.sort((a, b) => (scores[a.category] ?? 100) - (scores[b.category] ?? 100));
  return steps.slice(0, 6);
}

module.exports = { buildImprovementPlan };
