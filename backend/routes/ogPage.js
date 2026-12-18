const fs = require('fs');
const path = require('path');
const github = require('../services/githubService');

// Serves /profile/<username> with link-preview tags filled in, so a shared
// link shows the developer card on X, LinkedIn, WhatsApp, Slack and Discord.
// Nginx must send /profile/ to this backend (see README).
const DIST = process.env.FRONTEND_DIST || path.join(__dirname, '..', '..', 'frontend', 'dist');
let cachedHtml = null;
let cachedMtime = 0;

function readIndex() {
  const file = path.join(DIST, 'index.html');
  const stat = fs.statSync(file);
  if (!cachedHtml || stat.mtimeMs !== cachedMtime) {
    cachedHtml = fs.readFileSync(file, 'utf8');
    cachedMtime = stat.mtimeMs;
  }
  return cachedHtml;
}

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function appUrl(req) {
  return (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
}

async function ogPage(req, res, next) {
  let html;
  try {
    html = readIndex();
  } catch (e) {
    return next(); // no build found — let something else handle it
  }

  const login = req.params.username;
  let tags = '';
  if (/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(login)) {
    try {
      const profile = await github.getProfile(login);
      const base = appUrl(req);
      const title = `${profile.name || profile.login} (@${profile.login}) — Developer Personality Report`;
      const desc = `Profile score, developer archetype, top languages and commit rhythm for @${profile.login}, built from public GitHub activity.`;
      const url = `${base}/profile/${encodeURIComponent(profile.login)}`;
      const image = `${base}/api/card/${encodeURIComponent(profile.login)}/og.png`;
      tags = [
        `<title>${esc(title)}</title>`,
        `<meta name="description" content="${esc(desc)}" />`,
        `<link rel="canonical" href="${esc(url)}" />`,
        `<meta property="og:type" content="profile" />`,
        `<meta property="og:site_name" content="GitHub Personality Analyzer" />`,
        `<meta property="og:title" content="${esc(title)}" />`,
        `<meta property="og:description" content="${esc(desc)}" />`,
        `<meta property="og:url" content="${esc(url)}" />`,
        `<meta property="og:image" content="${esc(image)}" />`,
        `<meta property="og:image:width" content="1200" />`,
        `<meta property="og:image:height" content="630" />`,
        `<meta property="og:image:alt" content="${esc(`Developer card for @${profile.login}`)}" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="${esc(title)}" />`,
        `<meta name="twitter:description" content="${esc(desc)}" />`,
        `<meta name="twitter:image" content="${esc(image)}" />`
      ].join('\n    ');
    } catch (e) {
      tags = '';
    }
  }

  if (tags) {
    html = html
      .replace(/<title>[\s\S]*?<\/title>/i, '')
      .replace(/<meta\s+name="description"[^>]*>/i, '')
      .replace('</head>', `    ${tags}\n  </head>`);
  }
  res.set('Cache-Control', 'no-cache').type('html').send(html);
}

module.exports = { ogPage };
