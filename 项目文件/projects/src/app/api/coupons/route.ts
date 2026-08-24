import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

// GET /api/coupons - 可领取优惠券列表
export async function GET() {
  try {
    const db = getDb();
    const now = new Date().toISOString();

    const { data, error } = await db
      .from('coupons')
      .select('*')
      .eq('status', 'active')
      .gte('end_time', now)
      .lte('start_time', now)
      .gt('stock', 0)
      .order('created_at', { ascending: false });
    if (error) throw new Error(`查询优惠券失败: ${error.message}`);

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
