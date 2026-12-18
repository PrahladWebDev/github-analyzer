import { themeColor, useThemeVersion } from '../theme';
import { SectionTitle } from './Icon';

const PALETTE_TOKENS = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-6', 'chart-7', 'chart-8'];

// Year by year: the main language, what kind of work it suggests, and a
// small bar of every language used that year.
export default function TechEvolutionTimeline({ techEvolution }) {
  useThemeVersion();
  if (!techEvolution || techEvolution.length < 2) return null;

  // Same colour for the same language in every year.
  const langOrder = [...new Set(techEvolution.flatMap((s) => s.languageSpread.map((l) => l.language)))];
  const colorOf = (lang) => themeColor(PALETTE_TOKENS[langOrder.indexOf(lang) % PALETTE_TOKENS.length]);

  return (
    <div className="card h-full">
      <SectionTitle icon="layers" hint="Main language per year, from when repos were created.">
        Tech evolution
      </SectionTitle>
      <ol className="timeline">
        {[...techEvolution].reverse().map((step) => (
          <li key={step.year} className="timeline-item">
            <span className="timeline-dot timeline-dot-plain" aria-hidden="true" style={{ backgroundColor: colorOf(step.language) }} />
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-xs text-gray-500 tabular-nums">{step.year}</span>
              <span className="font-semibold text-sm">{step.language}</span>
              <span className="text-xs text-gray-400">{step.category}</span>
            </div>
            <div className="flex h-1.5 rounded-full overflow-hidden mt-1.5 max-w-xs bg-inset" aria-hidden="true">
              {step.languageSpread.map((l) => (
                <div
                  key={l.language}
                  title={`${l.language}: ${l.count}`}
                  style={{ width: `${(l.count / step.repoCount) * 100}%`, backgroundColor: colorOf(l.language) }}
                  className="h-full border-r border-panel last:border-r-0"
                />
              ))}
            </div>
            <div className="text-[11px] text-gray-500 mt-1">
              {step.repoCount} repo{step.repoCount === 1 ? '' : 's'}
              {step.languageSpread.length > 1 && ` · also ${step.languageSpread.slice(1, 4).map((l) => l.language).join(', ')}`}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
