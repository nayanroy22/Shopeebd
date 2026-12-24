import { useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  PhoneCall,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { formatBDT, formatDateTime, formatShortDate, orderStatusStyle } from '../Formatters';
import { ProductVisual } from '../ProductVisual';
import { ProductEditorModal } from './ProductEditorModal';
import type { CourierKey, OrderStatus, Product, StoreSnapshot } from '../../types';

interface OpsProps {
  snapshot: StoreSnapshot;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => void;
  onNavigate: (section: string) => void;
  onCallOrder: (orderNo: string) => void;
}

export function OverviewDashboardView({ snapshot, onNavigate, onCallOrder }: OpsProps) {
  const revenue = snapshot.orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((s, o) => s + o.total, 0);
  const confirmedCalls = snapshot.calls.filter((c) => c.callStatus === 'Confirmed').length;
  const openChats = snapshot.chats.filter((c) => c.unreadCount > 0).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Revenue', value: formatBDT(revenue), sub: `${snapshot.orders.length} total orders`, go: 'orders' },
          { label: 'AI Confirmed Calls', value: confirmedCalls, sub: `${snapshot.calls.length} recorded calls`, go: 'ai-calling' },
          { label: 'Courier Fraud Checks', value: `${snapshot.dailyFraudChecks}/${snapshot.dailyFraudLimit}`, sub: '6 couriers connected', go: 'fraud-checker' },
          { label: 'Unread AI Chats', value: openChats, sub: `${snapshot.chats.length} total threads`, go: 'ai-chat' },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.go)}
            className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-[#E87A14] transition-colors cursor-pointer"
          >
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{card.value}</p>
            <p className="text-[11px] text-slate-400 mt-1">{card.sub}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Recent Orders</h3>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-[#E87A14] hover:text-[#C96509] cursor-pointer"
            >
              Manage all
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 px-4">Order</th>
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Source</th>
                  <th className="py-2.5 px-4">Total</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {snapshot.orders.slice(0, 6).map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-semibold text-[#E87A14]">{o.orderNo}</td>
                    <td className="py-3 px-4 text-slate-900 font-medium">{o.customerName}</td>
                    <td className="py-3 px-4 text-slate-500">{o.source}</td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold">{formatBDT(o.total)}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded border font-semibold ${orderStatusStyle(o.status)}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onCallOrder(o.orderNo)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:border-[#E87A14] text-slate-700 text-[11px] font-semibold cursor-pointer"
                      >
                        <PhoneCall className="h-3 w-3" /> Call
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">6-Layer Security</h3>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="space-y-2.5">
            {snapshot.securityLayers.map((l) => (
              <div key={l.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
                <span className="text-slate-700 truncate pr-2">
                  {l.layerNumber}. {l.name}
                </span>
                <span className={`font-semibold shrink-0 ${l.enabled ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {l.enabled ? 'Active' : 'Paused'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Business Directory Summary */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">ShoppeeBD Business Verticals ({snapshot.businesses.length})</h3>
            <p className="text-xs text-slate-500">Live catalog &amp; seller footprint across every business category</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="text-xs font-semibold text-[#E87A14] hover:text-[#C96509] cursor-pointer"
          >
            Manage Catalog
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {snapshot.businesses.map((biz) => {
            const count = snapshot.products.filter((p) => p.businessId === biz.id).length;
            return (
              <div
                key={biz.id}
                className="rounded-xl border border-slate-200 p-3.5 flex flex-col gap-1"
                style={{ backgroundColor: biz.softBg }}
              >
                <span className="text-xs font-bold" style={{ color: biz.accent }}>{biz.name}</span>
                <span className="text-lg font-bold text-slate-900 tabular-nums">{count} products</span>
                <span className="text-[11px] text-slate-500 tabular-nums">{biz.storeCount} partner stores</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function OrdersView({ snapshot, adminFetch, onRefresh, onCallOrder }: OpsProps) {
  const updateOrder = async (id: string, patch: { status?: OrderStatus; courier?: CourierKey }) => {
    const res = await adminFetch(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) onRefresh();
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">All Orders ({snapshot.orders.length})</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[920px] text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50/70">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Fraud Rate</th>
              <th className="py-3 px-4">Total</th>
              <th className="py-3 px-4">Courier</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">AI Call</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {snapshot.orders.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50/60">
                <td className="py-3.5 px-4">
                  <span className="block font-mono font-bold text-[#E87A14]">{o.orderNo}</span>
                  <span className="text-[11px] text-slate-400">
                    {o.source}
                    {o.deliveryMode === 'instant' ? ' · Instant' : ''} · {formatDateTime(o.createdAt)}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <span className="block font-semibold text-slate-900">{o.customerName}</span>
                  <span className="font-mono text-slate-500">{o.phone} · {o.city}</span>
                </td>
                <td className="py-3.5 px-4 font-mono font-semibold tabular-nums">
                  <span className={(o.fraudRate ?? 90) >= 80 ? 'text-emerald-700' : 'text-rose-600'}>
                    {o.fraudRate ?? 90}%
                  </span>
                </td>
                <td className="py-3.5 px-4 font-mono font-bold tabular-nums">{formatBDT(o.total)}</td>
                <td className="py-3.5 px-4">
                  <select
                    value={o.courier || ''}
                    onChange={(e) => updateOrder(o.id, { courier: e.target.value as CourierKey })}
                    className="rounded border border-slate-200 px-2 py-1 text-xs bg-white"
                  >
                    <option value="">Assign...</option>
                    <option value="shoppeebd_express">ShoppeeBD Express (Own Fleet)</option>
                    <option value="pathao">Pathao</option>
                    <option value="steadfast">Steadfast</option>
                    <option value="courierfast">Courier Fast</option>
                    <option value="redx">REDX</option>
                    <option value="paperfly">Paperfly</option>
                    <option value="carrybee">CarryBee</option>
                  </select>
                </td>
                <td className="py-3.5 px-4">
                  <select
                    value={o.status}
                    onChange={(e) => updateOrder(o.id, { status: e.target.value as OrderStatus })}
                    className={`rounded border px-2 py-1 text-xs font-semibold ${orderStatusStyle(o.status)}`}
                  >
                    {['Pending', 'Calling', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => onCallOrder(o.orderNo)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF4E8] text-[#C96509] font-semibold hover:bg-[#FDE6CC] cursor-pointer"
                  >
                    <PhoneCall className="h-3 w-3" /> Call
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ProductsCatalogView({ snapshot, adminFetch, onRefresh }: OpsProps) {
  const [filterBiz, setFilterBiz] = useState('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visibleProducts = snapshot.products.filter(
    (p) => filterBiz === 'all' || p.businessId === filterBiz,
  );

  const openCreate = () => {
    setEditingProduct(null);
    setEditorOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setEditorOpen(true);
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}" from ShoppeeBD catalog?`)) return;
    setDeletingId(p.id);
    try {
      const res = await adminFetch(`/api/admin/products/${encodeURIComponent(p.id)}`, {
        method: 'DELETE',
      });
      if (res.ok) onRefresh();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Product Upload &amp; Catalog Manager ({visibleProducts.length})
          </h2>
          <p className="text-xs text-slate-500">
            Upload photos, write full descriptions, set delivery days, mark non-refundable items &amp; clothing sizes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filterBiz}
            onChange={(e) => setFilterBiz(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white font-medium"
          >
            <option value="all">All Businesses</option>
            {snapshot.businesses.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add New Product
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[860px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50/60">
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Business</th>
                <th className="py-3 px-4">Delivery &amp; Policy</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleProducts.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-[#F7F7F5] overflow-hidden shrink-0 flex items-center justify-center border border-slate-200">
                      <ProductVisual
                        image={p.image}
                        visualKey={p.visualKey}
                        alt={p.name}
                        fit={p.image ? 'cover' : 'contain'}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="block font-semibold text-slate-900 truncate max-w-[230px]">{p.name}</span>
                      <span className="text-[10px] text-slate-400">
                        {p.brand} · {p.sku}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="block text-slate-700 font-medium">{p.businessName}</span>
                    <span className="text-[10px] text-slate-400">{p.category}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="block text-slate-700">
                      {p.deliveryTimeText || (p.instantDelivery ? p.instantEta || 'Instant Express' : '2–4 Days Nationwide')}
                    </span>
                    {p.nonRefundable ? (
                      <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                        Non-Refundable
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-700 font-medium">7-Day Return</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">{formatBDT(p.price)}</td>
                  <td className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${p.stock <= p.lowStockThreshold ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {p.stock}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#E87A14] hover:text-[#C96509] text-slate-700 font-semibold cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === p.id}
                        onClick={() => handleDelete(p)}
                        className="inline-flex items-center justify-center h-7 w-7 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editorOpen && (
        <ProductEditorModal
          key={editingProduct?.id || 'new'}
          open={editorOpen}
          editingProduct={editingProduct}
          businesses={snapshot.businesses}
          categories={snapshot.categories}
          adminFetch={adminFetch}
          onClose={() => setEditorOpen(false)}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
}

export function POSView({ snapshot, onRefresh }: OpsProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [selectedId, setSelectedId] = useState(snapshot.products[0]?.id || '');
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);

  const prod = snapshot.products.find((p) => p.id === selectedId);
  const submitPOS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prod) return;
    setMsg(null);
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName,
        phone,
        city: 'Dhaka',
        address: address || 'Walk-in POS Counter',
        paymentMethod: 'COD',
        source: 'POS',
        items: [{ productId: prod.id, qty }],
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`POS Order ${data.order.orderNo} recorded (${formatBDT(data.order.total)})`);
      setCustomerName('');
      setPhone('');
      setAddress('');
      onRefresh();
    } else {
      setMsg(data.error || 'Could not record POS order.');
    }
  };

  return (
    <form onSubmit={submitPOS} className="bg-white rounded-xl border border-slate-200 p-6 max-w-2xl space-y-4">
      <div className="flex items-center gap-2.5">
        <ShoppingBag className="h-5 w-5 text-[#E87A14]" />
        <div>
          <h3 className="text-base font-bold text-slate-900">Point of Sale (POS) Quick Order</h3>
          <p className="text-xs text-slate-500">Create phone, walk-in, or Facebook Messenger orders directly.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer Name" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
        <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (017...)" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-mono" />
      </div>
      <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Delivery address (optional for walk-in)" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
      <div className="grid grid-cols-3 gap-3">
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="col-span-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm bg-white">
          {snapshot.products.map((p) => (
            <option key={p.id} value={p.id}>{p.name} — {formatBDT(p.price)}</option>
          ))}
        </select>
        <input type="number" min={1} max={50} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm tabular-nums" />
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <span className="text-sm font-bold text-slate-900 tabular-nums">
          Subtotal: {formatBDT((prod?.price || 0) * qty)}
        </span>
        <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-sm font-semibold cursor-pointer">
          Create POS Order
        </button>
      </div>
      {msg && <p className="text-xs font-medium text-emerald-700">{msg}</p>}
    </form>
  );
}

export function IntegrationsView({ snapshot, adminFetch, onRefresh }: OpsProps) {
  const toggle = async (id: string, connected: boolean) => {
    const res = await adminFetch(`/api/admin/integrations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ connected: !connected }),
    });
    if (res.ok) onRefresh();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {snapshot.integrations.map((i) => (
        <div key={i.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">{i.category}</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${i.connected ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
                {i.connected ? 'Connected' : 'Inactive'}
              </span>
            </div>
            <h4 className="text-sm font-bold text-slate-900 mt-1.5">{i.name}</h4>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">{i.description}</p>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-[11px]">
            <span className="text-slate-400 font-mono truncate pr-2">{i.endpointLabel}</span>
            <button
              type="button"
              onClick={() => toggle(i.id, i.connected)}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                i.connected ? 'border border-slate-200 text-slate-700 hover:bg-slate-50' : 'bg-[#E87A14] text-white hover:bg-[#C96509]'
              }`}
            >
              {i.connected ? 'Disconnect' : 'Connect'}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function IncompleteCheckoutsView({ snapshot, adminFetch, onRefresh }: OpsProps) {
  const mark = async (id: string, status: 'Recovered' | 'Dismissed') => {
    const res = await adminFetch(`/api/admin/incomplete/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) onRefresh();
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">Incomplete Checkouts ({snapshot.incompleteCheckouts.length})</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[740px]">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50/60">
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Items</th>
              <th className="py-3 px-4">Est. Total</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {snapshot.incompleteCheckouts.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4">
                  <p className="font-semibold text-slate-900">{c.customerName}</p>
                  <p className="font-mono text-slate-500">{c.phone}</p>
                </td>
                <td className="py-3 px-4 text-slate-700">{c.itemsSummary}</td>
                <td className="py-3 px-4 font-mono font-semibold tabular-nums">{formatBDT(c.estimatedTotal)}</td>
                <td className="py-3 px-4 font-semibold">{c.status}</td>
                <td className="py-3 px-4 text-right space-x-2">
                  {c.status === 'Open' && (
                    <>
                      <button type="button" onClick={() => mark(c.id, 'Recovered')} className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold cursor-pointer">
                        Recover
                      </button>
                      <button type="button" onClick={() => mark(c.id, 'Dismissed')} className="px-2.5 py-1 rounded border border-slate-200 text-slate-600 cursor-pointer">
                        Dismiss
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CouponsView({ snapshot, adminFetch, onRefresh }: OpsProps) {
  const [code, setCode] = useState('');
  const [value, setValue] = useState(100);
  const [type, setType] = useState<'fixed' | 'percent'>('fixed');

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, value, type }),
    });
    if (res.ok) {
      setCode('');
      onRefresh();
    }
  };

  const remove = async (id: string) => {
    await adminFetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  return (
    <div className="space-y-5">
      <form onSubmit={create} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Code</label>
          <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="EID2027" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono uppercase" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as 'fixed' | 'percent')} className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white">
            <option value="fixed">Fixed ৳</option>
            <option value="percent">Percent %</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Value</label>
          <input type="number" value={value} onChange={(e) => setValue(Number(e.target.value))} className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#E87A14] text-white text-sm font-semibold cursor-pointer">
          Add Coupon
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50/60">
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Discount</th>
              <th className="py-3 px-4">Usage</th>
              <th className="py-3 px-4">Expires</th>
              <th className="py-3 px-4 text-right">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {snapshot.coupons.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-mono font-bold text-[#E87A14]">{c.code}</td>
                <td className="py-3 px-4 font-mono tabular-nums">{c.type === 'percent' ? `${c.value}%` : formatBDT(c.value)}</td>
                <td className="py-3 px-4 tabular-nums">{c.usedCount} / {c.maxUses}</td>
                <td className="py-3 px-4 tabular-nums text-slate-500">{c.expiresAt}</td>
                <td className="py-3 px-4 text-right">
                  <button type="button" onClick={() => remove(c.id)} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded cursor-pointer">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function BlockedCustomersView({ snapshot, adminFetch, onRefresh }: OpsProps) {
  const unblock = async (id: string) => {
    await adminFetch(`/api/admin/blocked/${id}`, { method: 'DELETE' });
    onRefresh();
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">Blocked Customers ({snapshot.blockedCustomers.length})</h3>
      </div>
      <div className="divide-y divide-slate-100 text-xs">
        {snapshot.blockedCustomers.map((b) => (
          <div key={b.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900">{b.name} · <span className="font-mono">{b.phone}</span></p>
              <p className="text-slate-500 mt-0.5">{b.reason} · {formatShortDate(b.blockedAt)}</p>
            </div>
            <button type="button" onClick={() => unblock(b.id)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer">
              Unblock
            </button>
          </div>
        ))}
        {snapshot.blockedCustomers.length === 0 && (
          <p className="p-6 text-slate-500 text-center">No blocked numbers.</p>
        )}
      </div>
    </div>
  );
}

export function CustomersView({ snapshot }: OpsProps) {
  const unique = new Map<string, { name: string; phone: string; city: string; orders: number; spend: number }>();
  for (const o of snapshot.orders) {
    const prev = unique.get(o.phone);
    if (prev) {
      prev.orders += 1;
      prev.spend += o.total;
    } else {
      unique.set(o.phone, { name: o.customerName, phone: o.phone, city: o.city, orders: 1, spend: o.total });
    }
  }
  const rows = Array.from(unique.values());
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
        <Users className="h-4 w-4 text-slate-500" />
        <h3 className="text-sm font-bold text-slate-900">Customers ({rows.length})</h3>
      </div>
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50/60">
            <th className="py-3 px-4">Customer</th>
            <th className="py-3 px-4">Phone</th>
            <th className="py-3 px-4">City</th>
            <th className="py-3 px-4 text-right">Orders</th>
            <th className="py-3 px-4 text-right">Total Spend</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => (
            <tr key={r.phone}>
              <td className="py-3 px-4 font-semibold text-slate-900">{r.name}</td>
              <td className="py-3 px-4 font-mono text-slate-600">{r.phone}</td>
              <td className="py-3 px-4 text-slate-600">{r.city}</td>
              <td className="py-3 px-4 text-right tabular-nums">{r.orders}</td>
              <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">{formatBDT(r.spend)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SecurityCenterView({ snapshot, adminFetch, onRefresh }: OpsProps) {
  const toggleLayer = async (id: string, enabled: boolean) => {
    const res = await adminFetch(`/api/admin/security/layers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !enabled }),
    });
    if (res.ok) onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {snapshot.securityLayers.map((l) => (
          <div key={l.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#E87A14]">Layer {l.layerNumber}</span>
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${l.enabled ? 'text-emerald-700' : 'text-amber-700'}`}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {l.enabled ? l.statusLabel : 'Paused'}
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 mt-1.5">{l.name}</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{l.description}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleLayer(l.id, l.enabled)}
              className="w-full py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {l.enabled ? 'Pause Policy' : 'Enforce Policy'}
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Immutable Admin Audit Trail</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50/60">
                <th className="py-2.5 px-4">Operator</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Target</th>
                <th className="py-2.5 px-4">IP</th>
                <th className="py-2.5 px-4 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {snapshot.auditLogs.slice(0, 20).map((a) => (
                <tr key={a.id}>
                  <td className="py-2.5 px-4 font-semibold text-slate-800">{a.actor} <span className="text-slate-400 font-normal">({a.role})</span></td>
                  <td className="py-2.5 px-4 text-slate-700">{a.action}</td>
                  <td className="py-2.5 px-4 font-mono text-[#E87A14]">{a.target}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-500">{a.ip}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-500 tabular-nums">{formatDateTime(a.timestamp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
