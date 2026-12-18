const github = require('./githubService');
const { buildTechEvolution, LANGUAGE_CATEGORY } = require('./techEvolution');

const DAY_MS = 1000 * 60 * 60 * 24;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const CATEGORY_TEAMS = {
  Frontend: 'Frontend Studio',
  'Frontend / Full-stack': 'Product Web Team',
  Backend: 'Backend Team',
  'Backend / Data': 'Backend & Data Team',
  Mobile: 'Mobile Team',
  Systems: 'Systems Team',
  'AI / ML': 'Data & AI Lab',
  'DevOps / Tooling': 'Infrastructure Crew'
};

function isBot(login) {
  return /\[bot\]$|-bot$|^dependabot|^renovate/i.test(login || '');
}

function pickTeamArchetype({ totalStars, languageCount, activeRatio, eventCount, dominantCategory }) {
  if (totalStars >= 5000) return { name: 'Open Source Powerhouse', description: 'Thousands of developers star and reuse this team’s work.' };
  if (languageCount >= 8) return { name: 'Polyglot Team', description: 'Ships across many languages and stacks instead of one.' };
  if (activeRatio >= 0.5 && eventCount >= 150) return { name: 'Fast-Moving Team', description: 'Most repos saw a push in the last month.' };
  if (dominantCategory && CATEGORY_TEAMS[dominantCategory]) {
    return { name: CATEGORY_TEAMS[dominantCategory], description: `Most public repos are ${dominantCategory.toLowerCase()} work.` };
  }
  return { name: 'Growing Team', description: 'A young or quiet public footprint with room to grow.' };
}

async function analyzeOrg(org) {
  const [profile, repos, members, events] = await Promise.all([
    github.getOrgProfile(org),
    github.getOrgRepos(org),
    github.getOrgMembers(org),
    github.getOrgEvents(org)
  ]);

  const totalStars = repos.reduce((s, r) => s + r.stargazers_count, 0);
  const totalForks = repos.reduce((s, r) => s + r.forks_count, 0);
  const activeRepos = repos.filter((r) => Date.now() - new Date(r.pushed_at).getTime() <= 30 * DAY_MS);

  const langCounts = {};
  const catCounts = {};
  repos.forEach((r) => {
    if (!r.language) return;
    langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    const cat = LANGUAGE_CATEGORY[r.language] || 'General';
    catCounts[cat] = (catCounts[cat] || 0) + 1;
  });
  const langTotal = Object.values(langCounts).reduce((a, b) => a + b, 0) || 1;
  const languages = Object.entries(langCounts)
    .map(([language, value]) => ({ language, value, percentage: Math.round((value / langTotal) * 1000) / 10 }))
    .sort((a, b) => b.value - a.value);
  const dominantCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

  const topRepos = [...repos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 6)
    .map((r) => ({
      name: r.name,
      fullName: r.full_name,
      description: r.description,
      stars: r.stargazers_count,
      forks: r.forks_count,
      language: r.language,
      url: r.html_url,
      pushedAt: r.pushed_at
    }));

  // People: who pushed / opened PRs recently (events) and who has the most
  // commits on the biggest repos (contributors API). Bots are left out.
  const eventCounts = {};
  const avatars = {};
  const weekdayCounts = new Array(7).fill(0);
  events.forEach((e) => {
    const login = e.actor?.login;
    if (!login || isBot(login)) return;
    eventCounts[login] = (eventCounts[login] || 0) + 1;
    avatars[login] = e.actor.avatar_url;
    weekdayCounts[new Date(e.created_at).getUTCDay()] += 1;
  });
  const mostActive = Object.entries(eventCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([login, count]) => ({ login, avatarUrl: avatars[login], events: count }));

  const contributorLists = await Promise.all(topRepos.slice(0, 5).map((r) => github.getRepoTopContributors(r.fullName, 10)));
  const contribTotals = {};
  contributorLists.flat().forEach((c) => {
    if (isBot(c.login)) return;
    contribTotals[c.login] = contribTotals[c.login] || { login: c.login, avatarUrl: c.avatarUrl, contributions: 0 };
    contribTotals[c.login].contributions += c.contributions;
  });
  const topContributors = Object.values(contribTotals)
    .sort((a, b) => b.contributions - a.contributions)
    .slice(0, 8);

  const busiest = Math.max(...weekdayCounts);
  const archetype = pickTeamArchetype({
    totalStars,
    languageCount: languages.length,
    activeRatio: repos.length ? activeRepos.length / repos.length : 0,
    eventCount: events.length,
    dominantCategory
  });

  return {
    profile,
    stats: {
      repos: repos.length,
      totalStars,
      totalForks,
      activeRepos: activeRepos.length,
      publicMembers: members.length,
      recentEvents: events.length
    },
    archetype,
    languages,
    topRepos,
    mostActive,
    topContributors,
    members: members.slice(0, 24),
    weekdayCounts,
    busiestWeekday: busiest > 0 ? WEEKDAYS[weekdayCounts.indexOf(busiest)] : null,
    techEvolution: buildTechEvolution(repos)
  };
}

module.exports = { analyzeOrg };
