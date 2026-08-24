import { NextResponse } from 'next/server';
import { destroySession, clearSessionCookie } from '@/lib/auth';

export async function POST() {
  try {
    await destroySession();
    const response = NextResponse.json({ success: true });
    response.headers.set('Set-Cookie', clearSessionCookie());
    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '退出失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
