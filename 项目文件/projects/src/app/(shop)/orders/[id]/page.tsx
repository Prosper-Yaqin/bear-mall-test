'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';

interface OrderDetail {
  id: string;
  order_no: string;
  total_amount: string;
  discount_amount: string;
  status: string;
  address: string;
  phone: string;
  remark: string;
  created_at: string;
  order_items: Array<{
    id: string;
    product_name: string;
    product_price: string;
    quantity: number;
    image: string;
  }>;
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending_payment: { label: '待付款', color: 'text-amber-600 bg-amber-50' },
  pending_shipment: { label: '待发货', color: 'text-blue-600 bg-blue-50' },
  pending_receipt: { label: '待收货', color: 'text-purple-600 bg-purple-50' },
  completed: { label: '已完成', color: 'text-green-600 bg-green-50' },
  cancelled: { label: '已取消', color: 'text-gray-500 bg-gray-100' },
};

export default function OrderDetailPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    fetchOrder();
  }, [user, params.id, router]);

  const fetchOrder = async () => {
    const res = await fetch(`/api/orders/${params.id}`);
    const data = await res.json();
    if (data.success) setOrder(data.data);
    setLoading(false);
  };

  const handleAction = async (action: string) => {
    setActionLoading(true);
    const res = await fetch(`/api/orders/${params.id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (data.success) {
      fetchOrder();
    }
    setActionLoading(false);
  };

  if (loading) {
    return <div className="max-w-2xl mx-auto px-4 py-8 animate-pulse"><div className="bg-white rounded-xl p-6 h-64" /></div>;
  }

  if (!order) {
    return <div className="max-w-2xl mx-auto px-4 py-16 text-center"><p className="text-gray-500">订单不存在</p></div>;
  }

  const statusInfo = STATUS_MAP[order.status] || { label: order.status, color: 'text-gray-500 bg-gray-100' };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">订单详情</h1>

      {/* Status */}
      <div className="bg-white rounded-xl p-6 border border-pink-100 mb-4">
        <div className="flex items-center justify-between mb-4">
          <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
          <span className="text-xs text-gray-400">{order.order_no}</span>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {order.status === 'pending_payment' && (
            <>
              <button
                onClick={() => handleAction('pay')}
                disabled={actionLoading}
                className="px-4 py-2 bg-pink-500 text-white rounded-lg text-sm font-medium hover:bg-pink-600 transition-all disabled:opacity-50"
              >
                模拟支付
              </button>
              <button
                onClick={() => handleAction('cancel')}
                disabled={actionLoading}
                className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50 transition-all"
              >
                取消订单
              </button>
            </>
          )}
          {order.status === 'pending_shipment' && (
            <button
              onClick={() => handleAction('cancel')}
              disabled={actionLoading}
              className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50 transition-all"
            >
              取消订单
            </button>
          )}
          {order.status === 'pending_receipt' && (
            <button
              onClick={() => handleAction('receive')}
              disabled={actionLoading}
              className="px-4 py-2 bg-pink-500 text-white rounded-lg text-sm font-medium hover:bg-pink-600 transition-all disabled:opacity-50"
            >
              确认收货
            </button>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="bg-white rounded-xl p-6 border border-pink-100 mb-4">
        <h2 className="text-sm font-medium text-gray-600 mb-4">商品信息</h2>
        <div className="space-y-3">
          {order.order_items.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-pink-50 overflow-hidden relative flex-shrink-0">
                {item.image && (
                  <img src={item.image} alt={item.product_name} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 truncate">{item.product_name}</p>
                <p className="text-xs text-gray-400">x{item.quantity}</p>
              </div>
              <span className="text-sm text-gray-600">¥{parseFloat(item.product_price).toFixed(2)}</span>
            </div>
          ))}
        </div>
        <hr className="my-4 border-pink-50" />
        <div className="space-y-1 text-sm">
          <div className="flex justify-between text-gray-500">
            <span>商品总额</span>
            <span>¥{parseFloat(order.total_amount).toFixed(2)}</span>
          </div>
          {parseFloat(order.discount_amount) > 0 && (
            <div className="flex justify-between text-green-600">
              <span>优惠券减免</span>
              <span>-¥{parseFloat(order.discount_amount).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-gray-800 pt-2 border-t border-pink-50">
            <span>实付金额</span>
            <span className="text-pink-600">
              ¥{(parseFloat(order.total_amount) - parseFloat(order.discount_amount)).toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="bg-white rounded-xl p-6 border border-pink-100">
        <h2 className="text-sm font-medium text-gray-600 mb-3">收货信息</h2>
        <div className="space-y-2 text-sm text-gray-600">
          <p>收货地址：{order.address}</p>
          <p>联系电话：{order.phone}</p>
          {order.remark && <p>备注：{order.remark}</p>}
          <p>下单时间：{new Date(order.created_at).toLocaleString('zh-CN')}</p>
        </div>
      </div>
    </div>
  );
}
