import type { CallStatus, OrderStatus } from '../types';

export function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatRelative(iso: string): string {
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay === 1) return '1 day ago';
  if (diffDay < 14) return `${diffDay} days ago`;
  return formatShortDate(iso);
}

export function orderStatusStyle(status: OrderStatus): string {
  switch (status) {
    case 'Confirmed':
    case 'Delivered':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Processing':
    case 'Shipped':
    case 'Calling':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Cancelled':
    case 'Returned':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export function callStatusStyle(status: CallStatus): string {
  switch (status) {
    case 'Confirmed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Cancelled':
    case 'Failed':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Calling':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Waiting':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export const HERO_BANNER_IMG = '/src/assets/images/hero_organic_banner_1798096245819.jpg';
export const WILD_HONEY_IMG = '/src/assets/images/hero_wild_honey_1798096246354.jpg';
