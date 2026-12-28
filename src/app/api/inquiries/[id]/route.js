import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';

function checkAuth(request) {
  return getSessionFromRequest(request);
}

// 1. PATCH - Update status and/or notes
export async function PATCH(request, { params }) {
  const session = checkAuth(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { status, notes, client_name, email, phone, project_type, budget, description } = body;

    const fields = [];
    const values = [];

    const assign = (col, val) => {
      if (val !== undefined) {
        values.push(val);
        fields.push(`${col} = $${values.length}`);
      }
    };

    assign('status', status);
    assign('notes', notes);
    assign('client_name', client_name);
    assign('email', email);
    assign('phone', phone);
    assign('project_type', project_type);
    assign('budget', budget);
    assign('description', description);

    if (fields.length === 0) {
      return NextResponse.json({ error: 'No fields provided for update' }, { status: 400 });
    }

    fields.push('updated_at = NOW()');
    values.push(Number(id));

    const sql = `UPDATE inquiries SET ${fields.join(', ')} WHERE id = $${values.length} RETURNING id, pg_current_xact_id()::text AS txid`;
    const rows = await query(sql, values);

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Inquiry updated successfully',
      txid: rows[0].txid,
    });
  } catch (error) {
    console.error('Update inquiry error:', error);
    return NextResponse.json({ error: 'Failed to update inquiry' }, { status: 500 });
  }
}

// 2. DELETE - Remove an inquiry
export async function DELETE(request, { params }) {
  const session = checkAuth(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const rows = await query(
      'DELETE FROM inquiries WHERE id = $1 RETURNING id, pg_current_xact_id()::text AS txid',
      [Number(id)]
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      message: 'Inquiry deleted successfully',
      txid: rows[0].txid,
    });
  } catch (error) {
    console.error('Delete inquiry error:', error);
    return NextResponse.json({ error: 'Failed to delete inquiry' }, { status: 500 });
  }
}
