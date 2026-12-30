import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
  createRazorpayOrderFn,
  fetchMyAddresses,
  placeOrderRPC,
  saveAddress,
  sendOrderNotificationFn,
  verifyRazorpayPaymentFn,
} from '../services/api';
import { formatINR, getPrimaryImage, INDIAN_STATES } from '../lib/format';
import { loadRazorpayScript, trackEvent } from '../lib/analytics';
import { isSupabaseConfigured } from '../lib/supabase';
import type { Address, PaymentMethod } from '../types';
import { usePageMeta } from '../hooks/usePageMeta';

export function CheckoutPage() {
  usePageMeta({ title: 'Secure Checkout' });

  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const {
    items,
    subtotal,
    discountAmount,
    shippingAmount,
    totalAmount,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    clearCart,
  } = useCart();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [saveNewAddress, setSaveNewAddress] = useState(true);

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [pincode, setPincode] = useState('');
  const [notes, setNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [couponInput, setCouponInput] = useState('');
  const [placing, setPlacing] = useState(false);
  const [razorpayNotice, setRazorpayNotice] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.full_name && !fullName) setFullName(profile.full_name);
    if (user?.email && !email) setEmail(user.email);
    if (profile?.phone && !phone) setPhone(profile.phone);
  }, [profile, user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    fetchMyAddresses(user.id).then((list) => {
      setSavedAddresses(list);
      const def = list.find((a) => a.is_default) || list[0];
      if (def) {
        setSelectedAddressId(def.id);
        setFullName(def.full_name);
        setPhone(def.phone);
        setAddressLine1(def.address_line1);
        setAddressLine2(def.address_line2 || '');
        setCity(def.city);
        setStateName(def.state);
        setPincode(def.pincode);
      }
    });
  }, [user]);

  useEffect(() => {
    if (items.length > 0) {
      trackEvent('begin_checkout', { currency: 'INR', value: totalAmount });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectSavedAddress = (addr: Address) => {
    setSelectedAddressId(addr.id);
    setFullName(addr.full_name);
    setPhone(addr.phone);
    setAddressLine1(addr.address_line1);
    setAddressLine2(addr.address_line2 || '');
    setCity(addr.city);
    setStateName(addr.state);
    setPincode(addr.pincode);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = await applyCoupon(couponInput);
    if (res.valid) setCouponInput('');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setRazorpayNotice(null);

    if (items.length === 0) {
      toast.error('Your shopping bag is empty.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) {
      toast.error('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^[1-9]\d{5}$/.test(pincode.trim())) {
      toast.error('Please enter a valid 6-digit PIN code.');
      return;
    }

    setPlacing(true);
    try {
      const cleanPhone = phone.replace(/\D/g, '').slice(-10);

      // Save address if logged in and new
      if (user && selectedAddressId === 'new' && saveNewAddress) {
        await saveAddress({
          user_id: user.id,
          label: 'Home',
          full_name: fullName.trim(),
          phone: cleanPhone,
          address_line1: addressLine1.trim(),
          address_line2: addressLine2.trim() || null,
          city: city.trim(),
          state: stateName,
          pincode: pincode.trim(),
          is_default: savedAddresses.length === 0,
        });
      }

      const { data: orderData, error: orderErr } = await placeOrderRPC({
        customer_name: fullName.trim(),
        customer_email: email.trim(),
        customer_phone: cleanPhone,
        shipping_address: {
          full_name: fullName.trim(),
          email: email.trim(),
          phone: cleanPhone,
          address_line1: addressLine1.trim(),
          address_line2: addressLine2.trim(),
          city: city.trim(),
          state: stateName,
          pincode: pincode.trim(),
        },
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          selected_purity: i.selected_purity,
          selected_size: i.selected_size,
        })),
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.code || null,
        notes: notes.trim() || null,
      });

      if (orderErr || !orderData) {
        toast.error(orderErr || 'Unable to place order. Please try again.');
        setPlacing(false);
        return;
      }

      if (paymentMethod === 'cod') {
        await sendOrderNotificationFn(orderData.order_number);
        trackEvent('purchase', {
          transaction_id: orderData.order_number,
          value: orderData.total_amount,
          currency: 'INR',
        });
        clearCart();
        toast.success(`Order ${orderData.order_number} confirmed!`);
        navigate(`/order-confirmation/${orderData.order_number}`, {
          state: { orderSummary: orderData, phone: cleanPhone },
        });
        return;
      }

      // Razorpay online flow
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        toast.error('Unable to load Razorpay Checkout. Please check your connection.');
        setPlacing(false);
        return;
      }

      const { data: rzpOrder, error: rzpErr } = await createRazorpayOrderFn(
        orderData.order_id,
        orderData.order_number
      );

      if (rzpErr || !rzpOrder?.razorpayOrderId) {
        const msg =
          rzpOrder?.message ||
          'Online payment gateway is awaiting live Razorpay API keys in Supabase Edge Function Secrets (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET). Your order has been saved as pending — you may switch to Cash on Delivery to complete checkout immediately.';
        setRazorpayNotice(msg);
        toast.warning('Razorpay keys not configured yet. Please review the notice below.');
        setPlacing(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: rzpOrder.keyId,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency || 'INR',
        name: 'Samruddhi Family Showroom',
        description: `Order ${orderData.order_number}`,
        image: `${window.location.origin}/images/samruddhi-logo.jpg`,
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: fullName.trim(),
          email: email.trim(),
          contact: cleanPhone,
        },
        theme: { color: '#5B141A' },
        handler: async (response: Record<string, string>) => {
          const { error: verifyErr } = await verifyRazorpayPaymentFn({
            orderId: orderData.order_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (verifyErr) {
            toast.error('Payment verification failed. Please contact support with your payment ID.');
            setPlacing(false);
            return;
          }
          await sendOrderNotificationFn(orderData.order_number);
          trackEvent('purchase', {
            transaction_id: orderData.order_number,
            value: orderData.total_amount,
            currency: 'INR',
          });
          clearCart();
          toast.success('Payment verified! Order confirmed.');
          navigate(`/order-confirmation/${orderData.order_number}`, {
            state: { orderSummary: { ...orderData, payment_status: 'paid' }, phone: cleanPhone },
          });
        },
        modal: {
          ondismiss: () => {
            setPlacing(false);
            toast.info('Payment window closed. Your order remains pending.');
          },
        },
      });
      rzp.on('payment.failed', () => {
        setPlacing(false);
        toast.error('Payment failed. Please retry or choose Cash on Delivery.');
      });
      rzp.open();
    } catch (err: any) {
      toast.error(err?.message || 'Unexpected checkout error.');
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl mb-3">Nothing in Checkout</h1>
        <p className="text-taupe mb-8">Add jewellery to your bag before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="bg-obsidian text-ivory hover:bg-maroon px-8 py-3.5 text-xs uppercase tracking-[0.2em]"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-ivory min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-2 flex items-center gap-1.5">
              <Lock size={12} /> Encrypted Checkout
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">Complete Your Order</h1>
          </div>
          {!user && (
            <p className="text-xs text-taupe">
              Returning patron?{' '}
              <Link to="/login?redirect=/checkout" className="text-maroon underline font-medium">
                Sign in for saved addresses
              </Link>
            </p>
          )}
        </div>

        {razorpayNotice && (
          <div className="mb-8 bg-amber-50 border border-amber-300 p-5 flex gap-3 text-sm text-amber-950">
            <AlertCircle size={20} className="text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="font-semibold">Razorpay Online Gateway Setup Required</p>
              <p className="text-xs leading-relaxed">{razorpayNotice}</p>
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('cod');
                  setRazorpayNotice(null);
                }}
                className="text-xs font-semibold text-maroon underline"
              >
                Switch to Cash on Delivery
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left: Details & Payment */}
          <div className="lg:col-span-7 space-y-8">
            {/* Saved addresses */}
            {savedAddresses.length > 0 && (
              <div className="bg-white border border-sand p-6">
                <h2 className="font-serif text-2xl text-obsidian mb-4 flex items-center gap-2">
                  <MapPin size={18} className="text-gold-dark" /> Saved Delivery Addresses
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr)}
                      className={`text-left p-4 border text-xs space-y-1 transition-all ${
                        selectedAddressId === addr.id
                          ? 'border-maroon bg-beige/60 ring-1 ring-maroon'
                          : 'border-sand hover:border-gold'
                      }`}
                    >
                      <p className="font-semibold text-obsidian uppercase tracking-wider">
                        {addr.label} {addr.is_default && '• Default'}
                      </p>
                      <p className="font-medium text-charcoal">{addr.full_name}</p>
                      <p className="text-taupe">{addr.address_line1}</p>
                      <p className="text-taupe">
                        {addr.city}, {addr.state} – {addr.pincode}
                      </p>
                      <p className="text-taupe">Mobile: {addr.phone}</p>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAddressId('new');
                      setAddressLine1('');
                      setAddressLine2('');
                      setCity('');
                      setPincode('');
                    }}
                    className={`p-4 border border-dashed text-xs uppercase tracking-wider text-center flex items-center justify-center ${
                      selectedAddressId === 'new'
                        ? 'border-maroon text-maroon bg-beige/40'
                        : 'border-sand text-taupe hover:border-gold'
                    }`}
                  >
                    + Deliver to New Address
                  </button>
                </div>
              </div>
            )}

            {/* Shipping Details */}
            <div className="bg-white border border-sand p-6 sm:p-8 space-y-5">
              <h2 className="font-serif text-2xl text-obsidian pb-3 border-b border-sand">
                1. Contact &amp; Shipping Address
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ananya Deshmukh"
                    className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ananya@example.com"
                    className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
                    Full Delivery Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="House / Flat No., Building, Street"
                    className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
                    Landmark / Area (Optional)
                  </label>
                  <input
                    type="text"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="Near landmark or apartment complex"
                    className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Pune"
                    className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
                    State *
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full border border-sand px-4 py-3 text-sm bg-white focus:border-gold focus:outline-none"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
                    PIN Code *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="411001"
                    className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
                    Gift / Delivery Note
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional gifting instructions"
                    className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
                  />
                </div>
              </div>

              {user && selectedAddressId === 'new' && (
                <label className="flex items-center gap-2 text-xs text-charcoal cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={saveNewAddress}
                    onChange={(e) => setSaveNewAddress(e.target.checked)}
                    className="accent-maroon"
                  />
                  Save this address to my account for future orders
                </label>
              )}
            </div>

            {/* Payment Method */}
            <div className="bg-white border border-sand p-6 sm:p-8 space-y-4">
              <h2 className="font-serif text-2xl text-obsidian pb-3 border-b border-sand">
                2. Select Payment Method
              </h2>

              <label
                className={`flex items-start gap-4 p-5 border cursor-pointer transition-all ${
                  paymentMethod === 'cod'
                    ? 'border-maroon bg-beige/55 ring-1 ring-maroon'
                    : 'border-sand hover:border-gold'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-maroon"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-semibold text-obsidian">
                    <Banknote size={18} className="text-gold-dark" />
                    <span>Cash on Delivery (COD)</span>
                  </div>
                  <p className="text-xs text-taupe mt-1">
                    Pay securely at your doorstep when your insured Samruddhi box arrives.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-4 p-5 border cursor-pointer transition-all ${
                  paymentMethod === 'razorpay'
                    ? 'border-maroon bg-beige/55 ring-1 ring-maroon'
                    : 'border-sand hover:border-gold'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="mt-1 accent-maroon"
                />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-obsidian">
                    <CreditCard size={18} className="text-gold-dark shrink-0" />
                    <span>Online Payment via Razorpay</span>
                    <span className="sm:ml-auto text-[10px] uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5">
                      Verified Server-Side
                    </span>
                  </div>
                  <p className="text-xs text-taupe mt-1">
                    UPI (GPay, PhonePe, Paytm), Credit/Debit Cards, NetBanking &amp; EMI. Protected by HMAC-SHA256 server signature verification.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Right: Summary */}
          <aside className="lg:col-span-5">
            <div className="bg-white border border-sand p-6 sm:p-8 sticky top-28 space-y-6">
              <h2 className="font-serif text-2xl text-obsidian pb-3 border-b border-sand">
                Order Summary ({items.reduce((a, b) => a + b.quantity, 0)})
              </h2>

              <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3.5 items-center">
                    <img
                      src={getPrimaryImage(item.product)}
                      alt={item.product.name}
                      className="w-16 h-16 object-cover border border-sand shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-base text-obsidian truncate">
                        {item.product.name}
                      </p>
                      <p className="text-[11px] text-taupe">
                        {item.selected_purity} • {item.selected_size} • Qty {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-obsidian shrink-0">
                      {formatINR(item.unit_price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div className="pt-3 border-t border-sand">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs">
                    <span className="text-emerald-800 font-medium flex items-center gap-1.5">
                      <CheckCircle2 size={14} /> {appliedCoupon.code} (-{formatINR(discountAmount)})
                    </span>
                    <button type="button" onClick={removeCoupon}>
                      <X size={14} className="text-emerald-800" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Tag size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Coupon code"
                        className="w-full min-w-0 pl-8 pr-3 py-2 text-xs uppercase border border-sand focus:border-gold focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="shrink-0 bg-beige hover:bg-sand border border-sand px-4 text-xs uppercase tracking-wider font-medium"
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 text-sm pt-3 border-t border-sand">
                <div className="flex justify-between text-taupe">
                  <span>Subtotal</span>
                  <span className="text-obsidian">{formatINR(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-taupe">
                  <span>Insured Shipping</span>
                  <span className="text-obsidian">
                    {shippingAmount === 0 ? 'Complimentary' : formatINR(shippingAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-xl font-semibold text-obsidian pt-3 border-t border-sand">
                  <span>Total Payable</span>
                  <span>{formatINR(totalAmount)}</span>
                </div>
                <p className="text-[11px] text-taupe">Inclusive of 3% GST &amp; BIS certification.</p>
              </div>

              <button
                type="submit"
                disabled={placing}
                className="w-full bg-obsidian hover:bg-maroon text-ivory py-4 text-xs uppercase tracking-[0.22em] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Lock size={14} />
                {placing
                  ? 'Securing Your Order...'
                  : paymentMethod === 'razorpay'
                    ? `Pay ${formatINR(totalAmount)} Securely`
                    : `Place Order — ${formatINR(totalAmount)}`}
              </button>

              <p className="text-[11px] text-taupe flex items-center justify-center gap-1.5">
                <ShieldCheck size={14} className="text-gold-dark" />
                Protected by tamper-proof vault insurance
              </p>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
