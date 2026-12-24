import { useMemo, useRef, useState } from 'react';
import { Calculator, FileText, Printer, ShoppingCart, Trash2, UploadCloud, Zap } from 'lucide-react';
import { formatBDT } from './Formatters';
import type { Product } from '../types';

interface PrintEstimatorCardProps {
  baseProduct?: Product;
  onAddPrintJob: (
    product: Product,
    variantLabel: string,
    customPrice: number,
    qty: number,
    printJobId?: string,
  ) => void;
}

type JobType = 'Document Print' | 'Photocopy' | 'Photo Print' | 'Thesis Binding';
type PaperSize = 'A4' | 'A3' | '4R Photo' | '5R Photo' | 'A4 Glossy';
type PrintMode = 'bw-single' | 'bw-double' | 'color-single' | 'color-double' | 'photo-gloss';

export function PrintEstimatorCard({ baseProduct, onAddPrintJob }: PrintEstimatorCardProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [jobType, setJobType] = useState<JobType>('Document Print');
  const [paperSize, setPaperSize] = useState<PaperSize>('A4');
  const [printMode, setPrintMode] = useState<PrintMode>('bw-single');
  const [pages, setPages] = useState(50);
  const [binding, setBinding] = useState<'none' | 'spiral' | 'hardcover'>('none');
  const [copies, setCopies] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [docNote, setDocNote] = useState('');

  // File upload state
  const [fileName, setFileName] = useState('');
  const [fileMime, setFileMime] = useState('');
  const [fileDataUrl, setFileDataUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleJobTypeChange = (next: JobType) => {
    setJobType(next);
    if (next === 'Photo Print') {
      setPaperSize('4R Photo');
      setPrintMode('photo-gloss');
      setBinding('none');
      setPages(4);
    } else if (next === 'Thesis Binding') {
      setPaperSize('A4');
      setPrintMode('color-single');
      setBinding('hardcover');
      setPages(80);
    } else {
      setPaperSize('A4');
      setPrintMode('bw-single');
      setBinding('none');
    }
  };

  const pricing = useMemo(() => {
    const rateMap: Record<PrintMode, number> = {
      'bw-single': paperSize === 'A3' ? 5 : 2.5,
      'bw-double': paperSize === 'A3' ? 8 : 4,
      'color-single': paperSize === 'A3' ? 20 : 10,
      'color-double': paperSize === 'A3' ? 32 : 16,
      'photo-gloss': paperSize === '4R Photo' ? 18 : paperSize === '5R Photo' ? 30 : 55,
    };
    const bindingFee = binding === 'spiral' ? 45 : binding === 'hardcover' ? 180 : 0;
    const perCopy = Math.max(10, Math.round(pages * rateMap[printMode] + bindingFee));
    const total = perCopy * copies;
    return { rate: rateMap[printMode], bindingFee, perCopy, total };
  }, [paperSize, printMode, pages, binding, copies]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Upload only PDF, JPG, PNG, or WebP files.');
      return;
    }
    if (file.size > 5.5 * 1024 * 1024) {
      setError('File size must be under 5.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFileName(file.name);
      setFileMime(file.type);
      setFileDataUrl(String(reader.result));
    };
    reader.onerror = () => setError('Could not read the selected file.');
    reader.readAsDataURL(file);
  };

  const clearFile = () => {
    setFileName('');
    setFileMime('');
    setFileDataUrl('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleAdd = async () => {
    if (!baseProduct) return;
    setError(null);
    const modeLabel =
      printMode === 'bw-single'
        ? 'B&W Single'
        : printMode === 'bw-double'
          ? 'B&W Duplex'
          : printMode === 'color-single'
            ? 'Color Single'
            : printMode === 'color-double'
              ? 'Color Duplex'
              : 'Glossy Photo';
    const bindLabel = binding === 'none' ? 'Loose' : binding === 'spiral' ? 'Spiral' : 'Hardcover';
    let printJobId: string | undefined;
    let finalPerCopy = pricing.perCopy;
    let jobSuffix = '';

    if (fileDataUrl) {
      setSubmitting(true);
      try {
        const res = await fetch('/api/print-jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: customerName.trim() || 'Storefront Customer',
            phone: phone.trim(),
            jobType,
            paperSize,
            printMode,
            pages,
            copies,
            binding,
            notes: docNote.trim(),
            fileName,
            fileMime,
            fileDataUrl,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Could not upload your file.');
          return;
        }
        printJobId = data.printJob.id;
        finalPerCopy = Math.max(10, Math.round(data.printJob.estimatedTotal / Math.max(1, copies)));
        jobSuffix = ` · ${data.printJob.jobNo} (${fileName})`;
        clearFile();
      } catch {
        setError('Network error uploading print file.');
        return;
      } finally {
        setSubmitting(false);
      }
    }

    const summary = `${jobType} · ${paperSize} · ${modeLabel} · ${pages}p · ${bindLabel}${docNote.trim() ? ` (${docNote.trim()})` : ''}${jobSuffix}`;
    onAddPrintJob(baseProduct, summary, finalPerCopy, copies, printJobId);
  };

  const isPhotoPreview = /^data:image\/(jpeg|jpg|png|webp);base64,/.test(fileDataUrl);

  return (
    <section className="bg-white rounded-2xl border border-indigo-200 overflow-hidden shadow-sm">
      <div className="bg-gradient-to-r from-[#312E81] to-[#4338CA] text-white px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold">Photography, Print &amp; Photocopy Studio</h2>
            <p className="text-[11px] text-indigo-100">
              Upload your PDF or high-res photo · Glossy 4R/5R/A4 · Thesis binding · Express delivery
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/15 text-[11px] font-semibold">
          <Zap className="h-3.5 w-3.5 text-amber-300" /> Live File Upload Ready
        </span>
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Job Type Tabs */}
          <div className="flex flex-wrap gap-2">
            {(['Document Print', 'Photocopy', 'Photo Print', 'Thesis Binding'] as const).map((jt) => (
              <button
                key={jt}
                type="button"
                onClick={() => handleJobTypeChange(jt)}
                className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                  jobType === jt
                    ? 'border-[#4338CA] bg-[#4338CA] text-white'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {jt}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Paper / Photo Size</label>
              <select
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value as PaperSize)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white font-medium"
              >
                <option value="A4">A4 (Document)</option>
                <option value="A3">A3 (Poster / Chart)</option>
                <option value="4R Photo">4R Photo (4×6 in Glossy)</option>
                <option value="5R Photo">5R Photo (5×7 in Glossy)</option>
                <option value="A4 Glossy">A4 Glossy Photo</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Print Mode</label>
              <select
                value={printMode}
                onChange={(e) => setPrintMode(e.target.value as PrintMode)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white font-medium"
              >
                <option value="bw-single">B&amp;W Single Side</option>
                <option value="bw-double">B&amp;W Both Sides</option>
                <option value="color-single">Full Color Single</option>
                <option value="color-double">Full Color Both Sides</option>
                <option value="photo-gloss">Glossy Photo Paper</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Binding</label>
              <select
                value={binding}
                onChange={(e) => setBinding(e.target.value as typeof binding)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white font-medium"
              >
                <option value="none">No Binding (৳0)</option>
                <option value="spiral">Spiral Binding (+৳45)</option>
                <option value="hardcover">Hardcover Thesis (+৳180)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Pages / Photos</label>
              <input
                type="number"
                min={1}
                max={2000}
                value={pages}
                onChange={(e) => setPages(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Copies / Sets</label>
              <input
                type="number"
                min={1}
                max={200}
                value={copies}
                onChange={(e) => setCopies(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Note (Optional)</label>
              <input
                type="text"
                value={docNote}
                onChange={(e) => setDocNote(e.target.value)}
                placeholder="Borderless, matte, etc."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* File Upload Zone */}
          <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {fileDataUrl ? (
                  isPhotoPreview ? (
                    <img src={fileDataUrl} alt={fileName} className="h-12 w-12 rounded-lg object-cover border border-indigo-200 shrink-0" />
                  ) : (
                    <span className="h-12 w-12 rounded-lg bg-indigo-100 text-[#4338CA] flex items-center justify-center shrink-0">
                      <FileText className="h-6 w-6" />
                    </span>
                  )
                ) : (
                  <span className="h-11 w-11 rounded-xl bg-white border border-indigo-200 text-[#4338CA] flex items-center justify-center shrink-0">
                    <UploadCloud className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {fileName || 'Upload Document or Photo File'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    PDF, JPG, PNG or WebP (max 5.5 MB) · Securely queued for printing
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-3.5 py-2 rounded-lg bg-[#4338CA] hover:bg-[#312E81] text-white text-xs font-bold cursor-pointer"
                >
                  {fileDataUrl ? 'Change File' : 'Choose File'}
                </button>
                {fileDataUrl && (
                  <button
                    type="button"
                    onClick={clearFile}
                    className="h-8 w-8 rounded-lg bg-white border border-rose-200 text-rose-600 flex items-center justify-center cursor-pointer"
                    aria-label="Remove file"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={handleFilePick}
                className="hidden"
              />
            </div>

            {fileDataUrl && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-indigo-200/60">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Name (to link job in dashboard)"
                  className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone (e.g. 017XXXXXXXX)"
                  className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-mono"
                />
              </div>
            )}
          </div>

          {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
        </div>

        <div className="lg:col-span-4 rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Rate per page/photo</span>
            <span className="font-mono font-semibold tabular-nums">৳{pricing.rate}</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Binding per set</span>
            <span className="font-mono font-semibold tabular-nums">{formatBDT(pricing.bindingFee)}</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Per set ({pages} {jobType === 'Photo Print' ? 'photos' : 'pages'})</span>
            <span className="font-mono font-semibold tabular-nums">{formatBDT(pricing.perCopy)}</span>
          </div>
          <div className="pt-2 border-t border-indigo-200 flex items-baseline justify-between">
            <span className="text-xs font-bold text-slate-800">Estimated Total</span>
            <span className="text-2xl font-extrabold text-[#312E81] tabular-nums">{formatBDT(pricing.total)}</span>
          </div>
          <button
            type="button"
            disabled={!baseProduct || submitting}
            onClick={handleAdd}
            className="w-full py-2.5 rounded-lg bg-[#4338CA] hover:bg-[#312E81] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {submitting
              ? 'Uploading File...'
              : fileDataUrl
                ? 'Upload File & Add to Cart'
                : 'Add Print Job to Cart'}
          </button>
          <p className="text-[10px] text-indigo-800/80 flex items-center gap-1">
            <Printer className="h-3 w-3 shrink-0" />
            Uploaded files appear instantly in your dashboard and our print queue.
          </p>
        </div>
      </div>
    </section>
  );
}
