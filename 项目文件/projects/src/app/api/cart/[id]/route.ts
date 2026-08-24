import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const { id } = await params;
    const { quantity } = await request.json();
    if (!quantity || quantity < 1) {
      return NextResponse.json({ error: '数量无效' }, { status: 400 });
    }

    const db = getDb();

    // Verify cart item belongs to user
    const { data: cartItem } = await db
      .from('cart_items')
      .select('id, product_id')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!cartItem) {
      return NextResponse.json({ error: '购物车商品不存在' }, { status: 404 });
    }

    // Check stock
    const { data: product } = await db
      .from('products')
      .select('stock')
      .eq('id', cartItem.product_id)
      .maybeSingle();
    if (!product || product.stock < quantity) {
      return NextResponse.json({ error: '库存不足' }, { status: 400 });
    }

    const { error } = await db
      .from('cart_items')
      .update({ quantity })
      .eq('id', id);
    if (error) throw new Error(`更新失败: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '更新失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const { id } = await params;
    const db = getDb();

    const { error } = await db
      .from('cart_items')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) throw new Error(`删除失败: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '删除失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
