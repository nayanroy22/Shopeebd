import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Calculator,
  Clock,
  ExternalLink,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  PhoneCall,
  Pill,
  Plug,
  Printer,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { AdminAuthGate } from './AdminAuthGate';
import { AICallingAgentView } from './AICallingAgentView';
import { FraudCheckerView } from './FraudCheckerView';
import { AIChatInboxView } from './AIChatInboxView';
import { LandingPageBuilderView } from './LandingPageBuilderView';
import { PrescriptionsAdminView } from './PrescriptionsAdminView';
import { DigitalOpsAdminView } from './DigitalOpsAdminView';
import {
  BlockedCustomersView,
  CouponsView,
  CustomersView,
  IncompleteCheckoutsView,
  IntegrationsView,
  OrdersView,
  OverviewDashboardView,
  POSView,
  ProductsCatalogView,
  SecurityCenterView,
} from './AdminOperationsViews';
import type { AdminUser, StoreSnapshot } from '../../types';

interface AdminShellProps {
  onBackToStore: () => void;
  onPreviewLanding: (slug: string) => void;
}

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Advanced',
    items: [
      { id: 'ai-chat', label: 'AI Chat', icon: MessageSquare },
      { id: 'ai-calling', label: 'AI Calling Agent', icon: PhoneCall },
      { id: 'rx-quotes', label: 'Prescriptions & Quotes', icon: Pill },
      { id: 'digital-ops', label: 'Print Jobs & Recharges', icon: Printer },
      { id: 'integrations', label: 'Integrations', icon: Plug },
      { id: 'fraud-checker', label: 'Fraud Checker', icon: ShieldAlert },
      { id: 'incomplete', label: 'Incomplete Checkouts', icon: Clock },
      { id: 'landing-pages', label: 'Landing Page Builder', icon: LayoutTemplate },
      { id: 'security', label: 'Security (6-Layer)', icon: ShieldCheck },
    ],
  },
  {
    title: 'Catalog',
    items: [{ id: 'products', label: 'Products & Inventory', icon: Package }],
  },
  {
    title: 'Sales',
    items: [
      { id: 'orders', label: 'Orders', icon: ShoppingCart },
      { id: 'pos', label: 'POS', icon: Calculator },
      { id: 'customers', label: 'Customers', icon: Users },
      { id: 'blocked', label: 'Blocked Customers', icon: Ban },
      { id: 'coupons', label: 'Coupons', icon: Tag },
    ],
  },
];

const TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  'ai-chat': 'AI Chat',
  'ai-calling': 'AI Calling Agent',
  'rx-quotes': 'Prescriptions & Price Quotations',
  'digital-ops': 'Print Jobs & Mobile Recharges',
  integrations: 'Integrations',
  'fraud-checker': 'Fraud Checker',
  incomplete: 'Incomplete Checkouts',
  'landing-pages': 'Landing Page Builders',
  security: '6-Layer Security Center',
  products: 'Products & Inventory',
  orders: 'Orders',
  pos: 'Point of Sale',
  customers: 'Customers',
  blocked: 'Blocked Customers',
  coupons: 'Coupons',
};

