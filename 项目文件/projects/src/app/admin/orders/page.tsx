'use client';

import { useEffect, useState } from 'react';

interface Order {
  id: string;
  order_no: string;
  total_amount: string;
  status: string;
  address: string;
  created_at: string;
  users?: { username: string; nickname: string };
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending_payment: { label: '待付款', color: 'text-amber-600 bg-amber-50' },
  pending_shipment: { label: '待发货', color: 'text-blue-600 bg-blue-50' },
  pending_receipt: { label: '待收货', color: 'text-purple-600 bg-purple-50' },
  completed: { label: '已完成', color: 'text-green-600 bg-green-50' },
  cancelled: { label: '已取消', color: 'text-gray-500 bg-gray-100' },
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const fetchOrders = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    const res = await fetch(`/api/admin/orders?${params.toString()}`);
    const data = await res.json();
    if (data.success) setOrders(data.data);
    setLoading(false);
  };

  const handleShip = async (orderId: string) => {
    await fetch(`/api/orders/${orderId}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ship' }),
    });
    fetchOrders();
  };

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold text-gray-800 mb-6">订单管理</h1>

      {/* Filter */}
      <div className="flex gap-2 mb-6">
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
            className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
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
        <div className="text-center py-8 text-gray-400">加载中...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-8 text-gray-400">暂无订单</div>
      ) : (
        <div className="bg-white rounded-xl border border-pink-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-pink-50/50">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">订单号</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">用户</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">金额</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">状态</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">时间</th>
                <th className="px-4 py-3 text-right text-gray-600 font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pink-50">
              {orders.map((order) => {
                const statusInfo = STATUS_MAP[order.status] || { label: order.status, color: '' };
                const userInfo = order.users;
                return (
                  <tr key={order.id} className="hover:bg-pink-50/30">
                    <td className="px-4 py-3 text-gray-800 font-mono text-xs">{order.order_no}</td>
                    <td className="px-4 py-3 text-gray-600">{userInfo?.nickname || userInfo?.username || '-'}</td>
                    <td className="px-4 py-3 text-gray-800">¥{parseFloat(order.total_amount).toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {new Date(order.created_at).toLocaleString('zh-CN')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setDetailOrder(order)}
                          className="px-2.5 py-1 text-xs text-pink-600 hover:bg-pink-50 rounded-lg"
                        >
                          详情
                        </button>
                        {order.status === 'pending_shipment' && (
                          <button
                            onClick={() => handleShip(order.id)}
                            className="px-2.5 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded-lg"
                          >
                            发货
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {detailOrder && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold text-gray-800 mb-4">订单详情</h2>
            <div className="space-y-2 text-sm">
              <p><span className="text-gray-500">订单号：</span>{detailOrder.order_no}</p>
              <p><span className="text-gray-500">金额：</span>¥{parseFloat(detailOrder.total_amount).toFixed(2)}</p>
              <p><span className="text-gray-500">地址：</span>{detailOrder.address}</p>
              <p><span className="text-gray-500">时间：</span>{new Date(detailOrder.created_at).toLocaleString('zh-CN')}</p>
            </div>
            <button
              onClick={() => setDetailOrder(null)}
              className="mt-4 w-full py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
