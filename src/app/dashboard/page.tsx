import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import Navigation from '@/components/Navigation';
import CategoryCard from '@/components/CategoryCard';
import RadarChart from '@/components/RadarChart';
import CheckInButton from '@/components/CheckInButton';
import DecayWarning from '@/components/DecayWarning';
import { formatScore, getLevel } from '@/lib/utils';
import { format } from 'date-fns';
import { Zap, TrendingUp, CheckSquare } from 'lucide-react';
import { Task, Subtopic, CheckIn } from '@/types';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const [
    { data: profile },
    { data: categories },
    { data: tasks },
    { data: subtopics },
    { data: dailyPoints },
    { data: openCheckin },
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('categories').select('*').eq('user_id', user.id).order('sort_order'),
    supabase.from('tasks').select('*, categories(name, icon, color)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(8),
    supabase.from('subtopics').select('*').eq('user_id', user.id),
    supabase.from('daily_points').select('*').eq('user_id', user.id).eq('date', new Date().toISOString().split('T')[0]),
    supabase.from('check_ins').select('*').eq('user_id', user.id).is('checked_out_at', null).order('checked_in_at', { ascending: false }).limit(1),
  ]);

  if (!profile?.onboarding_complete) {
    redirect('/setup');
  }

  const cats = categories ?? [];
  const totalScore = cats.length > 0 ? cats.reduce((sum, c) => sum + c.score, 0) / cats.length : 0;
  const { level, title } = getLevel(totalScore);
  const dailyCap = profile?.cooldown_daily_cap ?? 15;
  const today = new Date().toISOString().split('T')[0];
  const todayPointsTotal = (dailyPoints ?? []).reduce((s, dp) => s + dp.points_earned, 0);
  const typedSubtopics = (subtopics ?? []) as Subtopic[];
  const typedTasks = (tasks ?? []) as Task[];
  const currentCheckin = openCheckin?.[0] as CheckIn | undefined;

  return (
    <div className="flex min-h-screen bg-dark-900">
      <Navigation />

      <main className="flex-1 md:ml-60 px-4 md:px-8 py-6 pb-24 md:pb-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-gray-500 text-sm">{format(new Date(), 'EEEE, MMMM d')}</p>
            <h1 className="text-2xl font-black text-white mt-0.5">
              Welcome back, {profile?.full_name?.split(' ')[0] ?? 'Player'} 👋
            </h1>
          </div>
          <CheckInButton
            initialOpen={currentCheckin ? { id: currentCheckin.id, checked_in_at: currentCheckin.checked_in_at } : null}
          />
        </div>

        {/* Total score + level */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="md:col-span-1 bg-gradient-to-br from-indigo-950/80 to-purple-950/60 border border-indigo-500/20 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
            <p className="text-gray-400 text-xs uppercase tracking-widest mb-1">Total Score</p>
            <p className="text-6xl font-black text-white mb-1">{formatScore(totalScore)}
              <span className="text-2xl text-gray-400">%</span>
            </p>
            <div className="flex items-center gap-2 mt-2">
              <div className="bg-indigo-600/30 border border-indigo-500/30 rounded-full px-3 py-1 flex items-center gap-1.5">
                <Zap className="w-3 h-3 text-indigo-400" />
                <span className="text-indigo-300 text-xs font-bold">Lv.{level} {title}</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-2 bg-dark-700 border border-white/5 rounded-2xl p-4">
            <p className="text-gray-400 text-xs uppercase tracking-widest mb-2">Category Overview</p>
            <RadarChart categories={cats} />
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="bg-dark-700 border border-white/5 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-green-400" />
              <span className="text-xs text-gray-500 uppercase tracking-wide">Today&apos;s pts</span>
            </div>
            <p className="text-2xl font-bold text-white">{todayPointsTotal.toFixed(1)}</p>
          </div>
          <div className="bg-dark-700 border border-white/5 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckSquare className="w-4 h-4 text-indigo-400" />
              <span className="text-xs text-gray-500 uppercase tracking-wide">Tasks today</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {typedTasks.filter(t => t.created_at.startsWith(today)).length}
            </p>
          </div>
          <div className="bg-dark-700 border border-white/5 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-4 h-4 text-yellow-400" />
              <span className="text-xs text-gray-500 uppercase tracking-wide">Daily cap</span>
            </div>
            <p className="text-2xl font-bold text-white">{dailyCap}</p>
          </div>
          <div className="bg-dark-700 border border-white/5 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-yellow-400 text-sm">🏆</span>
              <span className="text-xs text-gray-500 uppercase tracking-wide">Categories</span>
            </div>
            <p className="text-2xl font-bold text-white">{cats.length}</p>
          </div>
        </div>

        {/* Decay warnings */}
        {typedSubtopics.length > 0 && (
          <div className="mb-6">
            <DecayWarning subtopics={typedSubtopics} />
          </div>
        )}

        {/* Categories grid */}
        <div className="mb-6">
          <h2 className="text-white font-bold mb-3">Categories</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {cats.map(cat => {
              const catSubtopics = typedSubtopics.filter(s => s.category_id === cat.id);
              const catDailyPts = (dailyPoints ?? []).find(dp => dp.category_id === cat.id)?.points_earned ?? 0;
              return (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  subtopics={catSubtopics}
                  dailyPoints={catDailyPts}
                  dailyCap={dailyCap}
                />
              );
            })}
          </div>
        </div>

        {/* Recent tasks */}
        <div>
          <h2 className="text-white font-bold mb-3">Recent Activity</h2>
          {typedTasks.length === 0 ? (
            <div className="bg-dark-700 border border-white/5 rounded-xl p-8 text-center">
              <p className="text-gray-500 text-sm">No tasks yet. Log your first task to start earning points!</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {typedTasks.map(task => (
                <div key={task.id} className="bg-dark-700 border border-white/5 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{task.categories?.icon ?? '📝'}</span>
                    <div>
                      <p className="text-white text-sm font-medium">{task.title}</p>
                      <p className="text-gray-500 text-xs">
                        {task.categories?.name} · {format(new Date(task.created_at), 'MMM d, h:mm a')}
                      </p>
                    </div>
                  </div>
                  <span className="text-green-400 font-bold text-sm">+{task.points_earned.toFixed(1)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
