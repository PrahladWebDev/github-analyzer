import Icon, { SectionTitle } from './Icon';

const CATEGORY_LABELS = {
  codeQuality: 'Code Quality',
  consistency: 'Consistency',
  learning: 'Learning',
  collaboration: 'Collaboration',
  activity: 'Activity',
  complexity: 'Project Complexity'
};

export default function ImprovementPlan({ plan, login }) {
  if (!plan || plan.length === 0) {
    return (
      <div className="card">
        <SectionTitle icon="target">Improvement plan</SectionTitle>
        <p className="text-gray-400 text-sm">Nothing obvious to fix — the basics are all in place.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <SectionTitle icon="target" hint={`Steps that would lift @${login}'s weakest scores first. Each one names the exact repos.`}>
        Improvement plan
      </SectionTitle>
      <ol className="grid md:grid-cols-2 gap-3">
        {plan.map((step, i) => (
          <li key={step.id} className="bg-inset border border-border rounded-2xl p-4 flex gap-3">
            <span className="step-num" aria-hidden="true">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-sm">{step.title}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <span className="text-[11px] text-gray-500">{CATEGORY_LABELS[step.category] || step.category}</span>
                {step.impact && <span className="text-[11px] font-semibold text-accent2">{step.impact}</span>}
              </div>
              <p className="text-gray-400 text-sm mt-1.5 leading-relaxed">{step.detail}</p>
              {step.items.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {step.items.map((it) => (
                    <a
                      key={it.name}
                      href={it.url}
                      target="_blank"
                      rel="noreferrer"
                      className="chip hover:border-accent hover:text-accent transition"
                    >
                      {it.name} <Icon name="external" size={12} />
                    </a>
                  ))}
                  {step.more > 0 && <span className="chip text-gray-500">+{step.more} more</span>}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
