import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashPassword, createSession, setSessionCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json({ error: '用户名和密码不能为空' }, { status: 400 });
    }

    const db = getDb();
    const passwordHash = hashPassword(password);

    const { data: user, error } = await db
      .from('users')
      .select('id, username, nickname, role, avatar')
      .eq('username', username)
      .eq('password_hash', passwordHash)
      .maybeSingle();
    if (error) throw new Error(`登录查询失败: ${error.message}`);
    if (!user) {
      return NextResponse.json({ error: '用户名或密码错误' }, { status: 401 });
    }

    const token = await createSession(user.id);
    const response = NextResponse.json({
      success: true,
      user: { id: user.id, username: user.username, nickname: user.nickname, role: user.role, avatar: user.avatar },
    });
    response.headers.set('Set-Cookie', setSessionCookie(token));
    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '登录失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
