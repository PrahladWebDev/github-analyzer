const path = require('path');

/**
 * Draws the shareable developer card as SVG (for GitHub READMEs) and as PNG
 * (for link previews — X, LinkedIn and WhatsApp do not accept SVG).
 * The card uses no emoji and no external images, so it renders the same
 * everywhere, including through GitHub's image proxy.
 */

const THEMES = {
  cream: { base: '#F5EFE3', panel: '#FFFCF6', inset: '#F3ECDD', border: '#E9E0CD', ink: '#2C2620', muted: '#6F6555', accent: '#4E6E52', ring: '#4E6E52', chart: ['#4E6E52', '#C9848F', '#C8952E', '#5F8FA8', '#8B6FA8'] },
  dark: { base: '#0D1117', panel: '#161B22', inset: '#0D1117', border: '#30363D', ink: '#ECEFF4', muted: '#9CA3AF', accent: '#58A6FF', ring: '#58A6FF', chart: ['#58A6FF', '#3FB950', '#F778BA', '#E3B341', '#A371F7'] },
  light: { base: '#FFFFFF', panel: '#F6F8FA', inset: '#FFFFFF', border: '#D0D7DE', ink: '#1F2328', muted: '#57606A', accent: '#0969DA', ring: '#0969DA', chart: ['#0969DA', '#1A7F37', '#BF3989', '#9A6700', '#8250DF'] },
  dracula: { base: '#282A36', panel: '#343746', inset: '#282A36', border: '#44475A', ink: '#F8F8F2', muted: '#9CA3AF', accent: '#BD93F9', ring: '#BD93F9', chart: ['#BD93F9', '#50FA7B', '#FF79C6', '#F1FA8C', '#8BE9FD'] },
  nord: { base: '#2E3440', panel: '#3B4252', inset: '#2E3440', border: '#4C566A', ink: '#ECEFF4', muted: '#9CA3AF', accent: '#88C0D0', ring: '#88C0D0', chart: ['#88C0D0', '#A3BE8C', '#B48EAD', '#EBCB8B', '#BF616A'] },
  synthwave: { base: '#241B2F', panel: '#2D2440', inset: '#241B2F', border: '#4D3B63', ink: '#F4EEE8', muted: '#A99BB8', accent: '#FF7EDB', ring: '#FF7EDB', chart: ['#FF7EDB', '#36F9F6', '#FEDE5D', '#72F1B8', '#F97E72'] },
  forest: { base: '#1B2B1F', panel: '#223828', inset: '#1B2B1F', border: '#34503A', ink: '#E8F0E6', muted: '#A3B5A0', accent: '#7FBF7F', ring: '#7FBF7F', chart: ['#7FBF7F', '#D9A441', '#7FB5BF', '#BF7F9F', '#BFB57F'] }
};

const FONT = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif";

