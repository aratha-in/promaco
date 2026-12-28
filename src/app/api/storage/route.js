import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import {
  UPLOADS_BUCKET,
  uploadObject,
  listObjects,
  presignObjectUrl,
  deleteObject,
} from '@/lib/storage';

// GET - Admin Only - List objects or return a presigned URL for ?key=
export async function GET(request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key');
    const prefix = searchParams.get('prefix') || '';

    if (key) {
      const url = await presignObjectUrl(key, 3600);
      return NextResponse.json({ bucket: UPLOADS_BUCKET, key, url });
    }

    const objects = await listObjects(prefix);
    return NextResponse.json({ bucket: UPLOADS_BUCKET, objects });
  } catch (error) {
    console.error('Storage GET error:', error);
    return NextResponse.json({ error: 'Object Storage error' }, { status: 500 });
  }
}

// POST - Admin Only - Upload file (multipart/form-data) or JSON { key, content, contentType }
export async function POST(request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
  }

  try {
    const contentTypeHeader = request.headers.get('content-type') || '';

    if (contentTypeHeader.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || typeof file === 'string') {
        return NextResponse.json({ error: 'No file provided' }, { status: 400 });
      }
      const keyPrefix = String(formData.get('prefix') || 'uploads').replace(/^\/+|\/+$/g, '');
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const key = `${keyPrefix}/${Date.now()}-${safeName}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      const uploaded = await uploadObject(key, buffer, file.type || 'application/octet-stream');
      return NextResponse.json({ ...uploaded, size: buffer.length }, { status: 201 });
    }

    const body = await request.json();
    const { key, content, contentType = 'text/plain; charset=utf-8' } = body || {};
    if (!key || content === undefined) {
      return NextResponse.json({ error: 'key and content are required' }, { status: 400 });
    }
    const buffer = Buffer.from(String(content), 'utf8');
    const uploaded = await uploadObject(key, buffer, contentType);
    return NextResponse.json({ ...uploaded, size: buffer.length }, { status: 201 });
  } catch (error) {
    console.error('Storage POST error:', error);
    return NextResponse.json({ error: 'Failed to upload object' }, { status: 500 });
  }
}

// DELETE - Admin Only - Delete object by ?key=
export async function DELETE(request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key');
    if (!key) {
      return NextResponse.json({ error: 'key query parameter is required' }, { status: 400 });
    }
    const result = await deleteObject(key);
    return NextResponse.json({ bucket: UPLOADS_BUCKET, ...result });
  } catch (error) {
    console.error('Storage DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete object' }, { status: 500 });
  }
}
