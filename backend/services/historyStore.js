const fs = require('fs');
const path = require('path');

// A tiny JSON file that keeps one score snapshot per user per day, so the
// report can show "Score 76 → 83 since March". No database needed.
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'history.json');
const MAX_ENTRIES = 90;

let store = null;
let writeTimer = null;

function load() {
  if (store) return store;
  try {
    store = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch (e) {
    store = {};
  }
  return store;
}

function scheduleWrite() {
  if (writeTimer) return;
  writeTimer = setTimeout(() => {
    writeTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = `${FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(store));
      fs.renameSync(tmp, FILE);
    } catch (e) {
      console.error('history write failed:', e.message);
    }
  }, 2000);
}

/** Records today's snapshot (replacing any earlier one from today) and returns the full list. */
function recordSnapshot(login, analysis) {
  const s = load();
  const key = login.toLowerCase();
  const today = new Date().toISOString().slice(0, 10);
  const entry = {
    date: today,
    overall: analysis.scorecard?.overall ?? null,
    categories: Object.fromEntries((analysis.scorecard?.categories || []).map((c) => [c.key, c.score])),
    followers: analysis.profile?.followers ?? 0,
    stars: analysis.stats?.totalStars ?? 0,
    repos: analysis.stats?.totalRepos ?? 0
  };
  const list = (s[key] || []).filter((e) => e.date !== today);
  list.push(entry);
  list.sort((a, b) => (a.date < b.date ? -1 : 1));
  s[key] = list.slice(-MAX_ENTRIES);
  scheduleWrite();
  return s[key];
}

function getHistory(login) {
  return load()[login.toLowerCase()] || [];
}

module.exports = { recordSnapshot, getHistory };
