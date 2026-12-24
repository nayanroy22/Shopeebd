import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Heart,
  LogOut,
  MapPin,
  Package,
  Pill,
  Printer,
  ShoppingBag,
  Smartphone,
  Truck,
  User,
  X,
} from 'lucide-react';
import { formatBDT, formatShortDate } from './Formatters';
import { ProductVisual } from './ProductVisual';
import type {
  CustomerSessionUser,
  MobileRecharge,
  Order,
  OrderStatus,
  PrescriptionRequest,
  PrintJob,
  Product,
} from '../types';

interface CustomerDashboardModalProps {
  open: boolean;
  initialTab?: 'overview' | 'orders' | 'rx' | 'prints' | 'recharges' | 'wishlist' | 'profile';
  token: string | null;
  user: CustomerSessionUser | null;
  allProducts: Product[];
  wishlistIds: string[];
  onClose: () => void;
  onAuthChange: (token: string | null, user: CustomerSessionUser | null) => void;
  onOpenProduct: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenRecharge: () => void;
}

const TRACK_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

function getStepIndex(status: OrderStatus): number {
  if (status === 'Calling') return 0;
  if (status === 'Cancelled' || status === 'Returned') return -1;
  return TRACK_STEPS.indexOf(status);
}

export function CustomerDashboardModal({
  open,
  initialTab = 'overview',
  token,
  user,
  allProducts,
  wishlistIds,
  onClose,
  onAuthChange,
  onOpenProduct,
  onAddToCart,
  onToggleWishlist,
  onOpenRecharge,
}: CustomerDashboardModalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Auth forms
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCity, setRegCity] = useState('Dhaka');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Dashboard data
  const [orders, setOrders] = useState<Order[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionRequest[]>([]);
  const [printJobs, setPrintJobs] = useState<PrintJob[]>([]);
  const [recharges, setRecharges] = useState<MobileRecharge[]>([]);
  const [dashLoading, setDashLoading] = useState(false);

  // Profile editor
  const [profName, setProfName] = useState('');
  const [profEmail, setProfEmail] = useState('');
  const [profCity, setProfCity] = useState('Dhaka');
  const [profAddress, setProfAddress] = useState('');
  const [profMsg, setProfMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setAuthError(null);
      setProfMsg(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (user) {
      setProfName(user.name);
      setProfEmail(user.email || '');
      setProfCity(user.city || 'Dhaka');
      setProfAddress(user.address || '');
    }
  }, [user]);

  useEffect(() => {
    if (!open || !token) return;
    let active = true;
    setDashLoading(true);
    fetch('/api/customer/dashboard', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          onAuthChange(null, null);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        setOrders(data.orders || []);
        setPrescriptions(data.prescriptions || []);
        setPrintJobs(data.printJobs || []);
        setRecharges(data.recharges || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setDashLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, token, onAuthChange]);

  const wishlistProducts = useMemo(
    () => allProducts.filter((p) => wishlistIds.includes(p.id)),
    [allProducts, wishlistIds],
  );

  if (!open) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Could not sign in.');
        return;
      }
      onAuthChange(data.token, data.user);
      setPassword('');
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          phone: regPhone.trim(),
          email: regEmail.trim(),
          city: regCity,
          address: regAddress.trim(),
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Could not create account.');
        return;
      }
      onAuthChange(data.token, data.user);
      setRegPassword('');
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setProfMsg(null);
    const res = await fetch('/api/customer/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: profName.trim(),
        email: profEmail.trim(),
        city: profCity,
        address: profAddress.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      onAuthChange(token, data.user);
      setProfMsg('Profile updated successfully.');
    } else {
      setProfMsg(data.error || 'Could not update profile.');
    }
  };

  const totalSpent = orders.reduce((s, o) => s + o.total, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-soft-in">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#0E2424] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-10 w-10 rounded-xl bg-[#E87A14] flex items-center justify-center font-extrabold text-sm shrink-0">
              {user ? user.name.slice(0, 1).toUpperCase() : <User className="h-5 w-5" />}
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate">
                {user ? `Welcome, ${user.name}` : 'My ShoppeeBD Account'}
              </h2>
              <p className="text-[11px] text-white/75 truncate">
                {user
                  ? `${user.phone} · ${user.city}`
                  : 'Track orders, view Rx quotes, print jobs, recharges & wishlist'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => onAuthChange(null, null)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close account"
              className="h-8 w-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Auth View */}
        {!user || !token ? (
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5 rounded-2xl bg-[#FFF8F1] border border-amber-200/80 p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900">One Account for Every Service</h3>
              <ul className="space-y-3 text-xs text-slate-700">
                <li className="flex items-start gap-2.5">
                  <Truck className="h-4 w-4 text-[#E87A14] shrink-0 mt-0.5" />
                  <span>Live step-by-step order tracking across ShoppeeBD Express &amp; 6 couriers.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Pill className="h-4 w-4 text-[#0369A1] shrink-0 mt-0.5" />
                  <span>View uploaded prescriptions &amp; accept pharmacist price quotations.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Printer className="h-4 w-4 text-[#4338CA] shrink-0 mt-0.5" />
                  <span>Track photocopy &amp; photo print uploads in real time.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Smartphone className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>Instant Flexiload, Data Pack &amp; Combo recharge receipts.</span>
                </li>
              </ul>
              <p className="text-[11px] text-amber-900/80 pt-2 border-t border-amber-200/60">
                Tip: Register using the same phone number you ordered with (e.g. <span className="font-mono font-bold">01792250709</span>) to view all your past orders automatically.
              </p>
            </div>

            <div className="md:col-span-7 space-y-4">
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); setAuthError(null); }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('register'); setAuthError(null); }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authMode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number or Email</label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="017XXXXXXXX or you@email.com"
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
                    />
                  </div>
                  {authError && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">{authError}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'Signing In...' : 'Sign In to Dashboard'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="e.g. Nusrat Jahan"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                      <input
                        type="tel"
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#E87A14]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Optional)</label>
                      <input
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="you@email.com"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                      <select
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                      >
                        <option value="Dhaka">Dhaka</option>
                        <option value="Chattogram">Chattogram</option>
                        <option value="Sylhet">Sylhet</option>
                        <option value="Rajshahi">Rajshahi</option>
                        <option value="Khulna">Khulna</option>
                        <option value="Barishal">Barishal</option>
                        <option value="Rangpur">Rangpur</option>
                        <option value="Mymensingh">Mymensingh</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Address</label>
                    <input
                      type="text"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder="House, road, area..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Password (6+ chars)</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Create a secure password"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#E87A14]"
                    />
                  </div>
                  {authError && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">{authError}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-lg bg-[#0E2424] hover:bg-[#163636] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'Creating Account...' : 'Create Free Account'}
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          /* Authenticated Dashboard */
          <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
            {/* Sidebar Tabs */}
            <nav className="md:w-52 bg-[#F8F9FA] border-b md:border-b-0 md:border-r border-slate-200 p-3 flex md:flex-col gap-1 overflow-x-auto shrink-0">
              {[
                { id: 'overview', label: 'Overview', icon: Package },
                { id: 'orders', label: `My Orders (${orders.length})`, icon: ShoppingBag },
                { id: 'rx', label: `Rx Quotes (${prescriptions.length})`, icon: Pill },
                { id: 'prints', label: `Print Jobs (${printJobs.length})`, icon: Printer },
                { id: 'recharges', label: `Recharges (${recharges.length})`, icon: Smartphone },
                { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
                { id: 'profile', label: 'Profile & Address', icon: MapPin },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id as typeof tab)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#FFF4E8] text-[#C96509] border border-amber-200/80'
                        : 'text-slate-600 hover:bg-slate-200/60'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 thin-scroll">
              {dashLoading ? (
                <p className="text-sm text-slate-500 py-10 text-center">Loading your account...</p>
              ) : tab === 'overview' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-[11px] font-semibold text-slate-500">Total Orders</p>
                      <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{orders.length}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-[11px] font-semibold text-slate-500">Total Spent</p>
                      <p className="text-2xl font-extrabold text-[#E87A14] mt-1 tabular-nums">{formatBDT(totalSpent)}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-[11px] font-semibold text-slate-500">Print / Rx Jobs</p>
                      <p className="text-2xl font-extrabold text-[#0369A1] mt-1 tabular-nums">
                        {prescriptions.length + printJobs.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-[11px] font-semibold text-slate-500">Recharges</p>
                      <p className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{recharges.length}</p>
                    </div>
                  </div>

                  {orders.length > 0 ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900">Latest Order Tracking</h3>
                        <button
                          type="button"
                          onClick={() => setTab('orders')}
                          className="text-xs font-semibold text-[#E87A14] hover:underline cursor-pointer"
                        >
                          View all →
                        </button>
                      </div>
                      <OrderTrackingCard order={orders[0]} />
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-8 text-center space-y-2">
                      <p className="text-sm font-bold text-slate-800">No orders yet</p>
                      <p className="text-xs text-slate-500">
                        Place an order using phone <strong className="font-mono">{user.phone}</strong> and live tracking will appear here.
                      </p>
                    </div>
                  )}
                </div>
              ) : tab === 'orders' ? (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">My Orders &amp; Live Tracking</h3>
                  {orders.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">No orders found for {user.phone}.</p>
                  ) : (
                    orders.map((o) => <OrderTrackingCard key={o.id} order={o} />)
                  )}
                </div>
              ) : tab === 'rx' ? (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">My Prescriptions &amp; Price Quotes</h3>
                  {prescriptions.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">No prescription uploads yet.</p>
                  ) : (
                    prescriptions.map((rx) => (
                      <div key={rx.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#0369A1]">{rx.refNo}</span>
                          <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0369A1] font-semibold">
                            {rx.status}
                          </span>
                        </div>
                        <p className="text-slate-600">
                          {rx.requestedProductName || rx.fileName} · {formatShortDate(rx.createdAt)}
                        </p>
                        {rx.quoteTotal > 0 && (
                          <p className="font-bold text-slate-900 tabular-nums">
                            Pharmacist Quote: {formatBDT(rx.quoteTotal)}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              ) : tab === 'prints' ? (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">My Print &amp; Photography Jobs</h3>
                  {printJobs.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">No print file uploads yet.</p>
                  ) : (
                    printJobs.map((j) => (
                      <div key={j.id} className="rounded-xl border border-slate-200 p-4 text-xs flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className="font-mono font-bold text-[#4338CA]">{j.jobNo} · {j.jobType}</p>
                          <p className="text-slate-700 font-medium">{j.fileName}</p>
                          <p className="text-slate-500">
                            {j.paperSize} · {j.printMode} · {j.pages}p × {j.copies} {j.orderNo ? `· Order ${j.orderNo}` : ''}
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-[#312E81] font-semibold">
                            {j.status}
                          </span>
                          <p className="font-bold text-slate-900 tabular-nums">{formatBDT(j.estimatedTotal)}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : tab === 'recharges' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">My Mobile Recharges &amp; Data Packs</h3>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenRecharge();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-xs font-bold cursor-pointer"
                    >
                      + New Recharge
                    </button>
                  </div>
                  {recharges.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">No mobile recharge transactions yet.</p>
                  ) : (
                    recharges.map((r) => (
                      <div key={r.id} className="rounded-xl border border-slate-200 p-4 text-xs flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900">{r.operator} · {r.packTitle}</p>
                          <p className="text-slate-500 font-mono">
                            {r.phone} · {r.trxId} · {formatShortDate(r.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-extrabold text-emerald-700 tabular-nums">{formatBDT(r.amount)}</p>
                          <p className="text-[10px] text-slate-500">{r.paymentMethod} · {r.status}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : tab === 'wishlist' ? (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Saved Wishlist</h3>
                  {wishlistProducts.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">Your wishlist is empty.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {wishlistProducts.map((p) => (
                        <div key={p.id} className="rounded-xl border border-slate-200 p-3 flex gap-3 items-center">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenProduct(p.id);
                            }}
                            className="h-16 w-16 rounded-lg bg-[#FAFAF8] overflow-hidden shrink-0 cursor-pointer"
                          >
                            <ProductVisual image={p.image} visualKey={p.visualKey} alt={p.name} fit={p.image ? 'cover' : 'contain'} className="w-full h-full" />
                          </button>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenProduct(p.id);
                              }}
                              className="text-left text-xs font-bold text-slate-900 hover:text-[#E87A14] line-clamp-2 cursor-pointer"
                            >
                              {p.name}
                            </button>
                            <p className="text-xs font-bold text-[#E87A14] tabular-nums mt-0.5">{formatBDT(p.price)}</p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <button
                                type="button"
                                onClick={() => onAddToCart(p)}
                                className="px-2.5 py-1 rounded bg-[#E87A14] text-white text-[10px] font-bold cursor-pointer"
                              >
                                Add to Cart
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleWishlist(p.id)}
                                className="text-[10px] font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} className="max-w-md space-y-3.5">
                  <h3 className="text-sm font-bold text-slate-900">Profile &amp; Default Delivery Address</h3>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={profName}
                      onChange={(e) => setProfName(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={profEmail}
                      onChange={(e) => setProfEmail(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                    <select
                      value={profCity}
                      onChange={(e) => setProfCity(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                    >
                      <option value="Dhaka">Dhaka</option>
                      <option value="Chattogram">Chattogram</option>
                      <option value="Sylhet">Sylhet</option>
                      <option value="Rajshahi">Rajshahi</option>
                      <option value="Khulna">Khulna</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Default Address</label>
                    <textarea
                      rows={3}
                      value={profAddress}
                      onChange={(e) => setProfAddress(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  {profMsg && <p className="text-xs font-semibold text-emerald-700">{profMsg}</p>}
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#0E2424] hover:bg-[#163636] text-white text-xs font-bold cursor-pointer"
                  >
                    Save Changes
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function OrderTrackingCard({ order }: { order: Order }) {
  const stepIdx = getStepIndex(order.status);
  return (
    <div className="rounded-xl border border-slate-200 p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono text-xs font-bold text-[#E87A14]">{order.orderNo}</span>
          <span className="text-[11px] text-slate-400 ml-2">{formatShortDate(order.createdAt)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-bold text-slate-800">
            {order.status}
          </span>
          <span className="text-xs font-extrabold text-slate-900 tabular-nums">{formatBDT(order.total)}</span>
        </div>
      </div>

      {/* Visual Step Timeline */}
      {stepIdx >= 0 ? (
        <div className="grid grid-cols-5 gap-1 pt-1">
          {TRACK_STEPS.map((st, idx) => {
            const done = idx <= stepIdx;
            return (
              <div key={st} className="text-center space-y-1">
                <div className="flex items-center">
                  <div className={`h-1.5 flex-1 rounded-full ${idx === 0 ? 'opacity-0' : idx <= stepIdx ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                  <span
                    className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 ${
                      done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-2.5 w-2.5" />}
                  </span>
                  <div className={`h-1.5 flex-1 rounded-full ${idx === TRACK_STEPS.length - 1 ? 'opacity-0' : idx < stepIdx ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                </div>
                <p className={`text-[10px] font-semibold ${done ? 'text-emerald-700' : 'text-slate-400'}`}>{st}</p>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          Order status: {order.status}
        </p>
      )}

      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <span>
          {order.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}
        </span>
        <span className="font-mono">
          {order.courier ? `${order.courier.replace(/_/g, ' ')} ` : ''}
          {order.trackingCode ? `· ${order.trackingCode}` : ''}
        </span>
      </div>
    </div>
  );
}
