const express = require('express');
const router = express.Router();
const { analyzeUser } = require('../services/personalityEngine');
const { checkupRepo } = require('../services/repoCheckup');
const { analyzeOrg } = require('../services/orgAnalyzer');
const { recordSnapshot } = require('../services/historyStore');

const NAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;

function sendGithubError(err, res, fallback, notFound = 'GitHub user not found') {
  const status = err.response?.status;
  if (status === 404) return res.status(404).json({ error: notFound });
  if (status === 403 || status === 429) {
    return res.status(429).json({ error: 'GitHub API rate limit hit. Sign in with GitHub, or add a GITHUB_TOKEN to the backend .env.' });
  }
  if (status === 401) {
    return res.status(401).json({ error: 'The GitHub token is invalid or expired. Sign in again, or check GITHUB_TOKEN in .env.' });
  }
  console.error(err.message);
  return res.status(500).json({ error: fallback, detail: err.message });
}

router.get('/analyze/:username', async (req, res) => {
  try {
    const deep = req.query.deep === 'true';
    const analysis = await analyzeUser(req.params.username, { deepLanguages: deep });
    // One snapshot per user per day, so the report can show progress over time.
    const history = analysis.profile?.type === 'Organization' ? [] : recordSnapshot(analysis.profile.login, analysis);
    res.json({ ...analysis, history });
  } catch (err) {
    sendGithubError(err, res, 'Failed to analyze GitHub user');
  }
});

router.get('/compare/:userA/:userB', async (req, res) => {
  try {
    const [a, b] = await Promise.all([
      analyzeUser(req.params.userA),
      analyzeUser(req.params.userB)
    ]);
    res.json({ a, b });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Failed to compare users' });
  }
});

// Repo check-up: a plain checklist for one repository.
router.get('/repo/:owner/:repo/checkup', async (req, res) => {
  const { owner, repo } = req.params;
  if (!NAME_RE.test(owner) || !REPO_RE.test(repo)) return res.status(400).json({ error: 'Invalid repository name' });
  try {
    res.json(await checkupRepo(owner, repo));
  } catch (err) {
    sendGithubError(err, res, 'Failed to check this repository', 'Repository not found');
  }
});

// Team report for a GitHub organisation.
router.get('/org/:org', async (req, res) => {
  if (!NAME_RE.test(req.params.org)) return res.status(400).json({ error: 'Invalid organisation name' });
  try {
    res.json(await analyzeOrg(req.params.org));
  } catch (err) {
    sendGithubError(err, res, 'Failed to analyze this organisation', 'Organisation not found. Check the name — it is the part after github.com/.');
  }
});

// Recruiter mode: up to 10 profiles, analysed 3 at a time, slimmed to one table row each.
const BATCH_MAX = 10;

function toRow(a) {
  const cat = Object.fromEntries((a.scorecard?.categories || []).map((c) => [c.key, c.score]));
  return {
    login: a.profile.login,
    name: a.profile.name,
    avatarUrl: a.profile.avatarUrl,
    location: a.profile.location,
    overall: a.scorecard?.overall ?? 0,
    archetype: a.scorecard?.archetype?.name || '',
    categories: cat,
    topLanguages: a.languages.slice(0, 3).map((l) => l.language),
    topRole: a.roleFit?.topRole?.label || null,
    topRoleScore: a.roleFit?.topRole?.score ?? null,
    followers: a.profile.followers,
    stars: a.stats.totalStars,
    repos: a.stats.totalRepos,
    contributions: a.calendar?.total ?? null,
    url: `https://github.com/${a.profile.login}`
  };
}

router.get('/batch', async (req, res) => {
  const users = String(req.query.users || '')
    .split(/[\s,]+/)
    .map((u) => u.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').replace(/\/.*$/, ''))
    .filter(Boolean);
  const unique = [...new Map(users.map((u) => [u.toLowerCase(), u])).values()];
  if (!unique.length) return res.status(400).json({ error: 'Add at least one username.' });
  if (unique.length > BATCH_MAX) return res.status(400).json({ error: `Up to ${BATCH_MAX} usernames at a time.` });

  const results = new Array(unique.length);
  let next = 0;
  async function worker() {
    while (next < unique.length) {
      const i = next;
      next += 1;
      const name = unique[i];
      if (!NAME_RE.test(name)) {
        results[i] = { login: name, error: 'Not a valid username' };
        continue;
      }
      try {
        results[i] = toRow(await analyzeUser(name));
      } catch (err) {
        const status = err.response?.status;
        results[i] = {
          login: name,
          error: status === 404 ? 'User not found' : status === 403 || status === 429 ? 'GitHub rate limit hit' : 'Could not analyse'
        };
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  res.json({ rows: results });
});

module.exports = router;
