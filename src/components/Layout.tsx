import React, { useMemo, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Compass,
  CreditCard,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  User,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { CollegeInfo, HelpDeskInfo, NotificationItem } from '../types/dhi';
import { BrandLogo } from './BrandLogo';
import { Badge } from './ui';

const NAV_ITEMS = [
  { to: '/', label: 'Home', mobileLabel: 'Home', icon: Home, end: true },
  { to: '/attendance', label: 'Attendance', mobileLabel: 'Attend', icon: ClipboardCheck },
  { to: '/timetable', label: 'Schedule', mobileLabel: 'Schedule', icon: Calendar },
  { to: '/academics', label: 'Academics', mobileLabel: 'Marks', icon: BookOpen },
  { to: '/fees', label: 'Fees & Receipts', mobileLabel: 'Fees', icon: CreditCard },
  { to: '/services', label: 'Campus Services', mobileLabel: 'Services', icon: Compass },
  { to: '/profile', label: 'Profile', mobileLabel: 'Profile', icon: User },
];

const MOBILE_BAR_ITEMS = NAV_ITEMS.slice(0, 5);

export const Layout: React.FC = () => {
  const { user, activeContext, setActiveTerm, signOut, refreshAllCache } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: collegeInfo } = useQuery({
    queryKey: ['college-info'],
    queryFn: () => apiRequest<CollegeInfo>('/backgroundimageconfig/header/collegeinfo'),
    enabled: !!user,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications-all', user?.id],
    queryFn: () => apiRequest<NotificationItem[]>(`/notifications/${user!.id}/STUDENT`),
    enabled: !!user?.id,
  });

  const { data: activeNotifications = [] } = useQuery({
    queryKey: ['notifications-active', user?.id],
    queryFn: () => apiRequest<NotificationItem[]>(`/notifications/active/${user!.id}/STUDENT`),
    enabled: !!user?.id,
  });

  const { data: helpDesk } = useQuery({
    queryKey: ['helpdesk-info'],
    queryFn: () => apiRequest<HelpDeskInfo>('/helpdesk/getinfo'),
    enabled: helpOpen,
  });

  const enrollmentTerms = useMemo(() => {
    const list = user?.courseEnrollmentDetails ?? [];
    if (list.length > 0) return list;
    if (!user) return [];
    return [
      {
        academicYear: user.academicYear,
        termNumber: user.termNumber,
        termName: user.termName || `Sem ${user.termNumber}`,
        scheme: user.scheme,
        section: user.section,
        deptId: user.deptId,
        degreeBatch: user.degreeBatch,
        current: true,
      },
    ];
  }, [user]);

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await refreshAllCache();
    } finally {
      setIsRefreshing(false);
    }
  };

  const unreadCount = activeNotifications.length || notifications.filter((n) => !n.viewed).length;
  const initials = (user?.name || 'ST')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="flex min-h-dvh w-full overflow-x-clip bg-slate-50 text-slate-900 dark:bg-[#0b0f19] dark:text-slate-100 lg:h-dvh lg:overflow-hidden">
      {/* Mobile drawer backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar — fixed height locked to viewport so Logout is always visible */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex h-dvh w-72 max-w-[85vw] shrink-0 flex-col border-r border-slate-200/80 bg-white transition-transform duration-200 dark:border-slate-800/90 dark:bg-[#101522] lg:static lg:h-full lg:w-64 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800/80">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size={38} />
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                VyasaPulse
              </div>
              <div className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {collegeInfo?.collegeName || 'S-VYASA Student'}
              </div>
            </div>
          </div>
          <button
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Semester Switcher */}
        {activeContext && (
          <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800/80">
            <label
              htmlFor="term-select"
              className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
            >
              Semester
            </label>
            <select
              id="term-select"
              value={`${activeContext.academicYear}|${activeContext.termNumber}`}
              onChange={(e) => {
                const [year, term] = e.target.value.split('|');
                const found = enrollmentTerms.find(
                  (t) => t.academicYear === year && t.termNumber === term
                );
                if (found) setActiveTerm(found);
              }}
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
            >
              {enrollmentTerms.map((t) => (
                <option
                  key={`${t.academicYear}-${t.termNumber}`}
                  value={`${t.academicYear}|${t.termNumber}`}
                >
                  {t.termName || `Sem ${t.termNumber}`} • {t.academicYear}
                  {t.current ? ' (Current)' : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Navigation Links — scrollable independently inside fixed sidebar */}
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `group flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 shadow-2xs dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 transition-transform group-hover:scale-105" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Student Card Footer — pinned at bottom of fixed sidebar */}
        <div className="shrink-0 border-t border-slate-100 p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] dark:border-slate-800/80">
          <div className="flex items-center gap-2.5 rounded-2xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-xs font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {user?.name}
              </div>
              <div className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {user?.usn}
              </div>
            </div>
          </div>
          <button
            onClick={signOut}
            className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-[0.99] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content — scrolls independently on desktop while sidebar stays pinned */}
      <div className="flex min-w-0 flex-1 flex-col pb-24 lg:h-full lg:overflow-y-auto lg:pb-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white/90 px-3.5 py-2.5 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0b0f19]/90 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Mobile compact brand */}
            <div className="min-w-0 sm:hidden">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  VyasaPulse
                </span>
                <Badge tone="indigo">{activeContext?.termName}</Badge>
              </div>
              <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {user?.usn} • Sec {activeContext?.section}
              </p>
            </div>

            {/* Desktop college header */}
            <div className="hidden min-w-0 sm:block">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {collegeInfo?.collegeName || 'S-VYASA Deemed to be University'}
                </span>
                <Badge tone="indigo">{activeContext?.termName}</Badge>
              </div>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user?.deptName || user?.deptId} • Section {activeContext?.section}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Refresh data"
              aria-label="Refresh data"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
            </button>

            <button
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </button>

            <button
              onClick={() => setHelpOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="University Help Desk"
              aria-label="University Help Desk"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <button
              onClick={() => setNotifOpen(true)}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Notices & Circulars"
              aria-label="Notices and Circulars"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 p-3.5 sm:p-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-slate-800 dark:bg-[#101522]/95 lg:hidden">
        {MOBILE_BAR_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition-colors active:scale-95 ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="truncate">{item.mobileLabel}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs animate-fade-in">
          <div className="flex h-dvh w-full max-w-md flex-col bg-white shadow-2xl dark:bg-[#131926]">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:px-5 sm:py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Circulars & Notices
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {notifications.length} announcements
                </p>
              </div>
              <button
                onClick={() => setNotifOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close notifications"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {notifications.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  You're all caught up!
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <Badge tone={n.category === 'UNIVERSITY_CIRCULAR' ? 'indigo' : 'amber'}>
                        {n.category === 'UNIVERSITY_CIRCULAR' ? 'Circular' : n.category || 'Notice'}
                      </Badge>
                      {n.createdAt && (
                        <span className="text-[11px] text-slate-400">
                          {new Date(n.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {n.notificationTitle || 'University Notice'}
                    </h4>
                    {n.notificationMessage && (
                      <div
                        className="mt-1.5 overflow-x-auto leading-relaxed text-slate-600 dark:text-slate-300"
                        dangerouslySetInnerHTML={{ __html: n.notificationMessage }}
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Help Desk Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#131926] sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                University Help Desk
              </h3>
              <button
                onClick={() => setHelpOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close help desk"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <p className="font-semibold text-slate-900 dark:text-white">
                {helpDesk?.organizationName || 'S-VYASA Deemed to be University'}
              </p>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Support Emails</p>
                <p className="mt-1 break-all text-xs font-medium text-slate-800 dark:text-slate-200">
                  {helpDesk?.email?.join(', ') || 'Loading...'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Phone</p>
                <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                  {helpDesk?.contactNo?.join(', ') || 'Loading...'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
