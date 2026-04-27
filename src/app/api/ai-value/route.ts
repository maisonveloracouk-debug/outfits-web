import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { calculateTaskPoints } from '@/lib/anthropic';
import { AIValuationRequest } from '@/types';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body: AIValuationRequest = await req.json();

  if (!body.categoryName || !body.durationMinutes || body.durationMinutes < 1) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const result = await calculateTaskPoints(body);
  return NextResponse.json(result);
}
