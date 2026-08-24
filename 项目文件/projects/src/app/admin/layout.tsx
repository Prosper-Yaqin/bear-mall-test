'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-gray-400">加载中...</div>;
  }

  if (!user || user.role !== 'admin') return null;

  const menuItems = [
    { href: '/admin', label: '商品管理', icon: '📦' },
    { href: '/admin/orders', label: '订单管理', icon: '📋' },
    { href: '/admin/coupons', label: '优惠券管理', icon: '🎫' },
  ];

  return (
    <div className="min-h-screen bg-[#FFF5F7] flex">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-pink-100 flex flex-col">
        <div className="p-5 border-b border-pink-50">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl">🐻</span>
            <span className="font-bold text-pink-600">小熊商城</span>
          </Link>
          <p className="text-xs text-gray-400 mt-1">管理后台</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-all ${
                pathname === item.href
                  ? 'bg-pink-100 text-pink-700 font-medium'
                  : 'text-gray-600 hover:bg-pink-50'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-pink-50">
          <Link
            href="/"
            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-500 hover:text-pink-600 rounded-lg hover:bg-pink-50 transition-all"
          >
            ← 返回前台
          </Link>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
