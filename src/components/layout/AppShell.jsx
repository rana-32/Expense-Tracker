import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  Wallet,
  HandCoins,
  ChartPie,
  Trash2,
  Settings,
  Sun,
  Moon,
  Monitor,
  Menu,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTracker } from '../../hooks/useTracker.js';
import { useTheme } from '../../hooks/useTheme.js';
import { formatCurrency } from '../../lib/format.js';
import { computeTotals } from '../../lib/analytics.js';
import logo from '../../assets/et-logo.png';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/income', label: 'Money Received', icon: Wallet, shortLabel: 'Received' },
  { to: '/debt', label: 'Debt & Lending', icon: HandCoins, shortLabel: 'Debts' },
  { to: '/analytics', label: 'Analytics', icon: ChartPie },
  { to: '/trash', label: 'Trash', icon: Trash2, shortLabel: 'Trash' },
  { to: '/settings', label: 'Settings', icon: Settings },
];

// The bottom bar is narrow, so only primary destinations live there. Debt,
// Analytics, Trash and Settings stay reachable from the hamburger menu.
const TAB_BAR_ITEMS = NAV_ITEMS.filter((item) => item.to !== '/settings' && item.to !== '/trash');

function Brand({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src={logo}
        alt="Expense Tracker logo"
        width={32}
        height={32}
        className="h-8 w-8 shrink-0 rounded-[0.5rem] object-cover"
        decoding="async"
      />
      {!compact ? (
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight text-text">Expense Tracker</p>
          <p className="truncate text-xs text-text-muted">Student budget</p>
        </div>
      ) : null}
    </div>
  );
}

function BalancePill() {
  const state = useTracker();
  const totals = computeTotals(state.expenses, state.incomes);
  const negative = totals.balance < 0;

  return (
    <div className="rounded-card border border-border bg-surface-muted px-3 py-2.5">
      <p className="text-xs font-medium text-text-muted">Remaining balance</p>
      <p
        className={[
          'mt-0.5 text-md font-semibold tabular',
          negative ? 'text-danger' : 'text-text',
        ].join(' ')}
      >
        {formatCurrency(totals.balance)}
      </p>
    </div>
  );
}

function ThemeMenu() {
  const state = useTracker();
  const { theme, setTheme } = useTheme(state.settings.theme);
  const items = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="flex items-center gap-0.5 rounded-field border border-border bg-surface p-0.5" role="group" aria-label="Theme">
      {items.map((item) => {
        const Icon = item.icon;
        const active = theme === item.value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => setTheme(item.value)}
            aria-pressed={active}
            title={`${item.label} mode`}
            className={[
              'flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors',
              active ? 'bg-primary-soft text-primary' : 'text-text-subtle hover:text-text',
            ].join(' ')}
          >
            <Icon size={14} aria-hidden="true" />
            <span className="sr-only">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Sidebar() {
  return (
    <aside
      id="app-nav"
      className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface lg:flex"
    >
      <div className="flex h-14 items-center border-b border-border px-4">
        <Brand />
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2.5" aria-label="Main">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  'flex items-center gap-2.5 rounded-field px-2.5 py-2 text-base font-medium transition-colors',
                  isActive
                    ? 'bg-primary-soft text-primary'
                    : 'text-text-muted hover:bg-surface-hover hover:text-text',
                ].join(' ')
              }
            >
              <Icon size={16} aria-hidden="true" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
      <div className="space-y-2.5 border-t border-border p-2.5">
        <BalancePill />
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-text-muted">Appearance</span>
          <ThemeMenu />
        </div>
      </div>
    </aside>
  );
}

export function MobileHeader() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const current = NAV_ITEMS.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-3 lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-field text-text-muted hover:bg-surface-hover hover:text-text"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
          <p className="truncate text-sm font-semibold text-text">
            {current?.label || 'Expense Tracker'}
          </p>
        </div>
        <ThemeMenu />
      </header>

      {open ? (
        <div className="fixed inset-0 z-20 lg:hidden">
          <div className="absolute inset-0 bg-black/40 animate-overlay-in" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 animate-panel-in border-r border-border bg-surface p-3 shadow-popover">
            <div className="mb-3 flex items-center justify-between px-1">
              <Brand />
            </div>
            <nav className="space-y-0.5" aria-label="Main">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      [
                        'flex items-center gap-2.5 rounded-field px-2.5 py-2 text-base font-medium',
                        isActive ? 'bg-primary-soft text-primary' : 'text-text-muted hover:bg-surface-hover',
                      ].join(' ')
                    }
                  >
                    <Icon size={16} aria-hidden="true" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className="mt-3 border-t border-border pt-3">
              <BalancePill />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function MobileTabBar() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Main"
    >
      {TAB_BAR_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              [
                'flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium transition-colors',
                isActive ? 'text-primary' : 'text-text-muted',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={18} strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
                <span className="truncate px-0.5">{item.shortLabel || item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }) {
  return (
    <div className="min-h-dvh bg-page">
      <a
        href="#app-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-field focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-fg"
      >
        Skip to content
      </a>
      <Sidebar />
      <MobileHeader />
      <main
        id="app-main"
        className="pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-60"
      >
        <div className="mx-auto w-full max-w-[1180px] px-3 py-4 sm:px-5 sm:py-6">{children}</div>
      </main>
      <MobileTabBar />
    </div>
  );
}