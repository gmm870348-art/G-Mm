import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Award,
  CheckSquare,
  ChevronRight,
  Clock3,
  History,
  Info,
  Landmark,
  Layers,
  LogOut,
  Shield,
  Smartphone,
  Users,
} from 'lucide-react';
import {
  AppRoute,
  formatDateTime,
  formatDemoPKR,
  getPlanDisplayName,
  getTransactionStatusMeta,
  getTransactionTypeLabel,
  type DemoTransaction,
  type UserProfile,
} from '../lib/types';
import { WhatsAppIcon } from './WhatsAppIcon';

interface DashboardHomeProps {
  profile: UserProfile;
  isAdmin: boolean;
  transactions: DemoTransaction[];
  txLoading: boolean;
  onNavigate: (route: AppRoute) => void;
  onRequestLogout: () => void;
}

interface ServiceCardItem {
  id: string;
  label: string;
  route?: AppRoute;
  isLogout?: boolean;
  isWhatsApp?: boolean;
  icon: typeof History;
  tileBg: string;
  iconColor: string;
}

const SERVICE_CARDS: ServiceCardItem[] = [
  {
    id: 'deposit_history',
    label: 'Deposit History',
    route: AppRoute.DEPOSIT_HISTORY,
    icon: History,
    tileBg: 'bg-teal-600',
    iconColor: 'text-white',
  },
  {
    id: 'withdraw_history',
    label: 'Withdraw History',
    route: AppRoute.WITHDRAW_HISTORY,
    icon: Clock3,
    tileBg: 'bg-amber-600',
    iconColor: 'text-white',
  },
  {
    id: 'my_plan',
    label: 'My Plan',
    route: AppRoute.MY_PLAN,
    icon: Layers,
    tileBg: 'bg-violet-600',
    iconColor: 'text-white',
  },
  {
    id: 'my_team',
    label: 'My Team',
    route: AppRoute.MY_TEAM,
    icon: Users,
    tileBg: 'bg-cyan-600',
    iconColor: 'text-white',
  },
  {
    id: 'commission',
    label: 'Commission',
    route: AppRoute.COMMISSION,
    icon: Award,
    tileBg: 'bg-rose-600',
    iconColor: 'text-white',
  },
  {
    id: 'task',
    label: 'Task',
    route: AppRoute.TASK,
    icon: CheckSquare,
    tileBg: 'bg-blue-600',
    iconColor: 'text-white',
  },
  {
    id: 'transactions',
    label: 'Transactions',
    route: AppRoute.TRANSACTIONS,
    icon: ArrowLeftRight,
    tileBg: 'bg-indigo-600',
    iconColor: 'text-white',
  },
  {
    id: 'fbr',
    label: 'FBR',
    route: AppRoute.FBR,
    icon: Landmark,
    tileBg: 'bg-emerald-700',
    iconColor: 'text-white',
  },
  {
    id: 'app',
    label: 'App',
    route: AppRoute.APP,
    icon: Smartphone,
    tileBg: 'bg-slate-700',
    iconColor: 'text-white',
  },
  {
    id: 'channel',
    label: 'Channel',
    route: AppRoute.CHANNEL,
    isWhatsApp: true,
    icon: Smartphone,
    tileBg: 'bg-gradient-to-br from-[#25D366] via-[#17A34A] to-[#0E7A38]',
    iconColor: 'text-white',
  },
  {
    id: 'admin',
    label: 'Admin',
    route: AppRoute.ADMIN,
    icon: Shield,
    tileBg: 'bg-[#a16207]',
    iconColor: 'text-white',
  },
  {
    id: 'logout',
    label: 'Logout',
    isLogout: true,
    icon: LogOut,
    tileBg: 'bg-red-600',
    iconColor: 'text-white',
  },
];

