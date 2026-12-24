import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  Facebook,
  FilePlus2,
  Heart,
  Instagram,
  LayoutGrid,
  Mail,
  MapPin,
  Menu,
  Phone,
  Pill,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Store,
  Truck,
  User,
  X,
  Zap,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { BusinessIcon, ProductVisual } from './ProductVisual';
import { formatBDT } from './Formatters';
import type { BusinessVertical, Order, Product } from '../types';

export interface StoreNavActions {
  onGoHome: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenListing: (opts: { type: 'category' | 'business' | 'brand' | 'flag' | 'search'; slug: string; label?: string }) => void;
  onOpenAdmin: () => void;
  onOpenCart: () => void;
  onOpenLanding?: (slug: string) => void;
  onOpenPrescription?: (product?: Product, tab?: 'upload' | 'track') => void;
  onOpenAccount?: (tab?: 'overview' | 'orders' | 'wishlist') => void;
  onOpenRecharge?: () => void;
}

interface StoreHeaderProps {
  businesses: BusinessVertical[];
  cartCount: number;
  wishlistCount: number;
  customerName?: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  activeNav?: string;
  actions: StoreNavActions;
}

export function StoreHeader({
  businesses,
  cartCount,
  wishlistCount,
  customerName,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  activeNav,
  actions,
}: StoreHeaderProps) {
  const [trackOpen, setTrackOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
        setMoreOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const primaryBusinesses = businesses.slice(0, 7);
  const extraBusinesses = businesses.slice(7);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearchSubmit(searchQuery.trim());
    }
  };

  return (
    <>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          {/* Logo */}
          <button
            type="button"
            onClick={actions.onGoHome}
            className="cursor-pointer focus:outline-none shrink-0"
            aria-label="ShoppeeBD Home"
          >
            <BrandMark />
          </button>

          {/* Search Bar */}
          <form onSubmit={handleSubmit} className="hidden md:flex flex-1 max-w-[460px] relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products, brands or businesses..."
              className="w-full h-11 rounded-lg bg-[#F5F6F8] border border-transparent focus:border-[#E87A14] focus:bg-white pl-4 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-slate-600 hover:text-[#E87A14] cursor-pointer"
            >
              <Search className="h-4.5 w-4.5" />
            </button>
          </form>

          {/* Right Icon Actions (matching screenshot style) */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setTrackOpen(true)}
              className="hidden sm:flex flex-col items-center gap-0.5 px-2 py-1 text-slate-700 hover:text-[#E87A14] transition-colors cursor-pointer"
            >
              <Truck className="h-[18px] w-[18px]" />
              <span className="text-[11px] font-medium whitespace-nowrap">Track Order</span>
            </button>

            <button
              type="button"
              onClick={() => (actions.onOpenAccount ? actions.onOpenAccount('overview') : actions.onOpenAdmin())}
              className="hidden sm:flex flex-col items-center gap-0.5 px-2 py-1 text-slate-700 hover:text-[#E87A14] transition-colors cursor-pointer"
            >
              <User className="h-[18px] w-[18px]" />
              <span className="text-[11px] font-medium whitespace-nowrap">
                {customerName ? customerName.split(' ')[0] : 'Account'}
              </span>
            </button>

            <button
              type="button"
              onClick={actions.onOpenAdmin}
              className="hidden lg:flex flex-col items-center gap-0.5 px-2 py-1 text-slate-700 hover:text-[#E87A14] transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-[18px] w-[18px]" />
              <span className="text-[11px] font-medium whitespace-nowrap">Admin</span>
            </button>

            <button
              type="button"
              onClick={() => (actions.onOpenAccount && wishlistCount > 0 ? actions.onOpenAccount('wishlist') : actions.onOpenListing({ type: 'flag', slug: 'Best Selling', label: 'Saved & Top Picks' }))}
              className="hidden lg:flex flex-col items-center gap-0.5 px-2 py-1 text-slate-700 hover:text-[#E87A14] transition-colors cursor-pointer relative"
            >
              <span className="relative">
                <Heart className="h-[18px] w-[18px]" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 h-4 min-w-[16px] px-1 rounded-full bg-[#0E2424] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-medium whitespace-nowrap">Wishlist</span>
            </button>

            <button
              type="button"
              onClick={actions.onOpenCart}
              className="flex flex-col items-center gap-0.5 px-2 py-1 text-slate-700 hover:text-[#E87A14] transition-colors cursor-pointer relative"
            >
              <span className="relative">
                <ShoppingCart className="h-[18px] w-[18px]" />
                <span className="absolute -top-1.5 -right-2.5 h-4 min-w-[16px] px-1 rounded-full bg-[#E87A14] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              </span>
              <span className="text-[11px] font-medium whitespace-nowrap">Cart</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center gap-0.5 px-2 py-1 text-slate-700 hover:text-[#E87A14] transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-[18px] w-[18px]" />
              <span className="text-[11px] font-medium whitespace-nowrap">More</span>
            </button>
          </div>
        </div>

        {/* Mobile search row */}
        <form onSubmit={handleSubmit} className="md:hidden px-4 pb-3 flex relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search all businesses..."
            className="w-full h-10 rounded-lg bg-[#F5F6F8] pl-4 pr-10 text-sm focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#E87A14]"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-4 top-0 h-10 w-10 flex items-center justify-center text-slate-600"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        {/* Compact, Organized Dark Pine Category Nav Bar (Zero horizontal stretching) */}
        <nav ref={navRef} className="bg-[#0E2424] text-white relative">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-11 flex items-center justify-between gap-2 text-[13px] font-medium">
            {/* Left: All Categories Mega-Menu Trigger */}
            <div className="flex items-center gap-1 sm:gap-3 lg:gap-4 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setMegaOpen((o) => !o);
                  setMoreOpen(false);
                }}
                aria-expanded={megaOpen}
                className={`h-8 px-2.5 sm:px-3 rounded-md inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  megaOpen
                    ? 'bg-[#E87A14] text-white'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">All Categories</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${megaOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Center: Concise single-line business links */}
              <div className="hidden md:flex items-center gap-3.5 lg:gap-5">
                <button
                  type="button"
                  onClick={() => {
                    setMegaOpen(false);
                    setMoreOpen(false);
                    actions.onOpenListing({ type: 'flag', slug: 'Offered Items', label: 'Offer Zone' });
                  }}
                  className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeNav === 'Offered Items' ? 'text-[#F6A04D] font-semibold' : 'text-[#F6A04D]/95 hover:text-white'
                  }`}
                >
                  Offer Zone
                </button>

                {primaryBusinesses.map((biz) => (
                  <button
                    key={biz.id}
                    type="button"
                    onClick={() => {
                      setMegaOpen(false);
                      setMoreOpen(false);
                      actions.onOpenListing({ type: 'business', slug: biz.slug, label: biz.name });
                    }}
                    className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      activeNav === biz.slug ? 'text-[#F6A04D] font-semibold' : 'text-white/90 hover:text-[#F6A04D]'
                    }`}
                  >
                    {biz.shortLabel || biz.name}
                  </button>
                ))}

                {/* More Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen((o) => !o);
                      setMegaOpen(false);
                    }}
                    aria-expanded={moreOpen}
                    className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      moreOpen ? 'text-[#F6A04D] font-semibold' : 'text-white/90 hover:text-[#F6A04D]'
                    }`}
                  >
                    More <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {moreOpen && (
                    <div className="absolute right-0 top-9 w-52 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-soft-in">
                      {extraBusinesses.map((biz) => (
                        <button
                          key={biz.id}
                          type="button"
                          onClick={() => {
                            setMoreOpen(false);
                            actions.onOpenListing({ type: 'business', slug: biz.slug, label: biz.name });
                          }}
                          className="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-[#FFF4E8] hover:text-[#C96509] flex items-center gap-2.5 cursor-pointer"
                        >
                          <span
                            className="h-6 w-6 rounded-md flex items-center justify-center shrink-0"
                            style={{ backgroundColor: biz.softBg, color: biz.accent }}
                          >
                            <BusinessIcon iconKey={biz.iconKey} className="h-3.5 w-3.5" />
                          </span>
                          <span>{biz.shortLabel || biz.name}</span>
                        </button>
                      ))}
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={() => {
                          setMoreOpen(false);
                          actions.onOpenListing({ type: 'flag', slug: 'Certified', label: 'Certified Stores' });
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                      >
                        Certified Products
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreOpen(false);
                          actions.onOpenListing({ type: 'business', slug: 'all', label: 'All Businesses' });
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-bold text-[#0E2424] hover:bg-slate-50 cursor-pointer"
                      >
                        Browse All Stores →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Quick Digital Shortcuts */}
            <div className="flex items-center gap-1.5 shrink-0">
              {actions.onOpenRecharge && (
                <button
                  type="button"
                  onClick={() => {
                    setMegaOpen(false);
                    setMoreOpen(false);
                    actions.onOpenRecharge?.();
                  }}
                  className="h-7 px-2.5 rounded-md bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Recharge</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMegaOpen(false);
                  setMoreOpen(false);
                  actions.onOpenPrescription?.(undefined, 'upload');
                }}
                className="h-7 px-2.5 sm:px-3 rounded-md bg-[#0369A1] hover:bg-[#0284C7] text-white text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>Rx Upload</span>
              </button>
            </div>
          </div>

          {/* Structured Mega-Menu Grid Dropdown */}
          {megaOpen && (
            <div className="absolute left-0 right-0 top-11 z-40 px-4 sm:px-6">
              <div className="max-w-[1360px] mx-auto bg-white text-slate-900 rounded-b-2xl shadow-2xl border border-t-0 border-slate-200 p-5 sm:p-6 animate-soft-in">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {businesses.map((biz) => (
                    <button
                      key={biz.id}
                      type="button"
                      onClick={() => {
                        setMegaOpen(false);
                        actions.onOpenListing({ type: 'business', slug: biz.slug, label: biz.name });
                      }}
                      className="text-left p-3 rounded-xl border border-slate-200/80 hover:border-[#E87A14] hover:bg-[#FFF9F2] transition-all flex items-start gap-3 cursor-pointer group"
                    >
                      <span
                        className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                        style={{ backgroundColor: biz.softBg, color: biz.accent }}
                      >
                        <BusinessIcon iconKey={biz.iconKey} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 group-hover:text-[#E87A14] leading-snug truncate">
                          {biz.shortLabel || biz.name}
                        </p>
                        <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{biz.tagline}</p>
                        {biz.instantDelivery && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 mt-1">
                            <Zap className="h-2.5 w-2.5" /> {biz.instantEta || 'Instant'}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                      <Zap className="h-3.5 w-3.5" /> ShoppeeBD Express Own Fleet (25–60 min)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMegaOpen(false);
                        actions.onOpenPrescription?.(undefined, 'track');
                      }}
                      className="inline-flex items-center gap-1 text-[#0369A1] font-semibold hover:underline cursor-pointer"
                    >
                      <Pill className="h-3.5 w-3.5" /> Check Pharmacy Price Quote
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMegaOpen(false);
                      actions.onOpenListing({ type: 'business', slug: 'all', label: 'All Businesses' });
                    }}
                    className="font-bold text-[#E87A14] hover:text-[#C96509] cursor-pointer"
                  >
                    View Complete Marketplace Directory →
                  </button>
                </div>
              </div>
            </div>
          )}
        </nav>
      </header>

      {/* Slide-out More / Business Hub Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-full max-w-xs bg-white h-full shadow-2xl flex flex-col animate-soft-in">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <BrandMark compact />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-6 thin-scroll">
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Quick Actions</p>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); actions.onOpenAccount?.('overview'); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#FFF4E8] hover:bg-[#FDE6CC] text-sm font-semibold text-[#C96509] cursor-pointer"
                >
                  <User className="h-4 w-4" /> {customerName ? `${customerName} (Dashboard)` : 'Sign In / My Account'}
                </button>
                {actions.onOpenRecharge && (
                  <button
                    type="button"
                    onClick={() => { setMobileMenuOpen(false); actions.onOpenRecharge?.(); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-sm font-semibold text-emerald-800 cursor-pointer"
                  >
                    <Smartphone className="h-4 w-4" /> Mobile Recharge &amp; Data
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); setTrackOpen(true); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-800 cursor-pointer"
                >
                  <Truck className="h-4 w-4 text-[#E87A14]" /> Track Your Order
                </button>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); actions.onOpenAdmin(); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#0E2424] hover:bg-[#163636] text-sm font-semibold text-white cursor-pointer"
                >
                  <Store className="h-4 w-4 text-[#F6A04D]" /> Open Admin Panel
                </button>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Shop All Businesses</p>
                {businesses.map((biz) => (
                  <button
                    key={biz.id}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      actions.onOpenListing({ type: 'business', slug: biz.slug, label: biz.name });
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-[#FFF4E8] hover:text-[#C96509] font-medium cursor-pointer flex items-center justify-between"
                  >
                    <span>{biz.name}</span>
                    <span className="text-[11px] text-slate-400 tabular-nums">{biz.storeCount}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Tracking Modal */}
      {trackOpen && <TrackOrderModal onClose={() => setTrackOpen(false)} />}
    </>
  );
}

function TrackOrderModal({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Partial<Order>[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/track?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to track order.');
        return;
      }
      setResults(data.orders || []);
    } catch {
      setError('Network error while checking order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/45" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-soft-in">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Track Your Order</h3>
            <p className="text-xs text-slate-500">Enter Order No (e.g. #SB26122124DBZ4) or phone number</p>
          </div>
          <button type="button" onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleTrack} className="flex gap-2">
          <input
            type="text"
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="01792250709 or #SB..."
            className="flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-[#E87A14]"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-sm font-semibold cursor-pointer shrink-0"
          >
            {loading ? '...' : 'Track'}
          </button>
        </form>

        {error && <p className="text-xs text-rose-600">{error}</p>}

        {results && (
          <div className="space-y-2.5 max-h-60 overflow-y-auto thin-scroll">
            {results.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No orders matched that search.</p>
            ) : (
              results.map((o) => (
                <div key={o.orderNo} className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#E87A14]">{o.orderNo}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-800">{o.status}</span>
                  </div>
                  <p className="text-slate-700">{o.customerName} · {o.city}</p>
                  <p className="text-slate-500 tabular-nums">
                    Total: <strong className="text-slate-900">{formatBDT(Number(o.total || 0))}</strong>
                    {o.trackingCode ? ` · Tracking: ${o.trackingCode}` : ''}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface ProductCardProps {
  product: Product;
  onOpen: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onUploadRx?: (product: Product) => void;
  showBadge?: boolean;
}

export function ProductCard({
  product,
  onOpen,
  onAddToCart,
  onUploadRx,
  showBadge = true,
}: ProductCardProps) {
  const discount =
    product.discountPercent ??
    (product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0);
  const topFlag = product.flags?.[0];

  return (
    <article className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:border-[#E87A14]/60 hover:shadow-md transition-all group">
      <button
        type="button"
        onClick={() => onOpen(product.id)}
        className="relative aspect-square bg-[#FAFAF8] overflow-hidden cursor-pointer flex items-center justify-center"
      >
        <ProductVisual
          image={product.image}
          visualKey={product.visualKey}
          alt={product.name}
          fit={product.image ? 'cover' : 'contain'}
          className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
        />

        {showBadge && product.prescriptionRequired ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0369A1] text-white text-[10px] font-bold shadow-sm inline-flex items-center gap-1">
            <Pill className="h-2.5 w-2.5" /> Rx Required
          </span>
        ) : showBadge && topFlag ? (
          <span
            className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-bold text-white shadow-sm ${
              topFlag === 'Offered Items'
                ? 'bg-rose-600'
                : topFlag === 'New Arrival'
                  ? 'bg-[#0E7490]'
                  : topFlag === 'Certified'
                    ? 'bg-emerald-600'
                    : 'bg-[#E87A14]'
            }`}
          >
            {topFlag}
          </span>
        ) : null}

        {showBadge && discount > 0 && (
          <span className="absolute top-2.5 right-2.5 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold tabular-nums">
            -{discount}%
          </span>
        )}

        {showBadge && product.instantDelivery && (
          <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-[#0E2424]/85 text-white text-[9px] font-semibold inline-flex items-center gap-0.5">
            <Zap className="h-2.5 w-2.5 text-[#F6A04D]" /> {product.instantEta || 'Instant'}
          </span>
        )}
      </button>

      <div className="p-3.5 flex-1 flex flex-col">
        <button
          type="button"
          onClick={() => onOpen(product.id)}
          className="text-left text-[13px] font-semibold text-slate-800 hover:text-[#E87A14] line-clamp-2 min-h-[38px] leading-snug cursor-pointer"
        >
          {product.name}
        </button>

        <div className="flex items-baseline gap-2 mt-2">
          <span className="text-[15px] font-bold text-[#E87A14] tabular-nums">
            {formatBDT(product.price)}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-xs text-slate-400 line-through tabular-nums">
              {formatBDT(product.originalPrice)}
            </span>
          )}
        </div>

        {(product.nonRefundable || product.deliveryTimeText) && (
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 mb-2.5 text-[10px]">
            {product.nonRefundable && (
              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold border border-rose-200/70">
                Non-Refundable
              </span>
            )}
            {product.deliveryTimeText && (
              <span className="text-slate-500 truncate max-w-[140px]">
                {product.deliveryTimeText}
              </span>
            )}
          </div>
        )}
        {!(product.nonRefundable || product.deliveryTimeText) && <div className="mb-3" />}

        {product.prescriptionRequired ? (
          <button
            type="button"
            onClick={() => (onUploadRx ? onUploadRx(product) : onOpen(product.id))}
            className="mt-auto w-full h-9 rounded-lg border border-[#0369A1] text-[#0369A1] hover:bg-[#0369A1] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Upload Rx / Quote
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onAddToCart(product)}
            className="mt-auto w-full h-9 rounded-lg border border-[#E87A14]/70 text-[#E87A14] hover:bg-[#E87A14] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            Add To Cart
          </button>
        )}
      </div>
    </article>
  );
}

interface FloatingCartTabProps {
  itemCount: number;
  total: number;
  onOpenCart: () => void;
}

export function FloatingCartTab({ itemCount, total, onOpenCart }: FloatingCartTabProps) {
  return (
    <>
      {/* Right-edge cart summary widget matching screenshots */}
      <button
        type="button"
        onClick={onOpenCart}
        aria-label="Open cart summary"
        className="hidden sm:flex fixed right-0 top-[44%] -translate-y-1/2 z-30 flex-col items-center rounded-l-xl overflow-hidden shadow-lg border border-r-0 border-slate-200 cursor-pointer group hover:shadow-xl transition-shadow"
      >
        <div className="bg-[#E87A14] group-hover:bg-[#C96509] text-white px-3 py-2.5 flex flex-col items-center gap-0.5 transition-colors">
          <ShoppingBag className="h-4.5 w-4.5" />
          <span className="text-[11px] font-bold whitespace-nowrap tabular-nums">
            {itemCount} {itemCount === 1 ? 'Item' : 'Items'}
          </span>
        </div>
        <div className="bg-white text-slate-900 px-3 py-1.5 w-full text-center text-[11px] font-bold tabular-nums border-t border-slate-100">
          ৳{total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </button>

      {/* Subtle Scroll-to-Top button above AI chat launcher */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll to top"
        className="fixed bottom-21 right-6.5 z-30 h-10 w-10 rounded-full bg-white border border-[#E87A14]/40 text-[#E87A14] shadow-md hover:bg-[#FFF4E8] flex items-center justify-center transition-colors cursor-pointer"
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </>
  );
}

export function StoreFooter({
  businesses,
  actions,
}: {
  businesses: BusinessVertical[];
  actions: StoreNavActions;
}) {
  return (
    <footer className="bg-white border-t border-slate-200 mt-14">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-6 gap-8">
        {/* Col 1-2: Brand Info */}
        <div className="col-span-2 space-y-3.5 pr-4">
          <button type="button" onClick={actions.onGoHome} className="cursor-pointer">
            <BrandMark />
          </button>
          <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
            ShoppeeBD is Bangladesh&apos;s all-in-one digital marketplace connecting every type of business with verified products, AI call confirmation, and nationwide Cash on Delivery.
          </p>
          <div className="space-y-1.5 text-xs text-slate-600 pt-1">
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#E87A14] shrink-0" />
              <span>Banani &amp; Rampura Hub, Dhaka, Bangladesh</span>
            </p>
            <p className="flex items-center gap-2 font-mono tabular-nums">
              <Phone className="h-3.5 w-3.5 text-[#E87A14] shrink-0" />
              <span>+8801792250709</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-[#E87A14] shrink-0" />
              <span>contact@shoppeebd.com</span>
            </p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            {[
              { icon: <Facebook className="h-3.5 w-3.5" />, label: 'Facebook' },
              { icon: <Instagram className="h-3.5 w-3.5" />, label: 'Instagram' },
              { icon: <Mail className="h-3.5 w-3.5" />, label: 'Email' },
            ].map((s) => (
              <span
                key={s.label}
                aria-label={s.label}
                className="h-8 w-8 rounded-full border border-slate-200 text-slate-600 hover:border-[#E87A14] hover:text-[#E87A14] flex items-center justify-center cursor-pointer transition-colors"
              >
                {s.icon}
              </span>
            ))}
          </div>
        </div>

        {/* Col 3: Information */}
        <div className="space-y-2.5 text-xs">
          <h4 className="text-sm font-bold text-slate-900">Information</h4>
          <ul className="space-y-2 text-slate-500">
            <li><button type="button" onClick={actions.onGoHome} className="hover:text-[#E87A14] cursor-pointer">About ShoppeeBD</button></li>
            <li><button type="button" onClick={() => actions.onOpenListing({ type: 'business', slug: 'all', label: 'All Businesses' })} className="hover:text-[#E87A14] cursor-pointer">Business Directory</button></li>
            <li><button type="button" onClick={() => actions.onOpenListing({ type: 'flag', slug: 'Offered Items', label: 'Offer Zone' })} className="hover:text-[#E87A14] cursor-pointer">Flash Deals</button></li>
            <li><button type="button" onClick={() => actions.onOpenListing({ type: 'flag', slug: 'Certified', label: 'Certified Stores' })} className="hover:text-[#E87A14] cursor-pointer">Verified Sellers</button></li>
            <li><button type="button" onClick={actions.onOpenAdmin} className="hover:text-[#E87A14] cursor-pointer">Seller Admin Console</button></li>
          </ul>
        </div>

        {/* Col 4: Shop By Business */}
        <div className="space-y-2.5 text-xs">
          <h4 className="text-sm font-bold text-slate-900">Shop By Business</h4>
          <ul className="space-y-2 text-slate-500">
            {businesses.slice(0, 6).map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => actions.onOpenListing({ type: 'business', slug: b.slug, label: b.name })}
                  className="hover:text-[#E87A14] cursor-pointer text-left"
                >
                  {b.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Col 5: Support */}
        <div className="space-y-2.5 text-xs">
          <h4 className="text-sm font-bold text-slate-900">Support</h4>
          <ul className="space-y-2 text-slate-500">
            <li>Support Center</li>
            <li>How to Order</li>
            <li>AI Call Confirmation</li>
            <li>bKash / Nagad / COD</li>
            <li>Nationwide Shipping</li>
            <li>FAQ</li>
          </ul>
        </div>

        {/* Col 6: Consumer Policy */}
        <div className="space-y-2.5 text-xs">
          <h4 className="text-sm font-bold text-slate-900">Consumer Policy</h4>
          <ul className="space-y-2 text-slate-500">
            <li>Happy Return</li>
            <li>Refund Policy</li>
            <li>Easy Exchange</li>
            <li>Cancellation Policy</li>
            <li>Fraud-Safe Checkout</li>
            <li>Terms &amp; Privacy</li>
          </ul>
        </div>
      </div>

      {/* Bottom Payment & Copyright Strip */}
      <div className="border-t border-slate-100 bg-[#FAFBFC]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <p>
            Copyright © {new Date().getFullYear()} <strong className="text-slate-700">ShoppeeBD</strong> — All-in-One Multi-Business Marketplace. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="font-semibold text-slate-600 mr-1">Pay With</span>
            {['VISA', 'Mastercard', 'bKash', 'Nagad', 'Rocket', 'Upay', 'COD'].map((p) => (
              <span
                key={p}
                className="px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-bold text-slate-700"
              >
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
