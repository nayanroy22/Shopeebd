import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, PhoneCall, ShieldCheck } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { ProductVisual } from './ProductVisual';
import { formatBDT } from './Formatters';
import type { LandingPage, Order } from '../types';

interface LandingPageViewProps {
  slug: string;
  onBack: () => void;
}

export function LandingPageView({ slug, onBack }: LandingPageViewProps) {
  const [page, setPage] = useState<LandingPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/landing/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Landing page not found.');
        return res.json();
      })
      .then((data) => {
        if (active) setPage(data.page);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load offer.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <p className="text-sm text-slate-500">Loading offer page...</p>
      </div>
    );
  }

  if (!page) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-6 gap-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">Offer page unavailable</h1>
        <p className="text-sm text-slate-500">{error || 'This link may have been moved or unpublished.'}</p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 rounded-lg bg-[#0E2424] text-white text-sm font-semibold cursor-pointer"
        >
          Back to Storefront
        </button>
      </div>
    );
  }

  const subtotal = page.offerPrice * qty;
  const delivery = subtotal >= 3500 ? 0 : city === 'Dhaka' ? 60 : 120;
  const total = subtotal + delivery;

  const handleSubmit = async (e: React.FormEvent) => {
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
          paymentMethod: 'COD',
          source: 'Landing Page',
          landingSlug: page.slug,
          items: [{ productId: page.productId, qty }],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit order.');
        return;
      }
      setOrder(data.order);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between">
          <BrandMark compact />
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Store
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* Hero Split */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-white rounded-2xl border border-slate-200 p-6 sm:p-10">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-[#E87A14]">{page.badgeText}</p>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight text-slate-900 text-balance">
              {page.title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{page.subtitle}</p>
            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-3xl font-bold tabular-nums" style={{ color: page.themeColor || '#E87A14' }}>
                {formatBDT(page.offerPrice)}
              </span>
              {page.originalPrice > page.offerPrice && (
                <span className="text-base text-slate-400 line-through tabular-nums">
                  {formatBDT(page.originalPrice)}
                </span>
              )}
            </div>
            <ul className="space-y-2.5 pt-2">
              {page.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
            <a
              href="#express-checkout"
              className="inline-flex items-center justify-center mt-2 px-6 py-3 rounded-lg text-white text-sm font-semibold transition-opacity hover:opacity-90"
              style={{ backgroundColor: page.themeColor || '#E87A14' }}
            >
              {page.ctaText}
            </a>
          </div>

          <div className="aspect-square rounded-xl overflow-hidden bg-[#F7F7F5] border border-slate-100 flex items-center justify-center">
            <ProductVisual
              image={page.productImage}
              visualKey={page.productVisualKey}
              alt={page.title}
              fit={page.productImage ? 'cover' : 'contain'}
              className="w-full h-full"
            />
          </div>
        </section>

        {/* Express COD Checkout */}
        <section id="express-checkout" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10">
          {order ? (
            <div className="max-w-lg mx-auto text-center space-y-4 py-6">
              <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
              <h2 className="text-2xl font-bold text-slate-900">Order Received</h2>
              <p className="font-mono text-lg font-bold text-[#E87A14] tabular-nums">{order.orderNo}</p>
              <p className="text-sm text-slate-600">
                Total payable on delivery: <strong className="tabular-nums">{formatBDT(order.total)}</strong>. Our AI confirmation call has been queued for {order.phone}.
              </p>
              <button
                type="button"
                onClick={onBack}
                className="px-6 py-2.5 rounded-lg bg-[#0E2424] text-white text-sm font-semibold cursor-pointer"
              >
                Return to ShoppeeBD
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-8">
              <div className="md:col-span-3 space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Complete Your Order</h2>
                  <p className="text-xs text-slate-500 mt-1">{page.guaranteeText}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-mono tabular-nums focus:outline-none focus:border-[#E87A14]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#E87A14]"
                    >
                      <option value="Dhaka">Dhaka (৳60)</option>
                      <option value="Chattogram">Chattogram (৳120)</option>
                      <option value="Sylhet">Sylhet (৳120)</option>
                      <option value="Khulna">Khulna (৳120)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Address</label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House, road, area..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600 pt-1">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Cash on Delivery available · Verified courier dispatch</span>
                </div>
                {error && <p className="text-xs text-rose-600">{error}</p>}
              </div>

              <div className="md:col-span-2 bg-[#F8F9FA] rounded-xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Order Summary</h3>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 truncate pr-2">{page.productName}</span>
                    <div className="inline-flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="h-6 w-6 rounded border border-slate-300 bg-white text-xs font-bold cursor-pointer"
                      >
                        −
                      </button>
                      <span className="tabular-nums font-semibold w-4 text-center">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(10, q + 1))}
                        className="h-6 w-6 rounded border border-slate-300 bg-white text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatBDT(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Delivery</span>
                      <span className="tabular-nums">{delivery === 0 ? 'Free' : formatBDT(delivery)}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                      <span>Total COD</span>
                      <span className="tabular-nums">{formatBDT(total)}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-lg text-white text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
                    style={{ backgroundColor: page.themeColor || '#E87A14' }}
                  >
                    {submitting ? 'Confirming...' : `Place COD Order · ${formatBDT(total)}`}
                  </button>
                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                    <PhoneCall className="h-3.5 w-3.5 text-[#E87A14]" />
                    Instant AI confirmation call after checkout
                  </p>
                </div>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
