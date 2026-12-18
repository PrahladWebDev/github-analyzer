import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js';
import { themeColor, useThemeVersion } from '../theme';
import { SectionTitle } from './Icon';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

const LABELS = {
  codeQuality: 'Code Quality',
  consistency: 'Consistency',
  learning: 'Learning',
  collaboration: 'Collaboration',
  activity: 'Activity',
  complexity: 'Complexity'
};

function fmtDate(d) {
  return new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ProgressHistory({ history }) {
  useThemeVersion();
  const list = history || [];

  if (list.length < 2) {
    return (
      <div className="card h-full">
        <SectionTitle icon="trend">Progress over time</SectionTitle>
        <p className="text-gray-400 text-sm leading-relaxed">
          Today’s score is saved. Check this profile again in a few days or weeks and this card will show how each score changed.
        </p>
      </div>
    );
  }

  const first = list[0];
  const last = list[list.length - 1];
  const delta = (last.overall ?? 0) - (first.overall ?? 0);
  const changes = Object.keys(LABELS)
    .map((k) => ({ key: k, label: LABELS[k], diff: (last.categories?.[k] ?? 0) - (first.categories?.[k] ?? 0) }))
    .filter((c) => c.diff !== 0)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
    .slice(0, 4);

  const data = {
    labels: list.map((e) => new Date(`${e.date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })),
    datasets: [
      {
        data: list.map((e) => e.overall),
        borderColor: themeColor('color-accent'),
        backgroundColor: themeColor('color-accent', 0.12),
        fill: true,
        tension: 0.35,
        pointRadius: list.length > 20 ? 0 : 3,
        pointBackgroundColor: themeColor('color-accent'),
        borderWidth: 2
      }
    ]
  };
  const muted = themeColor('gray-400');
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: muted, font: { size: 10 }, maxTicksLimit: 6, maxRotation: 0 }, grid: { display: false } },
      y: { suggestedMin: Math.max(0, Math.min(...list.map((e) => e.overall)) - 10), suggestedMax: 100, ticks: { color: muted, font: { size: 10 } }, grid: { color: themeColor('color-border') } }
    }
  };

  return (
    <div className="card h-full">
      <SectionTitle icon="trend" hint={`Since ${fmtDate(first.date)} · ${list.length} checks`}>
        Progress over time
      </SectionTitle>
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-extrabold tabular-nums">
          {first.overall} → {last.overall}
        </span>
        <span className={`text-sm font-semibold ${delta > 0 ? 'text-accent2' : delta < 0 ? 'text-danger' : 'text-gray-500'}`}>
          {delta > 0 ? `+${delta}` : delta === 0 ? 'no change' : delta}
        </span>
      </div>
      <div style={{ height: 130 }} className="mt-3">
        <Line data={data} options={options} />
      </div>
      {changes.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-gray-400">
          {changes.map((c) => (
            <li key={c.key}>
              {c.label} <span className={c.diff > 0 ? 'text-accent2 font-semibold' : 'text-danger font-semibold'}>{c.diff > 0 ? `+${c.diff}` : c.diff}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
