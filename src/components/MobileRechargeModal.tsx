import { useMemo, useState } from 'react';
import { CheckCircle2, History, Smartphone, Wifi, X, Zap } from 'lucide-react';
import { formatBDT, formatShortDate } from './Formatters';
import type { MobileRecharge, TelecomOperator } from '../types';

interface MobileRechargeModalProps {
  open: boolean;
  defaultPhone?: string;
  onClose: () => void;
  onSuccess?: (recharge: MobileRecharge) => void;
}

const OPERATORS: { name: TelecomOperator; color: string; bg: string; prefixes: string[] }[] = [
  { name: 'Grameenphone', color: '#0078D4', bg: '#EFF6FF', prefixes: ['017', '013'] },
  { name: 'Robi', color: '#D91A2A', bg: '#FEF2F2', prefixes: ['018'] },
  { name: 'Airtel', color: '#E11D48', bg: '#FFF1F2', prefixes: ['016'] },
  { name: 'Banglalink', color: '#F97316', bg: '#FFF7ED', prefixes: ['019', '014'] },
  { name: 'Teletalk', color: '#16A34A', bg: '#F0FDF4', prefixes: ['015'] },
];

const QUICK_AMOUNTS = [20, 50, 100, 150, 200, 300, 500];

const DATA_PACKS = [
  { id: 'd1', title: '1 GB · 3 Days', subtitle: '4G High-Speed Internet', amount: 39 },
  { id: 'd2', title: '5 GB · 7 Days', subtitle: 'All Network + Social', amount: 119 },
  { id: 'd3', title: '15 GB · 30 Days', subtitle: 'Best Value Monthly Pack', amount: 299 },
  { id: 'd4', title: '30 GB · 30 Days', subtitle: 'Heavy Stream & Work', amount: 449 },
  { id: 'd5', title: '50 GB · 30 Days', subtitle: 'Unlimited Bonus Night', amount: 599 },
];

const COMBO_PACKS = [
  { id: 'c1', title: '100 Min + 2 GB · 7 Days', subtitle: 'Any Local Operator', amount: 129 },
  { id: 'c2', title: '250 Min + 5 GB · 15 Days', subtitle: 'Free Toffee / Bioscope', amount: 249 },
  { id: 'c3', title: '500 Min + 15 GB · 30 Days', subtitle: 'All-in-One Monthly', amount: 499 },
  { id: 'c4', title: '1000 Min · 30 Days', subtitle: 'Pure Talktime Bundle', amount: 579 },
];

function detectOperator(phone: string): TelecomOperator | null {
  const clean = phone.replace(/\D/g, '');
  if (clean.length < 3) return null;
  const p3 = clean.slice(0, 3);
  const found = OPERATORS.find((op) => op.prefixes.includes(p3));
  return found ? found.name : null;
}

