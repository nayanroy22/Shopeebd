import { useRef, useState } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import type { BusinessVertical, Category, Product } from '../../types';

interface ProductEditorModalProps {
  open: boolean;
  editingProduct: Product | null;
  businesses: BusinessVertical[];
  categories: Category[];
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onClose: () => void;
  onSaved: () => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxW = 1100;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProductEditorModal({
  open,
  editingProduct,
  businesses,
  categories,
  adminFetch,
  onClose,
  onSaved,
}: ProductEditorModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(editingProduct?.name || '');
  const [businessId, setBusinessId] = useState(editingProduct?.businessId || businesses[0]?.id || 'grocery');
  const [category, setCategory] = useState(editingProduct?.category || categories[0]?.name || 'Honey');
  const [brand, setBrand] = useState(editingProduct?.brand || 'ShoppeeBD');
  const [price, setPrice] = useState(editingProduct?.price || 500);
  const [originalPrice, setOriginalPrice] = useState(editingProduct?.originalPrice || 0);
  const [stock, setStock] = useState(editingProduct?.stock ?? 50);
  const [unit, setUnit] = useState(editingProduct?.unit || '1 pc');
  const [origin, setOrigin] = useState(editingProduct?.origin || 'ShoppeeBD Verified');
  const [deliveryTimeText, setDeliveryTimeText] = useState(editingProduct?.deliveryTimeText || '2–4 Days Nationwide');
  const [nonRefundable, setNonRefundable] = useState(Boolean(editingProduct?.nonRefundable));
  const [returnPolicyText, setReturnPolicyText] = useState(
    editingProduct?.returnPolicyText || '',
  );
  const [instantDelivery, setInstantDelivery] = useState(Boolean(editingProduct?.instantDelivery));
  const [instantEta, setInstantEta] = useState(editingProduct?.instantEta || '30–60 min');
  const [prescriptionRequired, setPrescriptionRequired] = useState(Boolean(editingProduct?.prescriptionRequired));
  const [offerZone, setOfferZone] = useState(Boolean(editingProduct?.offerZone));
  const [featured, setFeatured] = useState(Boolean(editingProduct?.featured));
  const [shortDesc, setShortDesc] = useState(editingProduct?.shortDesc || '');
  const [description, setDescription] = useState(editingProduct?.description || '');
  const [fabric, setFabric] = useState(editingProduct?.fabric || '');
  const [colorsText, setColorsText] = useState((editingProduct?.colors || []).join(', '));
  const [sizesText, setSizesText] = useState((editingProduct?.sizes || []).join(', '));
  const [gallery, setGallery] = useState<string[]>(
    editingProduct?.gallery?.length
      ? editingProduct.gallery
      : editingProduct?.image
        ? [editingProduct.image]
        : [],
  );
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError(null);
    try {
      const uploaded: string[] = [];
      for (const file of files.slice(0, 6 - gallery.length)) {
        if (!/^image\/(jpeg|jpg|png|webp)$/.test(file.type)) {
          setError('Only JPG, PNG, or WebP photos are allowed.');
          continue;
        }
        const compressed = await compressImageToDataUrl(file);
        uploaded.push(compressed);
      }
      setGallery((prev) => [...prev, ...uploaded].slice(0, 6));
    } catch {
      setError('Failed to process uploaded image.');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddUrl = () => {
    const url = photoUrlInput.trim();
    if (!url) return;
    if (!/^(https?:\/\/|\/)/.test(url)) {
      setError('Photo URL must start with https:// or /');
      return;
    }
    setGallery((prev) => [...prev, url].slice(0, 6));
    setPhotoUrlInput('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        businessId,
        category,
        brand: brand.trim(),
        price: Number(price),
        originalPrice: Number(originalPrice) > Number(price) ? Number(originalPrice) : undefined,
        stock: Number(stock),
        unit: unit.trim(),
        origin: origin.trim(),
        deliveryTimeText: deliveryTimeText.trim(),
        nonRefundable,
        returnPolicyText: returnPolicyText.trim() || undefined,
        instantDelivery,
        instantEta: instantEta.trim(),
        prescriptionRequired,
        offerZone,
        featured,
        shortDesc: shortDesc.trim(),
        description: description.trim(),
        fabric: fabric.trim() || undefined,
        colors: colorsText.split(',').map((s) => s.trim()).filter(Boolean),
        sizes: sizesText.split(',').map((s) => s.trim()).filter(Boolean),
        image: gallery[0] || '',
        gallery,
      };
      const url = editingProduct
        ? `/api/admin/products/${encodeURIComponent(editingProduct.id)}`
        : '/api/admin/products';
      const method = editingProduct ? 'PUT' : 'POST';
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save product.');
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError('Network error saving product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-soft-in"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {editingProduct ? `Edit Product — ${editingProduct.name}` : 'Upload New Product'}
            </h2>
            <p className="text-[11px] text-slate-500">
              Add photos, full description, delivery time (days), non-refundable flag &amp; clothing swatches
            </p>
          </div>
          <button type="button" onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer">
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 thin-scroll text-xs">
          {/* Core Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Premium Embroidered Cotton Panjabi"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Brand</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Business Vertical</label>
              <select
                value={businessId}
                onChange={(e) => setBusinessId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white"
              >
                {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 bg-white"
              >
                {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Unit / Pack Label</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g. 1 kg / Standard / Size L"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Price (৳) *</label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Original Price (৳, optional)</label>
              <input
                type="number"
                min={0}
                value={originalPrice}
                onChange={(e) => setOriginalPrice(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Stock Qty</label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono tabular-nums"
              />
            </div>
          </div>

          {/* Delivery Time & Refund Policy */}
          <div className="rounded-xl bg-[#F8F9FA] border border-slate-200 p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Delivery Days &amp; Refund Policy
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Delivery Time (Shown on PDP)</label>
                <input
                  type="text"
                  value={deliveryTimeText}
                  onChange={(e) => setDeliveryTimeText(e.target.value)}
                  placeholder="e.g. 2–3 Days Dhaka · 4–5 Days Outside"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Origin / Warranty</label>
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g. 12 Months Official Warranty"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 font-semibold text-rose-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nonRefundable}
                  onChange={(e) => setNonRefundable(e.target.checked)}
                  className="rounded border-rose-300 text-rose-600"
                />
                Non-Refundable Product
              </label>
              <label className="inline-flex items-center gap-2 font-semibold text-emerald-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={instantDelivery}
                  onChange={(e) => setInstantDelivery(e.target.checked)}
                  className="rounded border-emerald-300 text-emerald-600"
                />
                Instant Delivery ({instantEta})
              </label>
              <label className="inline-flex items-center gap-2 font-semibold text-[#0369A1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={prescriptionRequired}
                  onChange={(e) => setPrescriptionRequired(e.target.checked)}
                  className="rounded border-sky-300 text-[#0369A1]"
                />
                Rx Required
              </label>
              <label className="inline-flex items-center gap-2 font-semibold text-[#E87A14] cursor-pointer">
                <input
                  type="checkbox"
                  checked={offerZone}
                  onChange={(e) => setOfferZone(e.target.checked)}
                  className="rounded border-amber-300 text-[#E87A14]"
                />
                Flash Sale / Offer Zone
              </label>
              <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Featured
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Return / Non-Refundable Note</label>
                <input
                  type="text"
                  value={returnPolicyText}
                  onChange={(e) => setReturnPolicyText(e.target.value)}
                  placeholder={nonRefundable ? 'e.g. Non-refundable (hygiene / perishable item).' : 'e.g. 7-day easy return with seal intact.'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
              </div>
              {instantDelivery && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Instant Rider ETA</label>
                  <input
                    type="text"
                    value={instantEta}
                    onChange={(e) => setInstantEta(e.target.value)}
                    placeholder="e.g. 30–50 min"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Product Photos Upload */}
          <div className="space-y-2.5">
            <label className="block font-bold text-slate-900">Product Photos (Main + up to 5 Gallery)</label>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={gallery.length >= 6}
                className="px-4 py-2 rounded-lg border border-dashed border-[#E87A14] bg-[#FFF8F1] hover:bg-[#FFF0DF] text-[#C96509] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4" /> Upload Photo File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFiles}
                className="hidden"
              />
              <div className="flex-1 flex gap-2 min-w-[200px]">
                <input
                  type="text"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  placeholder="Or paste image URL (https://...)"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2"
                />
                <button
                  type="button"
                  onClick={handleAddUrl}
                  className="px-3 py-2 rounded-lg border border-slate-300 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            {gallery.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-1">
                {gallery.map((src, idx) => (
                  <div key={idx} className="relative h-20 w-20 rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                    <img src={src} alt={`Product ${idx + 1}`} className="w-full h-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute bottom-0 inset-x-0 bg-[#0E2424]/80 text-white text-[9px] text-center font-bold py-0.5">
                        Main
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setGallery((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Descriptions */}
          <div className="space-y-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Short Summary</label>
              <input
                type="text"
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="One-line highlight shown under product title"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Full Product Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write complete specifications, materials, usage instructions, ingredients, or warranty details..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 leading-relaxed"
              />
            </div>
          </div>

          {/* Fashion / Clothing Attributes */}
          <div className="rounded-xl bg-amber-50/50 border border-amber-200/70 p-4 space-y-2.5">
            <p className="text-[11px] font-bold text-slate-800">Optional Clothing / Variant Attributes</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fabric / Material</label>
                <input
                  type="text"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  placeholder="e.g. 100% Egyptian Cotton"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Colors (comma separated)</label>
                <input
                  type="text"
                  value={colorsText}
                  onChange={(e) => setColorsText(e.target.value)}
                  placeholder="e.g. Navy, Ivory, Forest"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sizes (comma separated)</label>
                <input
                  type="text"
                  value={sizesText}
                  onChange={(e) => setSizesText(e.target.value)}
                  placeholder="e.g. S, M, L, XL, XXL"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
                />
              </div>
            </div>
          </div>

          {error && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">{error}</p>}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Publish Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
