'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';

interface Coupon {
  id: string;
  name: string;
  threshold: string;
  discount: string;
  stock: number;
  end_time: string;
}

interface UserCoupon {
  id: string;
  status: string;
  coupons: {
    id: string;
    name: string;
    threshold: string;
    discount: string;
    end_time: string;
  };
}

export default function CouponsPage() {
  const { user } = useAuth();
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);
  const [myCoupons, setMyCoupons] = useState<UserCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [availRes, myRes] = await Promise.all([
        fetch('/api/coupons'),
        user ? fetch('/api/coupons/my') : Promise.resolve(null),
      ]);
      const availData = await availRes.json();
      if (availData.success) setAvailableCoupons(availData.data);
      if (myRes) {
        const myData = await myRes.json();
        if (myData.success) setMyCoupons(myData.data);
      }
    } catch (err) {
      console.error('Failed to fetch coupons:', err);
    }
    setLoading(false);
  };

  const handleClaim = async (couponId: string) => {
    if (!user) return;
    setClaiming(couponId);
    const res = await fetch(`/api/coupons/${couponId}/claim`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      fetchData();
    }
    setClaiming(null);
  };

  const claimedCouponIds = new Set(myCoupons.filter(c => c.status === 'unused').map(c => c.coupons.id));

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-8 text-center text-gray-400">加载中...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">优惠券中心</h1>

      {/* Available coupons */}
      <section className="mb-8">
        <h2 className="text-lg font-medium text-gray-700 mb-4">可领取的优惠券</h2>
        {availableCoupons.length === 0 ? (
          <p className="text-gray-400 text-sm">暂无可领取的优惠券</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {availableCoupons.map((coupon) => {
              const alreadyClaimed = claimedCouponIds.has(coupon.id);
              return (
                <div
                  key={coupon.id}
                  className="bg-white rounded-xl border border-pink-100 overflow-hidden flex"
                >
                  <div className="bg-gradient-to-b from-pink-400 to-pink-500 w-24 flex flex-col items-center justify-center text-white p-3">
                    <span className="text-2xl font-bold">¥{parseFloat(coupon.discount).toFixed(0)}</span>
                    <span className="text-xs opacity-80">满减券</span>
                  </div>
                  <div className="flex-1 p-4 flex flex-col justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{coupon.name}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        满¥{parseFloat(coupon.threshold).toFixed(0)}可用
                      </p>
                      <p className="text-xs text-gray-400">
                        有效期至 {new Date(coupon.end_time).toLocaleDateString('zh-CN')}
                      </p>
                    </div>
                    <button
                      onClick={() => handleClaim(coupon.id)}
                      disabled={alreadyClaimed || claiming === coupon.id || !user}
                      className={`mt-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        alreadyClaimed
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-pink-500 text-white hover:bg-pink-600'
                      }`}
                    >
                      {alreadyClaimed ? '已领取' : claiming === coupon.id ? '领取中...' : '立即领取'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* My coupons */}
      {user && (
        <section>
          <h2 className="text-lg font-medium text-gray-700 mb-4">我的优惠券</h2>
          {myCoupons.length === 0 ? (
            <p className="text-gray-400 text-sm">暂无优惠券</p>
          ) : (
            <div className="space-y-2">
              {myCoupons.map((uc) => (
                <div
                  key={uc.id}
                  className={`bg-white rounded-xl p-4 border flex items-center justify-between ${
                    uc.status === 'unused' ? 'border-pink-100' : 'border-gray-100 opacity-60'
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">{uc.coupons.name}</p>
                    <p className="text-xs text-gray-400">
                      满¥{parseFloat(uc.coupons.threshold).toFixed(0)}减¥{parseFloat(uc.coupons.discount).toFixed(0)}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs ${
                    uc.status === 'unused' ? 'text-pink-600 bg-pink-50' :
                    uc.status === 'used' ? 'text-gray-500 bg-gray-100' :
                    'text-gray-400 bg-gray-50'
                  }`}>
                    {uc.status === 'unused' ? '可使用' : uc.status === 'used' ? '已使用' : '已退回'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
