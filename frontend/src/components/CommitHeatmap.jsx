import { useEffect, useRef } from 'react';
import { themeColor, useThemeVersion } from '../theme';
import { SectionTitle } from './Icon';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_ROWS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

function weekdayOf(date) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

// Four shades scaled to this person's own busiest day, like GitHub's graph.
function levelFor(count, max) {
  if (!count) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / max) * 4)));
}

// Builds week columns (Sunday → Saturday). Uses the full-year calendar when
// the backend has one, otherwise the ~90-day sample from public events.
function buildWeeks(heatmap, calendar) {
  if (calendar?.weeks?.length) {
    const today = new Date().toISOString().slice(0, 10);
    return calendar.weeks.map((w) => {
      const col = new Array(7).fill(null);
      w.forEach((d) => {
        if (d.date <= today) col[weekdayOf(d.date)] = d;
      });
      return col;
    });
  }
  const dayMap = new Map((heatmap?.days || []).map((d) => [d.date, d.count]));
  const end = new Date();
  const start = new Date(end);
  start.setDate(end.getDate() - 90);
  start.setDate(start.getDate() - start.getDay());
  const weeks = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = d.toISOString().slice(0, 10);
    if (d.getDay() === 0 || !weeks.length) weeks.push(new Array(7).fill(null));
    weeks[weeks.length - 1][d.getDay()] = { date: key, count: dayMap.get(key) || 0 };
  }
  return weeks;
}

function fmtDay(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export default function CommitHeatmap({ heatmap, calendar }) {
  useThemeVersion();
  const scrollRef = useRef(null);
  const weeks = buildWeeks(heatmap, calendar);
  const all = weeks.flat().filter(Boolean);
  const max = Math.max(1, ...all.map((d) => d.count));
  const colors = [0, 1, 2, 3, 4].map((l) => themeColor(`heat-${l}`));

  // On narrow screens the grid scrolls; start at the most recent weeks.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [weeks.length]);

  // Month label above the first week that starts in that month.
  const monthLabels = weeks.map((col, i) => {
    const first = col.find(Boolean);
    if (!first) return '';
    const m = Number(first.date.slice(5, 7)) - 1;
    const prev = i > 0 ? weeks[i - 1].find(Boolean) : null;
    const prevM = prev ? Number(prev.date.slice(5, 7)) - 1 : -1;
    return m !== prevM && first.date.slice(8, 10) <= '07' ? MONTHS[m] : '';
  });

  const stats = calendar
    ? [
        { label: 'Contributions in the last year', value: calendar.total.toLocaleString() },
        { label: 'Longest streak', value: `${calendar.longestStreak} day${calendar.longestStreak === 1 ? '' : 's'}` },
        { label: 'Current streak', value: `${calendar.currentStreak} day${calendar.currentStreak === 1 ? '' : 's'}` },
        { label: 'Active days', value: `${calendar.activeDays}` }
      ]
    : [
        { label: 'Commits sampled (~90 days)', value: all.reduce((s, d) => s + d.count, 0) },
        { label: 'Longest streak', value: `${heatmap.longestStreak} day${heatmap.longestStreak === 1 ? '' : 's'}` }
      ];

  return (
    <div className="card">
      <SectionTitle
        icon="calendar"
        hint={
          calendar
            ? calendar.includesPrivate
              ? 'Full year, including your private contributions.'
              : 'Full year of public contributions.'
            : heatmap.note
        }
      >
        Contribution calendar
      </SectionTitle>

      <dl className="flex flex-wrap gap-x-8 gap-y-2 mb-4">
        {stats.map((s) => (
          <div key={s.label}>
            <dd className="text-xl font-extrabold tabular-nums">{s.value}</dd>
            <dt className="text-xs text-gray-500">{s.label}</dt>
          </div>
        ))}
      </dl>

      <div ref={scrollRef} className="overflow-x-auto pb-1">
        <div
          className="heat-grid"
          style={{ gridTemplateColumns: `1.9rem repeat(${weeks.length}, minmax(9px, 1fr))`, minWidth: calendar ? 620 : 0 }}
          role="img"
          aria-label={calendar ? `${calendar.total} contributions in the last year` : 'Recent commit activity'}
        >
          <span />
          {monthLabels.map((m, i) => (
            <span key={`m${i}`} className="heat-month">
              {m}
            </span>
          ))}
          {DAY_ROWS.map((label, row) => (
            <FragmentRow key={row} label={label} row={row} weeks={weeks} max={max} colors={colors} />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-xs text-gray-500">
        <span>
          {calendar?.busiestDay
            ? `Busiest day: ${fmtDay(calendar.busiestDay.date)} (${calendar.busiestDay.count})`
            : `Busiest day: ${max} commit${max === 1 ? '' : 's'}`}
        </span>
        <span className="flex items-center gap-1">
          Less
          {colors.map((c, i) => (
            <span key={i} className="w-2.5 h-2.5 rounded-[3px] inline-block" style={{ backgroundColor: c }} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

function FragmentRow({ label, row, weeks, max, colors }) {
  return (
    <>
      <span className="heat-day">{label}</span>
      {weeks.map((col, i) => {
        const d = col[row];
        if (!d) return <span key={i} />;
        return (
          <span
            key={d.date}
            className="heat-cell"
            title={`${d.count} contribution${d.count === 1 ? '' : 's'} on ${fmtDay(d.date)}`}
            style={{ backgroundColor: colors[levelFor(d.count, max)] }}
          />
        );
      })}
    </>
  );
}
