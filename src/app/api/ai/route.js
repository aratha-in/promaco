import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { listAiModels, chatCompletion } from '@/lib/ai';

// GET - Admin Only - Discover models available on the branch AI Gateway
export async function GET(request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
  }

  try {
    const result = await listAiModels();
    return NextResponse.json(result.data, { status: result.status });
  } catch (error) {
    console.error('AI Gateway GET error:', error);
    return NextResponse.json({ error: 'AI Gateway request failed' }, { status: 500 });
  }
}

// POST - Admin Only - Send chat completion through Neon AI Gateway
export async function POST(request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { model, messages, max_tokens } = body || {};
    if (!model || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'model and non-empty messages array are required' },
        { status: 400 }
      );
    }

    const result = await chatCompletion({ model, messages, max_tokens });
    return NextResponse.json(result.data, { status: result.status });
  } catch (error) {
    console.error('AI Gateway POST error:', error);
    return NextResponse.json({ error: 'AI Gateway completion failed' }, { status: 500 });
  }
}
