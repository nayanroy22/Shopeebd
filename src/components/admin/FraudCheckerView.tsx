import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Box,
  CheckCircle2,
  Clock,
  Gauge,
  Search,
  ShieldBan,
} from 'lucide-react';
import { formatDateTime } from '../Formatters';
import type { FraudCheckRecord } from '../../types';

interface FraudCheckerViewProps {
  history: FraudCheckRecord[];
  dailyChecks: number;
  dailyLimit: number;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => void;
}

export function FraudCheckerView({
  history,
  dailyChecks,
  dailyLimit,
  adminFetch,
  onRefresh,
}: FraudCheckerViewProps) {
  const [tab, setTab] = useState<'courier' | 'behavior'>('courier');
  const [phoneInput, setPhoneInput] = useState(history[0]?.phone || '01792250709');
  const [active, setActive] = useState<FraudCheckRecord | null>(history[0] || null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockedMsg, setBlockedMsg] = useState<string | null>(null);

  const avgStats = useMemo(() => {
    if (history.length === 0) return { avgRate: 0, avgParcels: 0, avgSuc: 0, avgCan: 0 };
    const avgRate = Math.round(history.reduce((s, r) => s + r.deliveryRate, 0) / history.length);
    const avgParcels = Math.round(history.reduce((s, r) => s + r.totalParcels, 0) / history.length);
    const avgSuc = Math.round(history.reduce((s, r) => s + r.delivered, 0) / history.length);
    const avgCan = Math.round(history.reduce((s, r) => s + r.cancelled, 0) / history.length);
    return { avgRate, avgParcels, avgSuc, avgCan };
  }, [history]);

  const handleCheck = async (e?: React.FormEvent, overridePhone?: string) => {
    if (e) e.preventDefault();
    const target = (overridePhone ?? phoneInput).replace(/\D/g, '');
    if (target.length < 10) {
      setError('Enter a valid 10–11 digit phone number.');
      return;
    }
    setChecking(true);
    setError(null);
    setBlockedMsg(null);
    try {
      const res = await adminFetch('/api/admin/fraud-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: target }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Fraud check failed.');
        return;
      }
      setActive(data.record);
      setPhoneInput(target);
      onRefresh();
    } catch {
      setError('Network error running fraud check.');
    } finally {
      setChecking(false);
    }
  };

  const handleBlock = async (record: FraudCheckRecord) => {
    setBlockedMsg(null);
    const res = await adminFetch('/api/admin/blocked', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: record.phone,
        name: record.customerName,
        reason: `Flagged in Fraud Checker (${record.deliveryRate}% delivered across ${record.totalParcels} parcels)`,
      }),
    });
    if (res.ok) {
      setBlockedMsg(`${record.phone} added to Blocked Customers.`);
      onRefresh();
    }
  };

  const rate = active?.deliveryRate ?? 0;
  const cancelPct = active ? 100 - rate : 0;
  // Semicircle arc length = PI * r = 3.14159 * 68 = 213.6
  const arcLen = 213.6;
  const greenDash = (rate / 100) * arcLen;

  return (
    <div className="space-y-5">
      {/* Mode Switch Tabs matching IMG_6137 */}
      <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-xl gap-1">
        <button
          type="button"
          onClick={() => setTab('courier')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'courier' ? 'bg-[#E87A14] text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Courier Risk Check
        </button>
        <button
          type="button"
          onClick={() => setTab('behavior')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'behavior' ? 'bg-[#E87A14] text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          User Behavior Check
        </button>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Avg. delivered rate', value: `${avgStats.avgRate}%`, icon: <Gauge className="h-4 w-4 text-sky-600" /> },
          { label: 'Avg. total parcels', value: `${avgStats.avgParcels}`, icon: <Box className="h-4 w-4 text-blue-600" /> },
          { label: 'Avg. success / cancel', value: `${avgStats.avgSuc} / ${avgStats.avgCan}`, icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" /> },
          { label: 'Daily checks', value: `${dailyChecks}/${dailyLimit}`, icon: <Activity className="h-4 w-4 text-indigo-600" /> },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
            <div>
              <p className="text-xl font-bold text-slate-900 tabular-nums">{k.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{k.label}</p>
            </div>
            <span className="h-9 w-9 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
              {k.icon}
            </span>
          </div>
        ))}
      </div>

      {/* Phone Search Bar */}
      <form onSubmit={handleCheck} className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="tel"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="01792250709"
            className="w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm font-mono tabular-nums focus:outline-none focus:border-[#E87A14]"
          />
        </div>
        <button
          type="submit"
          disabled={checking}
          className="px-5 py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
        >
          {checking ? 'Checking...' : 'Recheck'}
        </button>
        {active && active.riskLevel !== 'Low' && (
          <button
            type="button"
            onClick={() => handleBlock(active)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
          >
            <ShieldBan className="h-4 w-4" /> Block Phone
          </button>
        )}
      </form>

      {error && <p className="text-xs text-rose-600">{error}</p>}
      {blockedMsg && <p className="text-xs text-emerald-700 font-medium">{blockedMsg}</p>}

      {active && tab === 'courier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* 6 Courier Table */}
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-4">Courier</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Success</th>
                    <th className="py-3 px-4 text-right">Cancel</th>
                    <th className="py-3 px-4 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {active.couriers.map((c) => (
                    <tr key={c.key} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-7 w-7 rounded-md text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: c.accent }}
                          >
                            {c.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900 text-xs leading-tight">{c.name}</p>
                            <p className="text-[11px] text-slate-400">{c.tagline}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-800">{c.total}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-emerald-600">{c.success}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-rose-600">{c.cancel}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">{c.rate}%</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50/80 font-bold text-sm border-t border-slate-200">
                    <td className="py-3.5 px-4 text-slate-900">Total</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">{active.totalParcels}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-600">{active.delivered}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-rose-600">{active.cancelled}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">{active.deliveryRate}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Semicircular Gauge Right Panel */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-col items-center pt-2">
              <svg viewBox="0 0 180 110" className="w-48 h-28" aria-label={`${rate}% delivered rate`}>
                <path
                  d="M 22 92 A 68 68 0 0 1 158 92"
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="14"
                  strokeLinecap="round"
                />
                <path
                  d="M 22 92 A 68 68 0 0 1 158 92"
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={`${greenDash} ${arcLen}`}
                />
                <text x="90" y="76" textAnchor="middle" className="fill-emerald-600 text-[28px] font-bold font-mono">
                  {rate}%
                </text>
                <text x="90" y="96" textAnchor="middle" className="fill-slate-500 text-[11px]">
                  Delivered
                </text>
              </svg>

              <p className="text-sm font-bold text-emerald-600 mt-1">{rate}% Delivered</p>
              <p className="text-xs font-semibold text-rose-600">{cancelPct}% Cancelled</p>
              <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                {active.totalParcels} orders · {active.delivered} delivered · {active.cancelled} cancelled
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-3.5">
                <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide flex items-center gap-1.5">
                  <Box className="h-3.5 w-3.5" /> Steadfast Parcel Volume
                </p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {active.steadfastVolume}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" /> Fraud Reports
                </p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {active.fraudReports}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {active && tab === 'behavior' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">User Behavior Signals · {active.phone}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{active.behaviorSignals.notes}</p>
            </div>
            <span
              className={`px-3 py-1 rounded-lg border text-xs font-bold ${
                active.riskLevel === 'Low'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : active.riskLevel === 'Medium'
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {active.riskLevel} Risk
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            {[
              { label: 'Orders (24h velocity)', value: active.behaviorSignals.velocityOrders24h },
              { label: 'Duplicate addresses', value: active.behaviorSignals.duplicateAddresses },
              { label: 'IP matches', value: active.behaviorSignals.ipMatches },
              { label: 'Abandoned checkouts', value: active.behaviorSignals.abandonedCheckouts },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xl font-bold font-mono tabular-nums text-slate-900">{item.value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{item.label}</p>
              </div>
            ))}
          </div>
          <div className="text-xs text-slate-500 flex flex-wrap gap-6 pt-2 border-t border-slate-100 font-mono">
            <span>Device: {active.behaviorSignals.deviceFingerprint}</span>
            <span>Last IP: {active.behaviorSignals.lastIp}</span>
          </div>
        </div>
      )}

      {/* History Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-bold text-slate-900">History</h3>
          <span className="text-xs text-slate-500 tabular-nums">{history.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 px-4">Phone</th>
                <th className="py-2.5 px-4">Name</th>
                <th className="py-2.5 px-4">Order ID</th>
                <th className="py-2.5 px-4 text-right">Delivered</th>
                <th className="py-2.5 px-4 text-right">Parcels</th>
                <th className="py-2.5 px-4 text-right">Success / Cancel</th>
                <th className="py-2.5 px-4 text-right">Checked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {history.map((h) => (
                <tr
                  key={h.id}
                  onClick={() => {
                    setActive(h);
                    setPhoneInput(h.phone);
                  }}
                  className="hover:bg-amber-50/40 cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900">{h.phone}</td>
                  <td className="py-3 px-4 text-slate-700">{h.customerName}</td>
                  <td className="py-3 px-4 font-mono text-[#E87A14]">{h.orderNo || 'Manual'}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-emerald-700">{h.deliveryRate}%</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{h.totalParcels}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{h.delivered} / {h.cancelled}</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-500 tabular-nums">{formatDateTime(h.checkedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
