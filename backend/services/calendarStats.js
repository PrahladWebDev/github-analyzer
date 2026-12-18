const DAY_MS = 1000 * 60 * 60 * 24;

/**
 * Turns the GraphQL contribution calendar into the numbers the UI and the
 * "Wrapped" story need. Every figure is counted from real calendar days.
 */
function summarizeCalendar(calendar) {
  if (!calendar || !Array.isArray(calendar.weeks)) return null;
  const today = new Date().toISOString().slice(0, 10);
  const days = calendar.weeks.flat().filter((d) => d.date <= today);
  if (!days.length) return null;

  let longestStreak = 0;
  let run = 0;
  days.forEach((d) => {
    run = d.count > 0 ? run + 1 : 0;
    longestStreak = Math.max(longestStreak, run);
  });

  // Current streak: count back from today (today itself may still be empty).
  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].count > 0) currentStreak += 1;
    else if (i === days.length - 1) continue;
    else break;
  }

  const busiestDay = days.reduce((best, d) => (d.count > best.count ? d : best), days[0]);

  const monthMap = {};
  const weekdayTotals = new Array(7).fill(0);
  days.forEach((d) => {
    const m = d.date.slice(0, 7);
    monthMap[m] = (monthMap[m] || 0) + d.count;
    weekdayTotals[new Date(`${d.date}T00:00:00Z`).getUTCDay()] += d.count;
  });
  const months = Object.entries(monthMap)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => (a.month < b.month ? -1 : 1));
  const busiestMonth = months.reduce((best, m) => (m.count > best.count ? m : best), months[0]);
  const bestWeekday = weekdayTotals.indexOf(Math.max(...weekdayTotals));

  return {
    total: calendar.total,
    includesPrivate: calendar.includesPrivate,
    activeDays: days.filter((d) => d.count > 0).length,
    totalDays: days.length,
    longestStreak,
    currentStreak,
    busiestDay: busiestDay.count > 0 ? busiestDay : null,
    busiestMonth: busiestMonth && busiestMonth.count > 0 ? busiestMonth : null,
    months,
    weekdayTotals,
    bestWeekday: Math.max(...weekdayTotals) > 0 ? bestWeekday : null,
    from: days[0].date,
    to: days[days.length - 1].date,
    weeks: calendar.weeks
  };
}

module.exports = { summarizeCalendar, DAY_MS };
