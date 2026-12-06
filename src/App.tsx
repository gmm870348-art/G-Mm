import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BrandLogo } from './components/BrandLogo';
import { DashboardHome } from './components/DashboardHome';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell } from './components/LayoutShell';
import { AdminPage, type AdminTab } from './components/pages/AdminPage';
import { HistoryPage } from './components/pages/HistoryPage';
import {
  AppGuidePage,
  ChannelPage,
  FbrPage,
  ProfilePage,
} from './components/pages/InfoPages';
import { PlanPage } from './components/pages/PlanPage';
import { TaskPage } from './components/pages/TaskPage';
import {
  CommissionPage,
  MyTeamPage,
} from './components/pages/TeamAndCommissionPage';
import { WalletRequestPage } from './components/pages/WalletRequestPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { AppRoute, toMillis, type DemoTransaction } from './lib/types';

function AuthenticatedPortal() {
  const { user, profile, authReady, profileLoading, isAdmin, logout } = useAuth();
  const [activeRoute, setActiveRoute] = useState<AppRoute>(AppRoute.HOME);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('requests');
  const [transactions, setTransactions] = useState<DemoTransaction[]>([]);
  const [txLoading, setTxLoading] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const uid = user?.uid ?? null;
  const emailVerified = Boolean(user?.emailVerified);
  const hasProfile = Boolean(profile);

  // Reset route to HOME automatically on fresh login
  useEffect(() => {
    if (uid && emailVerified && hasProfile) {
      setActiveRoute(AppRoute.HOME);
    }
  }, [uid, emailVerified, hasProfile]);

  // Live bounded listener on the current user's own DEMO transactions
  useEffect(() => {
    if (!authReady || !uid || !emailVerified || !hasProfile) {
      setTransactions([]);
      setTxLoading(false);
      return;
    }

    setTxLoading(true);
    const path = 'transactions';
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<DemoTransaction, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setTransactions(list);
        setTxLoading(false);
      },
      (error) => {
        setTxLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [authReady, uid, emailVerified, hasProfile]);

  const handleNavigate = useCallback((next: AppRoute) => {
    setActiveRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setShowLogoutModal(false);
      setActiveRoute(AppRoute.HOME);
    } finally {
      setLoggingOut(false);
    }
  };

  // Boot / profile loading splash
  if (!authReady || (user && user.emailVerified && profileLoading)) {
    return (
      <div className="min-h-screen bg-[#071224] text-slate-100 flex flex-col items-center justify-center gap-4 p-6">
        <BrandLogo size="lg" />
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin text-[#f0cf72]" />
          <span>Loading your Sajid Trading account...</span>
        </div>
      </div>
    );
  }

  // Unauthenticated, unverified email, or profile completion step
  if (!user || !user.emailVerified || !profile) {
    return <AuthScreen />;
  }

  const renderPage = () => {
    switch (activeRoute) {
      case AppRoute.HOME:
        return (
          <DashboardHome
            profile={profile}
            isAdmin={isAdmin}
            transactions={transactions}
            txLoading={txLoading}
            onNavigate={handleNavigate}
            onRequestLogout={() => setShowLogoutModal(true)}
          />
        );
      case AppRoute.DEPOSIT:
        return (
          <WalletRequestPage
            mode="deposit"
            profile={profile}
            transactions={transactions}
            onNavigate={handleNavigate}
            onNotify={showToast}
          />
        );
      case AppRoute.WITHDRAW:
        return (
          <WalletRequestPage
            mode="withdraw"
            profile={profile}
            transactions={transactions}
            onNavigate={handleNavigate}
            onNotify={showToast}
          />
        );
      case AppRoute.DEPOSIT_HISTORY:
        return (
          <HistoryPage
            scope="deposit"
            transactions={transactions}
            loading={txLoading}
            onNavigate={handleNavigate}
            onNotify={showToast}
          />
        );
      case AppRoute.WITHDRAW_HISTORY:
        return (
          <HistoryPage
            scope="withdraw"
            transactions={transactions}
            loading={txLoading}
            onNavigate={handleNavigate}
            onNotify={showToast}
          />
        );
      case AppRoute.TRANSACTIONS:
        return (
          <HistoryPage
            scope="all"
            transactions={transactions}
            loading={txLoading}
            onNavigate={handleNavigate}
            onNotify={showToast}
          />
        );
      case AppRoute.MY_PLAN:
        return <PlanPage profile={profile} onNotify={showToast} />;
      case AppRoute.TASK:
        return (
          <TaskPage
            profile={profile}
            isAdmin={isAdmin}
            onNavigate={handleNavigate}
            onNotify={showToast}
          />
        );
      case AppRoute.MY_TEAM:
        return <MyTeamPage profile={profile} onNotify={showToast} />;
      case AppRoute.COMMISSION:
        return <CommissionPage transactions={transactions} />;
      case AppRoute.FBR:
        return <FbrPage profile={profile} onNotify={showToast} />;
      case AppRoute.APP:
        return <AppGuidePage />;
      case AppRoute.CHANNEL:
        return (
          <ChannelPage
            isAdmin={isAdmin}
            onNavigate={handleNavigate}
            onOpenAdminChannel={() => {
              setAdminInitialTab('channel');
              handleNavigate(AppRoute.ADMIN);
            }}
            onNotify={showToast}
          />
        );
      case AppRoute.ADMIN:
        return (
          <AdminPage
            profile={profile}
            isAdmin={isAdmin}
            initialTab={adminInitialTab}
            onNotify={showToast}
          />
        );
      case AppRoute.PROFILE:
        return (
          <ProfilePage
            profile={profile}
            isAdmin={isAdmin}
            emailVerified={user.emailVerified}
            onRequestLogout={() => setShowLogoutModal(true)}
            onNotify={showToast}
          />
        );
    }
  };

  return (
    <>
      <LayoutShell
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        profile={profile}
        isAdmin={isAdmin}
        showLogoutModal={showLogoutModal}
        onOpenLogout={() => setShowLogoutModal(true)}
        onCloseLogout={() => setShowLogoutModal(false)}
        onConfirmLogout={() => void handleConfirmLogout()}
        loggingOut={loggingOut}
      >
        {renderPage()}
      </LayoutShell>

      {/* Non-intrusive Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-40 rounded-2xl bg-[#0b2b20] text-[#fcfaf4] border border-[#d4a843]/40 px-4 py-3 shadow-xl flex items-center gap-3 text-xs font-medium"
        >
          <CheckCircle2 className="w-4 h-4 text-[#f6e09c] shrink-0" />
          <span className="flex-1 leading-snug">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
            className="p-1 text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthenticatedPortal />
      </AuthProvider>
    </ErrorBoundary>
  );
}
