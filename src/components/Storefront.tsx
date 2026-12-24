import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  Flame,
  Pill,
  Printer,
  ShoppingCart,
  Smartphone,
  Star,
  User,
  Zap,
} from 'lucide-react';
import { BusinessIcon, ProductVisual } from './ProductVisual';
import {
  FloatingCartTab,
  ProductCard,
  StoreFooter,
  StoreHeader,
  type StoreNavActions,
} from './StoreChrome';
import { ProductDetailPage } from './ProductDetailPage';
import { CategoryListingPage, type ListingFilterInput } from './CategoryListingPage';
import { CartDrawer, type CartItem } from './CartDrawer';
import { PrescriptionModal } from './PrescriptionModal';
import { CustomerDashboardModal } from './CustomerDashboardModal';
import { MobileRechargeModal } from './MobileRechargeModal';
import { AIChatWidget } from './AIChatWidget';
import { formatBDT } from './Formatters';
import type {
  Brand,
  BusinessVertical,
  Category,
  CustomerSessionUser,
  LandingPage,
  Order,
  Product,
  Testimonial,
} from '../types';

const IMG_HERO_BANNER = '/src/assets/images/hero_organic_banner_1798096245819.jpg';
const IMG_WILD_HONEY = '/src/assets/images/hero_wild_honey_1798096246354.jpg';
const IMG_GAWA_GHEE = '/src/assets/images/product_gawa_ghee_1798096249263.jpg';

export type StorefrontRoute =
  | { kind: 'home' }
  | { kind: 'product'; productId: string }
  | { kind: 'listing'; filter: ListingFilterInput };

interface StorefrontProps {
  route: StorefrontRoute;
  businesses: BusinessVertical[];
  brands: Brand[];
  testimonials: Testimonial[];
  products: Product[];
  categories: Category[];
  landingPages: LandingPage[];
  onNavigateHome: () => void;
  onNavigateProduct: (productId: string) => void;
  onNavigateListing: (filter: ListingFilterInput) => void;
  onOpenAdmin: () => void;
  onOpenLanding: (slug: string) => void;
  onRefreshPublic: () => void;
}

const HERO_SLIDES = [
  {
    id: 'slide-1',
    eyebrow: 'ShoppeeBD · 10 Business Verticals Hub',
    title: 'One Marketplace for Every Business',
    subtitle:
      'Grocery, Medicine (Rx), Hot Food, Electronics, Cosmetics, Household, Photocopy & Fashion — delivered fast with ShoppeeBD Express.',
    cta: 'Explore All Businesses',
    filter: { type: 'business' as const, slug: 'all', label: 'All Businesses' },
    bg: 'from-[#0E2424] via-[#133333] to-[#0E2424]',
    image: IMG_HERO_BANNER,
  },
  {
    id: 'slide-2',
    eyebrow: 'Instant Grocery & Organic · 35–50 min',
    title: 'Pure Sundarban Honey & Daily Essentials',
    subtitle:
      'Lab-tested honey, Gawa ghee, wooden-ghani mustard oil & fresh pantry staples delivered instantly via our own rider fleet.',
    cta: 'Shop Instant Grocery',
    filter: { type: 'business' as const, slug: 'grocery-daily', label: 'Grocery & Daily Needs' },
    bg: 'from-[#1B4332] via-[#2D6A4F] to-[#0E2424]',
    image: IMG_GAWA_GHEE,
  },
  {
    id: 'slide-3',
    eyebrow: 'Licensed Pharmacy · 25–40 min Express',
    title: 'Upload Prescription & Get Instant Quote',
    subtitle:
      'Order OTC medicines instantly or upload your doctor prescription for antibiotics to receive an itemized pharmacist price quote.',
    cta: 'Visit Pharmacy Store',
    filter: { type: 'business' as const, slug: 'medicine-pharmacy', label: 'Medicine & Pharmacy' },
    bg: 'from-[#0C4A6E] via-[#0369A1] to-[#0E2424]',
    image: '',
  },
  {
    id: 'slide-4',
    eyebrow: 'Hot Food & Photocopy Studio',
    title: 'Fresh Meals & Express Print Delivery',
    subtitle:
      'Pipe-hot Old Dhaka Kacchi in 30 minutes, plus online A4/A3 B&W & color printing with thesis binding delivered right to your door.',
    cta: 'Order Hot Food',
    filter: { type: 'business' as const, slug: 'restaurant-food', label: 'Restaurant & Hot Food' },
    bg: 'from-[#7C2D12] via-[#9A3412] to-[#1E293B]',
    image: '',
  },
];

