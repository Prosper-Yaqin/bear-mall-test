'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const router = useRouter();
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  if (!user) {
    router.push('/login');
    return null;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname, phone, email }),
    });
    const data = await res.json();
    if (data.success) {
      setMessage('保存成功');
      await refreshUser();
    } else {
      setMessage(data.error || '保存失败');
    }
    setSaving(false);
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">个人中心</h1>

      <div className="bg-white rounded-2xl p-6 border border-pink-100">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-pink-50">
          <div className="w-16 h-16 rounded-full bg-pink-200 flex items-center justify-center text-pink-700 text-2xl font-bold">
            {user.nickname?.charAt(0) || user.username.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-gray-800">{user.nickname || user.username}</p>
            <p className="text-sm text-gray-400">@{user.username}</p>
            <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs ${
              user.role === 'admin' ? 'bg-pink-100 text-pink-600' : 'bg-gray-100 text-gray-500'
            }`}>
              {user.role === 'admin' ? '管理员' : '普通用户'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">昵称</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">手机号</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300"
              placeholder="请输入手机号"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300"
              placeholder="请输入邮箱"
            />
          </div>

          {message && (
            <p className={`text-sm ${message.includes('失败') ? 'text-red-500' : 'text-green-600'}`}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-pink-500 text-white rounded-xl font-medium hover:bg-pink-600 transition-all disabled:opacity-50"
          >
            {saving ? '保存中...' : '保存修改'}
          </button>
        </form>
      </div>
    </div>
  );
}
