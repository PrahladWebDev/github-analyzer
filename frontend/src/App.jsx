import { useCallback, useEffect, useRef, useState } from 'react';
import { analyzeUser, getAISummary, extractErrorMessage } from './api';
import { captureTokenFromUrl } from './auth';
import HeroCard from './components/HeroCard';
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
import ShareMenu from './components/ShareMenu';
import ThemeToggle from './components/ThemeToggle';
import ProgressLoader from './components/ProgressLoader';
import RecentSearches, { addRecentSearch } from './components/RecentSearches';
import ThreeBackground from './components/ThreeBackground';
import PWAStatus from './components/PWAStatus';
import RoleFit from './components/RoleFit';
import ImprovementPlan from './components/ImprovementPlan';
import ProgressHistory from './components/ProgressHistory';
import WrappedStory from './components/WrappedStory';
import ReadmeCardModal from './components/ReadmeCardModal';
import OrgView from './components/OrgView';
import RecruiterView from './components/RecruiterView';
import AuthButton from './components/AuthButton';
import HomeEmpty from './components/HomeEmpty';
import Icon, { LogoMark } from './components/Icon';

// A handful of well-known accounts to seed the autocomplete dropdown before
// the user has any recent searches of their own.
const SUGGESTED_USERS = ['torvalds', 'gaearon', 'sindresorhus', 'tj', 'JakeWharton'];

const MODES = [
  { id: 'profile', label: 'Developer', icon: 'user', path: '/' },
  { id: 'compare', label: 'Compare', icon: 'compare', path: '/compare' },
  { id: 'team', label: 'Team', icon: 'building', path: '/team' },
  { id: 'recruiter', label: 'Recruiter', icon: 'users', path: '/recruiter' }
];

// Reads the mode and name out of the address: /profile/<user>, /team/<org>,
// /compare, /recruiter, or / for the home page.
function parsePath(pathname) {
  let m = pathname.match(/^\/profile\/([^/]+)\/?$/);
  if (m) return { mode: 'profile', name: decodeURIComponent(m[1]) };
  m = pathname.match(/^\/team(?:\/([^/]+))?\/?$/);
  if (m) return { mode: 'team', name: m[1] ? decodeURIComponent(m[1]) : '' };
  if (/^\/compare\/?$/.test(pathname)) return { mode: 'compare', name: '' };
  if (/^\/recruiter\/?$/.test(pathname)) return { mode: 'recruiter', name: '' };
  return { mode: 'profile', name: '' };
}

// Pick up a sign-in token from the OAuth redirect before the first request.
const initialAuth = captureTokenFromUrl();

