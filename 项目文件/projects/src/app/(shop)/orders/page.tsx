'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';

interface Order {
  id: string;
  order_no: string;
  total_amount: string;
  discount_amount: string;
  status: string;
  created_at: string;
  address: string;
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending_payment: { label: '待付款', color: 'text-amber-600 bg-amber-50' },
  pending_shipment: { label: '待发货', color: 'text-blue-600 bg-blue-50' },
  pending_receipt: { label: '待收货', color: 'text-purple-600 bg-purple-50' },
  completed: { label: '已完成', color: 'text-green-600 bg-green-50' },
  cancelled: { label: '已取消', color: 'text-gray-500 bg-gray-100' },
};

export default function OrdersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    fetchOrders();
  }, [user, router, statusFilter]);

  const fetchOrders = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    const res = await fetch(`/api/orders?${params.toString()}`);
    const data = await res.json();
    if (data.success) setOrders(data.data);
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">我的订单</h1>

      {/* Status filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {[
          { value: '', label: '全部' },
          { value: 'pending_payment', label: '待付款' },
          { value: 'pending_shipment', label: '待发货' },
          { value: 'pending_receipt', label: '待收货' },
          { value: 'completed', label: '已完成' },
          { value: 'cancelled', label: '已取消' },
        ].map((item) => (
          <button
            key={item.value}
            onClick={() => setStatusFilter(item.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              statusFilter === item.value
                ? 'bg-pink-500 text-white'
                : 'bg-white text-gray-600 border border-pink-100 hover:bg-pink-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-6 animate-pulse h-24" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-6xl mb-4">📦</p>
          <p className="text-gray-500">暂无订单</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const statusInfo = STATUS_MAP[order.status] || { label: order.status, color: 'text-gray-500 bg-gray-100' };
            return (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block bg-white rounded-xl p-5 border border-pink-50 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-gray-400">订单号：{order.order_no}</span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
                    {statusInfo.label}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">{order.address}</span>
                  <span className="text-pink-600 font-bold">
                    ¥{parseFloat(order.total_amount).toFixed(2)}
                  </span>
                </div>
                <div className="text-xs text-gray-400 mt-2">
                  {new Date(order.created_at).toLocaleString('zh-CN')}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
