import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import Navigation from '@/components/Navigation';
import TaskLogForm from '@/components/TaskLogForm';

export const dynamic = 'force-dynamic';

export default async function LogTaskPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; subtopic?: string }>;
}) {
  const { category } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const [{ data: categories }, { data: profile }] = await Promise.all([
    supabase.from('categories').select('*').eq('user_id', user.id).order('sort_order'),
    supabase.from('profiles').select('goal, cooldown_daily_cap').eq('id', user.id).single(),
  ]);

  return (
    <div className="flex min-h-screen bg-dark-900">
      <Navigation />
      <main className="flex-1 md:ml-60 px-4 md:px-8 py-6 pb-24 md:pb-8">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-white">Log a Task</h1>
          <p className="text-gray-500 text-sm mt-1">The AI will evaluate your work and assign points in real time.</p>
        </div>
        <TaskLogForm
          categories={categories ?? []}
          profile={{ goal: profile?.goal ?? null }}
          preselectedCategoryId={category}
        />
      </main>
    </div>
  );
}
