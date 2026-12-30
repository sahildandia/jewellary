import { useEffect, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { fetchAllOrdersAdmin, updateOrderAdmin } from '../../services/api';
import {
  formatDate,
  formatINR,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
} from '../../lib/format';
import type { Order, OrderStatus } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';

const STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function AdminOrdersPage() {
  usePageMeta({ title: 'Manage Orders' });

  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [courier, setCourier] = useState('');
  const [trackingNo, setTrackingNo] = useState('');
  const [statusEdit, setStatusEdit] = useState<OrderStatus>('pending');

  const load = async () => {
    const data = await fetchAllOrdersAdmin();
    setOrders(data);
  };

  useEffect(() => {
    load();
  }, []);

  const openOrder = (o: Order) => {
    setSelected(o);
    setCourier(o.courier_name || '');
    setTrackingNo(o.tracking_number || '');
    setStatusEdit(o.status);
  };

  const handleQuickStatus = async (orderId: string, nextStatus: OrderStatus) => {
    const { error } = await updateOrderAdmin(orderId, { status: nextStatus });
    if (error) toast.error(error);
    else {
      toast.success(`Order status updated to ${ORDER_STATUS_LABELS[nextStatus]}`);
      load();
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const { error } = await updateOrderAdmin(selected.id, {
      status: statusEdit,
      courier_name: courier.trim() || null,
      tracking_number: trackingNo.trim() || null,
    });
    if (error) toast.error(error);
    else {
      toast.success('Order tracking & status saved!');
      setSelected(null);
      load();
    }
  };

  const filtered = orders.filter((o) => {
    const matchesStatus = filterStatus === 'all' || o.status === filterStatus;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_phone.includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">Fulfillment</p>
        <h1 className="font-serif text-4xl text-obsidian">Orders ({orders.length})</h1>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterStatus('all')}
          className={`px-4 py-2 text-xs uppercase tracking-wider border ${filterStatus === 'all' ? 'bg-obsidian text-gold-light border-obsidian' : 'bg-white border-sand'}`}
        >
          All ({orders.length})
        </button>
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`px-4 py-2 text-xs uppercase tracking-wider border ${filterStatus === st ? 'bg-maroon text-ivory border-maroon' : 'bg-white border-sand'}`}
          >
            {ORDER_STATUS_LABELS[st]} ({orders.filter((o) => o.status === st).length})
          </button>
        ))}
      </div>

      <div className="bg-white border border-sand p-4">
        <div className="relative max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order ID, customer, mobile..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-sand focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-sand p-8 text-center text-sm text-taupe">
            No orders found for this filter.
          </div>
        ) : (
          filtered.map((o) => (
            <div key={o.id} className="bg-white border border-sand p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-obsidian">{o.order_number}</p>
                  <p className="text-xs text-charcoal">{o.customer_name} • {o.customer_phone}</p>
                  <p className="text-[11px] text-taupe mt-0.5">
                    {formatDate(o.created_at)} • {o.payment_method.toUpperCase()} ({o.payment_status})
                  </p>
                </div>
                <p className="font-semibold text-obsidian shrink-0">{formatINR(o.total_amount)}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-sand/60">
                <select
                  value={o.status}
                  onChange={(e) => handleQuickStatus(o.id, e.target.value as OrderStatus)}
                  className={`flex-1 text-[11px] uppercase px-2.5 py-2 border font-medium ${ORDER_STATUS_STYLES[o.status]}`}
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>{ORDER_STATUS_LABELS[st]}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => openOrder(o)}
                  className="inline-flex items-center gap-1 border border-sand hover:border-gold px-3.5 py-2 text-xs shrink-0"
                >
                  <Eye size={13} /> View
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="hidden md:block bg-white border border-sand overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead className="bg-beige/70 text-left text-[11px] uppercase tracking-wider border-b border-sand">
            <tr>
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-taupe">
                  No orders found for this filter.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-semibold">{o.order_number}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-obsidian">{o.customer_name}</p>
                    <p className="text-[11px] text-taupe">{o.customer_phone}</p>
                  </td>
                  <td className="px-4 py-3 uppercase text-xs">
                    <span>{o.payment_method}</span>
                    <span className="block text-[10px] text-taupe">{o.payment_status}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatINR(o.total_amount)}</td>
                  <td className="px-4 py-3 text-xs text-taupe">{formatDate(o.created_at)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={(e) => handleQuickStatus(o.id, e.target.value as OrderStatus)}
                      className={`text-[11px] uppercase px-2.5 py-1 border font-medium ${ORDER_STATUS_STYLES[o.status]}`}
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>{ORDER_STATUS_LABELS[st]}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openOrder(o)}
                      className="inline-flex items-center gap-1 border border-sand hover:border-gold px-3 py-1.5 text-xs"
                    >
                      <Eye size={13} /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Details Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-obsidian/60" onClick={() => setSelected(null)} />
          <aside className="relative w-full max-w-lg bg-ivory h-full shadow-2xl overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-sand">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gold-dark">Order Details</p>
                <h2 className="font-serif text-3xl text-obsidian">{selected.order_number}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="bg-white border border-sand p-4 text-sm space-y-1">
              <p className="font-semibold text-obsidian">{selected.customer_name}</p>
              <p className="text-taupe">{selected.customer_email} • {selected.customer_phone}</p>
              <p className="text-taupe pt-2">
                {selected.shipping_address.address_line1}
                {selected.shipping_address.address_line2 ? `, ${selected.shipping_address.address_line2}` : ''}
                , {selected.shipping_address.city}, {selected.shipping_address.state} – {selected.shipping_address.pincode}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-serif text-xl">Items</h3>
              <div className="bg-white border border-sand divide-y divide-sand/60">
                {selected.order_items?.map((item) => (
                  <div key={item.id} className="p-3 flex items-center gap-3 text-sm">
                    {item.product_image && (
                      <img src={item.product_image} alt="" className="w-12 h-12 object-cover border border-sand" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.product_name}</p>
                      <p className="text-[11px] text-taupe">
                        {item.selected_purity} • {item.selected_size} • Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold">{formatINR(item.total_price)}</span>
                  </div>
                ))}
              </div>
              <div className="text-right text-sm space-y-1 pt-2">
                <p>Subtotal: {formatINR(selected.subtotal)}</p>
                {selected.discount_amount > 0 && <p className="text-emerald-700">Discount: -{formatINR(selected.discount_amount)}</p>}
                <p>Shipping: {formatINR(selected.shipping_amount)}</p>
                <p className="font-bold text-lg">Total: {formatINR(selected.total_amount)}</p>
              </div>
            </div>

            <form onSubmit={handleSaveDetails} className="bg-white border border-gold/40 p-5 space-y-4">
              <h3 className="font-serif text-xl">Update Fulfillment &amp; Tracking</h3>
              <div>
                <label className="text-[11px] uppercase tracking-wider block mb-1">Order Status</label>
                <select
                  value={statusEdit}
                  onChange={(e) => setStatusEdit(e.target.value as OrderStatus)}
                  className="w-full border border-sand px-3 py-2 text-sm bg-white"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>{ORDER_STATUS_LABELS[st]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider block mb-1">Courier Name</label>
                <input
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  placeholder="e.g. Sequel Insured Logistics / BlueDart"
                  className="w-full border border-sand px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider block mb-1">Tracking / AWB Number</label>
                <input
                  value={trackingNo}
                  onChange={(e) => setTrackingNo(e.target.value)}
                  placeholder="e.g. SQL994827164"
                  className="w-full border border-sand px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-obsidian hover:bg-maroon text-ivory py-3 text-xs uppercase tracking-[0.2em]"
              >
                Save Order Update
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