export default function App() {
  const initial = parsePath(window.location.pathname);
  const [mode, setMode] = useState(initial.mode);
  const [teamName, setTeamName] = useState(initial.mode === 'team' ? initial.name : '');
  const [username, setUsername] = useState('');
  const [data, setData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [error, setError] = useState(null);
  const [recentRefreshKey, setRecentRefreshKey] = useState(0);
  const [viewer, setViewer] = useState(null);
  const [showWrapped, setShowWrapped] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [authNotice, setAuthNotice] = useState(initialAuth.error ? 'GitHub sign-in did not finish. Please try again.' : null);
  const reportRef = useRef(null);
  const lastTeamRef = useRef(teamName);
  const onViewer = useCallback((v) => setViewer(v), []);

  function navigate(path, state = {}) {
    if (window.location.pathname !== path) window.history.pushState(state, '', path);
  }

  function switchMode(next) {
    setMode(next);
    if (next === 'profile') {
      navigate(data ? `/profile/${encodeURIComponent(data.profile.login)}` : '/');
    } else if (next === 'team') {
      const t = lastTeamRef.current;
      setTeamName(t);
      navigate(t ? `/team/${encodeURIComponent(t)}` : '/team');
    } else {
      navigate(MODES.find((m) => m.id === next).path);
    }
  }

  async function runSearch(name, { updateUrl = true } = {}) {
    if (!name) return;
    setMode('profile');
    setLoading(true);
    setError(null);
    setData(null);
    setSummary(null);

    try {
      const analysis = await analyzeUser(name);
      setData(analysis);
      addRecentSearch(analysis.profile.login);
      setRecentRefreshKey((k) => k + 1);
      if (updateUrl) navigate(`/profile/${encodeURIComponent(analysis.profile.login)}`, { username: analysis.profile.login });
      document.title = `${analysis.profile.name || analysis.profile.login} — GitHub Personality Analyzer`;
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

  // On first load, deep-link straight into a shared URL.
  // On back/forward navigation, re-run (or clear) to match the URL.
  useEffect(() => {
    if (initial.mode === 'profile' && initial.name) {
      setUsername(initial.name);
      runSearch(initial.name, { updateUrl: false });
    }

    function handlePopState() {
      const p = parsePath(window.location.pathname);
      setMode(p.mode);
      if (p.mode === 'profile') {
        if (p.name) {
          setUsername(p.name);
          runSearch(p.name, { updateUrl: false });
        } else {
          setData(null);
          setSummary(null);
          setUsername('');
          setError(null);
        }
      } else if (p.mode === 'team') {
        lastTeamRef.current = p.name;
        setTeamName(p.name);
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    runSearch(username.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').replace(/\/.*$/, ''));
  }

  function pickUser(name) {
    setUsername(name);
    runSearch(name);
  }

  function openTeam(org) {
    lastTeamRef.current = org;
    setTeamName(org);
    setMode('team');
    navigate(`/team/${encodeURIComponent(org)}`);
  }

  function goHome() {
    setMode('profile');
    setData(null);
    setSummary(null);
    setError(null);
    setUsername('');
    navigate('/');
    document.title = 'GitHub Personality Analyzer';
  }

  return (
    <div className="min-h-screen relative">
      <ThreeBackground />
      <a href="#main" className="skip-link">Skip to content</a>

      <header className="max-w-5xl mx-auto px-4 pt-6 sm:pt-8">
        <div className="flex items-center justify-between gap-3">
          <button onClick={goHome} className="flex items-center gap-3 text-left group" aria-label="GitHub Personality Analyzer — home">
            <LogoMark size={38} />
            <span className="leading-tight">
              <span className="block font-extrabold tracking-tight text-lg sm:text-xl group-hover:text-accent transition">GitHub Personality Analyzer</span>
              <span className="hidden sm:block text-xs text-gray-500">Developer reports from public GitHub data</span>
            </span>
          </button>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AuthButton onViewer={onViewer} />
          </div>
        </div>

        <nav className="mode-tabs mt-6" aria-label="Mode">
          {MODES.map((m) => (
            <button key={m.id} onClick={() => switchMode(m.id)} className={`mode-tab ${mode === m.id ? 'mode-tab-active' : ''}`} aria-current={mode === m.id ? 'page' : undefined}>
              <Icon name={m.icon} size={16} className="hidden sm:block" />
              {m.label}
            </button>
          ))}
        </nav>
      </header>

      <main id="main" className="max-w-5xl mx-auto px-4 pt-5 pb-16 space-y-5">
        {authNotice && (
          <div className="card py-3 flex items-center justify-between gap-3 text-sm">
            <span>{authNotice}</span>
            <button onClick={() => setAuthNotice(null)} className="icon-btn" aria-label="Dismiss">
              <Icon name="x" size={16} />
            </button>
          </div>
        )}

        {mode === 'compare' && <CompareView />}
        {mode === 'team' && <OrgView initialOrg={teamName} onOrgChange={(o) => {
              lastTeamRef.current = o;
              navigate(`/team/${encodeURIComponent(o)}`);
            }} />}
        {mode === 'recruiter' && <RecruiterView />}

        {mode === 'profile' && (
          <>
            <form onSubmit={handleSearch} className="search-bar">
              <Icon name="search" className="text-gray-500 ml-4" />
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="GitHub username, e.g. torvalds"
                aria-label="GitHub username"
                list="username-suggestions"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck="false"
                className="search-input"
              />
              <datalist id="username-suggestions">
                {SUGGESTED_USERS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
              <button type="submit" disabled={loading} className="btn-primary rounded-full px-6 sm:px-7 disabled:opacity-50">
                {loading ? 'Analyzing…' : 'Analyze'}
              </button>
            </form>

            <RecentSearches onSelect={pickUser} refreshKey={recentRefreshKey} />

            <ProgressLoader active={loading} label="Analyzing profile" />

            {error && <div className="card border-danger/30 bg-danger/10 text-danger text-sm">{error}</div>}

            {data && (
              <div className="space-y-5 report-in" ref={reportRef}>
                <HeroCard data={data} viewer={viewer} onOpenTeam={openTeam} />

                <div className="flex flex-wrap items-center justify-between gap-2" data-html2canvas-ignore="true">
                  <button onClick={() => setShowWrapped(true)} className="btn-primary">
                    <Icon name="play" size={17} /> Play year in review
                  </button>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => setShowCard(true)} className="btn-ghost">
                      <Icon name="card" size={16} /> README card
                    </button>
                    <ShareMenu data={data} summary={summary} reportRef={reportRef} />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <ScoreCard scorecard={data.scorecard} />
                  <RoleFit roleFit={data.roleFit} />
                </div>

                <ImprovementPlan plan={data.plan} login={data.profile.login} />

                <div className="grid md:grid-cols-2 gap-5">
                  <BadgeList badges={data.badges} stats={data.stats} />
                  <AISummary username={data.profile.login} summary={summary} loadingSummary={loadingSummary} />
                </div>

                <CommitHeatmap heatmap={data.heatmap} calendar={data.calendar} />

                {data.history?.length >= 2 ? (
                  <div className="grid md:grid-cols-2 gap-5">
                    <CommitActivityChart commitTimes={data.commitTimes} />
                    <ProgressHistory history={data.history} />
                  </div>
                ) : (
                  <CommitActivityChart commitTimes={data.commitTimes} />
                )}

                <div className="grid md:grid-cols-2 gap-5">
                  <LanguageChart languages={data.languages} />
                  <PersonalityRadar stats={data.stats} commitTimes={data.commitTimes} />
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <TechEvolutionTimeline techEvolution={data.techEvolution} />
                  <CareerTimeline profile={data.profile} timeline={data.timeline} topRepos={data.topRepos} stats={data.stats} />
                </div>

                <RepoInsights
                  repos={data.topRepos}
                  timeline={data.timeline}
                  owner={data.profile.login}
                  repoNames={data.repoNames}
                  languages={data.languages}
                />
              </div>
            )}

            {!data && !loading && !error && <HomeEmpty onPick={pickUser} onMode={switchMode} />}
          </>
        )}
      </main>

      {showWrapped && data && (
        <WrappedStory
          data={data}
          onClose={() => setShowWrapped(false)}
          onOpenCard={() => {
            setShowWrapped(false);
            setShowCard(true);
          }}
        />
      )}
      {showCard && data && <ReadmeCardModal login={data.profile.login} onClose={() => setShowCard(false)} />}
      <PWAStatus />
    </div>
  );
}
