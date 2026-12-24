import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FilePlus2,
  FileText,
  RotateCcw,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react';
import { BusinessIcon } from './ProductVisual';
import { PrintEstimatorCard } from './PrintEstimatorCard';
import { ProductCard, type StoreNavActions } from './StoreChrome';
import { formatBDT } from './Formatters';
import type { Brand, BusinessVertical, Category, Product, ProductFlag } from '../types';

export interface ListingFilterInput {
  type: 'category' | 'business' | 'brand' | 'flag' | 'search';
  slug: string;
  label?: string;
}

interface CategoryListingPageProps {
  initialFilter: ListingFilterInput;
  products: Product[];
  businesses: BusinessVertical[];
  categories: Category[];
  brands: Brand[];
  onAddToCart: (product: Product) => void;
  onAddPrintJob?: (
    product: Product,
    variantLabel: string,
    customPrice: number,
    qty: number,
    printJobId?: string,
  ) => void;
  actions: StoreNavActions;
}

const FLAG_OPTIONS: ProductFlag[] = ['Best Selling', 'Offered Items', 'New Arrival', 'Certified'];

function slugEq(value: string, slug: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-') === slug.toLowerCase();
}

export function CategoryListingPage({
  initialFilter,
  products,
  businesses,
  categories,
  brands,
  onAddToCart,
  onAddPrintJob,
  actions,
}: CategoryListingPageProps) {
  const maxCatalogPrice = useMemo(
    () => Math.max(5000, ...products.map((p) => p.price)),
    [products],
  );

  const [selectedBusinesses, setSelectedBusinesses] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedFlags, setSelectedFlags] = useState<ProductFlag[]>([]);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [maxPrice, setMaxPrice] = useState(maxCatalogPrice);
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'rating'>('default');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [openSections, setOpenSections] = useState({
    business: true,
    category: true,
    price: true,
    brand: true,
    flag: true,
  });

  // Reset filters whenever route filter changes
  useEffect(() => {
    setMaxPrice(maxCatalogPrice);
    setSelectedBusinesses([]);
    setSelectedCategories([]);
    setSelectedBrands([]);
    setSelectedFlags([]);
    setSearchTerm('');

    if (initialFilter.type === 'business' && initialFilter.slug !== 'all') {
      const matched = businesses.find((b) => b.slug === initialFilter.slug || b.id === initialFilter.slug);
      if (matched) setSelectedBusinesses([matched.id]);
    } else if (initialFilter.type === 'category') {
      const matched = categories.find((c) => c.slug === initialFilter.slug || slugEq(c.name, initialFilter.slug));
      if (matched) setSelectedCategories([matched.name]);
    } else if (initialFilter.type === 'brand') {
      const matched = brands.find((b) => b.slug === initialFilter.slug || slugEq(b.name, initialFilter.slug));
      if (matched) setSelectedBrands([matched.name]);
    } else if (initialFilter.type === 'flag') {
      const matchedFlag = FLAG_OPTIONS.find(
        (f) => f.toLowerCase() === initialFilter.slug.toLowerCase() || slugEq(f, initialFilter.slug),
      );
      if (matchedFlag) setSelectedFlags([matchedFlag]);
    } else if (initialFilter.type === 'search') {
      setSearchTerm(initialFilter.slug);
    }
  }, [initialFilter, businesses, categories, brands, maxCatalogPrice]);

  const toggleItem = <T extends string>(list: T[], value: T, setter: (next: T[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const resetAll = () => {
    setSelectedBusinesses([]);
    setSelectedCategories([]);
    setSelectedBrands([]);
    setSelectedFlags([]);
    setSelectedSize('');
    setSearchTerm('');
    setMaxPrice(maxCatalogPrice);
    setSortBy('default');
  };

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedBusinesses.length > 0 && !selectedBusinesses.includes(p.businessId)) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(p.category)) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false;
      if (selectedFlags.length > 0 && !selectedFlags.some((f) => p.flags?.includes(f))) return false;
      if (selectedSize && !(p.sizes || []).includes(selectedSize)) return false;
      if (p.price > maxPrice) return false;
      if (q) {
        const hay = `${p.name} ${p.banglaName || ''} ${p.category} ${p.brand} ${p.businessName} ${p.shortDesc}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [products, selectedBusinesses, selectedCategories, selectedBrands, selectedFlags, selectedSize, maxPrice, searchTerm, sortBy]);

  const heading =
    initialFilter.label ||
    (initialFilter.type === 'search' ? `Search: "${initialFilter.slug}"` : 'All Products');

  const sidebarContent = (
    <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
      {/* Category */}
      <div className="p-4">
        <button
          type="button"
          onClick={() => setOpenSections((s) => ({ ...s, category: !s.category }))}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-900 cursor-pointer"
        >
          <span>Category</span>
          <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${openSections.category ? 'rotate-180' : ''}`} />
        </button>
        {openSections.category && (
          <div className="mt-3 space-y-2 max-h-56 overflow-y-auto thin-scroll pr-1">
            {categories.map((cat) => {
              const count = products.filter((p) => p.category === cat.name).length;
              const checked = selectedCategories.includes(cat.name);
              return (
                <label key={cat.id} className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer hover:text-slate-900">
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(selectedCategories, cat.name, setSelectedCategories)}
                      className="rounded border-slate-300 text-[#E87A14] focus:ring-[#E87A14]"
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold tabular-nums">
                    {count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Price Range */}
      <div className="p-4">
        <button
          type="button"
          onClick={() => setOpenSections((s) => ({ ...s, price: !s.price }))}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-900 cursor-pointer"
        >
          <span>Price Range</span>
          <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${openSections.price ? 'rotate-180' : ''}`} />
        </button>
        {openSections.price && (
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 tabular-nums">
              <span>৳0</span>
              <span>{formatBDT(maxPrice)}</span>
            </div>
            <input
              type="range"
              min={300}
              max={maxCatalogPrice}
              step={100}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#E87A14] cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Brands */}
      <div className="p-4">
        <button
          type="button"
          onClick={() => setOpenSections((s) => ({ ...s, brand: !s.brand }))}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-900 cursor-pointer"
        >
          <span>Brands</span>
          <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${openSections.brand ? 'rotate-180' : ''}`} />
        </button>
        {openSections.brand && (
          <div className="mt-3 space-y-2">
            {brands.map((brand) => {
              const count = products.filter((p) => p.brand === brand.name).length;
              const checked = selectedBrands.includes(brand.name);
              return (
                <label key={brand.id} className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer hover:text-slate-900">
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(selectedBrands, brand.name, setSelectedBrands)}
                      className="rounded border-slate-300 text-[#E87A14] focus:ring-[#E87A14]"
                    />
                    <span className="truncate">{brand.name}</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold tabular-nums">
                    {count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Flag */}
      <div className="p-4">
        <button
          type="button"
          onClick={() => setOpenSections((s) => ({ ...s, flag: !s.flag }))}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-900 cursor-pointer"
        >
          <span>Product Flag</span>
          <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${openSections.flag ? 'rotate-180' : ''}`} />
        </button>
        {openSections.flag && (
          <div className="mt-3 space-y-2">
            {FLAG_OPTIONS.map((flag) => {
              const count = products.filter((p) => p.flags?.includes(flag)).length;
              const checked = selectedFlags.includes(flag);
              return (
                <label key={flag} className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer hover:text-slate-900">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(selectedFlags, flag, setSelectedFlags)}
                      className="rounded border-slate-300 text-[#E87A14] focus:ring-[#E87A14]"
                    />
                    <span>{flag}</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold tabular-nums">
                    {count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Business Types */}
      <div className="p-4">
        <button
          type="button"
          onClick={() => setOpenSections((s) => ({ ...s, business: !s.business }))}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-900 cursor-pointer"
        >
          <span>Business Type</span>
          <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${openSections.business ? 'rotate-180' : ''}`} />
        </button>
        {openSections.business && (
          <div className="mt-3 space-y-2">
            {businesses.map((biz) => {
              const count = products.filter((p) => p.businessId === biz.id).length;
              const checked = selectedBusinesses.includes(biz.id);
              return (
                <label key={biz.id} className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer hover:text-slate-900">
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(selectedBusinesses, biz.id, setSelectedBusinesses)}
                      className="rounded border-slate-300 text-[#E87A14] focus:ring-[#E87A14]"
                    />
                    <span className="truncate">{biz.name}</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold tabular-nums">
                    {count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-4">
        <button
          type="button"
          onClick={resetAll}
          className="w-full py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
        </button>
      </div>
    </div>
  );

  const activeBusiness =
    selectedBusinesses.length === 1
      ? businesses.find((b) => b.id === selectedBusinesses[0])
      : initialFilter.type === 'business' && initialFilter.slug !== 'all'
        ? businesses.find((b) => b.slug === initialFilter.slug || b.id === initialFilter.slug)
        : undefined;

  const isPharmacyView = activeBusiness?.id === 'pharmacy';
  const isPhotocopyView = activeBusiness?.id === 'photocopy';
  const isFashionView = activeBusiness?.id === 'fashion';
  const printBaseProduct = products.find((p) => p.id === 'prod-31') || products.find((p) => p.businessId === 'photocopy');

  const quickCategories = useMemo(() => {
    if (!activeBusiness) return [];
    const bizCats = Array.from(
      new Set(products.filter((p) => p.businessId === activeBusiness.id).map((p) => p.category)),
    );
    return bizCats;
  }, [activeBusiness, products]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Heading & Breadcrumb Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-[26px] font-bold text-slate-900">{heading}</h1>
        <nav className="flex items-center gap-1.5 text-xs text-slate-500">
          <button type="button" onClick={actions.onGoHome} className="hover:text-[#E87A14] cursor-pointer">
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="text-slate-800 font-medium">{heading}</span>
        </nav>
      </div>

      {/* Category-Wise Themed Hero Banner (Editorial Lookbook for Fashion) */}
      {activeBusiness && isFashionView ? (
        <section className="rounded-2xl overflow-hidden bg-gradient-to-r from-[#1F1A17] via-[#3B2A22] to-[#1C2A2E] text-white p-6 sm:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F6A04D]">
              ShoppeeBD Atelier · Seasonal Edit
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              Curated Apparel, Panjabi &amp; Everyday Cottonwear
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Breathable fabrics tailored for Bangladesh&apos;s climate. Filter by size, compare colorways on every product page, and enjoy easy 7-day exchanges.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-[11px] font-semibold text-white/75 mr-1">Filter by Size:</span>
              {['S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize((prev) => (prev === sz ? '' : sz))}
                  className={`h-8 min-w-[40px] px-2.5 rounded-md border text-xs font-bold cursor-pointer transition-colors ${
                    selectedSize === sz
                      ? 'bg-[#E87A14] border-[#E87A14] text-white'
                      : 'bg-white/10 border-white/25 text-white hover:bg-white/20'
                  }`}
                >
                  {sz}
                </button>
              ))}
              {selectedSize && (
                <button
                  type="button"
                  onClick={() => setSelectedSize('')}
                  className="text-[11px] font-semibold text-[#F6A04D] underline ml-1 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center text-xs shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3">
              <p className="text-lg font-extrabold text-[#F6A04D]">100%</p>
              <p className="text-[10px] text-white/75">Authentic Fabric</p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3">
              <p className="text-lg font-extrabold text-emerald-300">7 Days</p>
              <p className="text-[10px] text-white/75">Easy Size Swap</p>
            </div>
          </div>
        </section>
      ) : activeBusiness ? (
        <section
          className="rounded-2xl border border-slate-200 p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
          style={{ backgroundColor: activeBusiness.softBg }}
        >
          <div className="flex items-start gap-4 max-w-2xl">
            <span
              className="h-14 w-14 rounded-2xl bg-white shadow-sm border border-slate-200/80 flex items-center justify-center shrink-0"
              style={{ color: activeBusiness.accent }}
            >
              <BusinessIcon iconKey={activeBusiness.iconKey} className="h-7 w-7" />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{activeBusiness.name}</h2>
                {activeBusiness.instantDelivery && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0E2424] text-white text-[10px] font-bold">
                    <Zap className="h-3 w-3 text-[#F6A04D]" /> Instant · {activeBusiness.instantEta}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {activeBusiness.description}
              </p>
              <p className="text-[11px] font-semibold text-slate-500">
                {activeBusiness.storeCount} verified partner stores · ShoppeeBD Express delivery ready
              </p>
            </div>
          </div>

          {isPharmacyView && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => actions.onOpenPrescription?.(undefined, 'upload')}
                className="px-4 py-2.5 rounded-xl bg-[#0369A1] hover:bg-[#075985] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <FilePlus2 className="h-4 w-4" /> Upload Prescription (Rx)
              </button>
              <button
                type="button"
                onClick={() => actions.onOpenPrescription?.(undefined, 'track')}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-300 text-[#0369A1] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="h-4 w-4" /> Check Price Quote
              </button>
            </div>
          )}
        </section>
      ) : null}

      {/* Quick Subcategory Chips tailored per Vertical */}
      {quickCategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategories([])}
            className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
              selectedCategories.length === 0
                ? 'bg-[#0E2424] border-[#0E2424] text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:border-[#E87A14]'
            }`}
          >
            All {activeBusiness?.shortLabel || ''}
          </button>
          {quickCategories.map((catName) => {
            const active = selectedCategories.includes(catName);
            return (
              <button
                key={catName}
                type="button"
                onClick={() => toggleItem(selectedCategories, catName, setSelectedCategories)}
                className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#FFF4E8] border-[#E87A14] text-[#C96509]'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#E87A14]'
                }`}
              >
                {catName}
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive Photocopy & Print Price Estimator */}
      {isPhotocopyView && onAddPrintJob && (
        <PrintEstimatorCard baseProduct={printBaseProduct} onAddPrintJob={onAddPrintJob} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-[132px]">{sidebarContent}</aside>

        {/* Right Product Area */}
        <div className="lg:col-span-9 space-y-4">
          {/* Sort Bar matching screenshot */}
          <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
              </button>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                {filteredProducts.length} {filteredProducts.length === 1 ? 'Product' : 'Products'} Found
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700">Sort By :</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-[#E87A14] cursor-pointer"
              >
                <option value="default">Default Sorting</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
              <h2 className="text-base font-bold text-slate-900">No products match your filters</h2>
              <p className="text-xs text-slate-500">Try widening the price range or resetting active filters.</p>
              <button
                type="button"
                onClick={resetAll}
                className="px-5 py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-bold cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpen={actions.onOpenProduct}
                  onAddToCart={onAddToCart}
                  onUploadRx={(p) => actions.onOpenPrescription?.(p, 'upload')}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[#F8F9FA] h-full overflow-y-auto p-4 space-y-3 thin-scroll">
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-bold text-slate-900">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="h-8 w-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}
    </div>
  );
}
