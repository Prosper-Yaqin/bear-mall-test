import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

// POST /api/orders/[id]/pay - 模拟支付
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const { id } = await params;
    const { action } = await request.json().catch(() => ({ action: 'pay' }));
    const db = getDb();

    const { data: order } = await db
      .from('orders')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (!order) return NextResponse.json({ error: '订单不存在' }, { status: 404 });
    if (order.user_id !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: '无权操作' }, { status: 403 });
    }

    if (action === 'pay') {
      if (order.status !== 'pending_payment') {
        return NextResponse.json({ error: '订单状态不允许支付' }, { status: 400 });
      }
      const { error } = await db
        .from('orders')
        .update({ status: 'pending_shipment', updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw new Error(`支付失败: ${error.message}`);
      return NextResponse.json({ success: true, message: '支付成功' });
    }

    if (action === 'cancel') {
      if (order.status !== 'pending_payment' && order.status !== 'pending_shipment') {
        return NextResponse.json({ error: '订单状态不允许取消' }, { status: 400 });
      }

      // Restore stock
      const { data: items } = await db
        .from('order_items')
        .select('product_id, quantity')
        .eq('order_id', id);
      if (items) {
        for (const item of items) {
          const { data: product } = await db
            .from('products')
            .select('stock, status')
            .eq('id', item.product_id)
            .maybeSingle();
          if (product) {
            const newStock = product.stock + item.quantity;
            const updateData: Record<string, unknown> = { stock: newStock };
            if (product.status === 'off_sale' && newStock > 0) {
              updateData.status = 'on_sale';
            }
            await db.from('products').update(updateData).eq('id', item.product_id);
          }
        }
      }

      // Return coupon
      if (order.coupon_id) {
        const { data: userCoupon } = await db
          .from('user_coupons')
          .select('id')
          .eq('user_id', user.id)
          .eq('coupon_id', order.coupon_id)
          .eq('used_order_id', id)
          .eq('status', 'used')
          .maybeSingle();
        if (userCoupon) {
          await db
            .from('user_coupons')
            .update({ status: 'returned', used_order_id: null, used_at: null })
            .eq('id', userCoupon.id);
        }
      }

      const { error } = await db
        .from('orders')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw new Error(`取消失败: ${error.message}`);
      return NextResponse.json({ success: true, message: '订单已取消' });
    }

    if (action === 'receive') {
      if (order.status !== 'pending_receipt') {
        return NextResponse.json({ error: '订单状态不允许确认收货' }, { status: 400 });
      }
      const { error } = await db
        .from('orders')
        .update({ status: 'completed', updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw new Error(`确认收货失败: ${error.message}`);
      return NextResponse.json({ success: true, message: '已确认收货' });
    }

    if (action === 'ship') {
      if (user.role !== 'admin') {
        return NextResponse.json({ error: '无权操作' }, { status: 403 });
      }
      if (order.status !== 'pending_shipment') {
        return NextResponse.json({ error: '订单状态不允许发货' }, { status: 400 });
      }
      const { error } = await db
        .from('orders')
        .update({ status: 'pending_receipt', updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw new Error(`发货失败: ${error.message}`);
      return NextResponse.json({ success: true, message: '已发货' });
    }

    return NextResponse.json({ error: '未知操作' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '操作失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
