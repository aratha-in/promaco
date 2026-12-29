import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const STORAGE_BUCKET = 'uploads';

// GET - Admin Only - List files or return a signed URL for ?path=
export async function GET(request) {
  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();
    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const path = searchParams.get('path');
    const folder = searchParams.get('folder') || '';

    if (path) {
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(path, 3600);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ bucket: STORAGE_BUCKET, path, url: data.signedUrl });
    }

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(folder, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ bucket: STORAGE_BUCKET, files: data || [] });
  } catch (error) {
    console.error('Supabase Storage GET error:', error);
    return NextResponse.json({ error: 'Storage request failed' }, { status: 500 });
  }
}

// POST - Admin Only - Upload file (multipart/form-data) to Supabase Storage
export async function POST(request) {
  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();
    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const folder = String(formData.get('folder') || 'projects').replace(/^\/+|\/+$/g, '');
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${folder}/${Date.now()}-${safeName}`;
    const bytes = await file.arrayBuffer();

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, bytes, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data: signed } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(data.path, 3600);

    return NextResponse.json(
      { bucket: STORAGE_BUCKET, path: data.path, url: signed?.signedUrl || null },
      { status: 201 }
    );
  } catch (error) {
    console.error('Supabase Storage POST error:', error);
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
  }
}

// DELETE - Admin Only - Delete file by ?path=
export async function DELETE(request) {
  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();
    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const path = searchParams.get('path');
    if (!path) {
      return NextResponse.json({ error: 'path query parameter is required' }, { status: 400 });
    }

    const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([path]);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ bucket: STORAGE_BUCKET, deleted: true, path });
  } catch (error) {
    console.error('Supabase Storage DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete file' }, { status: 500 });
  }
}
