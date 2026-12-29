import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

// GET - Public (published) or Admin (any) by numeric id or slug
export async function GET(_request, { params }) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const isNumeric = /^\d+$/.test(id);
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq(isNumeric ? 'id' : 'slug', isNumeric ? Number(id) : id)
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: 'Article not found' }, { status: 404 });

    return NextResponse.json(data);
  } catch (error) {
    console.error('Fetch post error:', error);
    return NextResponse.json({ error: 'Failed to fetch article' }, { status: 500 });
  }
}

// PATCH - Admin Only - Update blog article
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
    for (const key of ['tag', 'title', 'excerpt', 'content', 'img', 'author']) {
      if (body[key] !== undefined) updates[key] = body[key];
    }
    if (body.slug !== undefined) updates.slug = slugify(body.slug || body.title);
    if (body.published !== undefined) updates.published = Boolean(body.published);

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields provided for update' }, { status: 400 });
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('posts')
      .update(updates)
      .eq('id', Number(id))
      .select()
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: 'Article not found' }, { status: 404 });

    return NextResponse.json(data);
  } catch (error) {
    console.error('Update post error:', error);
    return NextResponse.json({ error: 'Failed to update article' }, { status: 500 });
  }
}

// DELETE - Admin Only - Delete blog article
export async function DELETE(_request, { params }) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();
    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('posts')
      .delete()
      .eq('id', Number(id))
      .select('id')
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: 'Article not found' }, { status: 404 });

    return NextResponse.json({ success: true, id: data.id });
  } catch (error) {
    console.error('Delete post error:', error);
    return NextResponse.json({ error: 'Failed to delete article' }, { status: 500 });
  }
}
