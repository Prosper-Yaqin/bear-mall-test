'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = async () => {
    await logout();
    setShowUserMenu(false);
    router.push('/');
  };

  const navItems = [
    { href: '/', label: '首页' },
    { href: '/products', label: '全部商品' },
    { href: '/coupons', label: '优惠券' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF5F7]">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-pink-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2">
              <span className="text-2xl">🐻</span>
              <span className="text-xl font-bold text-pink-600">小熊商城</span>
            </Link>

            {/* Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    pathname === item.href
                      ? 'bg-pink-100 text-pink-700'
                      : 'text-gray-600 hover:bg-pink-50 hover:text-pink-600'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Right side */}
            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <Link
                    href="/cart"
                    className="relative p-2 rounded-lg text-gray-600 hover:bg-pink-50 hover:text-pink-600 transition-all"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
                    </svg>
                  </Link>
                  <div className="relative">
                    <button
                      onClick={() => setShowUserMenu(!showUserMenu)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-pink-50 hover:text-pink-600 transition-all"
                    >
                      <div className="w-7 h-7 rounded-full bg-pink-200 flex items-center justify-center text-pink-700 text-xs font-bold">
                        {user.nickname?.charAt(0) || user.username.charAt(0)}
                      </div>
                      <span className="hidden sm:inline">{user.nickname || user.username}</span>
                    </button>
                    {showUserMenu && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-pink-100 py-2 z-50">
                        <Link href="/profile" className="block px-4 py-2 text-sm text-gray-700 hover:bg-pink-50" onClick={() => setShowUserMenu(false)}>
                          个人中心
                        </Link>
                        <Link href="/orders" className="block px-4 py-2 text-sm text-gray-700 hover:bg-pink-50" onClick={() => setShowUserMenu(false)}>
                          我的订单
                        </Link>
                        <Link href="/coupons" className="block px-4 py-2 text-sm text-gray-700 hover:bg-pink-50" onClick={() => setShowUserMenu(false)}>
                          我的优惠券
                        </Link>
                        {user.role === 'admin' && (
                          <Link href="/admin" className="block px-4 py-2 text-sm text-pink-600 hover:bg-pink-50 font-medium" onClick={() => setShowUserMenu(false)}>
                            管理后台
                          </Link>
                        )}
                        <hr className="my-1 border-pink-100" />
                        <button
                          onClick={handleLogout}
                          className="block w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
                        >
                          退出登录
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/login"
                    className="px-4 py-2 text-sm text-pink-600 hover:bg-pink-50 rounded-lg transition-all"
                  >
                    登录
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 text-sm bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-all shadow-sm"
                  >
                    注册
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="md:hidden border-t border-pink-100 px-4 py-2 flex gap-1 overflow-x-auto">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                pathname === item.href
                  ? 'bg-pink-100 text-pink-700'
                  : 'text-gray-500 hover:bg-pink-50'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-pink-100 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm text-gray-400">
            🐻 小熊商城 - 温柔生活，精选好物
          </p>
          <p className="text-xs text-gray-300 mt-2">
            轻量级B2C电商系统 · 测试练习专用
          </p>
        </div>
      </footer>
    </div>
  );
}
