import Icon from './Icon';

const EXAMPLES = ['torvalds', 'gaearon', 'sindresorhus', 'yyx990803', 'PrahladWebDev'];

// A static picture of what a report looks like (no real person's data), plus
// example names to try and the other modes.
function SamplePreview() {
  const heat = Array.from({ length: 7 * 16 }, (_, i) => {
    const v = (Math.imul(i + 7, 2654435761) >>> 0) % 100;
    const busier = Math.floor(i / 7) > 9 ? 12 : 0; // recent weeks a bit busier
    const x = v + busier;
    return x < 30 ? 0 : x < 58 ? 1 : x < 80 ? 2 : x < 95 ? 3 : 4;
  });
  return (
    <div className="card relative sample-card" aria-hidden="true">
      <span className="absolute -top-3 left-6 text-[11px] text-gray-500 bg-panel border border-border rounded-full px-2.5 py-0.5">Sample report</span>
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-inset border border-border" />
        <div className="flex-1">
          <div className="h-3.5 w-32 rounded-full bg-ink/80" />
          <div className="h-2.5 w-20 rounded-full bg-accent/70 mt-2" />
        </div>
        <svg width="66" height="66" viewBox="0 0 66 66" className="-rotate-90">
          <circle cx="33" cy="33" r="27" fill="none" stroke="rgb(var(--color-inset))" strokeWidth="7" />
          <circle cx="33" cy="33" r="27" fill="none" stroke="rgb(var(--color-accent))" strokeWidth="7" strokeLinecap="round" strokeDasharray="169.6" strokeDashoffset="30" />
        </svg>
      </div>
      <div className="mt-4 text-xs text-gray-500">Developer archetype</div>
      <div className="font-bold">Full-Stack Builder</div>
      <div className="grid gap-[3px] mt-4" style={{ gridTemplateColumns: 'repeat(16, 1fr)', gridAutoFlow: 'column', gridTemplateRows: 'repeat(7, 1fr)' }}>
        {heat.map((l, i) => (
          <span key={i} className="aspect-square rounded-[3px]" style={{ backgroundColor: `rgb(var(--heat-${l}))` }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5 mt-4">
        {['Night Owl', 'Consistent Committer', 'Experimenter'].map((b) => (
          <span key={b} className="chip">{b}</span>
        ))}
      </div>
    </div>
  );
}

export default function HomeEmpty({ onPick, onMode }) {
  return (
    <div className="grid md:grid-cols-[1.1fr_1fr] gap-8 items-center py-6 md:py-10">
      <div>
        <h2 className="text-3xl md:text-[2.6rem] leading-[1.08] font-extrabold tracking-tight">Read any developer’s story from their GitHub.</h2>
        <p className="text-gray-400 mt-4 max-w-md leading-relaxed">
          Score, archetype, a full year of contributions, role fit and a step-by-step plan to improve — from public data, in about ten seconds.
        </p>
        <div className="mt-6">
          <div className="text-xs text-gray-500 mb-2">Try one</div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((u) => (
              <button key={u} onClick={() => onPick(u)} className="chip hover:border-accent hover:text-accent transition text-sm px-3 py-1.5">
                @{u}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-8 grid sm:grid-cols-3 gap-2">
          {[
            ['compare', 'compare', 'Compare two', 'Side by side, with a winner per score.'],
            ['team', 'building', 'Team report', 'Any organisation’s languages and people.'],
            ['recruiter', 'users', 'Recruiter mode', 'Rank up to 10 profiles, export CSV.']
          ].map(([mode, icon, title, text]) => (
            <button key={mode} onClick={() => onMode(mode)} className="text-left rounded-2xl border border-border p-3 hover:border-accent transition bg-panel/60">
              <Icon name={icon} className="text-accent" />
              <div className="font-semibold text-sm mt-2">{title}</div>
              <div className="text-xs text-gray-500 mt-0.5">{text}</div>
            </button>
          ))}
        </div>
      </div>
      <SamplePreview />
    </div>
  );
}
