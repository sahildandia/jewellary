import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchAllOrdersAdmin } from '../../services/api';
import { formatDate, formatINR, ORDER_STATUS_LABELS } from '../../lib/format';
import type { Order } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';

const PIE_COLORS = ['#C8A96A', '#5B141A', '#2B2622', '#9E7D3D', '#7A232B', '#6E655B'];

export function AdminReportsPage() {
  usePageMeta({ title: 'Sales Reports' });

  const [orders, setOrders] = useState<Order[]>([]);
  const [rangeDays, setRangeDays] = useState<number>(0);

  useEffect(() => {
    fetchAllOrdersAdmin().then(setOrders);
  }, []);

  const scopedOrders = useMemo(() => {
    if (rangeDays === 0) return orders;
    const cutoff = Date.now() - rangeDays * 24 * 60 * 60 * 1000;
    return orders.filter((o) => new Date(o.created_at).getTime() >= cutoff);
  }, [orders, rangeDays]);

  const metrics = useMemo(() => {
    const valid = scopedOrders.filter((o) => o.status !== 'cancelled');
    const revenue = valid.reduce((a, b) => a + Number(b.total_amount || 0), 0);
    const aov = valid.length > 0 ? revenue / valid.length : 0;
    const cod = valid.filter((o) => o.payment_method === 'cod').length;
    const rzp = valid.filter((o) => o.payment_method === 'razorpay').length;
    return { revenue, aov, validCount: valid.length, cod, rzp };
  }, [scopedOrders]);

  const statusData = useMemo(() => {
    const map = new Map<string, number>();
    scopedOrders.forEach((o) => {
      const k = ORDER_STATUS_LABELS[o.status] || o.status;
      map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [scopedOrders]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; qty: number }>();
    scopedOrders.forEach((o) => {
      if (o.status === 'cancelled') return;
      o.order_items?.forEach((item) => {
        const cur = map.get(item.product_name) || { name: item.product_name, revenue: 0, qty: 0 };
        cur.revenue += Number(item.total_price || 0);
        cur.qty += Number(item.quantity || 0);
        map.set(item.product_name, cur);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
  }, [scopedOrders]);

  const handleExportCSV = () => {
    const headers = ['Order Number', 'Date', 'Customer', 'Phone', 'Payment Method', 'Payment Status', 'Status', 'Total INR'];
    const rows = scopedOrders.map((o) => [
      o.order_number,
      formatDate(o.created_at),
      `"${o.customer_name.replace(/"/g, '""')}"`,
      o.customer_phone,
      o.payment_method,
      o.payment_status,
      o.status,
      o.total_amount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `samruddhi-sales-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">Analytics</p>
          <h1 className="font-serif text-4xl text-obsidian">Sales Reports</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value))}
            className="bg-white border border-sand px-3 py-2 text-xs uppercase tracking-wider"
          >
            <option value={0}>All Time</option>
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 90 Days</option>
          </select>
          <button
            type="button"
            onClick={handleExportCSV}
            className="bg-obsidian hover:bg-maroon text-ivory px-5 py-2 text-xs uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Net Revenue', value: formatINR(metrics.revenue) },
          { label: 'Completed/Active Orders', value: String(metrics.validCount) },
          { label: 'Average Order Value', value: formatINR(metrics.aov) },
          { label: 'COD / Razorpay Split', value: `${metrics.cod} / ${metrics.rzp}` },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-sand p-6">
            <p className="text-[11px] uppercase tracking-wider text-taupe mb-2">{card.label}</p>
            <p className="font-serif text-3xl text-obsidian font-semibold">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-sand p-6">
          <h2 className="font-serif text-2xl mb-4">Orders by Status</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" outerRadius={90} label>
                  {statusData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-sand p-6">
          <h2 className="font-serif text-2xl mb-4">Top Performing Pieces</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC8" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(val: number) => [formatINR(val), 'Sales']} />
                <Bar dataKey="revenue" fill="#5B141A" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
