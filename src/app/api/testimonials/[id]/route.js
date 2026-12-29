import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function PATCH(request, { params }) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();
    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const body = await request.json();
    const updates = {};
    for (const key of ['name', 'loc', 'role', 'review', 'img']) {
      if (body[key] !== undefined) updates[key] = body[key];
    }
    if (body.rating !== undefined) {
      updates.rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields provided for update' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('testimonials')
      .update(updates)
      .eq('id', Number(id))
      .select()
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: 'Testimonial not found' }, { status: 404 });

    return NextResponse.json(data);
  } catch (error) {
    console.error('Update testimonial error:', error);
    return NextResponse.json({ error: 'Failed to update testimonial' }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();
    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('testimonials')
      .delete()
      .eq('id', Number(id))
      .select('id')
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: 'Testimonial not found' }, { status: 404 });

    return NextResponse.json({ success: true, id: data.id });
  } catch (error) {
    console.error('Delete testimonial error:', error);
    return NextResponse.json({ error: 'Failed to delete testimonial' }, { status: 500 });
  }
}
