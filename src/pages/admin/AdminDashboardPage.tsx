import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  IndianRupee,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  fetchAllCustomersAdmin,
  fetchAllOrdersAdmin,
  fetchProducts,
} from '../../services/api';
import {
  formatDate,
  formatINR,
  getStockQuantity,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
} from '../../lib/format';
import type { Order, Product, UserProfile } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';

export function AdminDashboardPage() {
  usePageMeta({ title: 'Admin Dashboard' });

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchAllOrdersAdmin(),
      fetchProducts(true),
      fetchAllCustomersAdmin(),
    ]).then(([o, p, c]) => {
      setOrders(o);
      setProducts(p);
      setCustomers(c);
      setLoading(false);
    });
  }, []);

  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const revenue = activeOrders.reduce((acc, o) => acc + Number(o.total_amount || 0), 0);
    const lowStock = products.filter(
      (p) => getStockQuantity(p) <= (p.inventory?.low_stock_threshold ?? 3)
    );
    return {
      revenue,
      totalOrders: orders.length,
      totalCustomers: customers.filter((c) => c.role === 'customer').length,
      totalProducts: products.length,
      lowStock,
    };
  }, [orders, products, customers]);

  const revenueChartData = useMemo(() => {
    const map = new Map<string, { date: string; revenue: number; orders: number }>();
    const last10 = [...orders].reverse();
    last10.forEach((o) => {
      if (o.status === 'cancelled') return;
      const d = new Date(o.created_at).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      });
      const prev = map.get(d) || { date: d, revenue: 0, orders: 0 };
      prev.revenue += Number(o.total_amount || 0);
      prev.orders += 1;
      map.set(d, prev);
    });
    if (map.size === 0) {
      return [{ date: 'Today', revenue: 0, orders: 0 }];
    }
    return Array.from(map.values()).slice(-10);
  }, [orders]);

  const categoryChartData = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((p) => {
      const cat = p.category?.name || 'Other';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([category, count]) => ({ category, count }));
  }, [products]);

  if (loading) {
    return <div className="py-20 text-center text-taupe">Loading live analytics...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">Executive Overview</p>
          <h1 className="font-serif text-4xl text-obsidian">Dashboard</h1>
        </div>
        <Link
          to="/admin/products"
          className="bg-obsidian hover:bg-maroon text-ivory px-5 py-2.5 text-xs uppercase tracking-[0.18em] self-start sm:self-auto"
        >
          + Add New Product
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total Sales Revenue', value: formatINR(stats.revenue), icon: IndianRupee, sub: 'Excluding cancelled' },
          { label: 'Total Orders', value: String(stats.totalOrders), icon: ShoppingCart, sub: 'Live database orders' },
          { label: 'Customers', value: String(stats.totalCustomers), icon: Users, sub: `${stats.totalProducts} catalog SKUs` },
          { label: 'Low Stock Alerts', value: String(stats.lowStock.length), icon: AlertTriangle, sub: 'Needs restocking', warn: stats.lowStock.length > 0 },
        ].map(({ label, value, icon: Icon, sub, warn }) => (
          <div key={label} className="bg-white border border-sand p-6 shadow-xs">
            <div className="flex items-start justify-between mb-4">
              <span className="text-[11px] uppercase tracking-[0.16em] text-taupe">{label}</span>
              <div className={`w-9 h-9 rounded-sm flex items-center justify-center ${warn ? 'bg-amber-100 text-amber-800' : 'bg-beige text-gold-dark'}`}>
                <Icon size={17} />
              </div>
            </div>
            <p className="font-serif text-3xl text-obsidian font-semibold">{value}</p>
            <p className="text-[11px] text-taupe mt-1">{sub}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-sand p-6">
          <h2 className="font-serif text-2xl text-obsidian mb-5">Revenue Analytics</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChartData}>
                <defs>
                  <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C8A96A" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#C8A96A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC8" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6E655B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6E655B' }} />
                <Tooltip formatter={(val: number) => [formatINR(val), 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#5B141A" strokeWidth={2} fill="url(#goldFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-sand p-6">
          <h2 className="font-serif text-2xl text-obsidian mb-5">Products by Category</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC8" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6E655B' }} />
                <YAxis dataKey="category" type="category" tick={{ fontSize: 11, fill: '#2B2622' }} width={95} />
                <Tooltip />
                <Bar dataKey="count" fill="#C8A96A" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-sand p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-2xl text-obsidian">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-maroon hover:underline inline-flex items-center gap-1">
              View All <ArrowRight size={12} />
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-taupe py-8 text-center">No customer orders placed yet.</p>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="sm:hidden space-y-3">
                {orders.slice(0, 6).map((o) => (
                  <div key={o.id} className="border border-sand p-3.5 space-y-2 bg-ivory/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-obsidian">{o.order_number}</span>
                      <span className={`px-2 py-0.5 text-[10px] uppercase border ${ORDER_STATUS_STYLES[o.status]}`}>
                        {ORDER_STATUS_LABELS[o.status]}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-taupe">
                      <span>{o.customer_name} • {formatDate(o.created_at)}</span>
                      <span className="font-semibold text-obsidian text-sm">{formatINR(o.total_amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
              {/* Desktop Table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm min-w-[540px]">
                  <thead className="text-left text-[11px] uppercase tracking-wider text-taupe border-b border-sand">
                    <tr>
                      <th className="pb-3 pr-3">Order</th>
                      <th className="pb-3 pr-3">Customer</th>
                      <th className="pb-3 pr-3">Date</th>
                      <th className="pb-3 pr-3">Total</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/60">
                    {orders.slice(0, 6).map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 pr-3 font-medium whitespace-nowrap">{o.order_number}</td>
                        <td className="py-3 pr-3 text-charcoal">{o.customer_name}</td>
                        <td className="py-3 pr-3 text-taupe text-xs whitespace-nowrap">{formatDate(o.created_at)}</td>
                        <td className="py-3 pr-3 font-semibold whitespace-nowrap">{formatINR(o.total_amount)}</td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 text-[10px] uppercase border whitespace-nowrap ${ORDER_STATUS_STYLES[o.status]}`}>
                            {ORDER_STATUS_LABELS[o.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-sand p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-2xl text-obsidian">Low Stock</h2>
            <Link to="/admin/inventory" className="text-xs text-maroon hover:underline">
              Manage
            </Link>
          </div>
          <div className="space-y-3">
            {stats.lowStock.length === 0 ? (
              <p className="text-sm text-emerald-700 py-6 text-center flex flex-col items-center gap-2">
                <Package size={24} /> All SKUs comfortably stocked!
              </p>
            ) : (
              stats.lowStock.slice(0, 6).map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm border-b border-sand/60 pb-2.5">
                  <div className="min-w-0 pr-2">
                    <p className="font-medium text-obsidian truncate">{p.name}</p>
                    <p className="text-[11px] text-taupe">{p.sku}</p>
                  </div>
                  <span className="shrink-0 bg-amber-100 text-amber-900 text-xs font-semibold px-2.5 py-0.5">
                    {getStockQuantity(p)} left
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
