import { useEffect, useRef, useState } from 'react';
import { analyzeUser, getAISummary, extractErrorMessage } from './api';
import ProfileCard from './components/ProfileCard';
import BadgeList from './components/BadgeList';
import LanguageChart from './components/LanguageChart';
import CommitHeatmap from './components/CommitHeatmap';
import CommitActivityChart from './components/CommitActivityChart';
import PersonalityRadar from './components/PersonalityRadar';
import RepoInsights from './components/RepoInsights';
import CareerTimeline from './components/CareerTimeline';
import ScoreCard from './components/ScoreCard';
import TechEvolutionTimeline from './components/TechEvolutionTimeline';
import AISummary from './components/AISummary';
import CompareView from './components/CompareView';
import ShareSummary from './components/ShareSummary';
import ExportImageButton from './components/ExportImageButton';
import ExportPDFButton from './components/ExportPDFButton';
import ThemeToggle from './components/ThemeToggle';
import ProgressLoader from './components/ProgressLoader';
import RecentSearches, { addRecentSearch } from './components/RecentSearches';
import ThreeBackground from './components/ThreeBackground';
import PWAStatus from './components/PWAStatus';
// A handful of well-known accounts to seed the autocomplete dropdown before
// the user has any recent searches of their own.
const SUGGESTED_USERS = ['torvalds', 'gaearon', 'sindresorhus', 'tj', 'JakeWharton'];

// Parses a username out of a /profile/<username> path, else null.
function usernameFromPath(pathname) {
  const match = pathname.match(/^\/profile\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export default function App() {
  const [username, setUsername] = useState('');
  const [data, setData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [error, setError] = useState(null);
  const [showCompare, setShowCompare] = useState(false);
  const [recentRefreshKey, setRecentRefreshKey] = useState(0);
  const reportRef = useRef(null);

  async function runSearch(name, { updateUrl = true } = {}) {
    if (!name) return;

    setLoading(true);
    setError(null);
    setData(null);
    setSummary(null);

    try {
      const analysis = await analyzeUser(name);
      setData(analysis);
      addRecentSearch(name);
      setRecentRefreshKey((k) => k + 1);
      if (updateUrl) {
        const path = `/profile/${encodeURIComponent(analysis.profile.login)}`;
        if (window.location.pathname !== path) {
          window.history.pushState({ username: analysis.profile.login }, '', path);
        }
      }
      setLoadingSummary(true);
      getAISummary(name)
        .then(setSummary)
        .catch(() => setSummary(null))
        .finally(() => setLoadingSummary(false));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // On first load, deep-link straight into a shared /profile/<username> URL.
  // On back/forward navigation, re-run (or clear) the search to match the URL.
  useEffect(() => {
    const initial = usernameFromPath(window.location.pathname);
    if (initial) {
      setUsername(initial);
      runSearch(initial, { updateUrl: false });
    }

    function handlePopState() {
      const name = usernameFromPath(window.location.pathname);
      if (name) {
        setUsername(name);
        runSearch(name, { updateUrl: false });
      } else {
        setData(null);
        setSummary(null);
        setUsername('');
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    runSearch(username.trim());
  }

  function handleRecentSelect(name) {
    setUsername(name);
    runSearch(name);
  }

  return (
    <div className="min-h-screen relative">
      <ThreeBackground />

      <header>
        <div className="max-w-4xl mx-auto px-4 pt-10 pb-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">GitHub Personality Analyzer</h1>
            <p className="text-gray-400 text-sm sm:text-[1rem] mt-2">Enter a username to generate a developer personality report.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ThemeToggle />
            <button
              onClick={() => setShowCompare((v) => !v)}
              className="text-sm font-medium bg-panel border border-border rounded-full px-4 py-2 shadow-soft hover:border-accent transition"
            >
              {showCompare ? 'Back to analysis' : '⚔️ Compare mode'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-5">
        {showCompare ? (
          <CompareView />
        ) : (
          <>
            <form onSubmit={handleSearch} className="flex items-center gap-2 p-1.5 bg-panel border border-border rounded-full shadow-soft focus-within:border-accent transition">
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. torvalds"
                list="username-suggestions"
                autoComplete="off"
                className="bg-transparent px-5 py-2.5 flex-1 min-w-0 focus:outline-none"
              />
              <datalist id="username-suggestions">
                {SUGGESTED_USERS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
              <button
                type="submit"
                disabled={loading}
                className="bg-accent text-onaccent font-semibold rounded-full px-7 py-2.5 hover:opacity-90 transition disabled:opacity-50"
              >
                {loading ? 'Analyzing…' : 'Analyze'}
              </button>
            </form>

            <RecentSearches onSelect={handleRecentSelect} refreshKey={recentRefreshKey} />

            <ProgressLoader active={loading} label="Analyzing profile" />

            {error && (
              <div className="card border-danger/30 bg-danger/10 text-danger text-sm">{error}</div>
            )}

            {data && (
              <div className="space-y-5" ref={reportRef}>
                <div className="fade-in-up">
                  <ProfileCard profile={data.profile} stats={data.stats} />
                </div>
                <div className="flex flex-wrap justify-end gap-2 -mt-2">
                  <ShareSummary data={data} />
                  <ExportImageButton targetRef={reportRef} filename={`${data.profile.login}-github-personality`} />
                  <ExportPDFButton data={data} summary={summary} />
                </div>
                <div className="fade-in-up"><ScoreCard scorecard={data.scorecard} /></div>
                <div className="fade-in-up"><BadgeList badges={data.badges} stats={data.stats} /></div>
                <div className="fade-in-up"><AISummary username={data.profile.login} summary={summary} loadingSummary={loadingSummary} /></div>
                <div className="fade-in-up"><TechEvolutionTimeline techEvolution={data.techEvolution} /></div>
                <div className="fade-in-up">
                  <CareerTimeline profile={data.profile} timeline={data.timeline} topRepos={data.topRepos} stats={data.stats} />
                </div>
                <div className="grid md:grid-cols-2 gap-5 fade-in-up">
                  <LanguageChart languages={data.languages} />
                  <PersonalityRadar stats={data.stats} commitTimes={data.commitTimes} />
                </div>
                <div className="grid md:grid-cols-2 gap-5 fade-in-up">
                  <CommitHeatmap heatmap={data.heatmap} />
                  <CommitActivityChart commitTimes={data.commitTimes} />
                </div>
                <div className="fade-in-up"><RepoInsights repos={data.topRepos} timeline={data.timeline} /></div>
              </div>
            )}

            {!data && !loading && !error && (
              <div className="text-center py-16">
                <div className="text-4xl font-extrabold text-accent tracking-tight mb-2">{'</>'}</div>
                <div className="text-lg font-bold">Read any developer&apos;s story</div>
                <p className="text-gray-400 text-sm mt-1">Search a GitHub username above to get started.</p>
              </div>
            )}
          </>
        )}
      </main>
      <PWAStatus />
    </div>
  );
}
