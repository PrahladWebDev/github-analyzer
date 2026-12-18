const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const NodeCache = require('node-cache');
const router = express.Router();
const { currentViewer } = require('../services/requestContext');

// "Sign in with GitHub" (optional). Needs GITHUB_CLIENT_ID,
// GITHUB_CLIENT_SECRET and APP_URL in .env. The token only gets the
// read:user scope: enough for the full contribution calendar (including the
// visitor's own private contribution counts) and a personal rate limit.
const states = new NodeCache({ stdTTL: 600 });

function config() {
  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, APP_URL } = process.env;
  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !APP_URL) return null;
  return { clientId: GITHUB_CLIENT_ID, clientSecret: GITHUB_CLIENT_SECRET, appUrl: APP_URL.replace(/\/$/, '') };
}

router.get('/config', (req, res) => {
  res.json({ enabled: Boolean(config()) });
});

router.get('/github/login', (req, res) => {
  const cfg = config();
  if (!cfg) return res.status(404).json({ error: 'GitHub sign-in is not set up on this server.' });
  const next = typeof req.query.next === 'string' && req.query.next.startsWith('/') && !req.query.next.startsWith('//') ? req.query.next : '/';
  const state = crypto.randomBytes(16).toString('hex');
  states.set(state, next);
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: `${cfg.appUrl}/api/auth/github/callback`,
    scope: 'read:user',
    state,
    allow_signup: 'true'
  });
  res.redirect(`https://github.com/login/oauth/authorize?${params}`);
});

router.get('/github/callback', async (req, res) => {
  const cfg = config();
  if (!cfg) return res.status(404).send('GitHub sign-in is not set up on this server.');
  const { code, state } = req.query;
  const next = state && states.get(state);
  if (!code || !next) return res.redirect(`${cfg.appUrl}/#auth_error=expired`);
  states.del(state);
  try {
    const { data } = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        code,
        redirect_uri: `${cfg.appUrl}/api/auth/github/callback`
      },
      { headers: { Accept: 'application/json' }, timeout: 10000 }
    );
    if (!data.access_token) return res.redirect(`${cfg.appUrl}${next}#auth_error=denied`);
    // Token goes to the browser in the URL fragment (never sent to servers or logs).
    return res.redirect(`${cfg.appUrl}${next}#gh_token=${encodeURIComponent(data.access_token)}`);
  } catch (e) {
    console.error('OAuth exchange failed:', e.message);
    return res.redirect(`${cfg.appUrl}${next}#auth_error=failed`);
  }
});

// Who is signed in (the middleware in server.js has already checked the token).
router.get('/me', (req, res) => {
  if (!req.viewerProfile) return res.status(401).json({ error: 'Not signed in' });
  res.json(req.viewerProfile);
});

// Revokes the token on GitHub's side when the visitor signs out.
router.post('/logout', async (req, res) => {
  const cfg = config();
  const token = req.get('x-github-token');
  if (cfg && token) {
    try {
      await axios.delete(`https://api.github.com/applications/${cfg.clientId}/grant`, {
        auth: { username: cfg.clientId, password: cfg.clientSecret },
        data: { access_token: token },
        headers: { Accept: 'application/vnd.github+json' },
        timeout: 8000
      });
    } catch (e) {
      /* already revoked or expired — fine */
    }
  }
  res.json({ ok: true, viewer: currentViewer() });
});

module.exports = router;
