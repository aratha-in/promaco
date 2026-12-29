import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// 1. PATCH - Admin Only - Update status, notes, or client fields
export async function PATCH(request, { params }) {
  const { id } = await params;

  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();

    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const body = await request.json();
    const allowedFields = [
      'status',
      'notes',
      'client_name',
      'email',
      'phone',
      'project_type',
      'budget',
      'description',
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields provided for update' }, { status: 400 });
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('inquiries')
      .update(updates)
      .eq('id', Number(id))
      .select('id')
      .maybeSingle();

    if (error) {
      console.error('Update inquiry error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Inquiry updated successfully' });
  } catch (error) {
    console.error('Update inquiry error:', error);
    return NextResponse.json({ error: 'Failed to update inquiry' }, { status: 500 });
  }
}

// 2. DELETE - Admin Only - Remove an inquiry
export async function DELETE(_request, { params }) {
  const { id } = await params;

  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();

    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('inquiries')
      .delete()
      .eq('id', Number(id))
      .select('id')
      .maybeSingle();

    if (error) {
      console.error('Delete inquiry error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Inquiry deleted successfully' });
  } catch (error) {
    console.error('Delete inquiry error:', error);
    return NextResponse.json({ error: 'Failed to delete inquiry' }, { status: 500 });
  }
}
