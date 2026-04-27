'use client';

import Link from 'next/link';
import { Category } from '@/types';
import { formatScore, getDecayStatus } from '@/lib/utils';
import { AlertTriangle } from 'lucide-react';

interface Props {
  category: Category;
  subtopics?: Array<{ last_attended_at: string | null; decay_days: number; name: string }>;
  dailyPoints?: number;
  dailyCap?: number;
}

export default function CategoryCard({ category, subtopics = [], dailyPoints = 0, dailyCap = 15 }: Props) {
  const score = category.score;
  const pct = Math.min(100, score);

  const hasDecay = subtopics.some(s => {
    const ds = getDecayStatus(s.last_attended_at, s.decay_days);
    return ds.status === 'danger';
  });

  const capPct = Math.min(100, (dailyPoints / dailyCap) * 100);

  return (
    <Link href={`/categories/${category.id}`}>
      <div className="group bg-dark-700 border border-white/5 rounded-xl p-4 hover:border-white/10 hover:bg-dark-600 transition-all duration-200 cursor-pointer">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{category.icon}</span>
            <div>
              <p className="text-white font-semibold text-sm">{category.name}</p>
              {hasDecay && (
                <p className="flex items-center gap-1 text-red-400 text-xs mt-0.5">
                  <AlertTriangle className="w-3 h-3" />
                  Needs attention
                </p>
              )}
            </div>
          </div>
          <span
            className="text-lg font-bold font-mono"
            style={{ color: category.color }}
          >
            {formatScore(score)}%
          </span>
        </div>

        {/* Score bar */}
        <div className="w-full bg-dark-500 rounded-full h-1.5 mb-2">
          <div
            className="h-1.5 rounded-full transition-all duration-700"
            style={{ width: `${pct}%`, backgroundColor: category.color }}
          />
        </div>

        {/* Daily cooldown */}
        <div className="flex items-center justify-between text-xs text-gray-500 mt-2">
          <span>Daily cap</span>
          <span>{dailyPoints.toFixed(1)} / {dailyCap} pts</span>
        </div>
        <div className="w-full bg-dark-500 rounded-full h-1 mt-1">
          <div
            className="h-1 rounded-full transition-all duration-500 bg-indigo-400/60"
            style={{ width: `${capPct}%` }}
          />
        </div>
      </div>
    </Link>
  );
}