export function Storefront({
  route,
  businesses,
  brands,
  testimonials,
  products,
  categories,
  landingPages,
  onNavigateHome,
  onNavigateProduct,
  onNavigateListing,
  onOpenAdmin,
  onOpenLanding,
  onRefreshPublic,
}: StorefrontProps) {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('shoppeebd_cart');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('shoppeebd_wishlist');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [rxModal, setRxModal] = useState<{
    open: boolean;
    tab: 'upload' | 'track';
    product?: Product;
  }>({ open: false, tab: 'upload' });
  const [accountModal, setAccountModal] = useState<{
    open: boolean;
    tab: 'overview' | 'orders' | 'wishlist';
  }>({ open: false, tab: 'overview' });
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [customerToken, setCustomerToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('shoppeebd_customer_token');
    } catch {
      return null;
    }
  });
  const [customerUser, setCustomerUser] = useState<CustomerSessionUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!customerToken) {
      setCustomerUser(null);
      return;
    }
    fetch('/api/customer/me', {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setCustomerUser(data.user);
        } else {
          setCustomerToken(null);
          localStorage.removeItem('shoppeebd_customer_token');
        }
      })
      .catch(() => {});
  }, [customerToken]);

  const handleCustomerAuthChange = (nextToken: string | null, nextUser: CustomerSessionUser | null) => {
    setCustomerToken(nextToken);
    setCustomerUser(nextUser);
    try {
      if (nextToken) {
        localStorage.setItem('shoppeebd_customer_token', nextToken);
      } else {
        localStorage.removeItem('shoppeebd_customer_token');
      }
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem('shoppeebd_cart', JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('shoppeebd_wishlist', JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota issues
    }
  }, [wishlist]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2200);
  };

  const handleAddToCart = (
    product: Product,
    variantLabel?: string,
    qty = 1,
    openDrawerAfter = false,
  ) => {
    const matched =
      (variantLabel ? product.variants.find((v) => v.label === variantLabel) : undefined) ||
      product.variants[0] || { label: product.unit, price: product.price };

    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.variant === matched.label,
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          variant: matched.label,
          price: matched.price,
          qty,
          image: product.image,
          visualKey: product.visualKey,
        },
      ];
    });

    if (openDrawerAfter) {
      setCartOpen(true);
    } else {
      showToast(`Added ${product.name} to cart`);
    }
  };

  const handleAddPrintJob = (
    product: Product,
    variantLabel: string,
    customPrice: number,
    qty: number,
    printJobId?: string,
  ) => {
    setCart((prev) => [
      ...prev,
      {
        productId: product.id,
        name: printJobId ? 'Custom Upload Print / Photo Job' : 'Custom Print / Photocopy Job',
        variant: variantLabel,
        price: customPrice,
        qty,
        image: product.image,
        visualKey: 'photocopy',
        printJobId,
      },
    ]);
    setCartOpen(true);
  };

  const handleUpdateQty = (productId: string, variant: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, qty: item.qty + delta }
            : item,
        )
        .filter((item) => item.qty > 0),
    );
  };

  const handleRemove = (productId: string, variant: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variant === variant)),
    );
  };

  const handleOrderSuccess = (_order: Order) => {
    setCart([]);
    onRefreshPublic();
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

  const actions: StoreNavActions = {
    onGoHome: onNavigateHome,
    onOpenProduct: onNavigateProduct,
    onOpenListing: onNavigateListing,
    onOpenAdmin,
    onOpenCart: () => setCartOpen(true),
    onOpenLanding,
    onOpenPrescription: (product, tab = 'upload') =>
      setRxModal({ open: true, tab, product }),
    onOpenAccount: (tab = 'overview') =>
      setAccountModal({ open: true, tab }),
    onOpenRecharge: () => setRechargeOpen(true),
  };

  const activeNav =
    route.kind === 'listing' ? route.filter.slug : undefined;

  const activeProduct =
    route.kind === 'product'
      ? products.find((p) => p.id === route.productId) || products[0]
      : undefined;

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-slate-900 flex flex-col">
      <StoreHeader
        businesses={businesses}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        customerName={customerUser?.name}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={(q) =>
          onNavigateListing({ type: 'search', slug: q, label: `Search: "${q}"` })
        }
        activeNav={activeNav}
        actions={actions}
      />

      <main className="flex-1">
        {route.kind === 'product' && activeProduct ? (
          <ProductDetailPage
            product={activeProduct}
            allProducts={products}
            businesses={businesses}
            brands={brands}
            isWishlisted={wishlist.includes(activeProduct.id)}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onProductUpdated={onRefreshPublic}
            actions={actions}
          />
        ) : route.kind === 'listing' ? (
          <CategoryListingPage
            initialFilter={route.filter}
            products={products}
            businesses={businesses}
            categories={categories}
            brands={brands}
            onAddToCart={(p) => handleAddToCart(p)}
            onAddPrintJob={handleAddPrintJob}
            actions={actions}
          />
        ) : (
          <HomePageContent
            businesses={businesses}
            brands={brands}
            testimonials={testimonials}
            products={products}
            landingPages={landingPages}
            onAddToCart={handleAddToCart}
            actions={actions}
          />
        )}
      </main>

      <StoreFooter businesses={businesses} actions={actions} />

      <FloatingCartTab
        itemCount={cartCount}
        total={cartTotal}
        onOpenCart={() => setCartOpen(true)}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemove}
        onOrderSuccess={handleOrderSuccess}
      />

      <PrescriptionModal
        open={rxModal.open}
        initialTab={rxModal.tab}
        prefillProduct={rxModal.product}
        onClose={() => setRxModal((prev) => ({ ...prev, open: false }))}
        onOrderCreated={() => {
          onRefreshPublic();
          showToast('Prescription order placed with ShoppeeBD Express!');
        }}
      />

      <CustomerDashboardModal
        open={accountModal.open}
        initialTab={accountModal.tab}
        token={customerToken}
        user={customerUser}
        allProducts={products}
        wishlistIds={wishlist}
        onClose={() => setAccountModal((prev) => ({ ...prev, open: false }))}
        onAuthChange={handleCustomerAuthChange}
        onOpenProduct={onNavigateProduct}
        onAddToCart={(p) => handleAddToCart(p)}
        onToggleWishlist={handleToggleWishlist}
        onOpenRecharge={() => setRechargeOpen(true)}
      />

      <MobileRechargeModal
        open={rechargeOpen}
        defaultPhone={customerUser?.phone || ''}
        onClose={() => setRechargeOpen(false)}
        onSuccess={(r) => showToast(`Recharge ${formatBDT(r.amount)} recorded (${r.trxId})`)}
      />

      <AIChatWidget />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#0E2424] text-white text-xs font-semibold shadow-xl animate-soft-in">
          {toast}
        </div>
      )}
    </div>
  );
}

