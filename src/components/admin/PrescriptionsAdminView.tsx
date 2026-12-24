import { useState } from 'react';
import { CheckCircle2, FileText, Pill, Plus, Send, Trash2, XCircle } from 'lucide-react';
import { formatBDT, formatDateTime } from '../Formatters';
import type { PrescriptionQuoteItem, PrescriptionRequest } from '../../types';

interface PrescriptionsAdminViewProps {
  prescriptions: PrescriptionRequest[];
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => void;
}

export function PrescriptionsAdminView({
  prescriptions,
  adminFetch,
  onRefresh,
}: PrescriptionsAdminViewProps) {
  const [filter, setFilter] = useState<'All' | PrescriptionRequest['status']>('All');
  const [selectedId, setSelectedId] = useState<string>(prescriptions[0]?.id || '');

  const filtered = prescriptions.filter((p) => filter === 'All' || p.status === filter);
  const active =
    filtered.find((p) => p.id === selectedId) ||
    prescriptions.find((p) => p.id === selectedId) ||
    filtered[0];

  const [items, setItems] = useState<PrescriptionQuoteItem[]>(
    active?.quoteItems?.length
      ? active.quoteItems
      : [{ name: '', dosage: '1+0+1', qty: 1, unitPrice: 200 }],
  );
  const [deliveryFee, setDeliveryFee] = useState(active?.quoteDeliveryFee ?? 50);
  const [discount, setDiscount] = useState(active?.quoteDiscount ?? 0);
  const [pharmacistNote, setPharmacistNote] = useState(active?.pharmacistNote || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const selectRx = (rx: PrescriptionRequest) => {
    setSelectedId(rx.id);
    setMsg(null);
    setItems(
      rx.quoteItems.length > 0
        ? rx.quoteItems.map((i) => ({ ...i }))
        : [{ name: rx.requestedProductName || '', dosage: '1+0+0 after meal', qty: 1, unitPrice: 210 }],
    );
    setDeliveryFee(rx.quoteDeliveryFee || 50);
    setDiscount(rx.quoteDiscount || 0);
    setPharmacistNote(rx.pharmacistNote || '');
  };

  const subtotal = items.reduce((s, i) => s + Math.max(0, Number(i.qty) || 0) * Math.max(0, Number(i.unitPrice) || 0), 0);
  const quoteTotal = Math.max(0, subtotal + Number(deliveryFee || 0) - Number(discount || 0));

  const sendQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setMsg(null);
    setSaving(true);
    try {
      const validItems = items.filter((i) => i.name.trim());
      if (validItems.length === 0) {
        setMsg('Add at least one medicine line item to quote.');
        return;
      }
      const res = await adminFetch(`/api/admin/prescriptions/${encodeURIComponent(active.id)}/quote`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteItems: validItems,
          quoteDeliveryFee: Number(deliveryFee || 0),
          quoteDiscount: Number(discount || 0),
          pharmacistNote: pharmacistNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Could not send quotation.');
        return;
      }
      setMsg(`Price quotation sent (${formatBDT(data.prescription.quoteTotal)}). Customer can now accept and order.`);
      onRefresh();
    } catch {
      setMsg('Network error sending quotation.');
    } finally {
      setSaving(false);
    }
  };

  const rejectRx = async () => {
    if (!active) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await adminFetch(`/api/admin/prescriptions/${encodeURIComponent(active.id)}/reject`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pharmacistNote: pharmacistNote.trim() || 'Prescription image unclear or expired. Please re-upload.',
        }),
      });
      if (res.ok) {
        setMsg('Prescription marked as Rejected.');
        onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const statusPill = (status: PrescriptionRequest['status']) => {
    switch (status) {
      case 'Quoted':
        return 'bg-sky-50 border-sky-200 text-sky-700';
      case 'Approved':
        return 'bg-emerald-50 border-emerald-200 text-emerald-700';
      case 'Rejected':
        return 'bg-rose-50 border-rose-200 text-rose-700';
      default:
        return 'bg-amber-50 border-amber-200 text-amber-700';
    }
  };

  const counts = {
    All: prescriptions.length,
    'Pending Review': prescriptions.filter((p) => p.status === 'Pending Review').length,
    Quoted: prescriptions.filter((p) => p.status === 'Quoted').length,
    Approved: prescriptions.filter((p) => p.status === 'Approved').length,
    Rejected: prescriptions.filter((p) => p.status === 'Rejected').length,
  };

  return (
    <div className="space-y-5">
      {/* Summary / Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(['All', 'Pending Review', 'Quoted', 'Approved', 'Rejected'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              filter === st
                ? 'bg-[#0369A1] border-[#0369A1] text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {st} <span className="ml-1 opacity-75 tabular-nums">({counts[st]})</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Queue List */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
            <Pill className="h-4 w-4 text-[#0369A1]" />
            <h3 className="text-sm font-bold text-slate-900">Prescription Queue</h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto thin-scroll">
            {filtered.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">No prescriptions in this status.</p>
            ) : (
              filtered.map((rx) => {
                const isSelected = active?.id === rx.id;
                return (
                  <button
                    key={rx.id}
                    type="button"
                    onClick={() => selectRx(rx)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0369A1]">{rx.refNo}</span>
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${statusPill(rx.status)}`}>
                        {rx.status}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 mt-1">{rx.customerName}</p>
                    <p className="text-[11px] font-mono text-slate-500">{rx.phone} · {rx.city}</p>
                    {rx.requestedProductName && (
                      <p className="text-[11px] text-slate-600 mt-1 truncate">
                        Item: {rx.requestedProductName}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-1.5 text-[10px] text-slate-400">
                      <span>{formatDateTime(rx.createdAt)}</span>
                      {rx.quoteTotal > 0 && (
                        <span className="font-mono font-bold text-slate-800">{formatBDT(rx.quoteTotal)}</span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Quotation Builder */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          {!active ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Select a prescription on the left to review and build a price quotation.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              <div className="p-5 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-[#0369A1]">{active.refNo}</span>
                    <span className={`px-2.5 py-0.5 rounded border text-[11px] font-bold ${statusPill(active.status)}`}>
                      {active.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{active.customerName} · <span className="font-mono text-slate-600">{active.phone}</span></p>
                  <p className="text-xs text-slate-500">{active.address}, {active.city}</p>
                  {active.notes && (
                    <p className="text-xs text-slate-700 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200 mt-2">
                      <strong>Customer note:</strong> {active.notes}
                    </p>
                  )}
                </div>

                {active.imageDataUrl && /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(active.imageDataUrl) ? (
                  <img
                    src={active.imageDataUrl}
                    alt={active.fileName}
                    className="h-32 w-32 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                  />
                ) : (
                  <div className="h-24 w-32 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center gap-1 text-[10px] text-slate-500 px-2 text-center shrink-0">
                    <FileText className="h-5 w-5 text-slate-400" />
                    <span className="truncate w-full">{active.fileName}</span>
                  </div>
                )}
              </div>

              <form onSubmit={sendQuote} className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">Itemized Price Quotation Builder</h4>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => [...prev, { name: '', dosage: '1+0+1', qty: 1, unitPrice: 100 }])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Medicine
                  </button>
                </div>

                <div className="space-y-2.5">
                  {items.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Medicine & strength"
                        value={row.name}
                        onChange={(e) =>
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)))
                        }
                        className="col-span-5 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-[#0369A1]"
                      />
                      <input
                        type="text"
                        placeholder="Dosage"
                        value={row.dosage}
                        onChange={(e) =>
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, dosage: e.target.value } : r)))
                        }
                        className="col-span-3 rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:outline-none focus:border-[#0369A1]"
                      />
                      <input
                        type="number"
                        min={1}
                        value={row.qty}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, qty: Math.max(1, Number(e.target.value) || 1) } : r)),
                          )
                        }
                        className="col-span-1 rounded-lg border border-slate-200 px-2 py-2 text-xs font-mono tabular-nums text-center"
                      />
                      <input
                        type="number"
                        min={0}
                        value={row.unitPrice}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, unitPrice: Math.max(0, Number(e.target.value) || 0) } : r)),
                          )
                        }
                        className="col-span-2 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-mono tabular-nums text-right"
                      />
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 flex items-center justify-center text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Remove line"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Express Delivery Fee (৳)</label>
                    <input
                      type="number"
                      min={0}
                      value={deliveryFee}
                      onChange={(e) => setDeliveryFee(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Pharmacy Discount (৳)</label>
                    <input
                      type="number"
                      min={0}
                      value={discount}
                      onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pharmacist Note to Customer</label>
                  <textarea
                    rows={2}
                    value={pharmacistNote}
                    onChange={(e) => setPharmacistNote(e.target.value)}
                    placeholder="Dosage reminders, alternative brand notes, or expiry confirmation..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-[#0369A1]"
                  />
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-600">
                    Subtotal: <strong className="font-mono tabular-nums">{formatBDT(subtotal)}</strong> · Total Quote:{' '}
                    <strong className="text-base font-mono text-[#0369A1] tabular-nums">{formatBDT(quoteTotal)}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={rejectRx}
                      className="px-4 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2 rounded-lg bg-[#0369A1] hover:bg-[#075985] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {saving ? 'Sending...' : 'Send Price Quotation'}
                    </button>
                  </div>
                </div>

                {msg && (
                  <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
