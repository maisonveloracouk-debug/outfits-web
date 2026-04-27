import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_CATEGORIES } from '@/lib/categories';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', user.id)
    .order('sort_order');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Check if user already has categories
  const { count } = await supabase
    .from('categories')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id);

  if (count && count > 0) {
    return NextResponse.json({ error: 'Categories already exist' }, { status: 409 });
  }

  // Create default categories + subtopics
  const categoriesToInsert = DEFAULT_CATEGORIES.map(c => ({
    user_id: user.id,
    name: c.name,
    icon: c.icon,
    color: c.color,
    sort_order: c.sort_order,
    score: 0,
  }));

  const { data: categories, error } = await supabase
    .from('categories')
    .insert(categoriesToInsert)
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Create default subtopics
  const subtopicsToInsert = categories.flatMap((cat) => {
    const def = DEFAULT_CATEGORIES.find(d => d.name === cat.name);
    if (!def) return [];
    return def.subtopics.map((name, idx) => ({
      category_id: cat.id,
      user_id: user.id,
      name,
      importance: idx === 0 ? 8 : 5,
      decay_days: 7,
    }));
  });

  await supabase.from('subtopics').insert(subtopicsToInsert);

  return NextResponse.json(categories);
}
