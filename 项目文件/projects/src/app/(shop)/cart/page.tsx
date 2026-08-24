'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/hooks/use-auth';

interface CartItem {
  id: string;
  quantity: number;
  products: {
    id: string;
    name: string;
    price: string;
    image: string;
    stock: number;
    status: string;
  };
}

export default function CartPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    fetchCart();
  }, [user, router]);

  const fetchCart = async () => {
    const res = await fetch('/api/cart');
    const data = await res.json();
    if (data.success) {
      setItems(data.data);
      setSelected(new Set(data.data.map((item: CartItem) => item.id)));
    }
    setLoading(false);
  };

  const updateQuantity = async (id: string, quantity: number) => {
    const res = await fetch(`/api/cart/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity }),
    });
    if (res.ok) {
      setItems(items.map(item => item.id === id ? { ...item, quantity } : item));
    }
  };

  const removeItem = async (id: string) => {
    const res = await fetch(`/api/cart/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setItems(items.filter(item => item.id !== id));
      selected.delete(id);
      setSelected(new Set(selected));
    }
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selected);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelected(newSelected);
  };

  const toggleAll = () => {
    if (selected.size === items.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(items.map(item => item.id)));
    }
  };

  const totalAmount = items
    .filter(item => selected.has(item.id))
    .reduce((sum, item) => sum + parseFloat(item.products.price) * item.quantity, 0);

  const handleCheckout = () => {
    if (selected.size === 0) return;
    const selectedItems = items.filter(item => selected.has(item.id));
    router.push(`/checkout?items=${encodeURIComponent(JSON.stringify(selectedItems.map(i => ({ id: i.id, product_id: i.products.id, quantity: i.quantity }))))}`);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 animate-pulse">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-4 h-24" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">购物车</h1>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-6xl mb-4">🛒</p>
          <p className="text-gray-500 mb-4">购物车是空的</p>
          <button
            onClick={() => router.push('/products')}
            className="px-6 py-3 bg-pink-500 text-white rounded-xl font-medium hover:bg-pink-600 transition-all"
          >
            去逛逛
          </button>
        </div>
      ) : (
        <>
          <div className="space-y-3 mb-6">
            {/* Select all */}
            <div className="flex items-center gap-3 px-4 py-2">
              <button
                onClick={toggleAll}
                className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                  selected.size === items.length
                    ? 'bg-pink-500 border-pink-500 text-white'
                    : 'border-pink-300'
                }`}
              >
                {selected.size === items.length && '✓'}
              </button>
              <span className="text-sm text-gray-600">全选</span>
            </div>

            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl p-4 flex items-center gap-4 border border-pink-50"
              >
                <button
                  onClick={() => toggleSelect(item.id)}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                    selected.has(item.id)
                      ? 'bg-pink-500 border-pink-500 text-white'
                      : 'border-pink-300'
                  }`}
                >
                  {selected.has(item.id) && '✓'}
                </button>
                <div className="w-16 h-16 relative rounded-lg overflow-hidden bg-pink-50 flex-shrink-0">
                  <Image
                    src={item.products.image || '/placeholder.png'}
                    alt={item.products.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-gray-800 truncate">
                    {item.products.name}
                  </h3>
                  <p className="text-pink-600 font-bold mt-1">
                    ¥{parseFloat(item.products.price).toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center border border-pink-200 rounded-lg overflow-hidden">
                  <button
                    onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                    className="px-2 py-1 text-sm hover:bg-pink-50"
                  >
                    -
                  </button>
                  <span className="px-3 py-1 text-sm">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, Math.min(item.products.stock, item.quantity + 1))}
                    className="px-2 py-1 text-sm hover:bg-pink-50"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          {/* Checkout bar */}
          <div className="bg-white rounded-xl p-4 border border-pink-100 flex items-center justify-between sticky bottom-4 shadow-lg">
            <div>
              <span className="text-sm text-gray-500">
                已选 <span className="text-pink-600 font-bold">{selected.size}</span> 件
              </span>
              <span className="ml-4 text-lg font-bold text-gray-800">
                合计：<span className="text-pink-600">¥{totalAmount.toFixed(2)}</span>
              </span>
            </div>
            <button
              onClick={handleCheckout}
              disabled={selected.size === 0}
              className="px-8 py-3 bg-pink-500 text-white rounded-xl font-medium hover:bg-pink-600 transition-all shadow-md disabled:opacity-50"
            >
              结算
            </button>
          </div>
        </>
      )}
    </div>
  );
}
