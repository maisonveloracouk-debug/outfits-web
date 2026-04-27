import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { formatDistanceToNow, differenceInDays } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatScore(score: number): string {
  return score.toFixed(1);
}

export function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-400';
  if (score >= 60) return 'text-cyan-400';
  if (score >= 40) return 'text-yellow-400';
  if (score >= 20) return 'text-orange-400';
  return 'text-red-400';
}

export function getScoreBgColor(score: number): string {
  if (score >= 80) return 'bg-green-400';
  if (score >= 60) return 'bg-cyan-400';
  if (score >= 40) return 'bg-yellow-400';
  if (score >= 20) return 'bg-orange-400';
  return 'bg-red-400';
}

export function getDecayStatus(lastAttendedAt: string | null, decayDays: number): {
  status: 'fresh' | 'warning' | 'danger' | 'never';
  daysAgo: number | null;
  label: string;
} {
  if (!lastAttendedAt) {
    return { status: 'never', daysAgo: null, label: 'Never attended' };
  }
  const daysAgo = differenceInDays(new Date(), new Date(lastAttendedAt));
  if (daysAgo >= decayDays) {
    return { status: 'danger', daysAgo, label: `${daysAgo}d ago — losing points!` };
  }
  if (daysAgo >= decayDays * 0.7) {
    return { status: 'warning', daysAgo, label: `${daysAgo}d ago — decaying soon` };
  }
  return { status: 'fresh', daysAgo, label: formatDistanceToNow(new Date(lastAttendedAt), { addSuffix: true }) };
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function getRarityColor(rarity: string): string {
  switch (rarity) {
    case 'legendary': return 'text-yellow-400 border-yellow-400/50 bg-yellow-400/10';
    case 'epic': return 'text-purple-400 border-purple-400/50 bg-purple-400/10';
    case 'rare': return 'text-blue-400 border-blue-400/50 bg-blue-400/10';
    default: return 'text-gray-400 border-gray-600 bg-gray-800/50';
  }
}

export function getLevel(totalScore: number): { level: number; title: string } {
  if (totalScore >= 90) return { level: 10, title: 'Legend' };
  if (totalScore >= 80) return { level: 9, title: 'Elite' };
  if (totalScore >= 70) return { level: 8, title: 'Expert' };
  if (totalScore >= 60) return { level: 7, title: 'Advanced' };
  if (totalScore >= 50) return { level: 6, title: 'Skilled' };
  if (totalScore >= 40) return { level: 5, title: 'Developing' };
  if (totalScore >= 30) return { level: 4, title: 'Learning' };
  if (totalScore >= 20) return { level: 3, title: 'Beginner' };
  if (totalScore >= 10) return { level: 2, title: 'Novice' };
  return { level: 1, title: 'Rookie' };
}
