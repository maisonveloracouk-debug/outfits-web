import { AlertTriangle, Clock } from 'lucide-react';
import { Subtopic } from '@/types';
import { getDecayStatus } from '@/lib/utils';

interface Props {
  subtopics: Subtopic[];
}

export default function DecayWarning({ subtopics }: Props) {
  const decaying = subtopics
    .map(s => ({ ...s, decay: getDecayStatus(s.last_attended_at, s.decay_days) }))
    .filter(s => s.decay.status === 'danger' || s.decay.status === 'never')
    .slice(0, 3);

  if (decaying.length === 0) return null;

  return (
    <div className="bg-red-950/40 border border-red-500/20 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-4 h-4 text-red-400" />
        <h3 className="text-red-400 font-semibold text-sm">Losing points — neglected topics</h3>
      </div>
      <div className="flex flex-col gap-2">
        {decaying.map(s => (
          <div key={s.id} className="flex items-center justify-between text-sm">
            <span className="text-gray-300">{s.name}</span>
            <span className="flex items-center gap-1 text-red-400 text-xs">
              <Clock className="w-3 h-3" />
              {s.decay.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
