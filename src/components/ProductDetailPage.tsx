import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  Heart,
  MessageCircle,
  Minus,
  PhoneCall,
  Pill,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { ProductVisual } from './ProductVisual';
import { ProductCard, type StoreNavActions } from './StoreChrome';
import { formatBDT, formatShortDate } from './Formatters';
import type { Brand, BusinessVertical, Product } from '../types';

interface ProductDetailPageProps {
  product: Product;
  allProducts: Product[];
  businesses: BusinessVertical[];
  brands: Brand[];
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variantLabel: string, qty: number, openCart?: boolean) => void;
  onProductUpdated: () => void;
  actions: StoreNavActions;
}

export function ProductDetailPage({
  product,
  allProducts,
  businesses,
  brands,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onProductUpdated,
  actions,
}: ProductDetailPageProps) {
  const gallery = useMemo(() => {
    const imgs = product.gallery && product.gallery.length > 0 ? product.gallery : [];
    if (imgs.length > 0) return imgs;
    return [product.image];
  }, [product]);

  const [imgIdx, setImgIdx] = useState(0);
  const [variantIdx, setVariantIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'reviews'>('description');
  const [callModalOpen, setCallModalOpen] = useState(false);

  // Review form state
  const [revAuthor, setRevAuthor] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revMsg, setRevMsg] = useState<string | null>(null);

  useEffect(() => {
    setImgIdx(0);
    setVariantIdx(0);
    setSelectedColor(product.colors?.[0] || '');
    setSelectedSize(product.sizes?.[0] || '');
    setQty(1);
    setActiveTab('description');
    setRevMsg(null);
  }, [product.id, product.colors, product.sizes]);

  const currentVariant = product.variants[variantIdx] || {
    label: product.unit,
    price: product.price,
    originalPrice: product.originalPrice,
  };

  const matchedBiz = businesses.find((b) => b.id === product.businessId);
  const matchedBrand = brands.find((b) => b.name.toLowerCase() === product.brand.toLowerCase());

  const related = useMemo(() => {
    const sameCat = allProducts.filter((p) => p.id !== product.id && p.category === product.category);
    const sameBiz = allProducts.filter(
      (p) => p.id !== product.id && p.category !== product.category && p.businessId === product.businessId,
    );
    const others = allProducts.filter(
      (p) => p.id !== product.id && p.category !== product.category && p.businessId !== product.businessId,
    );
    return [...sameCat, ...sameBiz, ...others].slice(0, 5);
  }, [allProducts, product]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevMsg(null);
    setRevSubmitting(true);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(product.id)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: revAuthor.trim(),
          rating: revRating,
          comment: revComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevMsg(data.error || 'Could not submit review.');
        return;
      }
      setRevAuthor('');
      setRevComment('');
      setRevRating(5);
      setRevMsg('Thank you! Your review has been published.');
      onProductUpdated();
    } catch {
      setRevMsg('Network error submitting review.');
    } finally {
      setRevSubmitting(false);
    }
  };

  const reviewCount = product.reviews?.length ?? product.reviewCount;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <button type="button" onClick={actions.onGoHome} className="hover:text-[#E87A14] cursor-pointer">
          Home
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <button
          type="button"
          onClick={() =>
            actions.onOpenListing({
              type: 'business',
              slug: matchedBiz?.slug || 'all',
              label: product.businessName,
            })
          }
          className="hover:text-[#E87A14] cursor-pointer"
        >
          {product.businessName}
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <button
          type="button"
          onClick={() =>
            actions.onOpenListing({
              type: 'category',
              slug: product.category.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
              label: product.category,
            })
          }
          className="hover:text-[#E87A14] cursor-pointer"
        >
          {product.category}
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <span className="text-slate-800 font-medium">{product.name}</span>
      </nav>

      {/* Main 3-Column Daraz-Benchmark Purchase & Delivery Sidebar */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7">
        {/* Left: Interactive Gallery */}
        <div className="lg:col-span-4 space-y-3">
          <div className="relative aspect-square rounded-xl border border-slate-200 bg-[#FAFAF8] overflow-hidden flex items-center justify-center">
            <ProductVisual
              image={gallery[imgIdx]}
              visualKey={product.visualKey}
              alt={product.name}
              fit={gallery[imgIdx] ? 'cover' : 'contain'}
              className="w-full h-full"
            />
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => setImgIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white/90 border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:border-[#E87A14] hover:text-[#E87A14] cursor-pointer"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => setImgIdx((i) => (i + 1) % gallery.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white/90 border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:border-[#E87A14] hover:text-[#E87A14] cursor-pointer"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>
              </>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="flex items-center justify-center gap-2 pt-1">
              {gallery.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setImgIdx(idx)}
                  aria-label={`Select view ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === imgIdx ? 'w-5 bg-[#E87A14]' : 'w-2 bg-slate-300'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Thumbnails */}
          <div className="flex items-center gap-3 pt-1">
            {gallery.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setImgIdx(idx)}
                className={`h-18 w-18 rounded-lg border-2 overflow-hidden bg-[#FAFAF8] cursor-pointer shrink-0 transition-colors ${
                  idx === imgIdx ? 'border-[#E87A14]' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <ProductVisual image={img} visualKey={product.visualKey} alt={`${product.name} thumbnail`} fit="cover" className="w-full h-full" />
              </button>
            ))}
          </div>
        </div>

        {/* Center: Purchase Module */}
        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 leading-tight">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className="inline-flex items-center gap-1 cursor-pointer hover:underline"
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${
                      i < Math.round(product.rating)
                        ? 'fill-[#E87A14] text-[#E87A14]'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
                <span className="text-slate-500 ml-1 tabular-nums">({reviewCount} Reviews)</span>
              </button>

              <span className="text-slate-300">|</span>
              <span className="text-slate-500">
                SKU: <strong className="font-mono text-slate-800">{product.sku}</strong>
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold tabular-nums">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {product.stock > 0 ? `In stock (${product.stock})` : 'Out of stock'}
              </span>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed pt-1">{product.shortDesc}</p>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl sm:text-4xl font-bold text-[#E87A14] tabular-nums">
              ৳{currentVariant.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            {currentVariant.originalPrice && currentVariant.originalPrice > currentVariant.price && (
              <span className="text-lg text-slate-400 line-through tabular-nums">
                {formatBDT(currentVariant.originalPrice)}
              </span>
            )}
          </div>

          {/* Variant Selector */}
          {product.variants.length > 1 && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700">Options:</span>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v, idx) => (
                  <button
                    key={v.label}
                    type="button"
                    onClick={() => setVariantIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      idx === variantIdx
                        ? 'border-[#E87A14] bg-[#FFF4E8] text-[#C96509]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {v.label} · {formatBDT(v.price)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Fashion / Clothing Color & Size Swatches */}
          {product.colors && product.colors.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Color: <strong className="text-slate-900">{selectedColor}</strong>
              </span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`px-3 py-1 rounded-md border text-xs font-semibold cursor-pointer transition-colors ${
                      selectedColor === c
                        ? 'border-[#0E2424] bg-[#0E2424] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.sizes && product.sizes.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Size: <strong className="text-slate-900">{selectedSize}</strong>
              </span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`h-8 min-w-[40px] px-2.5 rounded-md border text-xs font-bold cursor-pointer transition-colors ${
                      selectedSize === sz
                        ? 'border-[#E87A14] bg-[#FFF4E8] text-[#C96509]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.fabric && (
            <p className="text-xs text-slate-600 bg-amber-50/70 border border-amber-200/60 rounded-lg px-3 py-1.5 inline-block">
              <strong className="text-slate-800">Fabric / Material:</strong> {product.fabric}
            </p>
          )}

          {/* Quantity Stepper */}
          <div className="flex items-center gap-4 pt-1">
            <span className="text-sm font-medium text-slate-700">Quantity:</span>
            <div className="inline-flex items-center rounded-full border border-slate-200 bg-white px-1 py-1">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="h-8 w-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-bold tabular-nums text-slate-900">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="h-8 w-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Rx Required / Instant Delivery notices */}
          {(product.prescriptionRequired || product.instantDelivery) && (
            <div className="space-y-2">
              {product.prescriptionRequired && (
                <div className="rounded-xl bg-sky-50 border border-sky-200 p-3.5 flex items-start gap-2.5 text-xs text-sky-900">
                  <Pill className="h-4.5 w-4.5 text-[#0369A1] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#0369A1]">Prescription Required (Antibiotic Policy)</p>
                    <p className="text-[11px] text-sky-800 mt-0.5">
                      Please upload a valid registered doctor&apos;s prescription. Our pharmacist verifies dosage and sends an itemized price quotation before dispatch.
                    </p>
                  </div>
                </div>
              )}
              {product.instantDelivery && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-900 font-semibold">
                  <Zap className="h-4 w-4 text-[#E87A14] shrink-0" />
                  <span>
                    Instant Delivery Available ({product.instantEta || '25–60 min'}) via <strong>ShoppeeBD Express</strong> Own Fleet
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 4 Primary Action CTAs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {product.prescriptionRequired ? (
              <>
                <button
                  type="button"
                  onClick={() => actions.onOpenPrescription?.(product, 'upload')}
                  className="h-11 rounded-lg bg-[#0369A1] hover:bg-[#075985] text-white text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-colors cursor-pointer sm:col-span-2"
                >
                  <FilePlus2 className="h-4 w-4" />
                  Upload Prescription for Price Quote
                </button>
                <button
                  type="button"
                  onClick={() => actions.onOpenPrescription?.(product, 'track')}
                  className="h-11 rounded-lg border border-[#0369A1] text-[#0369A1] hover:bg-sky-50 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer sm:col-span-2"
                >
                  Check Existing Quote Status
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={() => {
                    const extras = [selectedColor, selectedSize].filter(Boolean).join(' / ');
                    const fullVariant = extras ? `${currentVariant.label} (${extras})` : currentVariant.label;
                    onAddToCart(product, fullVariant, qty, false);
                  }}
                  className="h-11 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" />
                  ADD TO CART
                </button>

                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={() => {
                    const extras = [selectedColor, selectedSize].filter(Boolean).join(' / ');
                    const fullVariant = extras ? `${currentVariant.label} (${extras})` : currentVariant.label;
                    onAddToCart(product, fullVariant, qty, true);
                  }}
                  className="h-11 rounded-lg bg-[#0E2424] hover:bg-[#163636] text-white text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  BUY NOW
                </button>
              </>
            )}

            <a
              href={`https://wa.me/8801792250709?text=${encodeURIComponent(
                `Hello ShoppeeBD, I want to order ${product.name} (${currentVariant.label}) x${qty}.`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="h-11 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              Order On WhatsApp
            </a>

            <button
              type="button"
              onClick={() => setCallModalOpen(true)}
              className="h-11 rounded-lg bg-[#254EDB] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <PhoneCall className="h-4 w-4" />
              Call For Order
            </button>
          </div>

          {/* Brand & Wishlist Row */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                actions.onOpenListing({
                  type: 'brand',
                  slug: matchedBrand?.slug || product.brand.toLowerCase().replace(/\s+/g, '-'),
                  label: product.brand,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:border-[#E87A14] text-xs font-medium text-slate-600 cursor-pointer"
            >
              <span>Brand:</span>
              <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                <Store className="h-3.5 w-3.5 text-[#E87A14]" />
                {product.brand}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                isWishlisted
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#E87A14]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
              {isWishlisted ? 'Saved to Wishlist' : 'Add to Wishlist'}
            </button>
          </div>

        </div>

        {/* Right: Daraz-Benchmark Delivery, Returns & Seller Sidebar */}
        <aside className="lg:col-span-3 space-y-3">
          <div className="rounded-xl bg-[#FAFAFA] border border-slate-200 p-4 space-y-3.5 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Delivery Options</p>

            <div className="flex items-start gap-2.5">
              <Truck className="h-4 w-4 text-[#E87A14] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-slate-900">
                  {product.instantDelivery
                    ? `Express (${product.instantEta || '30–60 min'})`
                    : 'Standard Delivery'}
                </p>
                <p className="text-slate-600">
                  {product.deliveryTimeText ||
                    (product.instantDelivery ? 'Same-hour via ShoppeeBD Express' : '2–4 Days Nationwide')}
                </p>
              </div>
              <span className="ml-auto font-mono font-bold text-slate-800 shrink-0">
                {product.instantDelivery ? '৳50' : '৳60'}
              </span>
            </div>

            <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200/70">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">Cash on Delivery Available</p>
                <p className="text-[11px] text-slate-500">Dhaka ৳60 · Nationwide ৳120</p>
              </div>
            </div>
          </div>

          {/* Return & Warranty Policy Card */}
          <div className="rounded-xl bg-[#FAFAFA] border border-slate-200 p-4 space-y-3 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Return &amp; Warranty</p>

            {product.nonRefundable ? (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 flex items-start gap-2 text-rose-800">
                <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Non-Refundable Item</p>
                  <p className="text-[11px] text-rose-700 mt-0.5">
                    {product.returnPolicyText ||
                      'This item is non-refundable due to hygiene, perishable, or custom order policy.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5">
                <RotateCcw className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">7 Days Easy Return</p>
                  <p className="text-[11px] text-slate-500">
                    {product.returnPolicyText || 'Change of mind or damaged seal return accepted.'}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200/70">
              <ShieldCheck className="h-4 w-4 text-[#0369A1] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">Origin / Warranty</p>
                <p className="text-[11px] text-slate-500">{product.origin}</p>
              </div>
            </div>
          </div>

          {/* Verified Seller Store Card */}
          <div className="rounded-xl bg-[#FAFAFA] border border-slate-200 p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sold By</p>
                <p className="text-sm font-bold text-slate-900">{product.businessName}</p>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                Verified
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 text-center">
              <div>
                <p className="text-sm font-extrabold text-slate-900 tabular-nums">97%</p>
                <p className="text-[9px] text-slate-500">Positive</p>
              </div>
              <div className="border-x border-slate-200">
                <p className="text-sm font-extrabold text-slate-900 tabular-nums">99%</p>
                <p className="text-[9px] text-slate-500">On-Time</p>
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 tabular-nums">12m</p>
                <p className="text-[9px] text-slate-500">Chat Reply</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                actions.onOpenListing({
                  type: 'business',
                  slug: matchedBiz?.slug || 'all',
                  label: product.businessName,
                })
              }
              className="w-full py-2 rounded-lg border border-slate-300 hover:border-[#E87A14] hover:text-[#E87A14] text-xs font-bold text-slate-700 cursor-pointer transition-colors"
            >
              Visit Store
            </button>
          </div>
        </aside>
      </section>

      {/* Product Details & Customer Reviews Tabs */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 sm:px-8 border-b border-slate-200 flex items-center gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('description')}
            className={`py-4 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'description'
                ? 'border-[#E87A14] text-[#E87A14]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Description
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`py-4 text-sm font-semibold border-b-2 transition-colors cursor-pointer tabular-nums ${
              activeTab === 'reviews'
                ? 'border-[#E87A14] text-[#E87A14]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Customer Reviews ({reviewCount})
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {activeTab === 'description' ? (
            <div className="max-w-4xl space-y-6 text-sm text-slate-700 leading-relaxed">
              <div>
                <h2 className="text-lg font-bold text-slate-900 mb-2">Product Details</h2>
                <p>{product.description}</p>
              </div>

              {product.keyFeatures && product.keyFeatures.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">Key Features</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                    {product.keyFeatures.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {product.benefits && product.benefits.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">Benefits</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                    {product.benefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}

              {product.usageGuide && product.usageGuide.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2.5">How to Use</h3>
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-4 font-bold text-slate-800 w-1/3">Purpose</th>
                          <th className="py-2.5 px-4 font-bold text-slate-800">Recommended Usage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {product.usageGuide.map((row, i) => (
                          <tr key={i}>
                            <td className="py-2.5 px-4 font-medium text-slate-800">{row.purpose}</td>
                            <td className="py-2.5 px-4 text-slate-600">{row.usage}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {product.storageNotes && product.storageNotes.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">Storage &amp; Care</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                    {product.storageNotes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                <h3 className="text-base font-bold text-slate-900">Verified Reviews</h3>
                {(!product.reviews || product.reviews.length === 0) ? (
                  <p className="text-sm text-slate-500 py-4">
                    No customer reviews yet. Be the first to review {product.name}.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {product.reviews.map((rev) => (
                      <div key={rev.id} className="rounded-xl border border-slate-200 p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">{rev.author}</span>
                            {rev.verified && (
                              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                Verified
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 tabular-nums">{formatShortDate(rev.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${i < rev.rating ? 'fill-[#E87A14] text-[#E87A14]' : 'text-slate-200'}`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form onSubmit={handleReviewSubmit} className="lg:col-span-5 bg-[#F8F9FA] rounded-xl border border-slate-200 p-5 space-y-3.5 h-fit">
                <h3 className="text-sm font-bold text-slate-900">Write a Review</h3>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={revAuthor}
                    onChange={(e) => setRevAuthor(e.target.value)}
                    placeholder="e.g. Mahmudul Hasan"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Rating</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRevRating(star)}
                        className="p-1 cursor-pointer"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star className={`h-5 w-5 ${star <= revRating ? 'fill-[#E87A14] text-[#E87A14]' : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Your Experience</label>
                  <textarea
                    required
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Share quality, packaging, or delivery feedback..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
                  />
                </div>
                {revMsg && (
                  <p className="text-xs font-medium text-emerald-700">{revMsg}</p>
                )}
                <button
                  type="submit"
                  disabled={revSubmitting}
                  className="w-full py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {revSubmitting ? 'Publishing...' : 'Submit Review'}
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* Related Products 5-Column Row */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Related Products</h2>
          <button
            type="button"
            onClick={() =>
              actions.onOpenListing({
                type: 'category',
                slug: product.category.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                label: product.category,
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#E87A14] cursor-pointer"
          >
            More Products <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {related.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onOpen={actions.onOpenProduct}
              onAddToCart={(prod) => onAddToCart(prod, prod.variants[0]?.label || prod.unit, 1, false)}
              onUploadRx={(prod) => actions.onOpenPrescription?.(prod, 'upload')}
            />
          ))}
        </div>
      </section>

      {/* Quick Call For Order Modal */}
      {callModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setCallModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4 animate-soft-in text-center">
            <button
              type="button"
              onClick={() => setCallModalOpen(false)}
              className="absolute right-4 top-4 h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="h-12 w-12 rounded-full bg-blue-50 text-[#254EDB] flex items-center justify-center mx-auto">
              <PhoneCall className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Order By Phone</h3>
              <p className="text-xs text-slate-500 mt-1">
                Our ShoppeeBD AI &amp; human support desk answers 9:00 AM – 10:00 PM daily.
              </p>
            </div>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0E2424] bg-[#F8F9FA] rounded-xl py-3 border border-slate-200">
              +880 1792-250709
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href="tel:+8801792250709"
                className="py-2.5 rounded-lg bg-[#254EDB] text-white text-xs font-bold hover:bg-[#1E40AF]"
              >
                Dial Now
              </a>
              <button
                type="button"
                onClick={() => {
                  setCallModalOpen(false);
                  onAddToCart(product, currentVariant.label, qty, true);
                }}
                className="py-2.5 rounded-lg bg-[#E87A14] text-white text-xs font-bold hover:bg-[#C96509] cursor-pointer"
              >
                Order Online
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
