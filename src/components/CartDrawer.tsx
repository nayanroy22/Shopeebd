import { useEffect, useState } from 'react';
import { CheckCircle2, Minus, PhoneCall, Plus, Trash2, Truck, X, Zap } from 'lucide-react';
import { formatBDT } from './Formatters';
import { ProductVisual } from './ProductVisual';
import type { Order } from '../types';

export interface CartItem {
  productId: string;
  name: string;
  variant: string;
  price: number;
  qty: number;
  image: string;
  visualKey?: string;
  printJobId?: string;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemove: (productId: string, variant: string) => void;
  onOrderSuccess: (order: Order) => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onOrderSuccess,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'bKash' | 'Nagad' | 'Card'>('COD');
  const [deliveryMode, setDeliveryMode] = useState<'instant' | 'standard'>('instant');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Order | null>(null);

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const delivery =
    items.length === 0
      ? 0
      : deliveryMode === 'instant'
        ? city === 'Dhaka'
          ? 50
          : 90
        : subtotal >= 3500
          ? 0
          : city === 'Dhaka'
            ? 60
            : 120;
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const total = Math.max(0, subtotal + delivery - discount);

  // Capture incomplete checkout lead silently once phone reaches 11 digits
  useEffect(() => {
    const clean = phone.replace(/\D/g, '');
    if (!open || items.length === 0 || clean.length < 11 || receipt) return;
    const t = window.setTimeout(() => {
      fetch('/api/checkout/incomplete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName || 'Guest Customer',
          phone: clean,
          address,
          itemsSummary: items.map((i) => `${i.name} × ${i.qty}`).join(', '),
          estimatedTotal: total,
          source: 'Storefront',
        }),
      }).catch(() => {});
    }, 900);
    return () => window.clearTimeout(t);
  }, [phone, customerName, address, open, items, total, receipt]);

  if (!open) return null;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponMsg(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponMsg(data.error || 'Invalid coupon.');
        return;
      }
      setAppliedCoupon({ code: data.code, discount: data.discount });
      setCouponMsg(`Applied ${data.code} (−${formatBDT(data.discount)})`);
    } catch {
      setCouponMsg('Unable to check coupon right now.');
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          city,
          address,
          paymentMethod,
          deliveryMode,
          couponCode: appliedCoupon?.code,
          source: 'Storefront',
          items: items.map((i) => ({
            productId: i.productId,
            variant: i.variant,
            qty: i.qty,
            printJobId: i.printJobId,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not place order.');
        return;
      }
      setReceipt(data.order);
      onOrderSuccess(data.order);
      setAppliedCoupon(null);
      setCouponInput('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setReceipt(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={handleClose} />
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-soft-in">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {receipt ? 'Order Confirmed' : 'Your Shopping Cart'}
            </h2>
            {!receipt && (
              <p className="text-xs text-slate-500">
                Free delivery on orders over ৳3,500
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart"
            className="h-9 w-9 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {receipt ? (
          <div className="p-6 flex-1 overflow-y-auto space-y-5">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-2">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
              <p className="text-xs font-medium text-emerald-700">Order placed successfully</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900">{receipt.orderNo}</p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Thank you, {receipt.customerName}. Your order total is{' '}
                <strong className="tabular-nums">{formatBDT(receipt.total)}</strong> ({receipt.paymentMethod}).
              </p>
              {receipt.courier === 'shoppeebd_express' && (
                <p className="text-[11px] font-bold text-emerald-700 bg-white border border-emerald-200 rounded-lg py-1.5 px-3 inline-flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-[#E87A14]" />
                  ShoppeeBD Express ({receipt.trackingCode || 'Dispatching now'}) · 25–60 min
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-200 p-4 flex items-start gap-3 bg-[#FFF8F1]">
              <PhoneCall className="h-5 w-5 text-[#E87A14] shrink-0 mt-0.5" />
              <div className="text-xs text-slate-700 leading-relaxed">
                <p className="font-semibold text-slate-900 mb-0.5">AI Confirmation Call Queued</p>
                Our automated calling agent has queued {receipt.phone} for confirmation. You can also trigger and listen to the live call inside the Admin Panel.
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-lg bg-[#0E2424] text-white text-sm font-semibold hover:bg-[#163636] transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="text-sm font-semibold text-slate-800">Your cart is empty</p>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Add groceries, gadgets, fashion, beauty, or home essentials from any ShoppeeBD store.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 rounded-lg bg-[#E87A14] text-white text-sm font-semibold hover:bg-[#C96509] cursor-pointer"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="flex-1 overflow-y-auto flex flex-col thin-scroll">
            <div className="p-5 space-y-4">
              {items.map((item) => (
                <div key={`${item.productId}-${item.variant}`} className="flex gap-3 pb-4 border-b border-slate-100">
                  <div className="h-16 w-16 rounded-lg bg-[#F7F7F5] overflow-hidden shrink-0 flex items-center justify-center">
                    <ProductVisual
                      image={item.image}
                      visualKey={item.visualKey}
                      alt={item.name}
                      fit={item.image ? 'cover' : 'contain'}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-slate-500">{item.variant}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center border border-slate-200 rounded-lg">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.variant, -1)}
                          className="h-7 w-7 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold tabular-nums">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.variant, 1)}
                          className="h-7 w-7 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold tabular-nums text-slate-900">
                          {formatBDT(item.price * item.qty)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemove(item.productId, item.variant)}
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Coupon box */}
              <div className="pt-1">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon (try SHOPPEE100)"
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs uppercase focus:outline-none focus:border-[#E87A14]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <p className={`text-[11px] mt-1 ${appliedCoupon ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {couponMsg}
                  </p>
                )}
              </div>

              {/* Delivery Form */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Delivery Details</h3>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-mono tabular-nums focus:outline-none focus:border-[#E87A14]"
                  />
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#E87A14]"
                  >
                    <option value="Dhaka">Dhaka (৳60)</option>
                    <option value="Chattogram">Chattogram (৳120)</option>
                    <option value="Sylhet">Sylhet (৳120)</option>
                    <option value="Rajshahi">Rajshahi (৳120)</option>
                    <option value="Khulna">Khulna (৳120)</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, road, area..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
                />
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">Delivery Speed</p>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMode('instant')}
                      className={`text-left p-3 rounded-xl border flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                        deliveryMode === 'instant'
                          ? 'border-[#0E2424] bg-[#F0FDFA]'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-start gap-2">
                        <Zap className="h-4 w-4 text-[#E87A14] shrink-0 mt-0.5" />
                        <span>
                          <span className="block text-xs font-bold text-slate-900">
                            Instant Delivery (25–60 min)
                          </span>
                          <span className="block text-[10px] text-slate-500">
                            ShoppeeBD Express Own Rider Fleet · Grocery, Medicine &amp; Food
                          </span>
                        </span>
                      </span>
                      <span className="text-xs font-bold font-mono text-emerald-700 tabular-nums shrink-0">
                        ৳{city === 'Dhaka' ? 50 : 90}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeliveryMode('standard')}
                      className={`text-left p-3 rounded-xl border flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                        deliveryMode === 'standard'
                          ? 'border-[#E87A14] bg-[#FFF4E8]'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-start gap-2">
                        <Truck className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                        <span>
                          <span className="block text-xs font-bold text-slate-900">
                            Standard Courier (1–3 days)
                          </span>
                          <span className="block text-[10px] text-slate-500">
                            6 Partner Couriers · Free over ৳3,500
                          </span>
                        </span>
                      </span>
                      <span className="text-xs font-bold font-mono text-slate-700 tabular-nums shrink-0">
                        {subtotal >= 3500 ? 'Free' : `৳${city === 'Dhaka' ? 60 : 120}`}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(['COD', 'bKash', 'Nagad', 'Card'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        paymentMethod === m
                          ? 'border-[#E87A14] bg-[#FFF4E8] text-[#C96509]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m === 'COD' ? 'Cash on Delivery' : m}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">{error}</p>}
            </div>

            <div className="mt-auto p-5 bg-slate-50 border-t border-slate-200 space-y-2.5">
              <div className="flex justify-between text-xs text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatBDT(subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>{deliveryMode === 'instant' ? 'Express Delivery' : 'Delivery'}</span>
                <span className="tabular-nums">{delivery === 0 ? 'Free' : formatBDT(delivery)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-xs text-emerald-700">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">−{formatBDT(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total</span>
                <span className="tabular-nums">{formatBDT(total)}</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Placing Order...' : `Confirm Order · ${formatBDT(total)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
