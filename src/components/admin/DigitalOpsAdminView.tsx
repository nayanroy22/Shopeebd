import { useState } from 'react';
import { Download, FileText, Printer, Smartphone } from 'lucide-react';
import { formatBDT, formatShortDate } from '../Formatters';
import type { MobileRecharge, PrintJob } from '../../types';

interface DigitalOpsAdminViewProps {
  printJobs: PrintJob[];
  recharges: MobileRecharge[];
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => void;
}

export function DigitalOpsAdminView({
  printJobs,
  recharges,
  adminFetch,
  onRefresh,
}: DigitalOpsAdminViewProps) {
  const [subTab, setSubTab] = useState<'prints' | 'recharges'>('prints');

  const updateJobStatus = async (id: string, status: PrintJob['status']) => {
    const res = await adminFetch(`/api/admin/print-jobs/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-white border border-slate-200 p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setSubTab('prints')}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'prints' ? 'bg-[#312E81] text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Printer className="h-3.5 w-3.5" /> Print &amp; Photo Jobs ({printJobs.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('recharges')}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'recharges' ? 'bg-[#0E2424] text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Mobile Recharges ({recharges.length})
          </button>
        </div>
      </div>

      {subTab === 'prints' ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">Uploaded Photography &amp; Print Queue</h2>
            <p className="text-[11px] text-slate-500">Download customer PDFs/photos securely and update print fulfillment status.</p>
          </div>
          {printJobs.length === 0 ? (
            <p className="p-10 text-center text-xs text-slate-500">No print or photo uploads yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs min-w-[820px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Job</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">File</th>
                    <th className="py-3 px-4">Specs</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {printJobs.map((j) => {
                    const isImage = /^data:image\/(jpeg|jpg|png|webp);base64,/.test(j.fileDataUrl);
                    const isSafeFile = isImage || /^data:application\/pdf;base64,/.test(j.fileDataUrl);
                    return (
                      <tr key={j.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-[#4338CA] block">{j.jobNo}</span>
                          <span className="text-[10px] text-slate-400">{formatShortDate(j.createdAt)}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-900 block">{j.customerName}</span>
                          <span className="text-[10px] font-mono text-slate-500">{j.phone || '—'}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            {isImage ? (
                              <img src={j.fileDataUrl} alt={j.fileName} className="h-9 w-9 rounded object-cover border border-slate-200 shrink-0" />
                            ) : (
                              <span className="h-9 w-9 rounded bg-indigo-50 text-[#4338CA] flex items-center justify-center shrink-0">
                                <FileText className="h-4 w-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <span className="block font-medium text-slate-800 truncate max-w-[160px]">{j.fileName}</span>
                              {isSafeFile && (
                                <a
                                  href={j.fileDataUrl}
                                  download={j.fileName}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0369A1] hover:underline"
                                >
                                  <Download className="h-2.5 w-2.5" /> Download
                                </a>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {j.jobType} · {j.paperSize} · {j.printMode} · {j.pages}p × {j.copies}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums">
                          {formatBDT(j.estimatedTotal)}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={j.status}
                            onChange={(e) => updateJobStatus(j.id, e.target.value as PrintJob['status'])}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                          >
                            {['Pending', 'Printing', 'Ready', 'Delivered'].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">Mobile Recharge &amp; Flexiload Log</h2>
            <p className="text-[11px] text-slate-500">Demo telecom gateway receipts across GP, Robi, Airtel, Banglalink &amp; Teletalk.</p>
          </div>
          {recharges.length === 0 ? (
            <p className="p-10 text-center text-xs text-slate-500">No recharge transactions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs min-w-[740px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-3 px-4">TrxID</th>
                    <th className="py-3 px-4">Mobile</th>
                    <th className="py-3 px-4">Operator</th>
                    <th className="py-3 px-4">Package</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recharges.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-slate-800">{r.trxId}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{r.phone} ({r.connectionType})</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{r.operator}</td>
                      <td className="py-3 px-4 text-slate-600">{r.packTitle}</td>
                      <td className="py-3 px-4 text-slate-600">{r.paymentMethod}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums">{formatBDT(r.amount)}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-[10px]">
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
