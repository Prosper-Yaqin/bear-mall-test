'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface Product {
  id: string;
  name: string;
  price: string;
  image: string;
  stock: number;
  categories?: { name: string };
}

interface Category {
  id: string;
  name: string;
}

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [prodRes, catRes] = await Promise.all([
          fetch('/api/products?page_size=8'),
          fetch('/api/categories'),
        ]);
        const prodData = await prodRes.json();
        const catData = await catRes.json();
        if (prodData.success) setProducts(prodData.data);
        if (catData.success) setCategories(catData.data);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden mb-10 bg-gradient-to-r from-pink-200 via-pink-100 to-rose-100 p-8 md:p-12">
        <div className="relative z-10">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            🐻 欢迎来到小熊商城
          </h1>
          <p className="text-gray-600 text-lg mb-6">
            温柔生活，精选好物。发现属于你的小确幸。
          </p>
          <Link
            href="/products"
            className="inline-block px-6 py-3 bg-pink-500 text-white rounded-xl font-medium hover:bg-pink-600 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
          >
            立即选购
          </Link>
        </div>
        <div className="absolute right-8 top-1/2 -translate-y-1/2 text-8xl opacity-30 hidden md:block">
          🧸
        </div>
      </section>

      {/* Categories */}
      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-800 mb-4">商品分类</h2>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.id}`}
              className="bg-white rounded-xl p-4 text-center hover:shadow-md hover:-translate-y-0.5 transition-all border border-pink-50"
            >
              <span className="text-sm font-medium text-gray-700">{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-800">精选好物</h2>
          <Link href="/products" className="text-sm text-pink-500 hover:text-pink-600">
            查看全部 →
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-4 animate-pulse">
                <div className="aspect-square bg-pink-100 rounded-lg mb-3" />
                <div className="h-4 bg-pink-100 rounded w-3/4 mb-2" />
                <div className="h-4 bg-pink-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {products.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="bg-white rounded-xl overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-200 border border-pink-50 group"
              >
                <div className="aspect-square relative overflow-hidden bg-pink-50">
                  <Image
                    src={product.image || '/placeholder.png'}
                    alt={product.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    unoptimized
                  />
                </div>
                <div className="p-3">
                  <h3 className="text-sm font-medium text-gray-800 line-clamp-2 mb-2">
                    {product.name}
                  </h3>
                  <div className="flex items-center justify-between">
                    <span className="text-pink-600 font-bold">
                      ¥{parseFloat(product.price).toFixed(2)}
                    </span>
                    {product.stock > 0 ? (
                      <span className="text-xs text-gray-400">有货</span>
                    ) : (
                      <span className="text-xs text-red-400">缺货</span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
