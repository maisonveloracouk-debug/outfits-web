import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import Navigation from '@/components/Navigation';
import TrophyCard from '@/components/TrophyCard';
import { Achievement } from '@/types';

export const dynamic = 'force-dynamic';

export default async function TrophiesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`, { cache: 'no-store' }).catch(() => null);
  void res;

  const [{ data: allAchievements }, { data: userAchievements }] = await Promise.all([
    supabase.from('achievements').select('*').order('sort_order'),
    supabase.from('user_achievements').select('*').eq('user_id', user.id),
  ]);

  const unlockedMap = new Map(
    (userAchievements ?? []).map(ua => [ua.achievement_id, ua.unlocked_at])
  );

  const achievements = (allAchievements ?? []).map((a: Achievement) => ({
    ...a,
    unlocked: unlockedMap.has(a.id),
    unlocked_at: unlockedMap.get(a.id) ?? null,
  }));

  const unlocked = achievements.filter(a => a.unlocked);
  const locked = achievements.filter(a => !a.unlocked);

  return (
    <div className="flex min-h-screen bg-dark-900">
      <Navigation />
      <main className="flex-1 md:ml-60 px-4 md:px-8 py-6 pb-24 md:pb-8">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-white">Trophies</h1>
          <p className="text-gray-500 text-sm mt-1">
            {unlocked.length} / {achievements.length} unlocked
          </p>
        </div>

        {unlocked.length > 0 && (
          <div className="mb-8">
            <h2 className="text-white font-bold mb-3 flex items-center gap-2">
              <span className="text-yellow-400">🏆</span> Unlocked
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {unlocked.map(a => <TrophyCard key={a.id} achievement={a} />)}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-white font-bold mb-3 flex items-center gap-2">
            <span className="text-gray-500">🔒</span> Locked
            <span className="text-xs text-gray-500 font-normal">({locked.length})</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {locked.map(a => <TrophyCard key={a.id} achievement={a} />)}
          </div>
        </div>
      </main>
    </div>
  );
}
