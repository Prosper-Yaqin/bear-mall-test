import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const db = getDb();
    const { data, error } = await db
      .from('cart_items')
      .select('*, products(id, name, price, image, stock, status)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw new Error(`查询购物车失败: ${error.message}`);

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const { product_id, quantity = 1 } = await request.json();
    if (!product_id) return NextResponse.json({ error: '商品ID不能为空' }, { status: 400 });

    const db = getDb();

    // Check product exists and is on sale
    const { data: product } = await db
      .from('products')
      .select('id, stock, status')
      .eq('id', product_id)
      .maybeSingle();
    if (!product || product.status !== 'on_sale') {
      return NextResponse.json({ error: '商品不存在或已下架' }, { status: 404 });
    }
    if (product.stock < quantity) {
      return NextResponse.json({ error: '库存不足' }, { status: 400 });
    }

    // Check if already in cart
    const { data: existing } = await db
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', user.id)
      .eq('product_id', product_id)
      .maybeSingle();

    if (existing) {
      const newQty = existing.quantity + quantity;
      if (newQty > product.stock) {
        return NextResponse.json({ error: '超出库存数量' }, { status: 400 });
      }
      const { error } = await db
        .from('cart_items')
        .update({ quantity: newQty })
        .eq('id', existing.id);
      if (error) throw new Error(`更新购物车失败: ${error.message}`);
    } else {
      const { error } = await db
        .from('cart_items')
        .insert({ user_id: user.id, product_id, quantity });
      if (error) throw new Error(`添加购物车失败: ${error.message}`);
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '操作失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
