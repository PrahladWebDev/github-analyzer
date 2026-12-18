import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { useCountUp, prefersReducedMotion } from '../motion';
import { exportElementAsImage } from './ExportImageButton';
import { themeColor } from '../theme';

const SLIDE_MS = 6000;
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];

function plain(s) {
  return String(s || '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim();
}

function BigNumber({ value, suffix = '' }) {
  const shown = useCountUp(value, 1100);
  return (
    <span className="wrapped-number tabular-nums">
      {shown.toLocaleString()}
      {suffix}
    </span>
  );
}

// Builds only the slides the data can honestly support.
function buildSlides(data) {
  const { profile, calendar, heatmap, commitTimes, languages, topRepos, scorecard, stats } = data;
  const first = (profile.name || profile.login).split(' ')[0];
  const slides = [];

  slides.push({
    key: 'intro',
    tone: 'accent',
    render: () => (
      <>
        <img src={profile.avatarUrl} alt="" className="w-28 h-28 rounded-[32px] border-4 border-white/30 object-cover" crossOrigin="anonymous" />
        <p className="wrapped-kicker mt-8">Developer Wrapped</p>
        <h2 className="wrapped-title">{first}’s year on GitHub</h2>
        <p className="wrapped-sub">Tap the right side to go on.</p>
      </>
    )
  });

  if (calendar) {
    slides.push({
      key: 'total',
      tone: 'panel',
      render: () => (
        <>
          <p className="wrapped-kicker">In the last 12 months you made</p>
          <BigNumber value={calendar.total} />
          <p className="wrapped-title-sm">contributions</p>
          <p className="wrapped-sub">
            on {calendar.activeDays} different days{calendar.includesPrivate ? ', private work included' : ''}.
          </p>
        </>
      )
    });
  } else if (commitTimes?.totalSampledPushes) {
    slides.push({
      key: 'total',
      tone: 'panel',
      render: () => (
        <>
          <p className="wrapped-kicker">In the last ~90 days you pushed</p>
          <BigNumber value={commitTimes.totalSampledPushes} />
          <p className="wrapped-title-sm">times to public repos</p>
        </>
      )
    });
  }

  if (calendar?.busiestMonth) {
    const [y, m] = calendar.busiestMonth.month.split('-').map(Number);
    const maxMonth = Math.max(...calendar.months.map((x) => x.count), 1);
    slides.push({
      key: 'month',
      tone: 'inset',
      render: () => (
        <>
          <p className="wrapped-kicker">Your busiest month was</p>
          <h2 className="wrapped-title">{MONTH_NAMES[m - 1]} {y}</h2>
          <p className="wrapped-sub">{calendar.busiestMonth.count} contributions that month.</p>
          <div className="flex items-end gap-1.5 h-28 mt-8 w-full max-w-[18rem]" aria-hidden="true">
            {calendar.months.slice(-12).map((mo) => (
              <div
                key={mo.month}
                className="flex-1 rounded-t-md wrapped-bar"
                style={{
                  height: `${Math.max(4, (mo.count / maxMonth) * 100)}%`,
                  backgroundColor: mo.month === calendar.busiestMonth.month ? themeColor('color-accent') : themeColor('color-border')
                }}
              />
            ))}
          </div>
        </>
      )
    });
  }

  const streak = calendar?.longestStreak ?? heatmap?.longestStreak ?? 0;
  if (streak > 0) {
    slides.push({
      key: 'streak',
      tone: 'accent',
      render: () => (
        <>
          <p className="wrapped-kicker">Your longest streak</p>
          <BigNumber value={streak} />
          <p className="wrapped-title-sm">day{streak === 1 ? '' : 's'} in a row</p>
          {calendar && calendar.currentStreak > 0 && <p className="wrapped-sub">You are on a {calendar.currentStreak}-day streak right now.</p>}
        </>
      )
    });
  }

  if (commitTimes?.totalSampledPushes) {
    const { nightOwlRatio, earlyBirdRatio, weekendRatio } = commitTimes;
    let persona = 'a daytime coder';
    if (nightOwlRatio >= 35 && nightOwlRatio >= earlyBirdRatio) persona = 'a night owl';
    else if (earlyBirdRatio >= 35) persona = 'an early bird';
    slides.push({
      key: 'rhythm',
      tone: 'panel',
      render: () => (
        <>
          <p className="wrapped-kicker">When you code</p>
          <h2 className="wrapped-title">You are {persona}</h2>
          <div className="grid grid-cols-3 gap-3 mt-8 w-full max-w-xs">
            {[
              ['Late night', nightOwlRatio],
              ['Morning', earlyBirdRatio],
              ['Weekends', weekendRatio]
            ].map(([label, v]) => (
              <div key={label} className="rounded-2xl border border-border py-3">
                <div className="text-2xl font-extrabold tabular-nums">{v}%</div>
                <div className="text-xs text-gray-500">{label}</div>
              </div>
            ))}
          </div>
          {calendar?.bestWeekday != null && <p className="wrapped-sub mt-6">Your best day is {WEEKDAYS[calendar.bestWeekday]}.</p>}
        </>
      )
    });
  }

  if (languages.length) {
    const top = languages.slice(0, 4);
    const tokens = ['chart-1', 'chart-2', 'chart-3', 'chart-4'];
    slides.push({
      key: 'language',
      tone: 'inset',
      render: () => (
        <>
          <p className="wrapped-kicker">Your top language</p>
          <h2 className="wrapped-title">{top[0].language}</h2>
          <p className="wrapped-sub">{top[0].percentage}% of your repos.</p>
          <ul className="w-full max-w-xs mt-8 space-y-2.5 text-left">
            {top.map((l, i) => (
              <li key={l.language}>
                <div className="flex justify-between text-sm">
                  <span>{l.language}</span>
                  <span className="tabular-nums text-gray-500">{l.percentage}%</span>
                </div>
                <div className="h-2 rounded-full bg-panel mt-1 overflow-hidden">
                  <div className="h-full rounded-full wrapped-bar-x" style={{ width: `${l.percentage}%`, backgroundColor: themeColor(tokens[i]) }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )
    });
  }

  const best = topRepos?.[0];
  if (best && best.stars > 0) {
    slides.push({
      key: 'repo',
      tone: 'panel',
      render: () => (
        <>
          <p className="wrapped-kicker">Your most-starred repo</p>
          <h2 className="wrapped-title break-all">{best.name}</h2>
          {best.description && <p className="wrapped-sub">{best.description}</p>}
          <div className="flex gap-6 mt-8">
            <div>
              <BigNumber value={best.stars} />
              <div className="text-sm text-gray-500">stars</div>
            </div>
          </div>
          <p className="wrapped-sub">{stats.totalStars.toLocaleString()} stars across all your repos.</p>
        </>
      )
    });
  }

  if (scorecard) {
    slides.push({
      key: 'archetype',
      tone: 'accent',
      final: true,
      render: () => (
        <>
          <p className="wrapped-kicker">Your developer archetype</p>
          <h2 className="wrapped-title">{plain(scorecard.archetype?.name)}</h2>
          <p className="wrapped-sub">{scorecard.archetype?.description}</p>
          <div className="mt-8 flex flex-col items-center">
            <BigNumber value={scorecard.overall} />
            <div className="text-sm opacity-80">profile score out of 100</div>
          </div>
          <p className="wrapped-foot">{window.location.host}/profile/{profile.login}</p>
        </>
      )
    });
  }

  return slides;
}

export default function WrappedStory({ data, onClose, onOpenCard }) {
  const slides = useMemo(() => buildSlides(data), [data]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [saving, setSaving] = useState(false);
  const slideRef = useRef(null);
  const holdRef = useRef(false);
  const slide = slides[index];
  const last = index === slides.length - 1;

  const next = useCallback(() => {
    setElapsed(0);
    setIndex((i) => Math.min(slides.length - 1, i + 1));
  }, [slides.length]);
  const prev = useCallback(() => {
    setElapsed(0);
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  // Auto-advance, paused while holding, paused manually, or on the last slide.
  useEffect(() => {
    if (paused || last) return undefined;
    let raf;
    let lastTs = performance.now();
    const tick = (ts) => {
      if (!holdRef.current) setElapsed((e) => e + (ts - lastTs));
      lastTs = ts;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, last, index]);

  useEffect(() => {
    if (elapsed >= SLIDE_MS) next();
  }, [elapsed, next]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [next, prev, onClose]);

  async function saveSlide() {
    if (!slideRef.current) return;
    setSaving(true);
    try {
      await exportElementAsImage(slideRef.current, `${data.profile.login}-wrapped-${slide.key}`);
    } catch {
      /* ignore — the button simply re-enables */
    } finally {
      setSaving(false);
    }
  }

  function onTap(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width / 3) prev();
    else next();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-0 sm:p-6" role="dialog" aria-modal="true" aria-label="Developer Wrapped">
      <div className="relative w-full h-full sm:h-[min(88vh,780px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[28px] overflow-hidden flex flex-col">
        {/* progress */}
        <div className="absolute top-0 inset-x-0 z-20 flex gap-1 px-3 pt-3">
          {slides.map((s, i) => (
            <div key={s.key} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
              <div
                className="h-full bg-white"
                style={{ width: i < index ? '100%' : i === index ? `${last ? 100 : Math.min(100, (elapsed / SLIDE_MS) * 100)}%` : '0%' }}
              />
            </div>
          ))}
        </div>
        <div className="absolute top-5 inset-x-0 z-20 flex justify-end gap-1 px-3">
          <button onClick={() => setPaused((p) => !p)} className="wrapped-ctrl" aria-label={paused ? 'Play' : 'Pause'}>
            <Icon name={paused ? 'play' : 'pause'} size={18} />
          </button>
          <button onClick={onClose} className="wrapped-ctrl" aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div
          ref={slideRef}
          key={slide.key}
          className={`wrapped-slide wrapped-${slide.tone} flex-1 flex flex-col items-center justify-center text-center px-8 pt-16 pb-24 select-none cursor-pointer ${prefersReducedMotion() ? '' : 'wrapped-enter'}`}
          onClick={onTap}
          onPointerDown={() => {
            holdRef.current = true;
          }}
          onPointerUp={() => {
            holdRef.current = false;
          }}
          onPointerLeave={() => {
            holdRef.current = false;
          }}
        >
          {slide.render()}
        </div>

        <div className="absolute bottom-0 inset-x-0 z-20 flex items-center justify-between gap-2 px-4 pb-4">
          <button onClick={prev} disabled={index === 0} className="wrapped-ctrl disabled:opacity-30" aria-label="Previous slide">
            <Icon name="chevronLeft" size={20} />
          </button>
          <div className="flex gap-2">
            <button onClick={saveSlide} disabled={saving} className="wrapped-pill">
              <Icon name="download" size={16} /> {saving ? 'Saving…' : 'Save slide'}
            </button>
            {slide.final && onOpenCard && (
              <button onClick={onOpenCard} className="wrapped-pill">
                <Icon name="card" size={16} /> README card
              </button>
            )}
          </div>
          <button onClick={next} disabled={last} className="wrapped-ctrl disabled:opacity-30" aria-label="Next slide">
            <Icon name="chevronRight" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
