import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get('category_id');
  const limit = parseInt(searchParams.get('limit') ?? '20');

  let query = supabase
    .from('tasks')
    .select('*, categories(name, icon, color), subtopics(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (categoryId) query = query.eq('category_id', categoryId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { category_id, subtopic_id, title, description, duration_minutes, points_earned, ai_reasoning } = body;

  if (!title || !category_id) {
    return NextResponse.json({ error: 'title and category_id are required' }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('cooldown_daily_cap')
    .eq('id', user.id)
    .single();

  const dailyCap = profile?.cooldown_daily_cap ?? 15;

  // Check today's total points for this category
  const today = new Date().toISOString().split('T')[0];
  const { data: dp } = await supabase
    .from('daily_points')
    .select('points_earned')
    .eq('user_id', user.id)
    .eq('category_id', category_id)
    .eq('date', today)
    .single();

  const pointsToday = dp?.points_earned ?? 0;
  const effectivePoints = pointsToday + points_earned > dailyCap
    ? Math.max(0, dailyCap - pointsToday)
    : points_earned;

  const { data: task, error: taskError } = await supabase
    .from('tasks')
    .insert({
      user_id: user.id,
      category_id,
      subtopic_id: subtopic_id || null,
      title,
      description: description || null,
      duration_minutes: duration_minutes || null,
      points_earned: effectivePoints,
      ai_reasoning: ai_reasoning || null,
    })
    .select()
    .single();

  if (taskError) return NextResponse.json({ error: taskError.message }, { status: 500 });

  // Update daily points
  await supabase.from('daily_points').upsert({
    user_id: user.id,
    category_id,
    date: today,
    points_earned: pointsToday + effectivePoints,
  }, { onConflict: 'user_id,category_id,date' });

  // Update category score (add points_earned to score, capped at 100)
  const { data: category } = await supabase
    .from('categories')
    .select('score')
    .eq('id', category_id)
    .single();

  if (category) {
    const newScore = Math.min(100, category.score + effectivePoints);
    await supabase.from('categories').update({ score: newScore }).eq('id', category_id);
  }

  // Update subtopic last_attended_at
  if (subtopic_id) {
    await supabase.from('subtopics')
      .update({ last_attended_at: new Date().toISOString() })
      .eq('id', subtopic_id);
  }

  return NextResponse.json({ task, points_earned: effectivePoints, capped: effectivePoints < points_earned });
}
