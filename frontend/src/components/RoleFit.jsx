import { useMounted } from '../motion';
import Icon, { SectionTitle } from './Icon';

export default function RoleFit({ roleFit }) {
  const mounted = useMounted(350);
  if (!roleFit) return null;
  const { roles, topRole, skillsFound, skillsToLearn } = roleFit;
  const shown = roles.filter((r) => r.score > 0).slice(0, 6);

  return (
    <div className="card h-full">
      <SectionTitle icon="briefcase" hint="How well the public repos match each role, from languages, names and topics.">
        Role fit
      </SectionTitle>

      {shown.length === 0 ? (
        <p className="text-gray-500 text-sm">Not enough public repos to judge yet.</p>
      ) : (
        <div className="space-y-2.5">
          {shown.map((r, i) => (
            <div key={r.key} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm">
              <span className={r.key === topRole?.key ? 'font-semibold' : 'text-gray-300'}>{r.label}</span>
              <div className="h-2 rounded-full bg-inset overflow-hidden">
                <div
                  className={`h-full rounded-full bar-fill ${r.key === topRole?.key ? 'bg-accent' : 'bg-accent/45'}`}
                  style={{ width: mounted ? `${r.score}%` : '0%', transitionDelay: `${i * 90}ms` }}
                />
              </div>
              <span className="text-right tabular-nums text-gray-400">{r.score}%</span>
            </div>
          ))}
        </div>
      )}

      {topRole && (skillsToLearn.length > 0 || skillsFound.length > 0) && (
        <div className="mt-5 pt-4 border-t border-border">
          <div className="text-sm font-semibold mb-2">Next skills for a {topRole.label.toLowerCase()} developer</div>
          <div className="flex flex-wrap gap-1.5">
            {skillsFound.map((s) => (
              <span key={s} className="chip chip-done">
                <Icon name="check" size={13} /> {s}
              </span>
            ))}
            {skillsToLearn.map((s) => (
              <span key={s} className="chip">
                {s}
              </span>
            ))}
          </div>
          {skillsToLearn.length > 0 && (
            <p className="text-xs text-gray-500 mt-2">Ticked ones already show up in the repos. A small project with each of the others would fill the gaps.</p>
          )}
        </div>
      )}
    </div>
  );
}
