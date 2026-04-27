import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Get current open check-in and recent history
  const { data: open } = await supabase
    .from('check_ins')
    .select('*')
    .eq('user_id', user.id)
    .is('checked_out_at', null)
    .order('checked_in_at', { ascending: false })
    .limit(1)
    .single();

  const { data: history } = await supabase
    .from('check_ins')
    .select('*')
    .eq('user_id', user.id)
    .not('checked_out_at', 'is', null)
    .order('checked_in_at', { ascending: false })
    .limit(10);

  return NextResponse.json({ open: open ?? null, history: history ?? [] });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { action, notes } = body; // action: 'checkin' | 'checkout'

  if (action === 'checkin') {
    // Close any open check-ins first
    await supabase
      .from('check_ins')
      .update({ checked_out_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .is('checked_out_at', null);

    const { data, error } = await supabase
      .from('check_ins')
      .insert({ user_id: user.id })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  if (action === 'checkout') {
    const { data, error } = await supabase
      .from('check_ins')
      .update({ checked_out_at: new Date().toISOString(), notes: notes || null })
      .eq('user_id', user.id)
      .is('checked_out_at', null)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
