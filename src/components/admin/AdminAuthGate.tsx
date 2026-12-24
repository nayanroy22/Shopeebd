import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import type { AdminUser, SecurityLayer } from '../../types';

interface AdminAuthGateProps {
  onAuthenticated: (token: string, user: AdminUser) => void;
  onBackToStore: () => void;
}

interface AuthStatus {
  claimed: boolean;
  envConfigured: boolean;
  pinEnabled: boolean;
  emailHint?: string;
  securityLayers: SecurityLayer[];
}

export function AdminAuthGate({ onAuthenticated, onBackToStore }: AdminAuthGateProps) {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [name, setName] = useState('Mohammad Ashikul Islam');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((data: AuthStatus) => {
        setStatus(data);
        if (data.emailHint) setEmail(data.emailHint);
      })
      .catch(() => setError('Unable to reach authentication service.'));
  }, []);

  const isSetupMode = status !== null && !status.claimed && !status.envConfigured;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const endpoint = isSetupMode ? '/api/admin/auth/claim' : '/api/admin/auth/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
        <BrandMark compact />
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Storefront
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {/* Left: 6 Protection Layers */}
          <div className="lg:col-span-6 bg-[#0E2424] text-white p-7 sm:p-9 flex flex-col justify-between space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-semibold mb-3">
                <ShieldCheck className="h-4 w-4" />
                <span>6-Layer Admin Panel Protection</span>
              </div>
              <h1 className="text-2xl font-bold leading-snug">
                Secured Operations Console
              </h1>
              <p className="text-xs text-white/70 mt-2 leading-relaxed">
                Access to orders, AI calling scripts, courier fraud checks, and landing page publishing is protected by six server-enforced safeguards.
              </p>
            </div>

            <div className="space-y-3">
              {(status?.securityLayers || []).map((layer) => (
                <div key={layer.id} className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">
                      Layer {layer.layerNumber}. {layer.name}
                    </p>
                    <p className="text-[11px] text-white/65 leading-snug mt-0.5">
                      {layer.description}
                    </p>
                  </div>
                </div>
              ))}
              {!status && (
                <p className="text-xs text-white/60">Checking protection policies...</p>
              )}
            </div>
          </div>

          {/* Right: First-Run Claim or Login Form */}
          <div className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-center">
            <div className="mb-6">
              <div className="h-10 w-10 rounded-xl bg-[#FFF4E8] text-[#E87A14] flex items-center justify-center mb-3">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                {isSetupMode ? 'First-Run Admin Setup' : 'Admin Sign In'}
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {isSetupMode
                  ? 'Claim this workspace by creating the Super Admin password (hashed on the server). This locks once submitted.'
                  : status?.envConfigured
                    ? 'Enter your configured master passcode to unlock the console.'
                    : 'Sign in with your Super Admin credentials to continue.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {isSetupMode && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Admin Email</label>
                <input
                  type="email"
                  required={!status?.envConfigured}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@shoppeebd.com"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {status?.envConfigured ? 'Master Passcode' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={isSetupMode ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSetupMode ? 'Minimum 6 characters' : 'Enter password'}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#E87A14]"
                />
              </div>

              {(isSetupMode || status?.pinEnabled) && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isSetupMode ? 'Optional 6-Digit Security PIN (Layer 4)' : '6-Digit Security PIN'}
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    required={!isSetupMode && Boolean(status?.pinEnabled)}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-mono tracking-widest focus:outline-none focus:border-[#E87A14]"
                  />
                </div>
              )}

              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !status}
                className="w-full py-2.5 rounded-lg bg-[#E87A14] hover:bg-[#C96509] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? 'Verifying...'
                  : isSetupMode
                    ? 'Create Admin & Enter Console'
                    : 'Sign In Securely'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
