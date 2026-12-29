import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// 1. GET - Admin Only (Supabase Auth) - Retrieve all inquiries
export async function GET() {
  try {
    const supabase = await createClient();
    const { data: claimsData, error: authError } = await supabase.auth.getClaims();

    if (authError || !claimsData?.claims) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('inquiries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Fetch inquiries error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Fetch inquiries error:', error);
    return NextResponse.json({ error: 'Database error occurred' }, { status: 500 });
  }
}

// 2. POST - Public - Submit new client inquiry / quote request
export async function POST(request) {
  try {
    const body = await request.json();
    const { client_name, email, phone, project_type, budget, description } = body;

    if (!client_name || !email || !phone) {
      return NextResponse.json(
        { error: 'Required fields: Name, Email, and Phone.' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    // Anon users can INSERT (per RLS) without reading back rows
    const { error } = await supabase.from('inquiries').insert([
      {
        client_name,
        email,
        phone,
        project_type: project_type || 'General Consultation',
        budget: budget || 'Not specified',
        description: description || '',
      },
    ]);

    if (error) {
      console.error('Submit inquiry error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Inquiry submitted successfully!',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Submit inquiry error:', error);
    return NextResponse.json({ error: 'Failed to submit inquiry' }, { status: 500 });
  }
}