export function AdminShell({ onBackToStore, onPreviewLanding }: AdminShellProps) {
  // Held strictly in React memory (never persisted to localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [snapshot, setSnapshot] = useState<StoreSnapshot | null>(null);
  const [section, setSection] = useState<string>('ai-calling');
  const [mobileNav, setMobileNav] = useState(false);
  const [prefillOrderNo, setPrefillOrderNo] = useState<string | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);

  const adminFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) headers.set('Authorization', `Bearer ${token}`);
      const res = await fetch(url, { ...init, headers });
      if (res.status === 401) {
        setToken(null);
        setUser(null);
      }
      return res;
    },
    [token],
  );

  const refreshSnapshot = useCallback(async () => {
    if (!token) return;
    setLoadError(null);
    try {
      const res = await adminFetch('/api/admin/snapshot');
      if (!res.ok) {
        setLoadError('Could not load admin data.');
        return;
      }
      const data = (await res.json()) as StoreSnapshot;
      setSnapshot(data);
    } catch {
      setLoadError('Network error loading admin console.');
    }
  }, [token, adminFetch]);

  useEffect(() => {
    if (token) {
      refreshSnapshot();
    }
  }, [token, refreshSnapshot]);

  // Poll inbox lightly when viewing AI Chat
  useEffect(() => {
    if (!token || section !== 'ai-chat') return;
    const t = window.setInterval(refreshSnapshot, 6000);
    return () => window.clearInterval(t);
  }, [token, section, refreshSnapshot]);

  if (!token || !user) {
    return (
      <AdminAuthGate
        onAuthenticated={(newToken, authUser) => {
          setToken(newToken);
          setUser(authUser);
        }}
        onBackToStore={onBackToStore}
      />
    );
  }

  const jumpToCallOrder = (orderNo: string) => {
    setPrefillOrderNo(orderNo);
    setSection('ai-calling');
  };

  const jumpToCallPhone = (phone: string) => {
    const matched = snapshot?.orders.find((o) => o.phone === phone);
    setPrefillOrderNo(matched?.orderNo);
    setSection('ai-calling');
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setSnapshot(null);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64">
      <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between shrink-0">
        <button type="button" onClick={() => setSection('dashboard')} className="cursor-pointer">
          <BrandMark compact />
        </button>
        <button
          type="button"
          onClick={() => setMobileNav(false)}
          className="lg:hidden h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 thin-scroll">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 text-[11px] font-semibold text-slate-400 mb-1.5">{group.title}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                const unread =
                  item.id === 'ai-chat'
                    ? (snapshot?.chats.reduce((s, c) => s + c.unreadCount, 0) ?? 0)
                    : item.id === 'rx-quotes'
                      ? (snapshot?.prescriptions?.filter((p) => p.status === 'Pending Review').length ?? 0)
                      : item.id === 'digital-ops'
                        ? (snapshot?.printJobs?.filter((j) => j.status === 'Pending').length ?? 0)
                        : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileNav(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FFF4E8] text-[#C96509] font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {unread > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#E87A14] text-white text-[10px] font-bold tabular-nums">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-100 space-y-1 shrink-0">
        <button
          type="button"
          onClick={onBackToStore}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <ExternalLink className="h-4 w-4" />
          View Storefront
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Lock &amp; Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileNav(false)} />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNav(true)}
              className="lg:hidden h-9 w-9 rounded-lg hover:bg-slate-100 flex items-center justify-center shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {TITLES[section] || 'Admin Panel'}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {snapshot && (
              <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                {snapshot.callingSettings.autoCallEnabled ? 'Auto-Call Active' : 'Auto-Call Paused'}
              </span>
            )}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <span className="h-8 w-8 rounded-full bg-[#0E2424] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden md:block text-xs font-semibold text-slate-800 whitespace-nowrap">
                {user.name}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1380px] w-full mx-auto">
          {loadError && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {loadError}
            </div>
          )}

          {!snapshot ? (
            <div className="py-16 text-center text-sm text-slate-500">Loading workspace...</div>
          ) : section === 'ai-calling' ? (
            <AICallingAgentView
              calls={snapshot.calls}
              orders={snapshot.orders}
              settings={snapshot.callingSettings}
              prefillOrderNo={prefillOrderNo}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
            />
          ) : section === 'fraud-checker' ? (
            <FraudCheckerView
              history={snapshot.fraudHistory}
              dailyChecks={snapshot.dailyFraudChecks}
              dailyLimit={snapshot.dailyFraudLimit}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
            />
          ) : section === 'ai-chat' ? (
            <AIChatInboxView
              chats={snapshot.chats}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onJumpToCall={jumpToCallPhone}
            />
          ) : section === 'rx-quotes' ? (
            <PrescriptionsAdminView
              prescriptions={snapshot.prescriptions || []}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
            />
          ) : section === 'digital-ops' ? (
            <DigitalOpsAdminView
              printJobs={snapshot.printJobs || []}
              recharges={snapshot.recharges || []}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
            />
          ) : section === 'landing-pages' ? (
            <LandingPageBuilderView
              landingPages={snapshot.landingPages}
              products={snapshot.products}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onPreviewLive={onPreviewLanding}
            />
          ) : section === 'dashboard' ? (
            <OverviewDashboardView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          ) : section === 'orders' ? (
            <OrdersView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          ) : section === 'products' ? (
            <ProductsCatalogView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          ) : section === 'pos' ? (
            <POSView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          ) : section === 'integrations' ? (
            <IntegrationsView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          ) : section === 'incomplete' ? (
            <IncompleteCheckoutsView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          ) : section === 'coupons' ? (
            <CouponsView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          ) : section === 'blocked' ? (
            <BlockedCustomersView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          ) : section === 'customers' ? (
            <CustomersView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          ) : (
            <SecurityCenterView
              snapshot={snapshot}
              adminFetch={adminFetch}
              onRefresh={refreshSnapshot}
              onNavigate={setSection}
              onCallOrder={jumpToCallOrder}
            />
          )}
        </main>
      </div>
    </div>
  );
}