function pickTheme(name) {
  return THEMES[name] || THEMES.cream;
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncate(s, max) {
  const str = String(s ?? '');
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

// Strips the emoji the backend puts in front of archetype/badge names.
function plain(s) {
  return String(s ?? '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim();
}

function ring(cx, cy, r, stroke, score, t) {
  const c = 2 * Math.PI * r;
  const off = c - (Math.max(0, Math.min(100, score)) / 100) * c;
  return `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${t.inset}" stroke-width="${stroke}"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${t.ring}" stroke-width="${stroke}" stroke-linecap="round"
    stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
}

function langBar(x, y, w, h, langs, t) {
  const top = langs.slice(0, 5);
  const sum = top.reduce((s, l) => s + l.percentage, 0) || 1;
  let cx = x;
  const segs = top
    .map((l, i) => {
      const sw = (l.percentage / sum) * w;
      const seg = `<rect x="${cx.toFixed(1)}" y="${y}" width="${Math.max(0, sw - 2).toFixed(1)}" height="${h}" fill="${t.chart[i % t.chart.length]}"/>`;
      cx += sw;
      return seg;
    })
    .join('');
  return `<clipPath id="barclip"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/></clipPath>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${t.inset}"/>
  <g clip-path="url(#barclip)">${segs}</g>`;
}

function avatar(x, y, size, dataUri, t, initial) {
  const r = size / 2;
  if (!dataUri) {
    return `<circle cx="${x + r}" cy="${y + r}" r="${r}" fill="${t.inset}" stroke="${t.border}" stroke-width="2"/>
    <text x="${x + r}" y="${y + r + size * 0.14}" text-anchor="middle" font-family="${FONT}" font-size="${size * 0.4}" font-weight="700" fill="${t.muted}">${esc(initial)}</text>`;
  }
  return `<clipPath id="av"><circle cx="${x + r}" cy="${y + r}" r="${r}"/></clipPath>
  <image href="${dataUri}" x="${x}" y="${y}" width="${size}" height="${size}" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>
  <circle cx="${x + r}" cy="${y + r}" r="${r}" fill="none" stroke="${t.border}" stroke-width="3"/>`;
}

/** 600 × 230 card for a GitHub profile README. */
function renderReadmeCard(analysis, { theme = 'cream', avatarDataUri = null, brand = '' } = {}) {
  const t = pickTheme(theme);
  const { profile, scorecard, languages, badges } = analysis;
  const name = truncate(profile.name || profile.login, 26);
  const archetype = truncate(plain(scorecard?.archetype?.name), 30);
  const score = scorecard?.overall ?? 0;
  const legend = languages.slice(0, 4);
  const badgeLine = truncate(badges.slice(0, 3).map((b) => plain(b.name)).join('  ·  '), 60);

  let lx = 28;
  const legendSvg = legend
    .map((l, i) => {
      const label = `${l.language} ${l.percentage}%`;
      const item = `<circle cx="${lx + 5}" cy="174" r="5" fill="${t.chart[i % t.chart.length]}"/>
      <text x="${lx + 15}" y="178" font-family="${FONT}" font-size="12" fill="${t.muted}">${esc(label)}</text>`;
      lx += 22 + label.length * 6.6;
      return item;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="230" viewBox="0 0 600 230" role="img" aria-label="${esc(`${name}: ${score}/100, ${archetype}`)}">
  <title>${esc(`${name} — Developer Profile Score ${score}/100 (${archetype})`)}</title>
  <rect x="1" y="1" width="598" height="228" rx="18" fill="${t.panel}" stroke="${t.border}" stroke-width="2"/>
  ${avatar(28, 26, 76, avatarDataUri, t, (profile.login || '?')[0].toUpperCase())}
  <text x="122" y="54" font-family="${FONT}" font-size="22" font-weight="700" fill="${t.ink}">${esc(name)}</text>
  <text x="122" y="76" font-family="${FONT}" font-size="14" font-weight="600" fill="${t.accent}">@${esc(profile.login)}</text>
  <text x="122" y="100" font-family="${FONT}" font-size="15" font-weight="600" fill="${t.ink}">${esc(archetype)}</text>
  ${ring(520, 70, 44, 9, score, t)}
  <text x="520" y="80" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="700" fill="${t.ink}">${score}</text>
  <text x="520" y="134" text-anchor="middle" font-family="${FONT}" font-size="11" fill="${t.muted}">Profile score</text>
  ${langBar(28, 148, 544, 10, languages, t)}
  ${legendSvg}
  <line x1="28" y1="196" x2="572" y2="196" stroke="${t.border}" stroke-width="1"/>
  <text x="28" y="216" font-family="${FONT}" font-size="11.5" fill="${t.muted}">${esc(badgeLine)}</text>
  <text x="572" y="216" text-anchor="end" font-family="${FONT}" font-size="11.5" font-weight="600" fill="${t.accent}">${esc(brand)}</text>
</svg>`;
}

/** 1200 × 630 link-preview image. */
function renderOgCard(analysis, { theme = 'cream', avatarDataUri = null, brand = '' } = {}) {
  const t = pickTheme(theme);
  const { profile, scorecard, languages, stats } = analysis;
  const name = truncate(profile.name || profile.login, 20);
  const archetype = truncate(plain(scorecard?.archetype?.name), 28);
  const score = scorecard?.overall ?? 0;
  const statLine = `${fmt(profile.followers)} followers   ·   ${fmt(stats.totalRepos)} repos   ·   ${fmt(stats.totalStars)} stars`;

  let lx = 80;
  const legendSvg = languages
    .slice(0, 5)
    .map((l, i) => {
      const label = `${l.language} ${l.percentage}%`;
      const item = `<circle cx="${lx + 8}" cy="528" r="8" fill="${t.chart[i % t.chart.length]}"/>
      <text x="${lx + 24}" y="536" font-family="${FONT}" font-size="22" fill="${t.muted}">${esc(label)}</text>`;
      lx += 50 + label.length * 11.5;
      return item;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${t.base}"/>
  <rect x="40" y="40" width="1120" height="550" rx="36" fill="${t.panel}" stroke="${t.border}" stroke-width="3"/>
  ${avatar(80, 90, 170, avatarDataUri, t, (profile.login || '?')[0].toUpperCase())}
  <text x="290" y="160" font-family="${FONT}" font-size="${name.length > 14 ? 46 : 58}" font-weight="700" fill="${t.ink}">${esc(name)}</text>
  <text x="290" y="206" font-family="${FONT}" font-size="28" font-weight="600" fill="${t.accent}">@${esc(profile.login)}</text>
  <text x="290" y="252" font-family="${FONT}" font-size="26" fill="${t.muted}">${esc(statLine)}</text>
  <text x="80" y="360" font-family="${FONT}" font-size="24" fill="${t.muted}">Developer archetype</text>
  <text x="80" y="412" font-family="${FONT}" font-size="48" font-weight="700" fill="${t.ink}">${esc(archetype)}</text>
  ${ring(990, 330, 120, 24, score, t)}
  <text x="990" y="352" text-anchor="middle" font-family="${FONT}" font-size="84" font-weight="700" fill="${t.ink}">${score}</text>
  <text x="990" y="486" text-anchor="middle" font-family="${FONT}" font-size="22" fill="${t.muted}">Profile score / 100</text>
  ${langBar(80, 472, 680, 18, languages, t)}
  ${legendSvg}
  <text x="1120" y="110" text-anchor="end" font-family="${FONT}" font-size="22" font-weight="600" fill="${t.accent}">${esc(brand)}</text>
</svg>`;
}

/** Small card for a name that could not be analysed (keeps README images from breaking). */
function renderErrorCard(message, { theme = 'cream' } = {}) {
  const t = pickTheme(theme);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="80" viewBox="0 0 600 80">
  <rect x="1" y="1" width="598" height="78" rx="16" fill="${t.panel}" stroke="${t.border}" stroke-width="2"/>
  <text x="300" y="46" text-anchor="middle" font-family="${FONT}" font-size="15" fill="${t.muted}">${esc(message)}</text>
</svg>`;
}

let Resvg = null;
function svgToPng(svg, width) {
  if (!Resvg) ({ Resvg } = require('@resvg/resvg-js'));
  const fontDir = path.join(__dirname, '..', 'assets', 'fonts');
  const r = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: {
      fontFiles: ['Inter-Regular.otf', 'Inter-SemiBold.otf', 'Inter-Bold.otf'].map((f) => path.join(fontDir, f)),
      loadSystemFonts: true,
      defaultFontFamily: 'Inter'
    }
  });
  return r.render().asPng();
}

module.exports = { renderReadmeCard, renderOgCard, renderErrorCard, svgToPng, THEMES };
