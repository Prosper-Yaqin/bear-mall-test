import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

// GET /api/coupons/my - 我的优惠券
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const db = getDb();
    const { data, error } = await db
      .from('user_coupons')
      .select('*, coupons(id, name, type, threshold, discount, end_time, status)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw new Error(`查询失败: ${error.message}`);

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
