import type { ReactNode } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpFromLine,
  Award,
  CheckSquare,
  History,
  Home,
  Landmark,
  Layers,
  LogOut,
  Megaphone,
  Shield,
  Smartphone,
  User,
  Users,
  X,
} from 'lucide-react';
import { AppRoute, ROUTE_TITLES, type UserProfile } from '../lib/types';
import { BrandLogo } from './BrandLogo';

interface LayoutShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  profile: UserProfile;
  isAdmin: boolean;
  showLogoutModal: boolean;
  onOpenLogout: () => void;
  onCloseLogout: () => void;
  onConfirmLogout: () => void;
  loggingOut: boolean;
  children: ReactNode;
}

const BOTTOM_NAV_ITEMS: Array<{ route: AppRoute; label: string; icon: typeof Home }> = [
  { route: AppRoute.HOME, label: 'Home', icon: Home },
  { route: AppRoute.DEPOSIT, label: 'Deposit', icon: ArrowDownToLine },
  { route: AppRoute.TASK, label: 'Task', icon: CheckSquare },
  { route: AppRoute.WITHDRAW, label: 'Withdraw', icon: ArrowUpFromLine },
  { route: AppRoute.MY_TEAM, label: 'Team', icon: Users },
];

const SIDEBAR_PRIMARY: Array<{ route: AppRoute; label: string; icon: typeof Home }> = [
  { route: AppRoute.HOME, label: 'Home', icon: Home },
  { route: AppRoute.DEPOSIT, label: 'Deposit', icon: ArrowDownToLine },
  { route: AppRoute.WITHDRAW, label: 'Withdraw', icon: ArrowUpFromLine },
  { route: AppRoute.TASK, label: 'Task', icon: CheckSquare },
  { route: AppRoute.MY_TEAM, label: 'My Team', icon: Users },
];

const SIDEBAR_SERVICES: Array<{ route: AppRoute; label: string; icon: typeof Home }> = [
  { route: AppRoute.TRANSACTIONS, label: 'Transactions', icon: ArrowLeftRight },
  { route: AppRoute.DEPOSIT_HISTORY, label: 'Deposit History', icon: History },
  { route: AppRoute.WITHDRAW_HISTORY, label: 'Withdraw History', icon: History },
  { route: AppRoute.MY_PLAN, label: 'My Plan', icon: Layers },
  { route: AppRoute.COMMISSION, label: 'Commission', icon: Award },
  { route: AppRoute.FBR, label: 'FBR', icon: Landmark },
  { route: AppRoute.CHANNEL, label: 'Channel', icon: Megaphone },
  { route: AppRoute.APP, label: 'App', icon: Smartphone },
];

