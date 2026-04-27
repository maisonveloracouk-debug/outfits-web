import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import Navigation from '@/components/Navigation';
import ProgressBar from '@/components/ProgressBar';
import { getDecayStatus, formatDuration } from '@/lib/utils';
import Link from 'next/link';
import { format } from 'date-fns';
import { Plus, AlertTriangle, Clock, ChevronRight, Flame } from 'lucide-react';
import { Task } from '@/types';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const [{ data: category }, { data: subtopics }, { data: tasks }, { data: dailyPoints }, { data: profile }] = await Promise.all([
    supabase.from('categories').select('*').eq('id', id).eq('user_id', user.id).single(),
    supabase.from('subtopics').select('*').eq('category_id', id).eq('user_id', user.id).order('importance', { ascending: false }),
    supabase.from('tasks').select('*, subtopics(name)').eq('category_id', id).eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
    supabase.from('daily_points').select('*').eq('user_id', user.id).eq('category_id', id).eq('date', new Date().toISOString().split('T')[0]).single(),
    supabase.from('profiles').select('cooldown_daily_cap').eq('id', user.id).single(),
  ]);

  if (!category) notFound();

  const dailyCap = profile?.cooldown_daily_cap ?? 15;
  const pointsToday = dailyPoints?.points_earned ?? 0;
  const typedTasks = (tasks ?? []) as Task[];

  return (
    <div className="flex min-h-screen bg-dark-900">
      <Navigation />
      <main className="flex-1 md:ml-60 px-4 md:px-8 py-6 pb-24 md:pb-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl"
              style={{ backgroundColor: `${category.color}20`, border: `1px solid ${category.color}30` }}
            >
              {category.icon}
            </div>
            <div>
              <h1 className="text-2xl font-black text-white">{category.name}</h1>
              <p className="text-gray-400 text-sm">{category.score.toFixed(1)}% / 100%</p>
            </div>
          </div>
          <Link
            href={`/log-task?category=${id}`}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500 transition-colors"
          >
            <Plus className="w-4 h-4" /> Log Task
          </Link>
        </div>

        {/* Score + daily cap */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-dark-700 border border-white/5 rounded-xl p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-gray-400 text-sm">Category Score</span>
              <span className="font-bold text-white">{category.score.toFixed(1)}%</span>
            </div>
            <ProgressBar value={category.score} color={category.color} />
          </div>
          <div className="bg-dark-700 border border-white/5 rounded-xl p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-gray-400 text-sm">Daily Points (cooldown)</span>
              <span className="font-bold text-white">{pointsToday.toFixed(1)} / {dailyCap}</span>
            </div>
            <ProgressBar value={pointsToday} max={dailyCap} color="#6366f1" />
            {pointsToday >= dailyCap && (
              <p className="flex items-center gap-1 text-yellow-400 text-xs mt-2">
                <Flame className="w-3 h-3" /> Daily cap reached — no more points today
              </p>
            )}
          </div>
        </div>

        {/* Subtopics */}
        <div className="mb-6">
          <h2 className="text-white font-bold mb-3 flex items-center gap-2">
            Subtopics
            <span className="text-xs text-gray-500 font-normal">({(subtopics ?? []).length})</span>
          </h2>
          <div className="flex flex-col gap-2">
            {(subtopics ?? []).map(s => {
              const decay = getDecayStatus(s.last_attended_at, s.decay_days);
              return (
                <div key={s.id} className="bg-dark-700 border border-white/5 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col gap-0.5">
                      {'★'.repeat(Math.min(5, Math.ceil(s.importance / 2))).split('').map((_, i) => (
                        <div key={i} />
                      ))}
                    </div>
                    <div>
                      <p className="text-white text-sm font-medium">{s.name}</p>
                      <p className="text-gray-600 text-xs">Importance: {s.importance}/10 · Decay: {s.decay_days}d</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {decay.status === 'danger' || decay.status === 'never' ? (
                      <span className="flex items-center gap-1 text-red-400 text-xs">
                        <AlertTriangle className="w-3 h-3" />
                        {decay.label}
                      </span>
                    ) : decay.status === 'warning' ? (
                      <span className="flex items-center gap-1 text-yellow-400 text-xs">
                        <Clock className="w-3 h-3" />
                        {decay.label}
                      </span>
                    ) : (
                      <span className="text-green-400 text-xs">{decay.label}</span>
                    )}
                    <Link
                      href={`/log-task?category=${id}&subtopic=${s.id}`}
                      className="text-indigo-400 hover:text-indigo-300 transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Task history */}
        <div>
          <h2 className="text-white font-bold mb-3">Task History</h2>
          {typedTasks.length === 0 ? (
            <div className="bg-dark-700 border border-white/5 rounded-xl p-8 text-center">
              <p className="text-gray-500 text-sm">No tasks yet in this category.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {typedTasks.map(task => (
                <div key={task.id} className="bg-dark-700 border border-white/5 rounded-xl px-4 py-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-white text-sm font-medium">{task.title}</p>
                      {task.subtopics?.name && (
                        <p className="text-gray-500 text-xs mt-0.5">{task.subtopics.name}</p>
                      )}
                      {task.duration_minutes && (
                        <p className="text-gray-600 text-xs">{formatDuration(task.duration_minutes)}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-green-400 font-bold text-sm">+{task.points_earned.toFixed(1)}</span>
                      <span className="text-gray-600 text-xs">{format(new Date(task.created_at), 'MMM d')}</span>
                    </div>
                  </div>
                  {task.ai_reasoning && (
                    <p className="text-gray-600 text-xs mt-2 italic">{task.ai_reasoning}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
