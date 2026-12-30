import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { fetchMyOrders, trackOrderPublicRPC } from '../services/api';
import { formatDate, formatINR, ORDER_STATUS_LABELS, ORDER_STATUS_STYLES } from '../lib/format';
import type { Order } from '../types';
import { usePageMeta } from '../hooks/usePageMeta';

const STAGES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'] as const;

export function TrackOrderPage() {
  usePageMeta({ title: 'Track Your Order' });

  const { orderNumber: routeOrderNum } = useParams<{ orderNumber?: string }>();
  const { user } = useAuth();

  const [orderNumber, setOrderNumber] = useState(routeOrderNum || '');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (routeOrderNum && user) {
      setLoading(true);
      fetchMyOrders(user.id).then((orders) => {
        const match = orders.find(
          (o) => o.order_number.toUpperCase() === routeOrderNum.toUpperCase()
        );
        if (match) setOrder(match);
        setLoading(false);
      });
    }
  }, [routeOrderNum, user]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setOrder(null);
    if (!orderNumber.trim() || !phone.trim()) {
      setErrorMsg('Please enter both your Order ID and registered mobile number.');
      return;
    }
    setLoading(true);
    const { data, error } = await trackOrderPublicRPC(orderNumber, phone);
    setLoading(false);
    if (error || !data) {
      setErrorMsg(error || 'Order not found.');
      toast.error(error || 'Order not found');
    } else {
      setOrder(data);
    }
  };

  const stageIdx = order ? STAGES.indexOf(order.status as (typeof STAGES)[number]) : -1;

  return (
    <div className="bg-ivory min-h-[75vh] py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-2">
            Insured Vault Transit
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian mb-3">
            Track Your Order
          </h1>
          <p className="text-sm text-taupe max-w-lg mx-auto">
            Enter your Samruddhi Order ID and registered mobile number to inspect live crafting, hallmarking, and delivery status.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="bg-white border border-sand p-6 sm:p-8 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-4 items-end mb-10"
        >
          <div className="md:col-span-5">
            <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
              Order ID
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="e.g. SAM-2026-1001"
              className="w-full border border-sand px-4 py-3 text-sm uppercase focus:border-gold focus:outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
              Registered Mobile
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile"
              className="w-full border border-sand px-4 py-3 text-sm focus:border-gold focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-obsidian hover:bg-maroon text-ivory py-3 px-4 text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <Search size={14} /> {loading ? 'Checking...' : 'Track'}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 p-5 text-sm text-center mb-8">
            {errorMsg}
          </div>
        )}

        {order && (
          <div className="bg-white border border-gold/40 p-6 sm:p-10 space-y-8 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-sand">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-taupe">Order Reference</p>
                <h2 className="font-serif text-3xl text-obsidian">{order.order_number}</h2>
                <p className="text-xs text-taupe mt-1">Placed on {formatDate(order.created_at)}</p>
              </div>
              <span
                className={`px-4 py-1.5 text-xs uppercase tracking-[0.16em] border font-semibold ${
                  ORDER_STATUS_STYLES[order.status] || 'bg-beige text-charcoal border-sand'
                }`}
              >
                {ORDER_STATUS_LABELS[order.status] || order.status}
              </span>
            </div>

            {/* Stepper */}
            {order.status === 'cancelled' ? (
              <div className="bg-rose-50 border border-rose-200 p-6 flex items-center gap-4 text-rose-800">
                <XCircle size={28} />
                <div>
                  <p className="font-serif text-2xl">Order Cancelled</p>
                  <p className="text-xs">If you paid online, any eligible refund will be processed within 5–7 business days.</p>
                </div>
              </div>
            ) : (
              <div className="py-4">
                <div className="flex flex-col gap-4 sm:grid sm:grid-cols-5 sm:gap-2 relative">
                  {STAGES.map((stage, idx) => {
                    const done = idx <= stageIdx;
                    const Icon =
                      stage === 'pending'
                        ? Package
                        : stage === 'confirmed'
                          ? CheckCircle2
                          : stage === 'processing'
                            ? Sparkles
                            : stage === 'shipped'
                              ? Truck
                              : ShieldCheck;
                    return (
                      <div key={stage} className="flex flex-row sm:flex-col items-center gap-3.5 sm:gap-0 sm:text-center relative">
                        {idx < STAGES.length - 1 && (
                          <>
                            <div
                              className={`sm:hidden absolute left-5 top-10 w-[2px] h-4 ${
                                idx < stageIdx ? 'bg-gold' : 'bg-sand'
                              }`}
                            />
                            <div
                              className={`hidden sm:block absolute top-5 left-1/2 w-full h-[2px] ${
                                idx < stageIdx ? 'bg-gold' : 'bg-sand'
                              }`}
                            />
                          </>
                        )}
                        <div
                          className={`relative z-10 w-10 h-10 shrink-0 rounded-full flex items-center justify-center border-2 transition-colors ${
                            done
                              ? 'bg-obsidian border-gold text-gold-light'
                              : 'bg-ivory border-sand text-taupe'
                          }`}
                        >
                          <Icon size={16} />
                        </div>
                        <p
                          className={`text-xs uppercase tracking-wider sm:mt-2.5 ${
                            done ? 'text-obsidian font-semibold' : 'text-taupe'
                          }`}
                        >
                          {ORDER_STATUS_LABELS[stage]}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tracking details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-beige/50 p-5 border border-sand text-sm">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-taupe">Courier Partner</p>
                <p className="font-medium text-obsidian mt-1">
                  {order.courier_name || 'Assigned upon dispatch'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-taupe">AWB / Tracking ID</p>
                <p className="font-medium text-obsidian mt-1">
                  {order.tracking_number || 'Pending dispatch'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-taupe">Estimated Delivery</p>
                <p className="font-medium text-obsidian mt-1">
                  {order.estimated_delivery ? formatDate(order.estimated_delivery) : '4–6 business days'}
                </p>
              </div>
            </div>

            {/* Items */}
            {order.order_items && order.order_items.length > 0 && (
              <div>
                <h3 className="font-serif text-2xl text-obsidian mb-3">Ordered Pieces</h3>
                <div className="divide-y divide-sand border border-sand">
                  {order.order_items.map((item) => (
                    <div key={item.id} className="p-4 flex items-center gap-4">
                      {item.product_image && (
                        <img
                          src={item.product_image}
                          alt={item.product_name}
                          className="w-16 h-16 object-cover border border-sand"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-serif text-lg text-obsidian">{item.product_name}</p>
                        <p className="text-xs text-taupe">
                          {item.selected_purity} • {item.selected_size} • Qty {item.quantity}
                        </p>
                      </div>
                      <p className="text-sm font-semibold">{formatINR(item.total_price)}</p>
                    </div>
                  ))}
                </div>
                <div className="text-right pt-4 text-lg font-semibold text-obsidian">
                  Total: {formatINR(order.total_amount)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
