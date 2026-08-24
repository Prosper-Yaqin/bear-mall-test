import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

function generateOrderNo(): string {
  const now = new Date();
  const dateStr = now.getFullYear().toString() +
    (now.getMonth() + 1).toString().padStart(2, '0') +
    now.getDate().toString().padStart(2, '0') +
    now.getHours().toString().padStart(2, '0') +
    now.getMinutes().toString().padStart(2, '0') +
    now.getSeconds().toString().padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `BW${dateStr}${rand}`;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('page_size') || '10');

    const db = getDb();
    let query = db
      .from('orders')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error, count } = await query;
    if (error) throw new Error(`查询订单失败: ${error.message}`);

    return NextResponse.json({ success: true, data: data || [], total: count || 0, page, page_size: pageSize });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const { cart_item_ids, address, phone, remark, user_coupon_id } = await request.json();
    if (!cart_item_ids?.length) return NextResponse.json({ error: '请选择商品' }, { status: 400 });
    if (!address || !phone) return NextResponse.json({ error: '请填写收货地址和联系电话' }, { status: 400 });

    const db = getDb();

    // Get cart items with products
    const { data: cartItems, error: cartError } = await db
      .from('cart_items')
      .select('*, products(id, name, price, stock, status, image)')
      .in('id', cart_item_ids)
      .eq('user_id', user.id);
    if (cartError) throw new Error(`查询购物车失败: ${cartError.message}`);
    if (!cartItems || cartItems.length === 0) {
      return NextResponse.json({ error: '购物车商品不存在' }, { status: 404 });
    }

    // Validate stock and status
    let totalAmount = 0;
    const orderItems: Array<{
      product_id: string;
      product_name: string;
      product_price: string;
      quantity: number;
      image: string | null;
    }> = [];

    for (const item of cartItems) {
      const product = item.products as unknown as { id: string; name: string; price: string; stock: number; status: string; image: string | null };
      if (product.status !== 'on_sale') {
        return NextResponse.json({ error: `商品"${product.name}"已下架` }, { status: 400 });
      }
      if (product.stock < item.quantity) {
        return NextResponse.json({ error: `商品"${product.name}"库存不足` }, { status: 400 });
      }
      const price = parseFloat(product.price);
      totalAmount += price * item.quantity;
      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        product_price: price.toFixed(2),
        quantity: item.quantity,
        image: product.image,
      });
    }

    // Calculate discount
    let discountAmount = 0;
    let couponId: string | null = null;
    if (user_coupon_id) {
      const { data: userCoupon } = await db
        .from('user_coupons')
        .select('*, coupons(id, threshold, discount, status, end_time)')
        .eq('id', user_coupon_id)
        .eq('user_id', user.id)
        .eq('status', 'unused')
        .maybeSingle();

      if (userCoupon) {
        const coupon = userCoupon.coupons as unknown as { id: string; threshold: string; discount: string; end_time: string };
        if (new Date(coupon.end_time) > new Date() && totalAmount >= parseFloat(coupon.threshold)) {
          discountAmount = parseFloat(coupon.discount);
          couponId = coupon.id;
        }
      }
    }

    const finalAmount = Math.max(0, totalAmount - discountAmount);
    const orderNo = generateOrderNo();

    // Create order
    const { data: order, error: orderError } = await db
      .from('orders')
      .insert({
        order_no: orderNo,
        user_id: user.id,
        total_amount: totalAmount.toFixed(2),
        discount_amount: discountAmount.toFixed(2),
        coupon_id: couponId,
        status: 'pending_payment',
        address,
        phone,
        remark: remark || null,
      })
      .select()
      .single();
    if (orderError) throw new Error(`创建订单失败: ${orderError.message}`);

    // Create order items
    const itemsWithOrderId = orderItems.map(item => ({
      ...item,
      order_id: order.id,
    }));
    const { error: itemsError } = await db
      .from('order_items')
      .insert(itemsWithOrderId);
    if (itemsError) throw new Error(`创建订单明细失败: ${itemsError.message}`);

    // Lock stock
    for (const item of cartItems) {
      const product = item.products as unknown as { id: string };
      const { error: stockError } = await db
        .from('products')
        .update({ stock: product.id ? undefined : undefined })
        .eq('id', product.id);
      // Use direct stock deduction
      const { data: currentProduct } = await db
        .from('products')
        .select('stock')
        .eq('id', product.id)
        .single();
      if (currentProduct) {
        await db
          .from('products')
          .update({ stock: currentProduct.stock - item.quantity })
          .eq('id', product.id);
      }
      if (stockError) throw new Error(`锁定库存失败: ${stockError.message}`);
    }

    // Mark coupon as used
    if (user_coupon_id && couponId) {
      await db
        .from('user_coupons')
        .update({ status: 'used', used_order_id: order.id, used_at: new Date().toISOString() })
        .eq('id', user_coupon_id);
    }

    // Remove from cart
    if (cart_item_ids.length > 0) {
      await db.from('cart_items').delete().in('id', cart_item_ids);
    }

    // Auto check stock = 0 -> off_sale
    for (const item of cartItems) {
      const product = item.products as unknown as { id: string };
      const { data: p } = await db.from('products').select('stock').eq('id', product.id).maybeSingle();
      if (p && p.stock <= 0) {
        await db.from('products').update({ status: 'off_sale' }).eq('id', product.id);
      }
    }

    return NextResponse.json({ success: true, data: order });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '创建订单失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