export function DashboardHome({
  profile,
  isAdmin,
  transactions,
  txLoading,
  onNavigate,
  onRequestLogout,
}: DashboardHomeProps) {
  const recentTx = transactions.slice(0, 5);
  const pendingCount = transactions.filter((t) => t.status === 'pending_demo').length;

  return (
    <div className="space-y-7">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#52655d]">
            Member Portal · {isAdmin ? 'Administrator' : 'Standard Member'} ·{' '}
            {getPlanDisplayName(profile.demoPlanId)}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0d2b20]">
            Welcome back, {profile.username}
          </h1>
        </div>
        <p className="text-xs text-[#64706a] tabular-nums-mono">
          Code · {profile.inviteCode}
          {pendingCount > 0 ? ` · ${pendingCount} pending demo` : ''}
        </p>
      </div>

      {/* Top Row: Dark Green Wallet Summary Card + 3 Large Colorful Action Buttons */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Dark Green Wallet Summary Card (Focal Anchor) */}
        <section
          aria-label="Demo Wallet Summary"
          className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f3d2e] via-[#0c3326] to-[#08241b] text-white p-6 sm:p-7 shadow-[0_18px_42px_-20px_rgba(7,31,23,0.75)] flex flex-col justify-between"
        >
          {/* Subtle decorative hairline arc SVG (no ghost typography) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 220"
            className="pointer-events-none absolute -right-12 -top-10 w-72 h-48 opacity-15"
            fill="none"
          >
            <circle cx="260" cy="80" r="110" stroke="#F2D27A" strokeWidth="1.2" />
            <circle cx="260" cy="80" r="150" stroke="#86EFAC" strokeWidth="0.9" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-4 pb-5 border-b border-white/12">
            <div className="text-xs sm:text-sm text-[#cfe3d9] flex items-center gap-2">
              <span className="font-semibold text-white">Wallet Summary</span>
              <span aria-hidden="true">·</span>
              <span>PKR</span>
            </div>
            <span className="text-xs font-bold tracking-wider text-[#f6e09c] whitespace-nowrap">
              DEMO BALANCE
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 py-6">
            <div>
              <p className="text-xs font-medium text-[#b5d2c5]">Today Balance (DEMO)</p>
              <p className="mt-2 text-3xl sm:text-[2.1rem] font-bold tracking-tight text-white tabular-nums-mono leading-none">
                {formatDemoPKR(profile.demoTodayBalance)}
              </p>
              <p className="mt-2 text-xs text-[#9ebfb0]">Demo available ledger amount</p>
            </div>

            <div className="sm:pl-8 sm:border-l sm:border-white/12">
              <p className="text-xs font-medium text-[#b5d2c5]">Invested Balance (DEMO)</p>
              <p className="mt-2 text-3xl sm:text-[2.1rem] font-bold tracking-tight text-[#f6e09c] tabular-nums-mono leading-none">
                {formatDemoPKR(profile.demoInvestedBalance)}
              </p>
              <p className="mt-2 text-xs text-[#9ebfb0]">Demo allocated sandbox amount</p>
            </div>
          </div>

          <div className="relative z-10 pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#b9d4c7]">
            <span className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#f6e09c] shrink-0" />
              Clearly labeled DEMO only — real payments and withdrawals are disabled.
            </span>
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.TRANSACTIONS)}
              className="text-[#f6e09c] hover:underline font-medium whitespace-nowrap cursor-pointer"
            >
              Full ledger
            </button>
          </div>
        </section>

        {/* Three Large Colorful Action Buttons: Deposit, Withdraw, Task */}
        <section
          aria-label="Quick actions"
          className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-3"
        >
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.DEPOSIT)}
            className="min-h-[92px] lg:min-h-0 rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white p-3.5 sm:p-4 flex flex-col lg:flex-row items-center justify-center lg:justify-between gap-2 shadow-sm hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
          >
            <div className="flex flex-col lg:flex-row items-center gap-2 lg:gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
                <ArrowDownToLine className="w-5 h-5" />
              </span>
              <div className="text-center lg:text-left">
                <span className="block text-sm sm:text-base font-bold leading-tight whitespace-nowrap">
                  Deposit
                </span>
                <span className="hidden sm:block text-[11px] text-emerald-100 mt-0.5">
                  Demo request
                </span>
              </div>
            </div>
            <ChevronRight className="hidden lg:block w-5 h-5 text-white/75 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate(AppRoute.WITHDRAW)}
            className="min-h-[92px] lg:min-h-0 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white p-3.5 sm:p-4 flex flex-col lg:flex-row items-center justify-center lg:justify-between gap-2 shadow-sm hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
          >
            <div className="flex flex-col lg:flex-row items-center gap-2 lg:gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <ArrowUpFromLine className="w-5 h-5" />
              </span>
              <div className="text-center lg:text-left">
                <span className="block text-sm sm:text-base font-bold leading-tight whitespace-nowrap">
                  Withdraw
                </span>
                <span className="hidden sm:block text-[11px] text-amber-50 mt-0.5">
                  Demo request
                </span>
              </div>
            </div>
            <ChevronRight className="hidden lg:block w-5 h-5 text-white/75 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate(AppRoute.TASK)}
            className="min-h-[92px] lg:min-h-0 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-3.5 sm:p-4 flex flex-col lg:flex-row items-center justify-center lg:justify-between gap-2 shadow-sm hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
          >
            <div className="flex flex-col lg:flex-row items-center gap-2 lg:gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
                <CheckSquare className="w-5 h-5" />
              </span>
              <div className="text-center lg:text-left">
                <span className="block text-sm sm:text-base font-bold leading-tight whitespace-nowrap">
                  Task
                </span>
                <span className="hidden sm:block text-[11px] text-blue-100 mt-0.5">
                  Checklist steps
                </span>
              </div>
            </div>
            <ChevronRight className="hidden lg:block w-5 h-5 text-white/75 shrink-0" />
          </button>
        </section>
      </div>

      {/* OUR SERVICES — 12 Colorful Square Service Cards */}
      <section aria-labelledby="our-services-heading">
        <div className="flex items-baseline justify-between mb-4">
          <h2 id="our-services-heading" className="text-lg sm:text-xl font-bold text-[#0d2b20]">
            Our Services
          </h2>
          <span className="text-xs text-[#64706a]">12 account modules</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {SERVICE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  if (card.isLogout) {
                    onRequestLogout();
                  } else if (card.route) {
                    onNavigate(card.route);
                  }
                }}
                className="group aspect-square rounded-2xl bg-[#fcfaf4] border border-[#e3dac4] hover:border-[#0f3d2e]/35 hover:shadow-md p-3 flex flex-col items-center justify-center gap-2.5 text-center transition-all active:scale-[0.97] cursor-pointer"
              >
                <span
                  className={`w-12 h-12 sm:w-13 sm:h-13 rounded-2xl ${card.tileBg} ${card.iconColor} flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
                >
                  {card.isWhatsApp ? (
                    <WhatsAppIcon className="w-6 h-6" />
                  ) : (
                    <Icon className="w-6 h-6" strokeWidth={2} />
                  )}
                </span>
                <span className="text-xs sm:text-[13px] font-semibold text-[#182c24] leading-tight line-clamp-2">
                  {card.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Demo Activity Feed */}
      <section aria-labelledby="recent-activity-heading" className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-[#ebe3d1]">
          <div>
            <h2 id="recent-activity-heading" className="text-base font-bold text-[#0d2b20]">
              Recent Activity (DEMO)
            </h2>
            <p className="text-xs text-[#617069] mt-0.5">
              Latest entries recorded in your Firestore account ledger
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.TRANSACTIONS)}
            className="min-h-[40px] px-3 text-xs font-semibold text-[#0f3d2e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all
          </button>
        </div>

        {txLoading ? (
          <div className="divide-y divide-[#ebe3d1]">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-40 rounded bg-[#ebe3d1]" />
                  <div className="h-3 w-28 rounded bg-[#f1ebdc]" />
                </div>
                <div className="h-4 w-24 rounded bg-[#ebe3d1]" />
              </div>
            ))}
          </div>
        ) : recentTx.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-semibold text-[#182c24]">No demo activity yet</p>
            <p className="mt-1 text-xs text-[#617069] max-w-sm mx-auto">
              Submit a sandbox deposit request or complete a checklist task to verify real-time
              Firestore logging.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.DEPOSIT)}
                className="min-h-[42px] px-4 rounded-xl bg-[#0f3d2e] text-white text-xs font-semibold hover:bg-[#15523e] transition-colors cursor-pointer"
              >
                Try Deposit (DEMO)
              </button>
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.TASK)}
                className="min-h-[42px] px-4 rounded-xl border border-[#d7ccb2] text-[#182c24] text-xs font-semibold hover:bg-[#f2ece0] transition-colors cursor-pointer"
              >
                Open Tasks
              </button>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-[#ebe3d1]">
            {recentTx.map((tx) => {
              const statusMeta = getTransactionStatusMeta(tx.status);
              return (
                <li
                  key={tx.id}
                  className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#f7f2e7]/60 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#182c24] truncate">
                      {getTransactionTypeLabel(tx.type)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#617069] flex flex-wrap items-center gap-x-1.5">
                      <span className={`font-medium ${statusMeta.textClass}`}>
                        {statusMeta.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{tx.method}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums-mono">{formatDateTime(tx.createdAt)}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-[#0d2b20] tabular-nums-mono">
                      {tx.amount > 0 ? formatDemoPKR(tx.amount) : 'Log only'}
                    </p>
                    <p className="text-[11px] text-[#6d7873]">DEMO</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
