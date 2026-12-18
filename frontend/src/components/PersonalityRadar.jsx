import { Radar } from 'react-chartjs-2';
import { themeColor, useThemeVersion } from '../theme';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip
} from 'chart.js';
import { SectionTitle } from './Icon';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip);

const gradeToScore = { A: 100, B: 80, C: 60, D: 40, F: 20 };

export default function PersonalityRadar({ stats, commitTimes }) {
  useThemeVersion();
  const metrics = [
    { label: 'Open Source', value: Math.min(100, stats.openSourceScore) },
    { label: 'Documentation', value: gradeToScore[stats.documentationGrade] ?? 20 },
    { label: 'Night Owl', value: commitTimes?.nightOwlRatio ?? 0 },
    { label: 'Early Bird', value: commitTimes?.earlyBirdRatio ?? 0 },
    { label: 'Weekend Warrior', value: commitTimes?.weekendRatio ?? 0 },
    { label: 'Bug Hunting', value: Math.min(100, stats.bugFixRatio ?? 0) }
  ];

  const data = {
    labels: metrics.map((m) => m.label),
    datasets: [
      {
        data: metrics.map((m) => m.value),
        backgroundColor: themeColor('color-accent', 0.2),
        borderColor: themeColor('color-accent'),
        pointBackgroundColor: themeColor('color-accent2'),
        pointBorderColor: themeColor('color-panel'),
        borderWidth: 2
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      r: {
        min: 0,
        max: 100,
        angleLines: { color: themeColor('color-border') },
        grid: { color: themeColor('color-border') },
        pointLabels: { color: themeColor('gray-300'), font: { size: 11 } },
        ticks: { display: false, stepSize: 25 }
      }
    }
  };

  return (
    <div className="card h-full">
      <SectionTitle icon="radar">Personality radar</SectionTitle>
      <div style={{ height: 260 }}>
        <Radar data={data} options={options} />
      </div>
    </div>
  );
}
