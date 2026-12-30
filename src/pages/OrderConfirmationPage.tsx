import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, PackageCheck, Printer, ArrowRight, ShieldCheck } from 'lucide-react';
import { formatDate, formatINR } from '../lib/format';
import { trackOrderPublicRPC } from '../services/api';
import type { Order } from '../types';
import { usePageMeta } from '../hooks/usePageMeta';

export function OrderConfirmationPage() {
  usePageMeta({ title: 'Order Confirmed' });

  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const state = location.state as { orderSummary?: any; phone?: string } | null;

  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (orderNumber && state?.phone) {
      trackOrderPublicRPC(orderNumber, state.phone).then(({ data }) => {
        if (data) setOrder(data);
      });
    }
  }, [orderNumber, state?.phone]);

  const summary = order || state?.orderSummary;

  return (
    <div className="bg-ivory min-h-[75vh] py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white border border-gold/40 shadow-lg p-8 sm:p-12">
        <div className="text-center pb-8 border-b border-sand">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 size={32} className="text-emerald-700" />
          </div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold-dark mb-2">
            Thank You For Choosing Samruddhi
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian mb-3">
            Order Confirmed
          </h1>
          <p className="text-sm text-taupe max-w-md mx-auto">
            Your fine jewellery order has been received by our showroom vault team. A confirmation summary has been recorded under:
          </p>
          <div className="mt-5 inline-block bg-beige/70 border border-gold/50 px-6 py-2.5">
            <span className="text-[10px] uppercase tracking-[0.25em] text-taupe block">
              Order Number
            </span>
            <span className="text-xl font-semibold tracking-[0.12em] text-maroon">
              {orderNumber}
            </span>
          </div>
        </div>

        {summary && (
          <div className="py-8 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div className="bg-ivory p-3.5 border border-sand">
                <p className="text-[10px] uppercase tracking-wider text-taupe">Total</p>
                <p className="font-semibold text-obsidian mt-1">{formatINR(summary.total_amount)}</p>
              </div>
              <div className="bg-ivory p-3.5 border border-sand">
                <p className="text-[10px] uppercase tracking-wider text-taupe">Payment</p>
                <p className="font-semibold text-obsidian mt-1 uppercase">
                  {summary.payment_method === 'razorpay' ? 'Razorpay' : 'COD'}
                </p>
              </div>
              <div className="bg-ivory p-3.5 border border-sand">
                <p className="text-[10px] uppercase tracking-wider text-taupe">Status</p>
                <p className="font-semibold text-maroon mt-1 capitalize">{summary.status || 'Pending'}</p>
              </div>
              <div className="bg-ivory p-3.5 border border-sand">
                <p className="text-[10px] uppercase tracking-wider text-taupe">Est. Delivery</p>
                <p className="font-semibold text-obsidian mt-1">
                  {order?.estimated_delivery ? formatDate(order.estimated_delivery) : '4–6 Business Days'}
                </p>
              </div>
            </div>

            {order?.order_items && order.order_items.length > 0 && (
              <div className="border border-sand divide-y divide-sand/70">
                {order.order_items.map((item) => (
                  <div key={item.id} className="p-4 flex items-center gap-4">
                    {item.product_image && (
                      <img
                        src={item.product_image}
                        alt={item.product_name}
                        className="w-14 h-14 object-cover border border-sand"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-lg text-obsidian truncate">{item.product_name}</p>
                      <p className="text-xs text-taupe">
                        {item.selected_purity} • {item.selected_size} • Qty {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">{formatINR(item.total_price)}</p>
                  </div>
                ))}
              </div>
            )}

            {order?.shipping_address && (
              <div className="bg-beige/45 p-5 border border-sand text-sm">
                <p className="text-[10px] uppercase tracking-[0.2em] text-gold-dark font-semibold mb-1.5">
                  Delivery Address
                </p>
                <p className="font-medium text-obsidian">{order.shipping_address.full_name}</p>
                <p className="text-taupe">
                  {order.shipping_address.address_line1}
                  {order.shipping_address.address_line2 ? `, ${order.shipping_address.address_line2}` : ''}
                </p>
                <p className="text-taupe">
                  {order.shipping_address.city}, {order.shipping_address.state} – {order.shipping_address.pincode}
                </p>
                <p className="text-taupe mt-1">Mobile: {order.customer_phone}</p>
              </div>
            )}
          </div>
        )}

        <div className="pt-6 border-t border-sand flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap gap-3">
            <Link
              to={`/track-order/${orderNumber}`}
              className="bg-obsidian hover:bg-maroon text-ivory px-6 py-3 text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2"
            >
              <PackageCheck size={14} /> Track Order
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="border border-sand hover:border-obsidian px-5 py-3 text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2"
            >
              <Printer size={14} /> Print Invoice
            </button>
          </div>

          <Link
            to="/shop"
            className="text-xs uppercase tracking-[0.2em] text-maroon hover:text-obsidian inline-flex items-center gap-1.5 font-medium"
          >
            Continue Shopping <ArrowRight size={13} />
          </Link>
        </div>

        <p className="text-[11px] text-taupe text-center mt-8 flex items-center justify-center gap-1.5">
          <ShieldCheck size={14} className="text-gold-dark" />
          Ships with BIS 916 Hallmark Certificate &amp; 100% Insured Transit
        </p>
      </div>
    </div>
  );
}
