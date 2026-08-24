import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

// POST /api/coupons/[id]/claim - 领取优惠券
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const { id } = await params;
    const db = getDb();

    // Check coupon exists and available
    const { data: coupon } = await db
      .from('coupons')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (!coupon) return NextResponse.json({ error: '优惠券不存在' }, { status: 404 });
    if (coupon.status !== 'active') return NextResponse.json({ error: '优惠券已下架' }, { status: 400 });
    if (coupon.stock <= 0) return NextResponse.json({ error: '优惠券已领完' }, { status: 400 });

    const now = new Date();
    if (new Date(coupon.end_time) < now) return NextResponse.json({ error: '优惠券已过期' }, { status: 400 });

    // Check if user already claimed
    const { data: existing } = await db
      .from('user_coupons')
      .select('id')
      .eq('user_id', user.id)
      .eq('coupon_id', id)
      .eq('status', 'unused')
      .maybeSingle();
    if (existing) return NextResponse.json({ error: '已领取过该优惠券' }, { status: 400 });

    // Claim coupon
    const { error: claimError } = await db
      .from('user_coupons')
      .insert({ user_id: user.id, coupon_id: id, status: 'unused' });
    if (claimError) throw new Error(`领取失败: ${claimError.message}`);

    // Decrease stock
    await db
      .from('coupons')
      .update({ stock: coupon.stock - 1 })
      .eq('id', id);

    return NextResponse.json({ success: true, message: '领取成功' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '领取失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
