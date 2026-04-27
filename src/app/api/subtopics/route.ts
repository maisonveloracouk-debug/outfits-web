import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get('category_id');

  let query = supabase
    .from('subtopics')
    .select('*')
    .eq('user_id', user.id)
    .order('importance', { ascending: false });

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
  const { category_id, name, description, importance, decay_days } = body;

  if (!category_id || !name) {
    return NextResponse.json({ error: 'category_id and name required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('subtopics')
    .insert({
      category_id,
      user_id: user.id,
      name,
      description: description || null,
      importance: importance ?? 5,
      decay_days: decay_days ?? 7,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}
