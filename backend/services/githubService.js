const axios = require('axios');
const NodeCache = require('node-cache');
const { currentToken, currentViewer } = require('./requestContext');

// Cache responses for 15 minutes to stay well within GitHub's rate limits
const cache = new NodeCache({ stdTTL: 900 });

const gh = axios.create({
  baseURL: 'https://api.github.com',
  headers: { Accept: 'application/vnd.github+json' }
});

// A signed-in visitor's own token (if any) is used first, so their lookups
// count against their own 5,000/hr limit instead of the shared server token.
gh.interceptors.request.use((config) => {
  const token = currentToken() || process.env.GITHUB_TOKEN;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function hasAnyToken() {
  return Boolean(currentToken() || process.env.GITHUB_TOKEN);
}

async function cached(key, fn) {
  const hit = cache.get(key);
  if (hit) return hit;
  const value = await fn();
  cache.set(key, value);
  return value;
}

async function getProfile(username) {
  return cached(`profile:${username}`, async () => {
    const { data } = await gh.get(`/users/${username}`);
    return {
      login: data.login,
      name: data.name,
      avatarUrl: data.avatar_url,
      bio: data.bio,
      company: data.company,
      location: data.location,
      followers: data.followers,
      following: data.following,
      publicRepos: data.public_repos,
      publicGists: data.public_gists,
      createdAt: data.created_at,
      type: data.type,
      blog: data.blog,
      twitterUsername: data.twitter_username
    };
  });
}

async function getAllRepos(username) {
  return cached(`repos:${username}`, async () => {
    let page = 1;
    let repos = [];
    // GitHub caps at 100 per page; walk pages until exhausted (max ~5 pages to bound API usage)
    while (page <= 5) {
      const { data } = await gh.get(`/users/${username}/repos`, {
        params: { per_page: 100, page, sort: 'updated' }
      });
      repos = repos.concat(data);
      if (data.length < 100) break;
      page += 1;
    }
    return repos.filter((r) => !r.fork);
  });
}

async function getOrganizations(username) {
  return cached(`orgs:${username}`, async () => {
    const { data } = await gh.get(`/users/${username}/orgs`);
    return data.map((o) => ({ login: o.login, avatarUrl: o.avatar_url }));
  });
}

async function getPublicEvents(username) {
  // Only the last ~90 days / 300 events are available via this endpoint;
  // used as a sample for commit-time and recent-activity heuristics.
  return cached(`events:${username}`, async () => {
    let events = [];
    for (let page = 1; page <= 3; page += 1) {
      const { data } = await gh.get(`/users/${username}/events/public`, {
        params: { per_page: 100, page }
      });
      events = events.concat(data);
      if (data.length < 100) break;
    }
    return events;
  });
}

async function getLanguagesForRepo(fullName) {
  return cached(`langs:${fullName}`, async () => {
    const { data } = await gh.get(`/repos/${fullName}/languages`);
    return data; // { JavaScript: bytesCount, ... }
  });
}

// Parses the `rel="last"` page number out of a GitHub pagination Link header.
// Used to cheaply estimate a total count (contributors, releases) via
// per_page=1 requests instead of pulling every page.
function parseLastPage(linkHeader) {
  if (!linkHeader) return null;
  const match = linkHeader.match(/[?&]page=(\d+)>;\s*rel="last"/);
  return match ? parseInt(match[1], 10) : null;
}

async function getRepoContributorsCount(fullName) {
  return cached(`contributors:${fullName}`, async () => {
    try {
      const res = await gh.get(`/repos/${fullName}/contributors`, {
        params: { per_page: 1, anon: true }
      });
      const last = parseLastPage(res.headers.link);
      if (last) return last;
      return Array.isArray(res.data) ? res.data.length : 1;
    } catch (e) {
      // 204 = empty repo, 403 = stats not computed yet; degrade gracefully
      return null;
    }
  });
}

async function getRepoReadmeInfo(fullName) {
  return cached(`readme:${fullName}`, async () => {
    try {
      const { data } = await gh.get(`/repos/${fullName}/readme`);
      return { exists: true, size: data.size || 0 };
    } catch (e) {
      return { exists: false, size: 0 };
    }
  });
}

async function getReleasesCount(fullName) {
  return cached(`releases:${fullName}`, async () => {
    try {
      const res = await gh.get(`/repos/${fullName}/releases`, { params: { per_page: 1 } });
      const last = parseLastPage(res.headers.link);
      if (last) return last;
      return Array.isArray(res.data) ? res.data.length : 0;
    } catch (e) {
      return 0;
    }
  });
}

async function getIssueCounts(username) {
  // Uses the Search API to approximate bug-fix ratio and PR activity.
  return cached(`issues:${username}`, async () => {
    const [prsClosed, issuesCreated, bugLabeled] = await Promise.all([
      gh.get('/search/issues', { params: { q: `author:${username} type:pr is:merged` } }),
      gh.get('/search/issues', { params: { q: `author:${username} type:issue` } }),
      gh.get('/search/issues', { params: { q: `author:${username} type:pr label:bug` } })
    ]);
    return {
      mergedPRs: prsClosed.data.total_count,
      issuesCreated: issuesCreated.data.total_count,
      bugLabeledPRs: bugLabeled.data.total_count
    };
  });
}

/**
 * Full-year contribution calendar from the GraphQL API (needs any token).
 * When the signed-in visitor is looking at their own profile, GitHub also
 * counts their private contributions, so that case gets its own cache key.
 * Returns null when no token is configured or the query fails.
 */
async function getContributionCalendar(username) {
  if (!hasAnyToken()) return null;
  const viewer = currentViewer();
  const self = viewer && viewer.toLowerCase() === username.toLowerCase();
  return cached(`calendar:${username.toLowerCase()}:${self ? 'self' : 'public'}`, async () => {
    try {
      const { data } = await gh.post('/graphql', {
        query: `query($login: String!) {
          user(login: $login) {
            contributionsCollection {
              contributionCalendar {
                totalContributions
                weeks { contributionDays { date contributionCount } }
              }
            }
          }
        }`,
        variables: { login: username }
      });
      const cal = data?.data?.user?.contributionsCollection?.contributionCalendar;
      if (!cal) return null;
      return {
        total: cal.totalContributions,
        includesPrivate: Boolean(self),
        weeks: cal.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })))
      };
    } catch (e) {
      return null;
    }
  });
}

