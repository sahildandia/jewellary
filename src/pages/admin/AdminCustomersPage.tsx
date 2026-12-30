import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { fetchAllCustomersAdmin, fetchAllOrdersAdmin } from '../../services/api';
import { formatDate, formatINR } from '../../lib/format';
import type { Order, UserProfile } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';

export function AdminCustomersPage() {
  usePageMeta({ title: 'Customers' });

  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([fetchAllCustomersAdmin(), fetchAllOrdersAdmin()]).then(([c, o]) => {
      setCustomers(c);
      setOrders(o);
    });
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.includes(search)
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">Directory</p>
        <h1 className="font-serif text-4xl text-obsidian">Customers ({customers.length})</h1>
      </div>

      <div className="bg-white border border-sand p-4">
        <div className="relative max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or mobile..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-sand focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-white border border-sand overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead className="bg-beige/70 text-left text-[11px] uppercase tracking-wider border-b border-sand">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Total Spent</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {filtered.map((c) => {
              const userOrders = orders.filter(
                (o) => (o.user_id === c.id || o.customer_email === c.email) && o.status !== 'cancelled'
              );
              const spent = userOrders.reduce((acc, o) => acc + Number(o.total_amount || 0), 0);
              return (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium text-obsidian">{c.full_name || '—'}</td>
                  <td className="px-4 py-3 text-charcoal">{c.email}</td>
                  <td className="px-4 py-3 text-taupe">{c.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[10px] uppercase px-2 py-0.5 border ${c.role === 'admin' ? 'bg-maroon/10 text-maroon border-maroon/30' : 'bg-beige text-charcoal border-sand'}`}>
                      {c.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">{userOrders.length}</td>
                  <td className="px-4 py-3 font-semibold">{formatINR(spent)}</td>
                  <td className="px-4 py-3 text-xs text-taupe">{formatDate(c.created_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
