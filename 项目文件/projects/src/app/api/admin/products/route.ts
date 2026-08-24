import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

// GET /api/admin/products - 管理后台商品列表
export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: '无权限' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('page_size') || '10');
    const search = searchParams.get('search');
    const status = searchParams.get('status');

    const db = getDb();
    let query = db
      .from('products')
      .select('*, categories(name)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (search) query = query.ilike('name', `%${search}%`);
    if (status) query = query.eq('status', status);

    const { data, error, count } = await query;
    if (error) throw new Error(`查询失败: ${error.message}`);

    return NextResponse.json({ success: true, data: data || [], total: count || 0, page, page_size: pageSize });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/admin/products - 新增商品
export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: '无权限' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, price, stock, category_id, image } = body;
    if (!name || !price) {
      return NextResponse.json({ error: '商品名称和价格不能为空' }, { status: 400 });
    }

    const db = getDb();
    const { data, error } = await db
      .from('products')
      .insert({
        name,
        description: description || null,
        price: price.toString(),
        stock: stock || 0,
        category_id: category_id || null,
        image: image || null,
        status: 'on_sale',
      })
      .select()
      .single();
    if (error) throw new Error(`创建商品失败: ${error.message}`);

    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '创建失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
