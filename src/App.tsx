import { useCallback, useEffect, useState } from 'react';
import { Storefront, type StorefrontRoute } from './components/Storefront';
import { LandingPageView } from './components/LandingPageView';
import { AdminShell } from './components/admin/AdminShell';
import type {
  Brand,
  BusinessVertical,
  Category,
  LandingPage,
  Product,
  Testimonial,
} from './types';

type RouteState =
  | { view: 'admin' }
  | { view: 'offer'; slug: string }
  | { view: 'store'; sub: StorefrontRoute };

function parseLocation(): RouteState {
  const path = window.location.pathname;
  if (path.startsWith('/admin')) return { view: 'admin' };

  const offerMatch = path.match(/^\/offer\/([^/]+)/);
  if (offerMatch) return { view: 'offer', slug: decodeURIComponent(offerMatch[1]) };

  const prodMatch = path.match(/^\/product\/([^/]+)/);
  if (prodMatch) {
    return { view: 'store', sub: { kind: 'product', productId: decodeURIComponent(prodMatch[1]) } };
  }

  const bizMatch = path.match(/^\/business\/([^/]+)/);
  if (bizMatch) {
    const slug = decodeURIComponent(bizMatch[1]);
    return { view: 'store', sub: { kind: 'listing', filter: { type: 'business', slug } } };
  }

  const catMatch = path.match(/^\/category\/([^/]+)/);
  if (catMatch) {
    const slug = decodeURIComponent(catMatch[1]);
    return { view: 'store', sub: { kind: 'listing', filter: { type: 'category', slug } } };
  }

  const brandMatch = path.match(/^\/brand\/([^/]+)/);
  if (brandMatch) {
    const slug = decodeURIComponent(brandMatch[1]);
    return { view: 'store', sub: { kind: 'listing', filter: { type: 'brand', slug } } };
  }

  const flagMatch = path.match(/^\/collection\/([^/]+)/);
  if (flagMatch) {
    const slug = decodeURIComponent(flagMatch[1]);
    return { view: 'store', sub: { kind: 'listing', filter: { type: 'flag', slug } } };
  }

  const searchMatch = path.match(/^\/search$/);
  if (searchMatch) {
    const q = new URLSearchParams(window.location.search).get('q') || '';
    return { view: 'store', sub: { kind: 'listing', filter: { type: 'search', slug: q } } };
  }

  return { view: 'store', sub: { kind: 'home' } };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseLocation());
  const [businesses, setBusinesses] = useState<BusinessVertical[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [landingPages, setLandingPages] = useState<LandingPage[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPublic = useCallback(async () => {
    try {
      const res = await fetch('/api/store/public');
      if (!res.ok) return;
      const data = await res.json();
      setBusinesses(data.businesses || []);
      setBrands(data.brands || []);
      setTestimonials(data.testimonials || []);
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setLandingPages(data.landingPages || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublic();
  }, [loadPublic]);

  useEffect(() => {
    const onPop = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (next: RouteState, path: string) => {
    window.history.pushState({}, '', path);
    setRoute(next);
    window.scrollTo({ top: 0 });
  };

  if (route.view === 'admin') {
    return (
      <AdminShell
        onBackToStore={() => {
          loadPublic();
          navigate({ view: 'store', sub: { kind: 'home' } }, '/');
        }}
        onPreviewLanding={(slug) =>
          navigate({ view: 'offer', slug }, `/offer/${encodeURIComponent(slug)}`)
        }
      />
    );
  }

  if (route.view === 'offer') {
    return (
      <LandingPageView
        slug={route.slug}
        onBack={() => {
          loadPublic();
          navigate({ view: 'store', sub: { kind: 'home' } }, '/');
        }}
      />
    );
  }

  if (loading && products.length === 0) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center">
        <p className="text-sm font-medium text-slate-500">Loading ShoppeeBD...</p>
      </div>
    );
  }

  return (
    <Storefront
      route={route.sub}
      businesses={businesses}
      brands={brands}
      testimonials={testimonials}
      products={products}
      categories={categories}
      landingPages={landingPages}
      onNavigateHome={() => navigate({ view: 'store', sub: { kind: 'home' } }, '/')}
      onNavigateProduct={(productId) =>
        navigate(
          { view: 'store', sub: { kind: 'product', productId } },
          `/product/${encodeURIComponent(productId)}`,
        )
      }
      onNavigateListing={(filter) => {
        const path =
          filter.type === 'business'
            ? `/business/${encodeURIComponent(filter.slug)}`
            : filter.type === 'category'
              ? `/category/${encodeURIComponent(filter.slug)}`
              : filter.type === 'brand'
                ? `/brand/${encodeURIComponent(filter.slug)}`
                : filter.type === 'flag'
                  ? `/collection/${encodeURIComponent(filter.slug)}`
                  : `/search?q=${encodeURIComponent(filter.slug)}`;
        navigate({ view: 'store', sub: { kind: 'listing', filter } }, path);
      }}
      onOpenAdmin={() => navigate({ view: 'admin' }, '/admin')}
      onOpenLanding={(slug) =>
        navigate({ view: 'offer', slug }, `/offer/${encodeURIComponent(slug)}`)
      }
      onRefreshPublic={loadPublic}
    />
  );
}
