import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashPassword, createSession, setSessionCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { username, password, nickname } = await request.json();

    if (!username || !password) {
      return NextResponse.json({ error: '用户名和密码不能为空' }, { status: 400 });
    }
    if (username.length < 3 || username.length > 20) {
      return NextResponse.json({ error: '用户名长度需在3-20个字符之间' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: '密码长度不能少于6位' }, { status: 400 });
    }

    const db = getDb();

    // Check if username exists
    const { data: existing } = await db
      .from('users')
      .select('id')
      .eq('username', username)
      .maybeSingle();
    if (existing) {
      return NextResponse.json({ error: '用户名已存在' }, { status: 409 });
    }

    // Create user
    const passwordHash = hashPassword(password);
    const { data: user, error } = await db
      .from('users')
      .insert({
        username,
        password_hash: passwordHash,
        nickname: nickname || username,
      })
      .select()
      .single();
    if (error) throw new Error(`注册失败: ${error.message}`);

    // Create session
    const token = await createSession(user.id);
    const response = NextResponse.json({
      success: true,
      user: { id: user.id, username: user.username, nickname: user.nickname, role: user.role },
    });
    response.headers.set('Set-Cookie', setSessionCookie(token));
    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '注册失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
