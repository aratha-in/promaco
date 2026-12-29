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

// GET - Public returns published posts; authenticated admin with ?all=1 returns drafts too
export async function GET(request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const includeAll = searchParams.get('all') === '1';

    let query = supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (includeAll) {
      const { data: claimsData } = await supabase.auth.getClaims();
      if (!claimsData?.claims) {
        query = query.eq('published', true);
      }
    } else {
      query = query.eq('published', true);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Fetch posts error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Fetch posts error:', error);
    return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 });
  }
}

// POST - Admin Only - Create blog article
export async function POST(request) {
  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();
    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const body = await request.json();
    const { title, slug, tag, excerpt, content, img, author, published } = body || {};
    if (!title || !img) {
      return NextResponse.json(
        { error: 'Required fields: Title and Cover Image URL.' },
        { status: 400 }
      );
    }

    const finalSlug = slugify(slug || title);
    if (!finalSlug) {
      return NextResponse.json({ error: 'Could not generate valid slug.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('posts')
      .insert([
        {
          slug: finalSlug,
          tag: tag || 'Interior Trends',
          title,
          excerpt: excerpt || '',
          content: content || '',
          img,
          author: author || 'PROMACON Design Team',
          published: published !== undefined ? Boolean(published) : true,
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error('Create post error:', error);
    return NextResponse.json({ error: 'Failed to create post' }, { status: 500 });
  }
}
