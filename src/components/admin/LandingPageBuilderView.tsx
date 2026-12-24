import { useMemo, useState } from 'react';
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutTemplate,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatShortDate } from '../Formatters';
import { ProductVisual } from '../ProductVisual';
import type { LandingPage, Product } from '../../types';

interface LandingPageBuilderViewProps {
  landingPages: LandingPage[];
  products: Product[];
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => void;
  onPreviewLive: (slug: string) => void;
}

export function LandingPageBuilderView({
  landingPages,
  products,
  adminFetch,
  onRefresh,
  onPreviewLive,
}: LandingPageBuilderViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Published' | 'Draft'>('All');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<LandingPage | null>(null);
  const [form, setForm] = useState({
    productId: products[0]?.id || '',
    title: '',
    subtitle: '',
    slug: '',
    status: 'Published' as 'Published' | 'Draft',
    themeColor: '#E87A14',
    offerPrice: 2000,
    originalPrice: 2600,
    badgeText: 'Special Offer',
    guaranteeText: 'Inspect on delivery before paying.',
    highlightsText: '100% lab-tested organic purity\nFast nationwide Cash on Delivery\nInstant AI order confirmation call',
    ctaText: 'Order Now — Cash on Delivery',
  });
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return landingPages.filter((lp) => {
      if (statusFilter !== 'All' && lp.status !== statusFilter) return false;
      if (!q) return true;
      return (
        lp.title.toLowerCase().includes(q) ||
        lp.slug.toLowerCase().includes(q) ||
        lp.productName.toLowerCase().includes(q)
      );
    });
  }, [landingPages, search, statusFilter]);

  const totalViews = landingPages.reduce((s, l) => s + l.views, 0);
  const totalOrders = landingPages.reduce((s, l) => s + l.orders, 0);
  const conversion = totalViews > 0 ? ((totalOrders / totalViews) * 100).toFixed(1) : '0.0';
  const publishedCount = landingPages.filter((l) => l.status === 'Published').length;
  const draftCount = landingPages.length - publishedCount;

  const openCreate = () => {
    const p = products[0];
    setEditing(null);
    setForm({
      productId: p?.id || '',
      title: p ? `${p.name} Special Offer` : '',
      subtitle: p?.shortDesc || '',
      slug: '',
      status: 'Published',
      themeColor: '#E87A14',
      offerPrice: p?.price || 1500,
      originalPrice: p?.originalPrice || 2000,
      badgeText: 'Limited Harvest Offer',
      guaranteeText: '100% purity guarantee — inspect on delivery before paying.',
      highlightsText: 'Lab-tested organic purity\nFast nationwide Cash on Delivery\nInstant AI confirmation call',
      ctaText: 'Order Now — Cash on Delivery',
    });
    setEditorOpen(true);
  };

  const openEdit = (lp: LandingPage) => {
    setEditing(lp);
    setForm({
      productId: lp.productId,
      title: lp.title,
      subtitle: lp.subtitle,
      slug: lp.slug,
      status: lp.status,
      themeColor: lp.themeColor,
      offerPrice: lp.offerPrice,
      originalPrice: lp.originalPrice,
      badgeText: lp.badgeText,
      guaranteeText: lp.guaranteeText,
      highlightsText: lp.highlights.join('\n'),
      ctaText: lp.ctaText,
    });
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      highlights: form.highlightsText.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    try {
      const url = editing ? `/api/admin/landing-pages/${editing.id}` : '/api/admin/landing-pages';
      const method = editing ? 'PUT' : 'POST';
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setEditorOpen(false);
        onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    const res = await adminFetch(`/api/admin/landing-pages/${id}/duplicate`, { method: 'POST' });
    if (res.ok) onRefresh();
  };

  const handleToggleStatus = async (lp: LandingPage) => {
    const res = await adminFetch(`/api/admin/landing-pages/${lp.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: lp.status === 'Published' ? 'Draft' : 'Published' }),
    });
    if (res.ok) onRefresh();
  };

  const handleDelete = async (id: string) => {
    const res = await adminFetch(`/api/admin/landing-pages/${id}`, { method: 'DELETE' });
    if (res.ok) onRefresh();
  };

  return (
    <div className="space-y-5">
      {/* Header summary & Create button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Landing pages</h3>
          <p className="text-xs text-slate-500 tabular-nums">
            {publishedCount} published · {draftCount} draft
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" /> New landing page
        </button>
      </div>

      {/* 4 KPI cards matching IMG_6138 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Landing Pages', value: landingPages.length, icon: <LayoutTemplate className="h-4 w-4 text-sky-600" />, bg: 'bg-sky-50' },
          { label: 'Views', value: totalViews, icon: <Eye className="h-4 w-4 text-violet-600" />, bg: 'bg-violet-50' },
          { label: 'Orders', value: totalOrders, icon: <ShoppingBag className="h-4 w-4 text-emerald-600" />, bg: 'bg-emerald-50' },
          { label: 'Conversion', value: `${conversion}%`, icon: <TrendingUp className="h-4 w-4 text-amber-600" />, bg: 'bg-amber-50' },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{k.value}</p>
            </div>
            <span className={`h-9 w-9 rounded-lg ${k.bg} flex items-center justify-center shrink-0`}>
              {k.icon}
            </span>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, slug or product"
            className="w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-[#E87A14]"
        >
          <option value="All">All statuses</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
        </select>
      </div>

      {/* Landing Pages Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-50/60">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Slug / URL</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4">Performance</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((lp) => {
                const conv = lp.views > 0 ? ((lp.orders / lp.views) * 100).toFixed(1) : '0.0';
                return (
                  <tr key={lp.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4 font-mono text-slate-500">#{lp.numericId}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-lg bg-[#F7F7F5] overflow-hidden shrink-0 flex items-center justify-center">
                          <ProductVisual
                            image={lp.productImage}
                            visualKey={lp.productVisualKey}
                            alt={lp.productName}
                            fit={lp.productImage ? 'cover' : 'contain'}
                            className="w-full h-full"
                          />
                        </div>
                        <span className="font-medium text-slate-800">{lp.productName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900">{lp.title}</span>
                      {lp.isDefault && (
                        <span className="ml-2 text-[11px] text-slate-500">Default</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onPreviewLive(lp.slug)}
                        className="font-mono text-[#E87A14] hover:underline text-left cursor-pointer"
                      >
                        /offer/{lp.slug}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded border font-semibold ${
                          lp.status === 'Published'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-slate-100 border-slate-200 text-slate-600'
                        }`}
                      >
                        {lp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 tabular-nums">
                      {formatShortDate(lp.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-semibold text-slate-800 tabular-nums">
                        {lp.views} views · {lp.orders} orders
                      </p>
                      <p className="text-emerald-700 font-medium tabular-nums mt-0.5">{conv}% conversion</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onPreviewLive(lp.slug)}
                          title="Open live page"
                          className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(lp)}
                          title="Edit page"
                          className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(lp.id)}
                          title="Duplicate"
                          className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(lp)}
                          title={lp.status === 'Published' ? 'Unpublish' : 'Publish'}
                          className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
                        >
                          {lp.status === 'Published' ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(lp.id)}
                          title="Delete"
                          className="h-8 w-8 rounded-lg hover:bg-rose-50 flex items-center justify-center text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500 tabular-nums">
          {filtered.length} total
        </div>
      </div>

      {/* Create / Edit Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setEditorOpen(false)} />
          <form
            onSubmit={handleSave}
            className="relative bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto thin-scroll animate-soft-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Landing Page' : 'Create New Landing Page'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Product</label>
                <select
                  value={form.productId}
                  onChange={(e) => {
                    const p = products.find((x) => x.id === e.target.value);
                    setForm({
                      ...form,
                      productId: e.target.value,
                      offerPrice: p?.price ?? form.offerPrice,
                      originalPrice: p?.originalPrice ?? p?.price ?? form.originalPrice,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#E87A14]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as 'Published' | 'Draft' })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#E87A14]"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Page Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Custom URL Slug</label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="e.g. eid-honey-combo"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#E87A14]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Theme Accent Color</label>
                <input
                  type="color"
                  value={form.themeColor}
                  onChange={(e) => setForm({ ...form, themeColor: e.target.value })}
                  className="w-full h-9 rounded-lg border border-slate-200 px-1 py-0.5 cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Offer Price (৳)</label>
                <input
                  type="number"
                  required
                  value={form.offerPrice}
                  onChange={(e) => setForm({ ...form, offerPrice: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#E87A14]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Original Price (৳)</label>
                <input
                  type="number"
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#E87A14]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subtitle / Pitch</label>
              <textarea
                rows={2}
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Bullet Highlights (one per line)</label>
              <textarea
                rows={3}
                value={form.highlightsText}
                onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Publish Page'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
