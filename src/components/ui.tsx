import React from 'react';
import { AlertCircle, Info, RefreshCw } from 'lucide-react';
import type { FeeDetailsSummary } from '../types/dhi';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all duration-200 dark:border-slate-800/90 dark:bg-[#131926] ${className}`}
  >
    {children}
  </div>
);

export const CardHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}> = ({ title, subtitle, action, icon }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800/80">
    <div className="flex items-center gap-3">
      {icon && (
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
          {icon}
        </div>
      )}
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
    </div>
    {action && <div>{action}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  tone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';
}> = ({ label, value, sublabel, icon, tone = 'indigo' }) => {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/20',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/20',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/20',
    rose: 'bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-500/20',
    slate: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  };

  return (
    <Card className="p-3.5 hover:-translate-y-0.5 hover:shadow-md dark:hover:border-slate-700 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1.5 truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {value}
          </p>
          {sublabel && <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">{sublabel}</p>}
        </div>
        {icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
};

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';
}> = ({ children, tone = 'slate' }) => {
  const styles = {
    indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
    amber: 'bg-amber-50 text-amber-700 ring-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
    rose: 'bg-rose-50 text-rose-700 ring-rose-200/70 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30',
    slate: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[tone]}`}
    >
      {children}
    </span>
  );
};

export const PageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-3 animate-fade-up">
    <div>
      <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">{title}</h1>
      {description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

export const SkeletonCard: React.FC<{ lines?: number }> = ({ lines = 3 }) => (
  <Card className="p-5">
    <div className="animate-pulse space-y-3">
      <div className="h-4 w-1/3 rounded-lg bg-slate-200 dark:bg-slate-800" />
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-3 rounded-lg bg-slate-100 dark:bg-slate-800/70"
          style={{ width: `${90 - i * 14}%` }}
        />
      ))}
    </div>
  </Card>
);

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="space-y-4 animate-fade-in">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <SkeletonCard lines={2} />
      <SkeletonCard lines={2} />
      <SkeletonCard lines={2} />
    </div>
    <p className="text-center text-xs font-medium text-slate-400 dark:text-slate-500">{label}</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  icon?: React.ReactNode;
}> = ({ title, description, icon }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/70 px-6 py-12 text-center dark:border-slate-800 dark:bg-[#131926]/60">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
      {icon ?? <Info className="h-5 w-5" />}
    </div>
    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</p>
    {description && <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">{description}</p>}
  </div>
);

export const ErrorBanner: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
    <div className="flex items-center gap-2.5">
      <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
      <span>{message}</span>
    </div>
    {onRetry && (
      <button
        onClick={onRetry}
        className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-medium text-white hover:bg-rose-700"
      >
        Try again
      </button>
    )}
  </div>
);

export const SyncButton: React.FC<{
  isFetching?: boolean;
  onRefresh: () => void;
  label?: string;
}> = ({ isFetching, onRefresh, label = 'Refresh' }) => (
  <button
    onClick={onRefresh}
    disabled={isFetching}
    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:bg-slate-50 active:scale-95 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
  >
    <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-indigo-500' : ''}`} />
    <span>{isFetching ? 'Updating...' : label}</span>
  </button>
);

export function formatCurrency(amount: number | undefined | null, currency = 'INR'): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency || 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateAttendanceMargin(
  present: number,
  taken: number,
  threshold = 75
): { status: 'safe' | 'borderline' | 'shortage'; text: string } {
  const safeThreshold = threshold > 0 && threshold < 100 ? threshold : 75;
  if (!taken || taken <= 0) {
    return { status: 'safe', text: 'No classes logged yet' };
  }
  const pct = (present / taken) * 100;
  if (pct >= safeThreshold) {
    const canSkip = Math.floor((100 * present) / safeThreshold - taken);
    if (canSkip <= 0) {
      return { status: 'borderline', text: "Don't miss next class" };
    }
    return {
      status: 'safe',
      text: `Can skip ${canSkip} ${canSkip === 1 ? 'class' : 'classes'}`,
    };
  }
  const denom = 100 - safeThreshold;
  const needed = denom > 0 ? Math.ceil((safeThreshold * taken - 100 * present) / denom) : 0;
  return {
    status: 'shortage',
    text: `Attend next ${Math.max(1, needed)} ${needed === 1 ? 'class' : 'classes'} for ${safeThreshold}%`,
  };
}

export function formatFieldLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getCurrentSemesterFee(
  feeSummary?: FeeDetailsSummary,
  activeTermNumber?: string
): { label: string; payable: number; paid: number; balance: number } {
  const termNum = activeTermNumber || feeSummary?.termNumber;
  const termEntry = feeSummary?.termwiseFeeDetailsList?.find(
    (t) => String(t.termNumber) === String(termNum)
  );
  if (termEntry) {
    return {
      label: `Sem ${termEntry.termNumber}`,
      payable: termEntry.payableAmount ?? 0,
      paid: termEntry.paidAmount ?? 0,
      balance: termEntry.balance ?? 0,
    };
  }
  return {
    label: feeSummary?.termName || (termNum ? `Sem ${termNum}` : 'Current Sem'),
    payable: feeSummary?.currentYearPayable ?? 0,
    paid: feeSummary?.currentYearPaidAmount ?? 0,
    balance: feeSummary?.currentYearBalance ?? feeSummary?.totalBalance ?? 0,
  };
}
