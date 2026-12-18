import { Doughnut } from 'react-chartjs-2';
import { themeColor, useThemeVersion } from '../theme';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { SectionTitle } from './Icon';

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE_TOKENS = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-6', 'chart-7', 'chart-8'];

export default function LanguageChart({ languages }) {
  useThemeVersion();
  const PALETTE = PALETTE_TOKENS.map((t) => themeColor(t));
  if (!languages.length) {
    return (
      <div className="card">
        <SectionTitle icon="pie">Languages</SectionTitle>
        <p className="text-gray-500 text-sm">No language data found for this user's repos.</p>
      </div>
    );
  }

  const top = languages.slice(0, 8);
  const data = {
    labels: top.map((l) => l.language),
    datasets: [
      {
        data: top.map((l) => l.percentage),
        backgroundColor: PALETTE,
        borderColor: themeColor('color-panel'),
        borderWidth: 3
      }
    ]
  };

  return (
    <div className="card h-full">
      <SectionTitle icon="pie">Languages</SectionTitle>
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="w-48 h-48 shrink-0">
          <Doughnut
            data={data}
            options={{
              plugins: { legend: { display: false } },
              cutout: '60%'
            }}
          />
        </div>
        <ul className="text-sm space-y-1 w-full">
          {top.map((l, i) => (
            <li key={l.language} className="flex justify-between">
              <span className="flex items-center gap-2">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
                />
                {l.language}
              </span>
              <span className="text-gray-400">{l.percentage}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
