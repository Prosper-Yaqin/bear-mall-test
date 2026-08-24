'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/hooks/use-auth';

interface Product {
  id: string;
  name: string;
  description: string;
  price: string;
  stock: number;
  image: string;
  status: string;
  categories?: { name: string };
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function fetchProduct() {
      const res = await fetch(`/api/products/${params.id}`);
      const data = await res.json();
      if (data.success) setProduct(data.data);
      setLoading(false);
    }
    fetchProduct();
  }, [params.id]);

  const handleAddToCart = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    setAdding(true);
    setMessage('');
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: product?.id, quantity }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage('已添加到购物车');
        setTimeout(() => setMessage(''), 2000);
      } else {
        setMessage(data.error || '添加失败');
      }
    } catch {
      setMessage('网络错误');
    }
    setAdding(false);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 animate-pulse">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="aspect-square bg-pink-100 rounded-2xl" />
          <div className="space-y-4">
            <div className="h-8 bg-pink-100 rounded w-3/4" />
            <div className="h-6 bg-pink-100 rounded w-1/4" />
            <div className="h-20 bg-pink-100 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <p className="text-6xl mb-4">😢</p>
        <p className="text-gray-500">商品不存在</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid md:grid-cols-2 gap-8">
        {/* Image */}
        <div className="aspect-square relative rounded-2xl overflow-hidden bg-pink-50">
          <Image
            src={product.image || '/placeholder.png'}
            alt={product.name}
            fill
            className="object-cover"
            unoptimized
          />
        </div>

        {/* Info */}
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">{product.name}</h1>
            {product.categories && (
              <span className="inline-block px-3 py-1 bg-pink-100 text-pink-600 text-xs rounded-full">
                {product.categories.name}
              </span>
            )}
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-pink-600">
              ¥{parseFloat(product.price).toFixed(2)}
            </span>
          </div>

          <p className="text-gray-600 leading-relaxed">{product.description}</p>

          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-500">库存：</span>
            <span className={product.stock > 0 ? 'text-green-600' : 'text-red-500'}>
              {product.stock > 0 ? `${product.stock} 件` : '缺货'}
            </span>
          </div>

          {product.status === 'on_sale' && product.stock > 0 && (
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-pink-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="px-4 py-2 hover:bg-pink-50 transition-colors text-gray-600"
                >
                  -
                </button>
                <span className="px-4 py-2 text-sm font-medium min-w-[3rem] text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity(q => Math.min(product.stock, q + 1))}
                  className="px-4 py-2 hover:bg-pink-50 transition-colors text-gray-600"
                >
                  +
                </button>
              </div>
              <button
                onClick={handleAddToCart}
                disabled={adding}
                className="flex-1 px-6 py-3 bg-pink-500 text-white rounded-xl font-medium hover:bg-pink-600 transition-all shadow-md hover:shadow-lg disabled:opacity-50"
              >
                {adding ? '添加中...' : '加入购物车'}
              </button>
            </div>
          )}

          {message && (
            <p className={`text-sm ${message.includes('失败') || message.includes('错误') ? 'text-red-500' : 'text-green-600'}`}>
              {message}
            </p>
          )}

          {product.status !== 'on_sale' && (
            <div className="px-4 py-3 bg-gray-100 rounded-xl text-gray-500 text-sm">
              该商品已下架
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
