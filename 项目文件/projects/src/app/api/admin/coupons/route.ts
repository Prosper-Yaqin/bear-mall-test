import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

// GET /api/admin/coupons - 优惠券列表
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: '无权限' }, { status: 403 });
    }

    const db = getDb();
    const { data, error } = await db
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(`查询失败: ${error.message}`);

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/admin/coupons - 新增优惠券
export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: '无权限' }, { status: 403 });
    }

    const body = await request.json();
    const { name, threshold, discount, stock, start_time, end_time } = body;
    if (!name || !threshold || !discount || !start_time || !end_time) {
      return NextResponse.json({ error: '请填写完整信息' }, { status: 400 });
    }

    const db = getDb();
    const { data, error } = await db
      .from('coupons')
      .insert({
        name,
        type: 'threshold',
        threshold: threshold.toString(),
        discount: discount.toString(),
        stock: stock || 0,
        status: 'active',
        start_time,
        end_time,
      })
      .select()
      .single();
    if (error) throw new Error(`创建失败: ${error.message}`);

    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '创建失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