// ---------- Single-repo check-up ----------

async function getRepo(fullName) {
  return cached(`repo:${fullName}`, async () => {
    const { data } = await gh.get(`/repos/${fullName}`);
    return data;
  });
}

async function getRepoRootFiles(fullName) {
  return cached(`root:${fullName}`, async () => {
    try {
      const { data } = await gh.get(`/repos/${fullName}/contents/`);
      return Array.isArray(data) ? data.map((f) => ({ name: f.name, type: f.type })) : [];
    } catch (e) {
      return [];
    }
  });
}

async function getRepoWorkflows(fullName) {
  return cached(`workflows:${fullName}`, async () => {
    try {
      const { data } = await gh.get(`/repos/${fullName}/contents/.github/workflows`);
      return Array.isArray(data) ? data.map((f) => f.name) : [];
    } catch (e) {
      return [];
    }
  });
}

async function getCommunityProfile(fullName) {
  return cached(`community:${fullName}`, async () => {
    try {
      const { data } = await gh.get(`/repos/${fullName}/community/profile`);
      return data;
    } catch (e) {
      return null;
    }
  });
}

// ---------- Organisations ----------

async function getOrgProfile(org) {
  return cached(`orgprofile:${org.toLowerCase()}`, async () => {
    const { data } = await gh.get(`/orgs/${org}`);
    return {
      login: data.login,
      name: data.name,
      avatarUrl: data.avatar_url,
      description: data.description,
      blog: data.blog,
      location: data.location,
      publicRepos: data.public_repos,
      followers: data.followers,
      createdAt: data.created_at
    };
  });
}

async function getOrgRepos(org) {
  return cached(`orgrepos:${org.toLowerCase()}`, async () => {
    let repos = [];
    for (let page = 1; page <= 3; page += 1) {
      const { data } = await gh.get(`/orgs/${org}/repos`, { params: { per_page: 100, page, sort: 'pushed' } });
      repos = repos.concat(data);
      if (data.length < 100) break;
    }
    return repos.filter((r) => !r.fork);
  });
}

async function getOrgMembers(org) {
  return cached(`orgmembers:${org.toLowerCase()}`, async () => {
    try {
      const { data } = await gh.get(`/orgs/${org}/public_members`, { params: { per_page: 100 } });
      return data.map((m) => ({ login: m.login, avatarUrl: m.avatar_url }));
    } catch (e) {
      return [];
    }
  });
}

async function getOrgEvents(org) {
  return cached(`orgevents:${org.toLowerCase()}`, async () => {
    let events = [];
    for (let page = 1; page <= 3; page += 1) {
      try {
        const { data } = await gh.get(`/orgs/${org}/events`, { params: { per_page: 100, page } });
        events = events.concat(data);
        if (data.length < 100) break;
      } catch (e) {
        break;
      }
    }
    return events;
  });
}

async function getRepoTopContributors(fullName, limit = 10) {
  return cached(`topcontrib:${fullName}:${limit}`, async () => {
    try {
      const { data } = await gh.get(`/repos/${fullName}/contributors`, { params: { per_page: limit } });
      return Array.isArray(data)
        ? data.filter((c) => c.type !== 'Bot').map((c) => ({ login: c.login, avatarUrl: c.avatar_url, contributions: c.contributions }))
        : [];
    } catch (e) {
      return [];
    }
  });
}

// Small helper for the README card: GitHub's image proxy blocks external
// images inside SVGs, so the avatar is fetched here and inlined.
async function getAvatarDataUri(avatarUrl, size = 160) {
  if (!avatarUrl) return null;
  return cached(`avatar:${avatarUrl}:${size}`, async () => {
    try {
      const sep = avatarUrl.includes('?') ? '&' : '?';
      const res = await axios.get(`${avatarUrl}${sep}s=${size}`, { responseType: 'arraybuffer', timeout: 8000 });
      const type = res.headers['content-type'] || 'image/png';
      return `data:${type};base64,${Buffer.from(res.data).toString('base64')}`;
    } catch (e) {
      return null;
    }
  });
}

async function getViewer(token) {
  const { data } = await axios.get('https://api.github.com/user', {
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` }
  });
  return { login: data.login, name: data.name, avatarUrl: data.avatar_url };
}

module.exports = {
  getContributionCalendar,
  getRepo,
  getRepoRootFiles,
  getRepoWorkflows,
  getCommunityProfile,
  getOrgProfile,
  getOrgRepos,
  getOrgMembers,
  getOrgEvents,
  getRepoTopContributors,
  getAvatarDataUri,
  getViewer,
  getProfile,
  getAllRepos,
  getOrganizations,
  getPublicEvents,
  getLanguagesForRepo,
  getIssueCounts,
  getRepoContributorsCount,
  getRepoReadmeInfo,
  getReleasesCount
};
