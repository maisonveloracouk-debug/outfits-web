import { Achievement } from '@/types';
import { getRarityColor } from '@/lib/utils';
import { format } from 'date-fns';
import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  achievement: Achievement & { unlocked: boolean; unlocked_at: string | null };
}

export default function TrophyCard({ achievement }: Props) {
  const rarityClass = getRarityColor(achievement.rarity);

  return (
    <div
      className={cn(
        'relative rounded-xl border p-4 flex flex-col items-center text-center gap-2 transition-all duration-200',
        achievement.unlocked
          ? rarityClass
          : 'bg-dark-700 border-white/5 opacity-50 grayscale'
      )}
    >
      {!achievement.unlocked && (
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-dark-800/60">
          <Lock className="w-5 h-5 text-gray-600" />
        </div>
      )}

      <span className="text-3xl">{achievement.icon}</span>
      <div>
        <p className="font-bold text-sm text-white">{achievement.name}</p>
        <p className="text-xs text-gray-400 mt-0.5">{achievement.description}</p>
      </div>
      <span
        className={cn(
          'text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full',
          achievement.rarity === 'legendary' ? 'bg-yellow-400/20 text-yellow-400' :
          achievement.rarity === 'epic' ? 'bg-purple-400/20 text-purple-400' :
          achievement.rarity === 'rare' ? 'bg-blue-400/20 text-blue-400' :
          'bg-gray-700 text-gray-400'
        )}
      >
        {achievement.rarity}
      </span>
      {achievement.unlocked && achievement.unlocked_at && (
        <p className="text-xs text-gray-500">
          Earned {format(new Date(achievement.unlocked_at), 'MMM d, yyyy')}
        </p>
      )}
    </div>
  );
}
