import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  ImagePlus,
  Pill,
  Search,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { formatBDT, formatDateTime } from './Formatters';
import type { Order, PrescriptionRequest, Product } from '../types';

interface PrescriptionModalProps {
  open: boolean;
  initialTab?: 'upload' | 'track';
  prefillProduct?: Product;
  onClose: () => void;
  onOrderCreated?: (order: Order) => void;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxWidth = 1200;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        resolve(compressed);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function PrescriptionModal({
  open,
  initialTab = 'upload',
  prefillProduct,
  onClose,
  onOrderCreated,
}: PrescriptionModalProps) {
  const [tab, setTab] = useState<'upload' | 'track'>(initialTab);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Upload form
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [fileName, setFileName] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submittedRx, setSubmittedRx] = useState<PrescriptionRequest | null>(null);

  // Track / Quote state
  const [trackQuery, setTrackQuery] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackResults, setTrackResults] = useState<PrescriptionRequest[] | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [acceptedOrder, setAcceptedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setUploadError(null);
      setTrackError(null);
      setAcceptedOrder(null);
      if (prefillProduct) {
        setNotes(`Requested medicine: ${prefillProduct.name}`);
      }
    }
  }, [open, initialTab, prefillProduct]);

  if (!open) return null;

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    setUploadError(null);
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setUploadError('Please upload a JPG, PNG, or WebP photo of your prescription.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image is too large. Please keep it under 10 MB.');
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      if (dataUrl.length > 4_800_000) {
        setUploadError('Compressed image is still too large. Please crop closer and retry.');
        return;
      }
      setFileName(file.name);
      setImageDataUrl(dataUrl);
    } catch {
      setUploadError('Could not process that image. Please try another photo.');
    }
  };

  const handleSubmitUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (!imageDataUrl) {
      setUploadError('Please attach a clear photo of your doctor prescription.');
      return;
    }
    setUploading(true);
    try {
      const res = await fetch('/api/prescriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phone: phone.trim(),
          city,
          address: address.trim(),
          notes: notes.trim(),
          fileName: fileName || 'prescription.jpg',
          imageDataUrl,
          requestedProductId: prefillProduct?.id,
          requestedProductName: prefillProduct?.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || 'Could not submit prescription.');
        return;
      }
      setSubmittedRx(data.prescription);
      setTrackQuery(data.prescription.refNo);
    } catch {
      setUploadError('Network error while uploading prescription.');
    } finally {
      setUploading(false);
    }
  };

  const runTrack = async (queryValue: string) => {
    const q = queryValue.trim();
    if (!q) return;
    setTrackError(null);
    setAcceptedOrder(null);
    setTracking(true);
    try {
      const res = await fetch(`/api/prescriptions/track?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error || 'Unable to check quotation.');
        return;
      }
      setTrackResults(data.prescriptions || []);
    } catch {
      setTrackError('Network error while checking quotation.');
    } finally {
      setTracking(false);
    }
  };

  const handleAcceptQuote = async (rx: PrescriptionRequest) => {
    setAcceptingId(rx.id);
    setTrackError(null);
    try {
      const res = await fetch(`/api/prescriptions/${encodeURIComponent(rx.id)}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: rx.phone, paymentMethod: 'COD' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error || 'Could not confirm quotation order.');
        return;
      }
      setAcceptedOrder(data.order);
      setTrackResults((prev) =>
        prev
          ? prev.map((item) =>
              item.id === rx.id
                ? { ...item, status: 'Approved', orderNo: data.order.orderNo }
                : item,
            )
          : prev,
      );
      onOrderCreated?.(data.order);
    } catch {
      setTrackError('Network error while accepting price quote.');
    } finally {
      setAcceptingId(null);
    }
  };

  const resetUpload = () => {
    setSubmittedRx(null);
    setFileName('');
    setImageDataUrl('');
    setNotes('');
    setUploadError(null);
  };

  const statusBadge = (status: PrescriptionRequest['status']) => {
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-soft-in">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0369A1] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Pill className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold leading-tight truncate">
                Pharmacy Prescription &amp; Price Quotation
              </h2>
              <p className="text-[11px] text-sky-100 truncate">
                Upload Rx for antibiotics &amp; receive itemized pharmacist quote · 25–40m Express delivery
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prescription modal"
            className="h-8 w-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 border-b border-slate-200 bg-slate-50 flex items-center gap-6 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`py-3 border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              tab === 'upload'
                ? 'border-[#0369A1] text-[#0369A1]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ImagePlus className="h-3.5 w-3.5" /> Upload Prescription (Rx)
          </button>
          <button
            type="button"
            onClick={() => setTab('track')}
            className={`py-3 border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              tab === 'track'
                ? 'border-[#0369A1] text-[#0369A1]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="h-3.5 w-3.5" /> Check Price Quotation
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto thin-scroll flex-1">
          {tab === 'upload' ? (
            submittedRx ? (
              <div className="space-y-4 text-center py-4">
                <div className="h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-emerald-700">Prescription Submitted for Review</p>
                  <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{submittedRx.refNo}</p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                    Our licensed pharmacist is reviewing your prescription. You will receive an itemized price quotation within 10–15 minutes under your phone number{' '}
                    <strong className="font-mono">{submittedRx.phone}</strong>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('track');
                      runTrack(submittedRx.refNo);
                    }}
                    className="px-5 py-2.5 rounded-lg bg-[#0369A1] hover:bg-[#075985] text-white text-xs font-bold cursor-pointer"
                  >
                    Track Quote Status
                  </button>
                  <button
                    type="button"
                    onClick={resetUpload}
                    className="px-4 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Upload Another Rx
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitUpload} className="space-y-4">
                {prefillProduct && (
                  <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 flex items-center gap-2.5 text-xs text-sky-900">
                    <ShieldCheck className="h-4.5 w-4.5 text-[#0369A1] shrink-0" />
                    <span>
                      <strong>Prescription required for:</strong> {prefillProduct.name} — attach a valid doctor Rx to receive your final quote and unlock instant delivery.
                    </span>
                  </div>
                )}

                {/* Image Picker */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Prescription Photo (JPG / PNG / WebP) *
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                    className="hidden"
                  />
                  {imageDataUrl ? (
                    <div className="rounded-xl border border-slate-200 p-3 flex items-center gap-3 bg-slate-50">
                      <img
                        src={imageDataUrl}
                        alt="Prescription preview"
                        className="h-20 w-20 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{fileName}</p>
                        <p className="text-[11px] text-emerald-700 mt-0.5">Ready for pharmacist verification</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setImageDataUrl('');
                          setFileName('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full rounded-xl border-2 border-dashed border-sky-300 bg-sky-50/50 hover:bg-sky-50 px-4 py-7 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
                    >
                      <ImagePlus className="h-7 w-7 text-[#0369A1]" />
                      <span className="text-xs font-bold text-slate-800">Click to select prescription photo</span>
                      <span className="text-[11px] text-slate-500">
                        Clear doctor name, medicine list, strength &amp; signature recommended
                      </span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Patient / Customer Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Farhana Akter"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#0369A1]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-[#0369A1]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0369A1]"
                    >
                      <option value="Dhaka">Dhaka (25–40m Express)</option>
                      <option value="Chattogram">Chattogram</option>
                      <option value="Sylhet">Sylhet</option>
                      <option value="Rajshahi">Rajshahi</option>
                      <option value="Khulna">Khulna</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Delivery Address *</label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House, road, block, area..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#0369A1]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Notes for Pharmacist (Optional)</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Full course needed, please quote generic alternative if out of stock..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#0369A1]"
                  />
                </div>

                {uploadError && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                    {uploadError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full py-3 rounded-lg bg-[#0369A1] hover:bg-[#075985] text-white text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {uploading ? 'Submitting Prescription...' : 'Submit Prescription for Price Quote'}
                </button>
              </form>
            )
          ) : (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runTrack(trackQuery);
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={trackQuery}
                    onChange={(e) => setTrackQuery(e.target.value)}
                    placeholder="Enter Phone (01792250709) or Ref (RX-261224-A1)"
                    className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2.5 text-sm font-mono focus:outline-none focus:border-[#0369A1]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={tracking}
                  className="px-5 py-2.5 rounded-lg bg-[#0369A1] hover:bg-[#075985] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  {tracking ? '...' : 'Check Quote'}
                </button>
              </form>

              <p className="text-[11px] text-slate-500">
                Try demo quoted prescription:{' '}
                <button
                  type="button"
                  onClick={() => {
                    setTrackQuery('RX-261224-A1');
                    runTrack('RX-261224-A1');
                  }}
                  className="font-mono font-bold text-[#0369A1] hover:underline cursor-pointer"
                >
                  RX-261224-A1
                </button>{' '}
                or pending:{' '}
                <button
                  type="button"
                  onClick={() => {
                    setTrackQuery('RX-261224-B7');
                    runTrack('RX-261224-B7');
                  }}
                  className="font-mono font-bold text-slate-700 hover:underline cursor-pointer"
                >
                  RX-261224-B7
                </button>
              </p>

              {trackError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                  {trackError}
                </p>
              )}

              {acceptedOrder && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-900 space-y-1">
                    <p className="font-bold">Order Confirmed via ShoppeeBD Express!</p>
                    <p>
                      Order <strong className="font-mono">{acceptedOrder.orderNo}</strong> · Total{' '}
                      <strong className="tabular-nums">{formatBDT(acceptedOrder.total)}</strong> (COD) · Tracking:{' '}
                      <strong className="font-mono">{acceptedOrder.trackingCode || 'Assigning rider'}</strong>
                    </p>
                  </div>
                </div>
              )}

              {trackResults && (
                <div className="space-y-4">
                  {trackResults.length === 0 ? (
                    <div className="text-center py-8 text-xs text-slate-500 border border-slate-200 rounded-xl bg-slate-50">
                      No prescriptions found for that reference or phone number.
                    </div>
                  ) : (
                    trackResults.map((rx) => (
                      <div key={rx.id} className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-bold text-sm text-[#0369A1]">{rx.refNo}</span>
                            <span className="text-[11px] text-slate-500 ml-2">
                              {rx.customerName} · {formatDateTime(rx.createdAt)}
                            </span>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded border text-[11px] font-bold ${statusBadge(rx.status)}`}>
                            {rx.status}
                          </span>
                        </div>

                        <div className="p-4 space-y-3 text-xs">
                          {rx.pharmacistNote && (
                            <p className="rounded-lg bg-sky-50 border border-sky-100 p-2.5 text-sky-900 leading-relaxed">
                              <strong>Pharmacist Note:</strong> {rx.pharmacistNote}
                            </p>
                          )}

                          {rx.status === 'Pending Review' && (
                            <div className="flex items-center gap-2 text-amber-700">
                              <Clock className="h-4 w-4 shrink-0" />
                              <span>Under pharmacist review. Itemized price quotation will appear here shortly.</span>
                            </div>
                          )}

                          {rx.quoteItems.length > 0 && (
                            <div className="border border-slate-200 rounded-lg overflow-hidden">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                                  <tr>
                                    <th className="py-2 px-3">Medicine</th>
                                    <th className="py-2 px-3">Dosage</th>
                                    <th className="py-2 px-3 text-center">Qty</th>
                                    <th className="py-2 px-3 text-right">Amount</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {rx.quoteItems.map((it, idx) => (
                                    <tr key={idx}>
                                      <td className="py-2 px-3 font-semibold text-slate-800">{it.name}</td>
                                      <td className="py-2 px-3 text-slate-500">{it.dosage}</td>
                                      <td className="py-2 px-3 text-center tabular-nums">{it.qty}</td>
                                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                                        {formatBDT(it.qty * it.unitPrice)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              <div className="bg-slate-50 border-t border-slate-200 px-3 py-2.5 space-y-1 text-xs">
                                <div className="flex justify-between text-slate-600">
                                  <span>Instant Delivery (ShoppeeBD Express)</span>
                                  <span className="font-mono tabular-nums">{formatBDT(rx.quoteDeliveryFee)}</span>
                                </div>
                                {rx.quoteDiscount > 0 && (
                                  <div className="flex justify-between text-emerald-700">
                                    <span>Pharmacy Discount</span>
                                    <span className="font-mono tabular-nums">−{formatBDT(rx.quoteDiscount)}</span>
                                  </div>
                                )}
                                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200 text-sm">
                                  <span>Quotation Total</span>
                                  <span className="font-mono tabular-nums text-[#0369A1]">{formatBDT(rx.quoteTotal)}</span>
                                </div>
                              </div>
                            </div>
                          )}

                          {rx.status === 'Quoted' && (
                            <button
                              type="button"
                              disabled={acceptingId === rx.id}
                              onClick={() => handleAcceptQuote(rx)}
                              className="w-full py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              <Zap className="h-3.5 w-3.5" />
                              {acceptingId === rx.id
                                ? 'Confirming Order...'
                                : `Accept Quote & Order Instant (COD · ${formatBDT(rx.quoteTotal)})`}
                            </button>
                          )}

                          {rx.status === 'Approved' && rx.orderNo && (
                            <p className="text-emerald-700 font-semibold">
                              Converted to Express Order <span className="font-mono">{rx.orderNo}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