export function MobileRechargeModal({
  open,
  defaultPhone = '',
  onClose,
  onSuccess,
}: MobileRechargeModalProps) {
  const [phone, setPhone] = useState(defaultPhone);
  const [operator, setOperator] = useState<TelecomOperator>(detectOperator(defaultPhone) || 'Grameenphone');
  const [connectionType, setConnectionType] = useState<'Prepaid' | 'Postpaid'>('Prepaid');
  const [tab, setTab] = useState<'Flexiload' | 'Data Pack' | 'Minute & Combo'>('Flexiload');
  const [amount, setAmount] = useState(100);
  const [selectedPackTitle, setSelectedPackTitle] = useState('Flexiload ৳100');
  const [paymentMethod, setPaymentMethod] = useState<'bKash' | 'Nagad' | 'Rocket' | 'Card'>('bKash');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<MobileRecharge | null>(null);
  const [history, setHistory] = useState<MobileRecharge[] | null>(null);

  const activeOp = useMemo(
    () => OPERATORS.find((o) => o.name === operator) || OPERATORS[0],
    [operator],
  );

  if (!open) return null;

  const handlePhoneChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 11);
    setPhone(clean);
    const detected = detectOperator(clean);
    if (detected) setOperator(detected);
  };

  const handleTabChange = (next: typeof tab) => {
    setTab(next);
    setError(null);
    if (next === 'Flexiload') {
      setAmount(100);
      setSelectedPackTitle('Flexiload ৳100');
    } else if (next === 'Data Pack') {
      setAmount(DATA_PACKS[1].amount);
      setSelectedPackTitle(DATA_PACKS[1].title);
    } else {
      setAmount(COMBO_PACKS[1].amount);
      setSelectedPackTitle(COMBO_PACKS[1].title);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/recharges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          operator,
          connectionType,
          packType: tab,
          packTitle: tab === 'Flexiload' ? `Flexiload ৳${amount}` : selectedPackTitle,
          amount,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Recharge failed.');
        return;
      }
      setReceipt(data.recharge);
      onSuccess?.(data.recharge);
    } catch {
      setError('Network error submitting recharge.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async () => {
    const clean = phone.replace(/\D/g, '');
    if (clean.length < 10) {
      setError('Enter your 11-digit number first to check history.');
      return;
    }
    setError(null);
    try {
      const res = await fetch(`/api/recharges/track?phone=${encodeURIComponent(clean)}`);
      const data = await res.json();
      setHistory(data.recharges || []);
    } catch {
      setError('Could not load recharge history.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-soft-in">
        <div className="px-5 py-4 bg-gradient-to-r from-[#0E2424] to-[#134E4A] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Smartphone className="h-5 w-5 text-[#F6A04D]" />
            </span>
            <div>
              <h2 className="text-base font-bold">Mobile Recharge, Data &amp; Flexiload</h2>
              <p className="text-[11px] text-emerald-100">
                Simulated / Demo Telecom Gateway · Instant receipt stored in ShoppeeBD
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recharge"
            className="h-8 w-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 thin-scroll">
          {receipt ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-2">
                <CheckCircle2 className="h-11 w-11 text-emerald-600 mx-auto" />
                <p className="text-xs font-semibold text-emerald-700">Recharge Successful (Demo Receipt)</p>
                <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{formatBDT(receipt.amount)}</p>
                <p className="text-sm font-bold text-slate-800">{receipt.operator} · {receipt.packTitle}</p>
                <p className="text-xs font-mono text-slate-600">
                  {receipt.phone} ({receipt.connectionType}) · TrxID: {receipt.trxId}
                </p>
                <p className="text-[11px] text-slate-500">Paid via {receipt.paymentMethod} · {formatShortDate(receipt.createdAt)}</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="py-2.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Another Recharge
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 rounded-lg bg-[#0E2424] text-white text-xs font-bold hover:bg-[#163636] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Phone + Connection Type */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">Bangladeshi Mobile Number</label>
                  <button
                    type="button"
                    onClick={handleLookup}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0369A1] hover:underline cursor-pointer"
                  >
                    <History className="h-3 w-3" /> Check History
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#E87A14]"
                  />
                  <div className="flex bg-slate-100 p-1 rounded-xl shrink-0">
                    {(['Prepaid', 'Postpaid'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setConnectionType(t)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          connectionType === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Operator Chips */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-600">Select Operator (auto-detected by prefix)</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {OPERATORS.map((op) => {
                    const active = operator === op.name;
                    return (
                      <button
                        key={op.name}
                        type="button"
                        onClick={() => setOperator(op.name)}
                        className={`py-2 px-1 rounded-xl border text-[10px] font-bold transition-all cursor-pointer truncate ${
                          active ? 'shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                        style={
                          active
                            ? { backgroundColor: op.bg, borderColor: op.color, color: op.color }
                            : undefined
                        }
                      >
                        {op.name === 'Grameenphone' ? 'GP' : op.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recharge Type Tabs */}
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {(['Flexiload', 'Data Pack', 'Minute & Combo'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleTabChange(t)}
                    className={`py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    {t === 'Flexiload' ? <Zap className="h-3.5 w-3.5 text-[#E87A14]" /> : t === 'Data Pack' ? <Wifi className="h-3.5 w-3.5 text-[#0369A1]" /> : <Smartphone className="h-3.5 w-3.5 text-emerald-700" />}
                    <span>{t}</span>
                  </button>
                ))}
              </div>

              {/* Dynamic Selection */}
              {tab === 'Flexiload' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {QUICK_AMOUNTS.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setAmount(val);
                          setSelectedPackTitle(`Flexiload ৳${val}`);
                        }}
                        className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold font-mono cursor-pointer transition-colors ${
                          amount === val
                            ? 'border-[#E87A14] bg-[#FFF4E8] text-[#C96509]'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        ৳{val}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Custom Amount (৳10 – ৳10,000)</label>
                    <input
                      type="number"
                      min={10}
                      max={10000}
                      value={amount}
                      onChange={(e) => {
                        const v = Math.max(10, Number(e.target.value) || 10);
                        setAmount(v);
                        setSelectedPackTitle(`Flexiload ৳${v}`);
                      }}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-lg font-extrabold font-mono tabular-nums focus:outline-none focus:border-[#E87A14]"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(tab === 'Data Pack' ? DATA_PACKS : COMBO_PACKS).map((pk) => {
                    const active = selectedPackTitle === pk.title;
                    return (
                      <button
                        key={pk.id}
                        type="button"
                        onClick={() => {
                          setAmount(pk.amount);
                          setSelectedPackTitle(pk.title);
                        }}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? 'border-[#E87A14] bg-[#FFF4E8]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">{pk.title}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">{pk.subtitle}</p>
                        </div>
                        <span className="text-sm font-extrabold text-[#E87A14] tabular-nums shrink-0">
                          {formatBDT(pk.amount)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Payment Method */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-600">Pay With</p>
                <div className="grid grid-cols-4 gap-2">
                  {(['bKash', 'Nagad', 'Rocket', 'Card'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2 rounded-lg border text-xs font-bold cursor-pointer ${
                        paymentMethod === m
                          ? 'border-[#0E2424] bg-[#0E2424] text-white'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl text-white text-sm font-bold cursor-pointer transition-opacity disabled:opacity-60"
                style={{ backgroundColor: activeOp.color }}
              >
                {submitting
                  ? 'Processing Demo Recharge...'
                  : `Recharge ${formatBDT(amount)} to ${activeOp.name}`}
              </button>
              <p className="text-[10px] text-center text-slate-500">
                Note: Live telecom operator APIs are not linked in this demo environment. Transactions record an instant simulated receipt.
              </p>
            </form>
          )}

          {history && (
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <p className="text-xs font-bold text-slate-800">Recent Recharges for {phone}</p>
              {history.length === 0 ? (
                <p className="text-xs text-slate-500">No previous recharges for this number.</p>
              ) : (
                history.slice(0, 5).map((r) => (
                  <div key={r.id} className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between text-xs">
                    <span>
                      <strong>{r.operator}</strong> · {r.packTitle} ({r.trxId})
                    </span>
                    <span className="font-bold text-emerald-700 tabular-nums">{formatBDT(r.amount)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
