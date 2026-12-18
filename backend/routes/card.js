const express = require('express');
const NodeCache = require('node-cache');
const axios = require('axios');
const router = express.Router();
const { analyzeUser } = require('../services/personalityEngine');
const github = require('../services/githubService');
const { renderReadmeCard, renderOgCard, renderErrorCard, svgToPng, THEMES } = require('../services/cardRenderer');

// Rendered cards are cached for 6 hours. GitHub's image proxy and social
// sites fetch these often, so this keeps GitHub API use low.
const cache = new NodeCache({ stdTTL: 6 * 60 * 60, useClones: false });
const inFlight = new Map();

const NAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

function brandName() {
  if (process.env.CARD_BRAND) return process.env.CARD_BRAND;
  try {
    return new URL(process.env.APP_URL).host;
  } catch (e) {
    return 'GitHub Personality Analyzer';
  }
}

async function build(login, kind, theme) {
  const key = `${login.toLowerCase()}:${kind}:${theme}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (inFlight.has(key)) return inFlight.get(key);

  const job = (async () => {
    const analysis = await analyzeUser(login);
    const avatarDataUri = await github.getAvatarDataUri(analysis.profile.avatarUrl, kind === 'og' ? 340 : 160);
    const opts = { theme, avatarDataUri, brand: brandName() };
    let out;
    if (kind === 'svg') out = renderReadmeCard(analysis, opts);
    else if (kind === 'png') out = svgToPng(renderReadmeCard(analysis, opts), 1200);
    else out = svgToPng(renderOgCard(analysis, opts), 1200);
    cache.set(key, out);
    return out;
  })();

  inFlight.set(key, job);
  try {
    return await job;
  } finally {
    inFlight.delete(key);
  }
}

// /api/card/<user>.svg      — README card (SVG)
// /api/card/<user>.png      — README card (PNG)
// /api/card/<user>/og.png   — 1200×630 link-preview image
// ?theme=cream|dark|light|dracula|nord|synthwave|forest
async function handle(req, res, login, kind) {
  const theme = THEMES[req.query.theme] ? req.query.theme : 'cream';
  if (!NAME_RE.test(login)) {
    res.set('Content-Type', 'image/svg+xml').set('Cache-Control', 'public, max-age=300');
    return res.status(400).send(renderErrorCard('Not a valid GitHub username', { theme }));
  }
  try {
    const out = await build(login, kind, theme);
    res.set('Cache-Control', 'public, max-age=14400');
    if (kind === 'svg') return res.type('image/svg+xml').send(out);
    return res.type('image/png').send(out);
  } catch (err) {
    const status = err.response?.status;
    const msg = status === 404 ? `GitHub user "${login}" not found` : 'Card unavailable right now — try again later';
    res.set('Cache-Control', 'public, max-age=300');
    // README images must never show as broken, so errors still return an image.
    return res.status(200).type('image/svg+xml').send(renderErrorCard(msg, { theme }));
  }
}

router.get('/:login/og.png', (req, res) => handle(req, res, req.params.login, 'og'));

// /api/card/<user>/avatar.png — the user's GitHub photo served from this
// site. The year-in-review slides use it so the photo always loads and is
// included when a slide is saved as an image or video (browsers block
// drawing pictures from other sites onto a canvas).
const avatarCache = new NodeCache({ stdTTL: 6 * 60 * 60, useClones: false });
router.get('/:login/avatar.png', async (req, res) => {
  const { login } = req.params;
  if (!NAME_RE.test(login)) return res.status(400).end();
  const key = login.toLowerCase();
  try {
    let hit = avatarCache.get(key);
    if (!hit) {
      const profile = await github.getProfile(login);
      const sep = profile.avatarUrl.includes('?') ? '&' : '?';
      const r = await axios.get(`${profile.avatarUrl}${sep}s=280`, { responseType: 'arraybuffer', timeout: 8000 });
      hit = { type: r.headers['content-type'] || 'image/png', body: Buffer.from(r.data) };
      avatarCache.set(key, hit);
    }
    res.set('Cache-Control', 'public, max-age=86400').type(hit.type).send(hit.body);
  } catch (err) {
    res.status(err.response?.status === 404 ? 404 : 502).end();
  }
});

router.get('/:file', (req, res) => {
  const m = req.params.file.match(/^(.+)\.(svg|png)$/i);
  if (!m) return res.status(404).json({ error: 'Use /api/card/<username>.svg or .png' });
  return handle(req, res, m[1], m[2].toLowerCase());
});

module.exports = router;
