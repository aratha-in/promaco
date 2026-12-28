import { NextResponse } from 'next/server';
import { invokeNeonFunction } from '@/lib/functions';

// GET - Public smoke test route calling the deployed Neon Function `hello`
export async function GET() {
  try {
    const result = await invokeNeonFunction('hello');
    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  } catch (error) {
    console.error('Neon Function invocation error:', error);
    return NextResponse.json({ error: 'Failed to invoke Neon Function' }, { status: 500 });
  }
}
