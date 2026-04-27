import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: all }, { data: unlocked }] = await Promise.all([
    supabase.from('achievements').select('*').order('sort_order'),
    supabase.from('user_achievements').select('*, achievements(*)').eq('user_id', user.id),
  ]);

  const unlockedIds = new Set((unlocked ?? []).map(u => u.achievement_id));

  const achievements = (all ?? []).map(a => ({
    ...a,
    unlocked: unlockedIds.has(a.id),
    unlocked_at: (unlocked ?? []).find(u => u.achievement_id === a.id)?.unlocked_at ?? null,
  }));

  return NextResponse.json(achievements);
}
