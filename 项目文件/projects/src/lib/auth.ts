import { cookies } from 'next/headers';
import { getDb } from './db';
import crypto from 'crypto';

const SESSION_COOKIE = 'bear_session';
const SESSION_EXPIRY_HOURS = 24;

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'bear_shop_salt').digest('hex');
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export async function createSession(userId: string): Promise<string> {
  const db = getDb();
  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_EXPIRY_HOURS * 60 * 60 * 1000);

  const { error } = await db
    .from('sessions')
    .insert({ user_id: userId, token, expires_at: expiresAt.toISOString() })
    .select();
  if (error) throw new Error(`创建会话失败: ${error.message}`);

  return token;
}

export async function getSessionUser(): Promise<{ id: string; username: string; nickname: string; role: string; avatar: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = getDb();
  const { data: session, error: sessionError } = await db
    .from('sessions')
    .select('user_id, expires_at')
    .eq('token', token)
    .maybeSingle();
  if (sessionError) throw new Error(`查询会话失败: ${sessionError.message}`);
  if (!session) return null;

  if (new Date(session.expires_at) < new Date()) {
    await db.from('sessions').delete().eq('token', token);
    return null;
  }

  const { data: user, error: userError } = await db
    .from('users')
    .select('id, username, nickname, role, avatar')
    .eq('id', session.user_id)
    .maybeSingle();
  if (userError) throw new Error(`查询用户失败: ${userError.message}`);
  if (!user) return null;

  return user as { id: string; username: string; nickname: string; role: string; avatar: string };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = getDb();
    await db.from('sessions').delete().eq('token', token);
  }
}

export function setSessionCookie(token: string): string {
  const maxAge = SESSION_EXPIRY_HOURS * 60 * 60;
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
