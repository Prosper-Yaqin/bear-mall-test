'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';

interface CouponOption {
  id: string;
  status: string;
  coupons: {
    id: string;
    name: string;
    threshold: string;
    discount: string;
  };
}

function CheckoutContent() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const itemsStr = searchParams.get('items') || '[]';
  const items: Array<{ id: string; product_id: string; quantity: number }> = JSON.parse(itemsStr);

  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [remark, setRemark] = useState('');
  const [coupons, setCoupons] = useState<CouponOption[]>([]);
  const [selectedCoupon, setSelectedCoupon] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    fetchCoupons();
  }, [user, router]);

  const fetchCoupons = async () => {
    const res = await fetch('/api/coupons/my');
    const data = await res.json();
    if (data.success) {
      setCoupons(data.data.filter((c: CouponOption) => c.status === 'unused'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address || !phone) { setError('请填写收货地址和联系电话'); return; }
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cart_item_ids: items.map(i => i.id),
          address,
          phone,
          remark,
          user_coupon_id: selectedCoupon || null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/orders/${data.data.id}`);
      } else {
        setError(data.error || '提交失败');
      }
    } catch {
      setError('网络错误');
    }
    setSubmitting(false);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">确认订单</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Address */}
        <div className="bg-white rounded-xl p-6 border border-pink-100">
          <h2 className="text-lg font-medium text-gray-800 mb-4">收货信息</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">收货地址</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300"
                placeholder="请输入详细收货地址"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">联系电话</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300"
                placeholder="请输入联系电话"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">备注（选填）</label>
              <textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300 resize-none"
                rows={2}
                placeholder="订单备注"
              />
            </div>
          </div>
        </div>

        {/* Order items */}
        <div className="bg-white rounded-xl p-6 border border-pink-100">
          <h2 className="text-lg font-medium text-gray-800 mb-4">商品清单</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-gray-600">商品 x {item.quantity}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Coupon */}
        {coupons.length > 0 && (
          <div className="bg-white rounded-xl p-6 border border-pink-100">
            <h2 className="text-lg font-medium text-gray-800 mb-4">优惠券</h2>
            <select
              value={selectedCoupon}
              onChange={(e) => setSelectedCoupon(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300"
            >
              <option value="">不使用优惠券</option>
              {coupons.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.coupons.name}（满{c.coupons.threshold}减{c.coupons.discount}）
                </option>
              ))}
            </select>
          </div>
        )}

        {error && (
          <div className="px-4 py-3 bg-red-50 text-red-600 text-sm rounded-xl">{error}</div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-pink-500 text-white rounded-xl font-medium hover:bg-pink-600 transition-all shadow-md disabled:opacity-50"
        >
          {submitting ? '提交中...' : '提交订单'}
        </button>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="max-w-2xl mx-auto px-4 py-8 text-center text-gray-400">加载中...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