interface HomePageContentProps {
  businesses: BusinessVertical[];
  brands: Brand[];
  testimonials: Testimonial[];
  products: Product[];
  landingPages: LandingPage[];
  onAddToCart: (product: Product, variant?: string, qty?: number, openDrawer?: boolean) => void;
  actions: StoreNavActions;
}

function HomePageContent({
  businesses,
  brands,
  testimonials,
  products,
  landingPages,
  onAddToCart,
  actions,
}: HomePageContentProps) {
  const [heroIdx, setHeroIdx] = useState(0);
  const [justForYouLimit, setJustForYouLimit] = useState(10);
  const [flashClock, setFlashClock] = useState('04:59:59');
  const bizScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      const diff = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
      const h = String(Math.floor(diff / 3600)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const s = String(diff % 60).padStart(2, '0');
      setFlashClock(`${h}:${m}:${s}`);
    };
    updateClock();
    const t = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(t);
  }, []);

  const flashSaleProducts = useMemo(() => {
    const offers = products.filter((p) => p.offerZone || (p.originalPrice && p.originalPrice > p.price));
    return (offers.length >= 5 ? offers : products).slice(0, 5);
  }, [products]);

  const topSelling = useMemo(() => {
    const flagged = products.filter((p) => p.flags?.includes('Best Selling'));
    return (flagged.length >= 4 ? flagged : products).slice(0, 4);
  }, [products]);

  const pharmacyProducts = useMemo(
    () => products.filter((p) => p.businessId === 'pharmacy').slice(0, 5),
    [products],
  );

  const restaurantProducts = useMemo(
    () => products.filter((p) => p.businessId === 'restaurant').slice(0, 5),
    [products],
  );

  const householdAndPrintProducts = useMemo(
    () => products.filter((p) => p.businessId === 'household' || p.businessId === 'photocopy').slice(0, 5),
    [products],
  );

  const honeyProducts = useMemo(
    () => products.filter((p) => p.category === 'Honey').slice(0, 5),
    [products],
  );

  const dateProducts = useMemo(
    () => products.filter((p) => p.category === 'Dates').slice(0, 5),
    [products],
  );

  const techProducts = useMemo(
    () => products.filter((p) => p.businessId === 'electronics' || p.businessId === 'sports').slice(0, 5),
    [products],
  );

  const lifestyleProducts = useMemo(
    () => products.filter((p) => p.businessId === 'fashion' || p.businessId === 'cosmetics' || p.businessId === 'books').slice(0, 5),
    [products],
  );

  const certifiedProducts = useMemo(
    () => products.filter((p) => p.certified).slice(0, 5),
    [products],
  );

  const activeSlide = HERO_SLIDES[heroIdx];
  const defaultOffer = landingPages[0];

  const scrollBiz = (dir: -1 | 1) => {
    if (bizScrollRef.current) {
      bizScrollRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-11">
      {/* 1. SPLIT HERO CAROUSEL (matching screenshot layout) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className={`lg:col-span-8 relative rounded-2xl overflow-hidden bg-gradient-to-br ${activeSlide.bg} text-white min-h-[290px] sm:min-h-[340px] flex items-center p-7 sm:p-11`}
        >
          {activeSlide.image && (
            <img
              src={activeSlide.image}
              alt={activeSlide.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0E2424]/92 via-[#0E2424]/75 to-[#0E2424]/25" />

          <div className="relative z-10 max-w-lg space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#F6A04D]">
              {activeSlide.eyebrow}
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight text-balance">
              {activeSlide.title}
            </h1>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              {activeSlide.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => actions.onOpenListing(activeSlide.filter)}
                className="px-5 py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {activeSlide.cta}
                <ArrowRight className="h-4 w-4" />
              </button>
              {defaultOffer && actions.onOpenLanding && (
                <button
                  type="button"
                  onClick={() => actions.onOpenLanding!(defaultOffer.slug)}
                  className="px-4 py-2.5 rounded-lg bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Flash Offer Page
                </button>
              )}
            </div>
          </div>

          {/* Slide Dots */}
          <div className="absolute bottom-4 left-7 sm:left-11 z-10 flex items-center gap-2">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setHeroIdx(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === heroIdx ? 'w-6 bg-[#E87A14]' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right Featured Promo Card */}
        <div className="lg:col-span-4 relative rounded-2xl overflow-hidden bg-[#2D1F0E] min-h-[240px] sm:min-h-[340px] flex flex-col justify-end p-6 text-white">
          <img
            src={IMG_WILD_HONEY}
            alt="African Organic Wild Honey"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E2424]/92 via-[#0E2424]/45 to-transparent" />
          <div className="relative z-10 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#F6A04D]">
              Featured Spotlight
            </p>
            <h2 className="text-xl font-bold leading-snug">
              African Organic Wild Honey
            </h2>
            <p className="text-xs text-white/80">
              EU &amp; USDA certified raw forest harvest · Cash on Delivery nationwide
            </p>
            <button
              type="button"
              onClick={() => actions.onOpenProduct('prod-3')}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#F6A04D] hover:text-white cursor-pointer"
            >
              View Product <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 1.5 DARAZ-STYLE QUICK SERVICES & DIGITAL HUB */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => actions.onOpenListing({ type: 'business', slug: 'grocery-daily', label: 'Grocery & Daily Needs' })}
          className="text-left bg-white hover:bg-emerald-50/50 rounded-xl border border-slate-200 hover:border-emerald-300 p-3.5 flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Zap className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">Instant Grocery</p>
            <p className="text-[10px] text-slate-500 truncate">35–50 min Express</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => actions.onOpenPrescription?.(undefined, 'upload')}
          className="text-left bg-sky-50/60 hover:bg-sky-50 rounded-xl border border-sky-200 p-3.5 flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <span className="h-9 w-9 rounded-lg bg-[#0369A1] text-white flex items-center justify-center shrink-0">
            <Pill className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0C4A6E] truncate">Pharmacy Rx</p>
            <p className="text-[10px] text-sky-700 truncate">Upload &amp; Quote</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => actions.onOpenListing({ type: 'business', slug: 'restaurant-food', label: 'Restaurant & Hot Food' })}
          className="text-left bg-white hover:bg-orange-50/60 rounded-xl border border-slate-200 hover:border-orange-300 p-3.5 flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <span className="h-9 w-9 rounded-lg bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
            <Flame className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">Hot Food</p>
            <p className="text-[10px] text-slate-500 truncate">25–35 min delivery</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => actions.onOpenRecharge?.()}
          className="text-left bg-emerald-50/60 hover:bg-emerald-50 rounded-xl border border-emerald-200 p-3.5 flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <span className="h-9 w-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <Smartphone className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-900 truncate">Mobile Recharge</p>
            <p className="text-[10px] text-emerald-700 truncate">Flexiload &amp; Data</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => actions.onOpenListing({ type: 'business', slug: 'photocopy-print', label: 'Photocopy & Print Studio' })}
          className="text-left bg-indigo-50/60 hover:bg-indigo-50 rounded-xl border border-indigo-200 p-3.5 flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <span className="h-9 w-9 rounded-lg bg-[#4338CA] text-white flex items-center justify-center shrink-0">
            <Printer className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#312E81] truncate">Print &amp; Photo</p>
            <p className="text-[10px] text-indigo-700 truncate">Upload PDF / JPG</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => actions.onOpenAccount?.('orders')}
          className="text-left bg-white hover:bg-amber-50/60 rounded-xl border border-slate-200 hover:border-amber-300 p-3.5 flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <span className="h-9 w-9 rounded-lg bg-[#FFF4E8] text-[#E87A14] flex items-center justify-center shrink-0">
            <User className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">My Account</p>
            <p className="text-[10px] text-slate-500 truncate">Orders &amp; Tracking</p>
          </div>
        </button>
      </section>

      {/* 1.8 DARAZ-STYLE FLASH SALE COUNTDOWN STRIP */}
      {flashSaleProducts.length > 0 && (
        <section className="bg-white rounded-2xl border border-rose-200/80 overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-rose-100 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#FFF5F5] to-[#FFF8F1]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-rose-600">
                <Flame className="h-4.5 w-4.5" /> Flash Sale
              </span>
              <span className="text-[11px] font-semibold text-slate-500">Ending in</span>
              <div className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-white">
                {flashClock.split(':').map((part, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    <span className="px-2 py-0.5 rounded bg-[#0E2424] tabular-nums">{part}</span>
                    {idx < 2 && <span className="text-slate-800">:</span>}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => actions.onOpenListing({ type: 'flag', slug: 'Offered Items', label: 'Flash Sale Deals' })}
              className="px-3.5 py-1.5 rounded-lg border border-rose-300 text-rose-600 hover:bg-rose-600 hover:text-white text-xs font-bold cursor-pointer transition-colors"
            >
              Shop More Deals →
            </button>
          </div>
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {flashSaleProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onOpen={actions.onOpenProduct}
                onAddToCart={(prod) => onAddToCart(prod, prod.variants[0]?.label, 1, false)}
                onUploadRx={(prod) => actions.onOpenPrescription?.(prod, 'upload')}
              />
            ))}
          </div>
        </section>
      )}

      {/* 2. ALL BUSINESSES / FEATURED CATEGORIES CAROUSEL */}
      <section className="space-y-4">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Explore All Businesses
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Shop every business category from one unified ShoppeeBD account
          </p>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => scrollBiz(-1)}
            aria-label="Scroll left"
            className="hidden sm:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-[#E87A14]/90 hover:bg-[#E87A14] text-white shadow-md items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="h-4.5 w-4.5" />
          </button>

          <div
            ref={bizScrollRef}
            className="flex gap-3.5 overflow-x-auto pb-2 thin-scroll snap-x snap-mandatory"
          >
            {businesses.map((biz) => (
              <button
                key={biz.id}
                type="button"
                onClick={() =>
                  actions.onOpenListing({
                    type: 'business',
                    slug: biz.slug,
                    label: biz.name,
                  })
                }
                className="snap-start shrink-0 w-[142px] sm:w-[156px] bg-white rounded-xl border border-slate-200 hover:border-[#E87A14] hover:shadow-sm p-4 flex flex-col items-center text-center gap-2.5 transition-all cursor-pointer group"
              >
                <span
                  className="h-14 w-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105"
                  style={{ backgroundColor: biz.softBg, color: biz.accent }}
                >
                  <BusinessIcon iconKey={biz.iconKey} className="h-6 w-6" />
                </span>
                <span className="text-xs font-bold text-slate-800 leading-tight group-hover:text-[#E87A14]">
                  {biz.name}
                </span>
                <span className="text-[10px] text-slate-400 tabular-nums">
                  {biz.storeCount} stores
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollBiz(1)}
            aria-label="Scroll right"
            className="hidden sm:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-[#E87A14]/90 hover:bg-[#E87A14] text-white shadow-md items-center justify-center cursor-pointer"
          >
            <ChevronRight className="h-4.5 w-4.5" />
          </button>
        </div>
      </section>

      {/* 3. TOP SELLING PRODUCTS (2-Column Horizontal Split Cards matching screenshot) */}
      <section className="space-y-5">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 inline-flex flex-col items-center">
            <span>Top Selling Products</span>
            <span className="h-0.5 w-14 bg-[#E87A14] rounded-full mt-1.5" />
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {topSelling.map((product) => (
            <article
              key={product.id}
              className="relative bg-white rounded-2xl border border-slate-200 hover:border-[#E87A14]/60 p-4 sm:p-5 flex items-center gap-5 transition-all group overflow-hidden"
            >
              {/* Corner Best Selling Badge */}
              <span className="absolute top-0 right-0 px-2.5 py-1 rounded-bl-xl bg-rose-600 text-white text-[10px] font-bold inline-flex items-center gap-1">
                <Flame className="h-3 w-3" /> Best Selling
              </span>

              <button
                type="button"
                onClick={() => actions.onOpenProduct(product.id)}
                className="h-32 w-32 sm:h-36 sm:w-36 rounded-xl bg-[#FAFAF8] border border-slate-100 shrink-0 overflow-hidden cursor-pointer flex items-center justify-center"
              >
                <ProductVisual
                  image={product.image}
                  visualKey={product.visualKey}
                  alt={product.name}
                  fit={product.image ? 'cover' : 'contain'}
                  className="w-full h-full group-hover:scale-[1.04] transition-transform"
                />
              </button>

              <div className="min-w-0 flex-1 space-y-2.5">
                <p className="text-[11px] font-semibold text-slate-400">
                  {product.businessName}
                </p>
                <button
                  type="button"
                  onClick={() => actions.onOpenProduct(product.id)}
                  className="text-left text-base font-bold text-slate-900 hover:text-[#E87A14] leading-snug line-clamp-2 cursor-pointer"
                >
                  {product.name}
                </button>

                <div className="flex items-baseline gap-2.5">
                  <span className="text-lg font-bold text-[#E87A14] tabular-nums">
                    {formatBDT(product.price)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-slate-400 line-through tabular-nums">
                      {formatBDT(product.originalPrice)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {product.prescriptionRequired ? (
                    <button
                      type="button"
                      onClick={() => actions.onOpenPrescription?.(product, 'upload')}
                      className="h-9 px-4 rounded-lg bg-[#0369A1] hover:bg-[#075985] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" /> Upload Rx / Quote
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onAddToCart(product, product.variants[0]?.label, 1, false)}
                        className="h-9 px-3.5 rounded-lg border border-[#E87A14]/70 text-[#E87A14] hover:bg-[#FFF4E8] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" /> Add To Cart
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToCart(product, product.variants[0]?.label, 1, true)}
                        className="h-9 px-4 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        Buy now
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. OUR BRANDS SHOWCASE (matching screenshot) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Our Brands</h2>
          <button
            type="button"
            onClick={() => actions.onOpenListing({ type: 'business', slug: 'all', label: 'All Brands & Stores' })}
            className="px-4 py-1.5 rounded-full border border-[#E87A14]/60 text-[#E87A14] hover:bg-[#E87A14] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            See all
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {brands.map((brand) => (
            <button
              key={brand.id}
              type="button"
              onClick={() =>
                actions.onOpenListing({
                  type: 'brand',
                  slug: brand.slug,
                  label: brand.name,
                })
              }
              className="bg-white rounded-xl border border-slate-200 hover:border-[#E87A14] hover:shadow-sm px-5 py-6 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer group"
            >
              <span
                className="text-xl sm:text-2xl font-extrabold tracking-tight group-hover:scale-105 transition-transform"
                style={{ color: brand.accent }}
              >
                {brand.logoText}
              </span>
              <span className="text-[11px] text-slate-400">{brand.tagline}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 5. PHARMACY SPOTLIGHT WITH RX UPLOAD & PRICE QUOTATION */}
      {pharmacyProducts.length > 0 && (
        <section className="space-y-4">
          <div className="rounded-2xl bg-gradient-to-r from-[#0C4A6E] to-[#0369A1] text-white p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="h-12 w-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Pill className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold">Medicine &amp; Licensed Pharmacy</h2>
                <p className="text-xs text-sky-100 mt-0.5 max-w-xl">
                  Instant 25–40 min delivery via ShoppeeBD Express. Antibiotics require a doctor prescription — upload your photo to get an itemized price quotation before dispatch.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => actions.onOpenPrescription?.(undefined, 'upload')}
                className="px-4 py-2 rounded-lg bg-white text-[#0369A1] hover:bg-sky-50 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <FilePlus2 className="h-3.5 w-3.5" /> Upload Rx
              </button>
              <button
                type="button"
                onClick={() => actions.onOpenPrescription?.(undefined, 'track')}
                className="px-4 py-2 rounded-lg border border-white/40 text-white hover:bg-white/15 text-xs font-bold cursor-pointer"
              >
                Check Quote
              </button>
            </div>
          </div>

          <CollectionRow
            title="Medicines & Healthcare"
            products={pharmacyProducts}
            onViewAll={() => actions.onOpenListing({ type: 'business', slug: 'medicine-pharmacy', label: 'Medicine & Pharmacy' })}
            onOpenProduct={actions.onOpenProduct}
            onAddToCart={(p) => onAddToCart(p, p.variants[0]?.label, 1, false)}
            onUploadRx={(p) => actions.onOpenPrescription?.(p, 'upload')}
          />
        </section>
      )}

      {/* 6. ALL NATURAL HONEY ROW */}
      {honeyProducts.length > 0 && (
        <CollectionRow
          title="Grocery & Natural Honey (Instant Delivery)"
          products={honeyProducts}
          onViewAll={() => actions.onOpenListing({ type: 'business', slug: 'grocery-daily', label: 'Grocery & Daily Needs' })}
          onOpenProduct={actions.onOpenProduct}
          onAddToCart={(p) => onAddToCart(p, p.variants[0]?.label, 1, false)}
          onUploadRx={(p) => actions.onOpenPrescription?.(p, 'upload')}
        />
      )}

      {/* 7. RESTAURANT & HOT FOOD + HOUSEHOLD & PRINT */}
      {restaurantProducts.length > 0 && (
        <CollectionRow
          title="Restaurant & Hot Food (25–35 min)"
          products={restaurantProducts}
          onViewAll={() => actions.onOpenListing({ type: 'business', slug: 'restaurant-food', label: 'Restaurant & Hot Food' })}
          onOpenProduct={actions.onOpenProduct}
          onAddToCart={(p) => onAddToCart(p, p.variants[0]?.label, 1, false)}
          onUploadRx={(p) => actions.onOpenPrescription?.(p, 'upload')}
        />
      )}

      {householdAndPrintProducts.length > 0 && (
        <CollectionRow
          title="Household & Photocopy Studio"
          products={householdAndPrintProducts}
          onViewAll={() => actions.onOpenListing({ type: 'business', slug: 'photocopy-print', label: 'Photocopy & Print Studio' })}
          onOpenProduct={actions.onOpenProduct}
          onAddToCart={(p) => onAddToCart(p, p.variants[0]?.label, 1, false)}
          onUploadRx={(p) => actions.onOpenPrescription?.(p, 'upload')}
        />
      )}

      {/* 8. ELECTRONICS & SPORTS ROW */}
      {techProducts.length > 0 && (
        <CollectionRow
          title="Electronics, Gadgets & Sports"
          products={techProducts}
          onViewAll={() => actions.onOpenListing({ type: 'business', slug: 'electronics-gadgets', label: 'Electronics & Gadgets' })}
          onOpenProduct={actions.onOpenProduct}
          onAddToCart={(p) => onAddToCart(p, p.variants[0]?.label, 1, false)}
          onUploadRx={(p) => actions.onOpenPrescription?.(p, 'upload')}
        />
      )}

      {/* 9. WIDE PROMO BANNER (Multi-Business Digital Commerce) */}
      <section className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#0E2424] via-[#163636] to-[#264E4E] text-white px-7 sm:px-12 py-10 sm:py-12 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#F6A04D]">
            One Place · 10 Business Verticals · Own Express Fleet
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
            Built for Modern Brands &amp; Everyday Shoppers
          </h2>
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            ShoppeeBD unites Grocery, Medicine (Rx), Restaurant, Electronics, Cosmetics, Household, Photocopy, Fashion, Books &amp; Sports with AI chat replies, automatic AI call confirmation, and real-time 6-courier fraud protection.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => actions.onOpenListing({ type: 'flag', slug: 'Offered Items', label: 'Flash Deals' })}
            className="px-6 py-3 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            Shop Offer Zone
          </button>
          <button
            type="button"
            onClick={actions.onOpenAdmin}
            className="px-6 py-3 rounded-lg bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            Launch Admin Console
          </button>
        </div>
      </section>

      {/* 10. PREMIUM DATES ROW */}
      {dateProducts.length > 0 && (
        <CollectionRow
          title="Premium Dates"
          products={dateProducts}
          onViewAll={() => actions.onOpenListing({ type: 'category', slug: 'dates', label: 'Dates' })}
          onOpenProduct={actions.onOpenProduct}
          onAddToCart={(p) => onAddToCart(p, p.variants[0]?.label, 1, false)}
          onUploadRx={(p) => actions.onOpenPrescription?.(p, 'upload')}
        />
      )}

      {/* 11. FASHION, COSMETICS & BOOKS ROW */}
      {lifestyleProducts.length > 0 && (
        <CollectionRow
          title="Fashion, Cosmetics & Digital"
          products={lifestyleProducts}
          onViewAll={() => actions.onOpenListing({ type: 'business', slug: 'cosmetics-beauty', label: 'Cosmetics & Beauty' })}
          onOpenProduct={actions.onOpenProduct}
          onAddToCart={(p) => onAddToCart(p, p.variants[0]?.label, 1, false)}
          onUploadRx={(p) => actions.onOpenPrescription?.(p, 'upload')}
        />
      )}

      {/* 12. ORGANIC CERTIFIED ROW */}
      {certifiedProducts.length > 0 && (
        <CollectionRow
          title="Verified & Certified Picks"
          products={certifiedProducts}
          onViewAll={() => actions.onOpenListing({ type: 'flag', slug: 'Certified', label: 'Certified' })}
          onOpenProduct={actions.onOpenProduct}
          onAddToCart={(p) => onAddToCart(p, p.variants[0]?.label, 1, false)}
          onUploadRx={(p) => actions.onOpenPrescription?.(p, 'upload')}
        />
      )}

      {/* 11. JUST FOR YOU GRID WITH VIEW MORE */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Just For You</h2>
          <button
            type="button"
            onClick={() => actions.onOpenListing({ type: 'business', slug: 'all', label: 'All Products' })}
            className="px-4 py-1.5 rounded-full border border-[#E87A14]/60 text-[#E87A14] hover:bg-[#E87A14] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            View All Products
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {products.slice(0, justForYouLimit).map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onOpen={actions.onOpenProduct}
              onAddToCart={(prod) => onAddToCart(prod, prod.variants[0]?.label, 1, false)}
              onUploadRx={(prod) => actions.onOpenPrescription?.(prod, 'upload')}
            />
          ))}
        </div>

        {justForYouLimit < products.length && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setJustForYouLimit((l) => l + 10)}
              className="px-8 py-2.5 rounded-full border border-[#E87A14]/70 text-[#E87A14] hover:bg-[#E87A14] hover:text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              View More
            </button>
          </div>
        )}
      </section>

      {/* 12. CUSTOMER TESTIMONIALS (3-column strip matching screenshot) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
        {testimonials.map((t) => (
          <article
            key={t.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-5"
          >
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              &ldquo;{t.quote}&rdquo;
            </p>
            <div className="space-y-3">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-[#E87A14] text-[#E87A14]" />
                ))}
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="h-10 w-10 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                  style={{ backgroundColor: t.avatarColor }}
                >
                  {t.initials}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{t.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {t.role} · {t.business}
                  </p>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

function CollectionRow({
  title,
  products,
  onViewAll,
  onOpenProduct,
  onAddToCart,
  onUploadRx,
}: {
  title: string;
  products: Product[];
  onViewAll: () => void;
  onOpenProduct: (id: string) => void;
  onAddToCart: (p: Product) => void;
  onUploadRx?: (p: Product) => void;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
        <button
          type="button"
          onClick={onViewAll}
          className="px-4 py-1.5 rounded-full border border-[#E87A14]/60 text-[#E87A14] hover:bg-[#E87A14] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          View all items
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {products.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            onOpen={onOpenProduct}
            onAddToCart={onAddToCart}
            onUploadRx={onUploadRx}
          />
        ))}
      </div>
    </section>
  );
}
