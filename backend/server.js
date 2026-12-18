require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const NodeCache = require('node-cache');

const githubRoutes = require('./routes/github');
const aiRoutes = require('./routes/ai');
const cardRoutes = require('./routes/card');
const authRoutes = require('./routes/auth');
const { ogPage } = require('./routes/ogPage');
const { runWithContext } = require('./services/requestContext');
const { getViewer } = require('./services/githubService');

const app = express();
const PORT = process.env.PORT || 5000;

// Behind Nginx: trust one proxy hop so rate limiting sees the real client IP.
app.set('trust proxy', 1);
app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());

// If the visitor signed in with GitHub, their token arrives in X-GitHub-Token.
// It is checked once (cached for an hour by a hash of the token) and then
// made available to every GitHub call made while handling this request.
const viewerCache = new NodeCache({ stdTTL: 3600 });
app.use(async (req, res, next) => {
  const token = req.get('x-github-token');
  if (!token) return runWithContext({}, next);
  const key = crypto.createHash('sha256').update(token).digest('hex');
  let viewer = viewerCache.get(key);
  if (viewer === undefined) {
    try {
      viewer = await getViewer(token);
    } catch (e) {
      viewer = null;
    }
    viewerCache.set(key, viewer, viewer ? 3600 : 300);
  }
  if (!viewer) {
    res.set('X-GitHub-Token-Invalid', '1');
    return runWithContext({}, next);
  }
  req.viewerProfile = viewer;
  return runWithContext({ token, viewer: viewer.login }, next);
});

// README cards are fetched by GitHub's image proxy from a few shared IPs, so
// they sit outside the per-IP limit and rely on their own 6-hour cache.
app.use('/api/card', cardRoutes);

// Basic rate limiting to protect the Gemini free-tier quota and GitHub token
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

// Recruiter mode analyses up to 10 profiles per call, so it gets a tighter limit.
const batchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many batch requests. Please wait a few minutes.' }
});
app.use('/api/github/batch', batchLimiter);

app.use('/api/github', githubRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/auth', authRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Link previews for shared /profile/<username> links.
app.get('/profile/:username', ogPage);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`GitHub Personality Analyzer API running on port ${PORT}`);
});
