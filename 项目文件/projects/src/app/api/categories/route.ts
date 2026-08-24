import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) throw new Error(`查询分类失败: ${error.message}`);

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