export function LayoutShell({
  activeRoute,
  onNavigate,
  profile,
  isAdmin,
  showLogoutModal,
  onOpenLogout,
  onCloseLogout,
  onConfirmLogout,
  loggingOut,
  children,
}: LayoutShellProps) {
  const isHome = activeRoute === AppRoute.HOME;
  const pageTitle = ROUTE_TITLES[activeRoute];
  const initial = (profile.username.trim()[0] ?? 'M').toUpperCase();

  return (
    <div className="min-h-screen bg-[#f7f3e9] text-[#14241d] flex">
      {/* Persistent Desktop Sidebar (Dark Pine Green paired with Cream Canvas) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0b2b20] text-[#f5f0e3] border-r border-[#071f17] z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.HOME)}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <BrandLogo size="sm" />
            <span className="text-base font-bold tracking-tight text-white whitespace-nowrap">
              Sajid Trading
            </span>
          </button>
        </div>

        <nav
          aria-label="Primary sidebar navigation"
          className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
        >
          <div className="space-y-1">
            <p className="px-3 pb-1 text-xs font-medium text-[#a9c4b8]">Overview</p>
            {SIDEBAR_PRIMARY.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className={`w-full min-h-[42px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#15523e] text-[#f6e09c]'
                      : 'text-[#e5efe9]/85 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-3 pb-1 text-xs font-medium text-[#a9c4b8]">Our Services</p>
            {SIDEBAR_SERVICES.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className={`w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#15523e] text-[#f6e09c]'
                      : 'text-[#e5efe9]/80 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.ADMIN)}
              className={`w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeRoute === AppRoute.ADMIN
                  ? 'bg-[#d4a843]/25 text-[#f6e09c]'
                  : 'text-[#e5efe9]/80 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span className="truncate">{isAdmin ? 'Admin Console' : 'Admin Access'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.PROFILE)}
              className={`w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeRoute === AppRoute.PROFILE
                  ? 'bg-[#15523e] text-[#f6e09c]'
                  : 'text-[#e5efe9]/80 hover:bg-white/8 hover:text-white'
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              <span className="truncate">Profile</span>
            </button>
          </div>
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0">
          <button
            type="button"
            onClick={onOpenLogout}
            className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium text-rose-200 hover:bg-rose-500/15 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Desktop 3-Zone Top Bar */}
        <header className="hidden lg:flex items-center justify-between gap-8 h-16 px-8 sticky top-0 z-20 bg-[#f7f3e9]/92 backdrop-blur-md border-b border-[#dfd5be]">
          {/* Zone 1: Single-line breadcrumb / title */}
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0f3d2e] whitespace-nowrap shrink-0">
            {isHome ? (
              <span>Dashboard</span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate(AppRoute.HOME)}
                  className="text-[#4d6359] hover:text-[#0f3d2e] font-medium transition-colors cursor-pointer"
                >
                  Dashboard
                </button>
                <span aria-hidden="true" className="text-[#998f79]">
                  /
                </span>
                <span>{pageTitle}</span>
              </>
            )}
          </div>

          {/* Zone 2: Clean text nav shortcuts */}
          <nav className="flex items-center gap-6 text-sm font-medium text-[#40574d]">
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.TRANSACTIONS)}
              className="hover:text-[#0f3d2e] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Transactions
            </button>
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.MY_PLAN)}
              className="hover:text-[#0f3d2e] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              My Plan
            </button>
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.FBR)}
              className="hover:text-[#0f3d2e] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              FBR
            </button>
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.CHANNEL)}
              className="hover:text-[#0f3d2e] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Channel
            </button>
          </nav>

          {/* Zone 3: Single primary profile action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.PROFILE)}
              className="min-h-[40px] pl-1.5 pr-3.5 py-1 rounded-xl bg-[#fcfaf4] border border-[#dfd5be] hover:border-[#0f3d2e]/40 flex items-center gap-2.5 text-sm font-semibold text-[#14241d] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span className="w-7 h-7 rounded-lg bg-[#0f3d2e] text-[#f6e09c] text-xs font-bold flex items-center justify-center shrink-0">
                {initial}
              </span>
              <span className="truncate max-w-[140px]">{profile.username}</span>
            </button>
          </div>
        </header>

        {/* Compact Mobile Top Bar (52px — combined with 60px bottom nav stays <= 15% of viewport) */}
        <header className="lg:hidden sticky top-0 z-20 h-13 px-4 flex items-center justify-between bg-[#f7f3e9]/95 backdrop-blur-md border-b border-[#dfd5be]">
          {isHome ? (
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.HOME)}
              className="flex items-center gap-2.5 min-h-[44px] cursor-pointer"
            >
              <BrandLogo size="sm" className="!w-8 !h-8" />
              <span className="text-base font-bold tracking-tight text-[#0f3d2e] whitespace-nowrap">
                Sajid Trading
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.HOME)}
              aria-label="Back to dashboard"
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[#0f3d2e] cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          {!isHome && (
            <h1 className="text-sm font-bold text-[#0f3d2e] truncate px-2">{pageTitle}</h1>
          )}

          <button
            type="button"
            onClick={() => onNavigate(AppRoute.PROFILE)}
            aria-label="Open account profile"
            className="min-h-[44px] min-w-[44px] -mr-1.5 flex items-center justify-center cursor-pointer"
          >
            <span className="w-8 h-8 rounded-full bg-[#0f3d2e] text-[#f6e09c] text-xs font-bold flex items-center justify-center ring-1 ring-[#d4a843]/50">
              {initial}
            </span>
          </button>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:py-8">
          {children}
        </main>

        {/* Desktop Quiet Footer */}
        <footer className="hidden lg:flex items-center justify-between max-w-6xl w-full mx-auto px-8 py-6 text-xs text-[#64706a] border-t border-[#e5dcc7]">
          <span>Sajid Trading · DEMO Ledger Mode (Real deposits &amp; withdrawals disabled)</span>
          <span>Account ID · {profile.inviteCode}</span>
        </footer>
      </div>

      {/* Fixed Mobile Bottom Navigation (Home, Deposit, Task, Withdraw, Team) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#fcfaf4]/95 backdrop-blur-md border-t border-[#dfd5be] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-[60px]">
          {BOTTOM_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[#0f3d2e] font-semibold' : 'text-[#6a726c] hover:text-[#0f3d2e]'
                }`}
              >
                <span
                  className={`w-10 h-7 rounded-xl flex items-center justify-center transition-colors ${
                    active ? 'bg-[#0f3d2e] text-[#f6e09c]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.4 : 1.9} />
                </span>
                <span className="text-[10px] leading-none tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Logout Confirmation Modal (never window.confirm) */}
      {showLogoutModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-[#fcfaf4] border border-[#dfd5be] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="logout-modal-title" className="text-lg font-bold text-[#14241d]">
                  Sign out of Sajid Trading?
                </h2>
                <p className="mt-1.5 text-sm text-[#53615b] leading-relaxed">
                  You will be returned to the login screen. Your Firestore profile and DEMO ledger
                  records remain saved safely.
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseLogout}
                aria-label="Cancel sign out"
                className="w-10 h-10 -mr-2 -mt-1 rounded-xl flex items-center justify-center text-[#53615b] hover:bg-[#eee7d6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={loggingOut}
                onClick={onCloseLogout}
                className="min-h-[44px] rounded-xl border border-[#d6cbb3] bg-white text-sm font-semibold text-[#1f3129] hover:bg-[#f2ece0] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={onConfirmLogout}
                className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loggingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
