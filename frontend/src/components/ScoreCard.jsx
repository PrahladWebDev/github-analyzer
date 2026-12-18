import { useMounted } from '../motion';
import { SectionTitle } from './Icon';

function scoreColor(score) {
  if (score >= 80) return 'text-accent2';
  if (score >= 60) return 'text-info';
  if (score >= 40) return 'text-warn';
  return 'text-danger';
}

function barColor(score) {
  if (score >= 80) return 'bg-accent2';
  if (score >= 60) return 'bg-info';
  if (score >= 40) return 'bg-warn';
  return 'bg-danger';
}

// The six category scores. The overall ring lives in the hero card; here the
// bars fill one after another, once, when the report opens.
export default function ScoreCard({ scorecard }) {
  const mounted = useMounted(250);
  if (!scorecard) return null;
  const { categories, explanation } = scorecard;

  return (
    <div className="card h-full">
      <SectionTitle icon="bars">Score breakdown</SectionTitle>
      <div className="space-y-3">
        {categories.map((c, i) => (
          <div key={c.key} title={`${c.label}: ${c.score}/100`}>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-300">{c.label}</span>
              <span className={`font-semibold tabular-nums ${scoreColor(c.score)}`}>{c.score}</span>
            </div>
            <div className="h-2 rounded-full bg-inset overflow-hidden">
              <div
                className={`h-full rounded-full bar-fill ${barColor(c.score)}`}
                style={{ width: mounted ? `${c.score}%` : '0%', transitionDelay: `${i * 90}ms` }}
              />
            </div>
          </div>
        ))}
      </div>
      {explanation && <p className="text-gray-400 text-sm mt-5 border-t border-border pt-4 leading-relaxed">{explanation}</p>}
    </div>
  );
}
