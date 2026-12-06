import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  ShieldOff,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  extractFriendlyErrorMessage,
  FIREBASE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
} from '../../lib/firebase';
import {
  adminAdjustDemoBalances,
  adminCreateAnnouncement,
  adminCreateTask,
  adminDeleteAnnouncement,
  adminDeleteTask,
  adminFetchAllAdmins,
  adminFetchAllTransactions,
  adminFetchAllUsers,
  adminGrantRole,
  adminReviewDemoRequest,
  adminRevokeRole,
  adminSaveChannelSettings,
  adminSeedStarterTasks,
  adminToggleAnnouncementPublished,
  adminToggleTaskActive,
  fetchActiveTasks,
  fetchAnnouncements,
  fetchChannelSettings,
} from '../../lib/firestoreService';
import {
  DEFAULT_WHATSAPP_CHANNEL_URL,
  formatDateTime,
  formatDemoPKR,
  formatShortDate,
  getTransactionStatusMeta,
  getTransactionTypeLabel,
  VALIDATION,
  type AdminRoleRecord,
  type Announcement,
  type AnnouncementCategory,
  type DemoTransaction,
  type PlatformTask,
  type TaskCategory,
  type UserProfile,
} from '../../lib/types';

import { WhatsAppIcon } from '../WhatsAppIcon';

export type AdminTab = 'requests' | 'users' | 'tasks' | 'channel' | 'setup';

interface AdminPageProps {
  profile: UserProfile;
  isAdmin: boolean;
  initialTab?: AdminTab;
  onNotify: (msg: string) => void;
}

export function AdminPage({ profile, isAdmin, initialTab, onNotify }: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab ?? 'requests');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
    }
  }, [initialTab]);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [adminRecords, setAdminRecords] = useState<AdminRoleRecord[]>([]);
  const [transactions, setTransactions] = useState<DemoTransaction[]>([]);
  const [tasks, setTasks] = useState<PlatformTask[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Request review state
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // User balance adjustment modal
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editToday, setEditToday] = useState('0');
  const [editInvested, setEditInvested] = useState('0');
  const [editNote, setEditNote] = useState('');

  // Task creation form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskCategory, setTaskCategory] = useState<TaskCategory>('onboarding');
  const [taskPoints, setTaskPoints] = useState('Checklist Step');

  // Announcement creation form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCategory, setAnnCategory] = useState<AnnouncementCategory>('compliance');

  // WhatsApp Channel settings form
  const [waChannelName, setWaChannelName] = useState('Sajid Trading Official Channel');
  const [waChannelDesc, setWaChannelDesc] = useState(
    'Join our official WhatsApp Channel for platform notices, compliance updates, and announcements.',
  );
  const [waChannelUrl, setWaChannelUrl] = useState<string>(DEFAULT_WHATSAPP_CHANNEL_URL);
  const [waSupportUrl, setWaSupportUrl] = useState('');

  const loadAllAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [uList, aList, txList, tList, annList, chSettings] = await Promise.all([
        adminFetchAllUsers(),
        adminFetchAllAdmins(),
        adminFetchAllTransactions(),
        fetchActiveTasks(true),
        fetchAnnouncements(true),
        fetchChannelSettings(),
      ]);
      setUsers(uList);
      setAdminRecords(aList);
      setTransactions(txList);
      setTasks(tList);
      setAnnouncements(annList);
      if (chSettings) {
        setWaChannelName(chSettings.channelName);
        setWaChannelDesc(chSettings.channelDescription);
        setWaChannelUrl(chSettings.whatsappChannelUrl);
        setWaSupportUrl(chSettings.whatsappSupportUrl);
      }
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  const handleSaveWhatsAppSettings = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusyKey('save-whatsapp');
    try {
      await adminSaveChannelSettings({
        channelName: waChannelName,
        channelDescription: waChannelDesc,
        whatsappChannelUrl: waChannelUrl,
        whatsappSupportUrl: waSupportUrl,
        updatedBy: profile.uid,
      });
      onNotify('WhatsApp Channel settings saved and live for all members.');
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAllAdminData();
    }
  }, [isAdmin, loadAllAdminData]);

  // Strict non-admin gate screen (mirrors server-side Firestore Rules)
  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-7 sm:p-8 text-center space-y-4">
          <span className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </span>
          <h1 className="text-xl font-bold text-[#0d2b20]">Admin Authorization Required</h1>
          <p className="text-sm text-[#4e5f57] leading-relaxed">
            Access to the Admin Console is strictly enforced by Firestore Security Rules. Only the
            verified project administrator or UIDs listed in the protected{' '}
            <code className="tabular-nums-mono text-xs bg-[#efe8d8] px-1.5 py-0.5 rounded">
              /admins
            </code>{' '}
            collection can list accounts, review DEMO requests, or publish tasks and announcements.
          </p>
          <div className="rounded-2xl bg-[#f3ede0] border border-[#e2d8c2] p-4 text-left text-xs text-[#3b4d45] space-y-1.5">
            <p>
              <strong>Your signed-in email:</strong> {profile.email}
            </p>
            <p className="truncate">
              <strong>Your Firebase UID:</strong>{' '}
              <span className="tabular-nums-mono">{profile.uid}</span>
            </p>
            <p className="text-[#617069] pt-1">
              Ask an existing administrator to grant your UID access from the Users tab or via the
              Firebase Console.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const adminUidSet = new Set(adminRecords.map((r) => r.uid));
  const pendingRequests = transactions.filter(
    (t) =>
      t.status === 'pending_demo' && (t.type === 'deposit_demo' || t.type === 'withdraw_demo'),
  );
  const reviewedRequests = transactions
    .filter((t) => t.status !== 'pending_demo')
    .slice(0, 30);

  const handleReview = async (tx: DemoTransaction, decision: 'approved_demo' | 'rejected_demo') => {
    setErrorMsg(null);
    setBusyKey(`${tx.id}-${decision}`);
    try {
      await adminReviewDemoRequest({
        tx,
        decision,
        adminNote: reviewNotes[tx.id] ?? '',
      });
      await loadAllAdminData();
      onNotify(
        decision === 'approved_demo'
          ? `Approved DEMO ${tx.type === 'deposit_demo' ? 'deposit' : 'withdrawal'} for ${tx.username}.`
          : `Rejected DEMO request for ${tx.username}.`,
      );
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const openAdjustModal = (target: UserProfile) => {
    setEditingUser(target);
    setEditToday(String(target.demoTodayBalance));
    setEditInvested(String(target.demoInvestedBalance));
    setEditNote('');
    setErrorMsg(null);
  };

  const handleSaveBalanceAdjustment = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setErrorMsg(null);
    setBusyKey(`adjust-${editingUser.uid}`);
    try {
      await adminAdjustDemoBalances({
        user: editingUser,
        demoTodayBalance: Number(editToday),
        demoInvestedBalance: Number(editInvested),
        note: editNote,
      });
      setEditingUser(null);
      await loadAllAdminData();
      onNotify(`DEMO balance updated for ${editingUser.username}.`);
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleAdmin = async (target: UserProfile) => {
    if (target.email === BOOTSTRAPPED_ADMIN_EMAIL) {
      onNotify('The primary bootstrapped administrator cannot be revoked here.');
      return;
    }
    setErrorMsg(null);
    setBusyKey(`role-${target.uid}`);
    try {
      if (adminUidSet.has(target.uid)) {
        await adminRevokeRole(target.uid);
        onNotify(`Revoked admin role for ${target.username}.`);
      } else {
        await adminGrantRole({
          targetUid: target.uid,
          targetEmail: target.email,
          grantedByUid: profile.uid,
        });
        onNotify(`Granted admin role to ${target.username}.`);
      }
      await loadAllAdminData();
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusyKey('create-task');
    try {
      await adminCreateTask({
        title: taskTitle,
        description: taskDesc,
        category: taskCategory,
        pointsLabel: taskPoints,
        sortOrder: tasks.length + 1,
        createdBy: profile.uid,
      });
      setTaskTitle('');
      setTaskDesc('');
      setTaskPoints('Checklist Step');
      await loadAllAdminData();
      onNotify('Checklist task published.');
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const handleSeedStarters = async () => {
    setErrorMsg(null);
    setBusyKey('seed-tasks');
    try {
      await adminSeedStarterTasks(profile.uid);
      await loadAllAdminData();
      onNotify('Added 4 starter compliance checklist tasks.');
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusyKey('create-ann');
    try {
      await adminCreateAnnouncement({
        title: annTitle,
        body: annBody,
        category: annCategory,
        authorName: profile.username,
        createdBy: profile.uid,
      });
      setAnnTitle('');
      setAnnBody('');
      await loadAllAdminData();
      onNotify('Announcement published to Official Channel.');
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#85641a]">
            Role-Gated Administrator Access · DEMO Operations
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">Admin Console</h1>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadAllAdminData()}
          className="self-start sm:self-auto min-h-[40px] px-4 rounded-xl border border-[#d6cbb3] bg-[#fcfaf4] text-xs font-semibold text-[#182c24] hover:bg-[#f2ece0] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Reload Data
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#fcfaf4] border border-[#e3dac4] p-4">
          <p className="text-xs text-[#617069]">Registered Members</p>
          <p className="mt-1 text-2xl font-bold text-[#0d2b20] tabular-nums-mono">{users.length}</p>
        </div>
        <div className="rounded-2xl bg-[#fcfaf4] border border-[#e3dac4] p-4">
          <p className="text-xs text-[#617069]">Pending DEMO Queue</p>
          <p className="mt-1 text-2xl font-bold text-amber-700 tabular-nums-mono">
            {pendingRequests.length}
          </p>
        </div>
        <div className="rounded-2xl bg-[#fcfaf4] border border-[#e3dac4] p-4">
          <p className="text-xs text-[#617069]">Checklist Tasks</p>
          <p className="mt-1 text-2xl font-bold text-[#0d2b20] tabular-nums-mono">{tasks.length}</p>
        </div>
        <div className="rounded-2xl bg-[#fcfaf4] border border-[#e3dac4] p-4">
          <p className="text-xs text-[#617069]">Channel Notices</p>
          <p className="mt-1 text-2xl font-bold text-[#0d2b20] tabular-nums-mono">
            {announcements.length}
          </p>
        </div>
      </div>

      {/* Admin Segmented Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#eee7d6] overflow-x-auto">
        {(
          [
            { key: 'requests', label: `Requests (${pendingRequests.length})` },
            { key: 'users', label: 'Users & Roles' },
            { key: 'tasks', label: 'Tasks' },
            { key: 'channel', label: 'Channel' },
            { key: 'setup', label: 'Firebase Setup' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === item.key
                ? 'bg-[#0f3d2e] text-[#f6e09c]'
                : 'text-[#4f5f58] hover:text-[#0d2b20]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TAB 1: Pending DEMO Requests Queue */}
      {tab === 'requests' && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#ebe3d1]">
              <h2 className="text-sm font-bold text-[#0d2b20]">
                Pending DEMO Requests ({pendingRequests.length})
              </h2>
              <p className="text-xs text-[#617069] mt-0.5">
                Approving updates the user&apos;s labeled DEMO Today Balance atomically. No real
                money is transferred.
              </p>
            </div>
            {pendingRequests.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-[#617069]">
                All DEMO deposit and withdrawal requests have been reviewed.
              </div>
            ) : (
              <ul className="divide-y divide-[#ebe3d1]">
                {pendingRequests.map((tx) => (
                  <li key={tx.id} className="p-5 sm:px-6 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0d2b20]">
                          {getTransactionTypeLabel(tx.type)} · {tx.username}
                        </p>
                        <p className="text-xs text-[#54635c] mt-0.5">
                          {tx.method}
                          {tx.reference ? ` · Ref: ${tx.reference}` : ''} ·{' '}
                          <span className="tabular-nums-mono">{formatDateTime(tx.createdAt)}</span>
                        </p>
                      </div>
                      <p className="text-lg font-bold text-[#0f3d2e] tabular-nums-mono shrink-0">
                        {formatDemoPKR(tx.amount)} DEMO
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <input
                        type="text"
                        maxLength={VALIDATION.ADMIN_NOTE_MAX}
                        value={reviewNotes[tx.id] ?? ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({ ...prev, [tx.id]: e.target.value }))
                        }
                        placeholder="Optional review note (e.g. Approved for sandbox test)"
                        className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-xs text-[#182c24] focus:border-[#0f3d2e] outline-none"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => void handleReview(tx, 'approved_demo')}
                          className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                        >
                          {busyKey === `${tx.id}-approved_demo` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          Approve DEMO
                        </button>
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => void handleReview(tx, 'rejected_demo')}
                          className="min-h-[40px] px-4 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                        >
                          {busyKey === `${tx.id}-rejected_demo` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          Reject
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#ebe3d1]">
              <h2 className="text-sm font-bold text-[#0d2b20]">Recent Ledger Entries</h2>
            </div>
            {reviewedRequests.length === 0 ? (
              <div className="px-6 py-8 text-center text-xs text-[#617069]">No reviewed entries yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f5efe2] border-b border-[#e5dcc7] text-[#55655e]">
                      <th className="px-5 py-3">Member</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Note</th>
                      <th className="px-5 py-3 text-right">Amount (DEMO)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebe3d1]">
                    {reviewedRequests.map((tx) => {
                      const meta = getTransactionStatusMeta(tx.status);
                      return (
                        <tr key={tx.id}>
                          <td className="px-5 py-3 font-semibold text-[#182c24] whitespace-nowrap">
                            {tx.username}
                          </td>
                          <td className="px-4 py-3 text-[#41534b] whitespace-nowrap">
                            {getTransactionTypeLabel(tx.type)}
                          </td>
                          <td className={`px-4 py-3 font-semibold whitespace-nowrap ${meta.textClass}`}>
                            {meta.label}
                          </td>
                          <td className="px-4 py-3 text-[#617069] max-w-[220px] truncate">
                            {tx.adminNote || tx.reference || '—'}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold tabular-nums-mono whitespace-nowrap">
                            {tx.amount > 0 ? formatDemoPKR(tx.amount) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Users & Roles */}
      {tab === 'users' && (
        <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#ebe3d1]">
            <h2 className="text-sm font-bold text-[#0d2b20]">
              Member Directory ({users.length})
            </h2>
            <p className="text-xs text-[#617069] mt-0.5">
              PII (email &amp; mobile) is restricted exclusively to owner and authorized admin reads.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f5efe2] border-b border-[#e5dcc7] text-[#55655e]">
                  <th className="px-5 py-3">Member</th>
                  <th className="px-4 py-3">Contact (Private)</th>
                  <th className="px-4 py-3 text-right">Today (DEMO)</th>
                  <th className="px-4 py-3 text-right">Invested (DEMO)</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebe3d1]">
                {users.map((u) => {
                  const isBoot = u.email === BOOTSTRAPPED_ADMIN_EMAIL;
                  const hasRole = isBoot || adminUidSet.has(u.uid);
                  return (
                    <tr key={u.uid} className="hover:bg-[#f7f2e7]/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#182c24]">{u.username}</p>
                        <p className="text-[11px] text-[#6d7873] tabular-nums-mono">
                          {u.inviteCode} · {formatShortDate(u.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[#41534b]">
                        <p>{u.email}</p>
                        <p className="text-[11px] text-[#6d7873] tabular-nums-mono">{u.mobile}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums-mono whitespace-nowrap">
                        {formatDemoPKR(u.demoTodayBalance)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums-mono whitespace-nowrap">
                        {formatDemoPKR(u.demoInvestedBalance)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={hasRole ? 'font-bold text-[#85641a]' : 'text-[#617069]'}>
                          {isBoot ? 'Primary Admin' : hasRole ? 'Admin' : 'Member'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => openAdjustModal(u)}
                          className="min-h-[34px] px-3 rounded-lg border border-[#d6cbb3] bg-white hover:bg-[#f2ece0] text-[#0f3d2e] font-semibold cursor-pointer"
                        >
                          Adjust DEMO
                        </button>
                        {!isBoot && (
                          <button
                            type="button"
                            disabled={busyKey === `role-${u.uid}`}
                            onClick={() => void handleToggleAdmin(u)}
                            className="min-h-[34px] px-3 rounded-lg border border-[#d6cbb3] bg-white hover:bg-[#f2ece0] text-[#182c24] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {hasRole ? (
                              <>
                                <ShieldOff className="w-3 h-3 text-rose-700" />
                                Revoke
                              </>
                            ) : (
                              <>
                                <Shield className="w-3 h-3 text-amber-700" />
                                Make Admin
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Task Manager */}
      {tab === 'tasks' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateTask}
            className="lg:col-span-5 rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#0d2b20]">Create Checklist Task</h2>
            <div>
              <label htmlFor="admin-task-title" className="block text-xs font-semibold text-[#182c24] mb-1">
                Title
              </label>
              <input
                id="admin-task-title"
                type="text"
                required
                maxLength={VALIDATION.TASK_TITLE_MAX}
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g. Confirm account phone number"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm outline-none focus:border-[#0f3d2e]"
              />
            </div>
            <div>
              <label htmlFor="admin-task-desc" className="block text-xs font-semibold text-[#182c24] mb-1">
                Description
              </label>
              <textarea
                id="admin-task-desc"
                required
                rows={3}
                maxLength={VALIDATION.TASK_DESC_MAX}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder="Clear step-by-step instructions..."
                className="w-full p-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm outline-none focus:border-[#0f3d2e]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="admin-task-cat" className="block text-xs font-semibold text-[#182c24] mb-1">
                  Category
                </label>
                <select
                  id="admin-task-cat"
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value as TaskCategory)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#d6cbb3] text-xs outline-none focus:border-[#0f3d2e]"
                >
                  <option value="onboarding">Onboarding</option>
                  <option value="compliance">Compliance</option>
                  <option value="security">Security</option>
                  <option value="sandbox">Sandbox</option>
                </select>
              </div>
              <div>
                <label htmlFor="admin-task-label" className="block text-xs font-semibold text-[#182c24] mb-1">
                  Label (non-monetary)
                </label>
                <input
                  id="admin-task-label"
                  type="text"
                  maxLength={VALIDATION.TASK_POINTS_MAX}
                  value={taskPoints}
                  onChange={(e) => setTaskPoints(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#d6cbb3] text-xs outline-none focus:border-[#0f3d2e]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busyKey === 'create-task'}
              className="w-full min-h-[46px] rounded-xl bg-[#0f3d2e] hover:bg-[#15523e] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {busyKey === 'create-task' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Add Task
            </button>

            <div className="pt-3 border-t border-[#ebe3d1]">
              <button
                type="button"
                disabled={busyKey === 'seed-tasks'}
                onClick={() => void handleSeedStarters()}
                className="w-full min-h-[42px] rounded-xl border border-[#d6cbb3] bg-[#f5efe2] hover:bg-[#ebe3d1] text-[#0f3d2e] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {busyKey === 'seed-tasks' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Add 4 Starter Compliance Tasks
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#ebe3d1]">
              <h2 className="text-sm font-bold text-[#0d2b20]">All Tasks ({tasks.length})</h2>
            </div>
            {tasks.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-[#617069]">
                No tasks yet. Create one or click &ldquo;Add 4 Starter Compliance Tasks&rdquo;.
              </div>
            ) : (
              <ul className="divide-y divide-[#ebe3d1]">
                {tasks.map((t) => (
                  <li key={t.id} className="p-5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#182c24]">{t.title}</p>
                      <p className="text-xs text-[#54635c] mt-1">{t.description}</p>
                      <p className="text-[11px] text-[#6d7873] mt-1.5 capitalize">
                        {t.category} · {t.pointsLabel} ·{' '}
                        <span className={t.active ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                          {t.active ? 'Visible' : 'Hidden'}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void adminToggleTaskActive(t.id, !t.active).then(() => loadAllAdminData())
                        }
                        className="min-h-[36px] px-3 rounded-lg border border-[#d6cbb3] text-xs font-semibold text-[#182c24] hover:bg-[#f2ece0] cursor-pointer"
                      >
                        {t.active ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${t.title}`}
                        onClick={() =>
                          void adminDeleteTask(t.id).then(() => {
                            onNotify('Task deleted.');
                            return loadAllAdminData();
                          })
                        }
                        className="min-h-[36px] min-w-[36px] rounded-lg text-rose-700 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: WhatsApp Channel Settings & Announcements Publisher */}
      {tab === 'channel' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveWhatsAppSettings}
            className="rounded-3xl bg-[#fcfaf4] border border-[#cde6d4] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#25D366] to-[#128C4A] text-white flex items-center justify-center shrink-0">
                  <WhatsAppIcon className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#0d2b20]">WhatsApp Channel Link</h2>
                  <p className="text-xs text-[#54635c]">
                    Saved to Firestore (<code className="tabular-nums-mono">settings/channel</code>) and displayed on the member Channel page.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="wa-name" className="block text-xs font-semibold text-[#182c24] mb-1">
                  Channel Display Name
                </label>
                <input
                  id="wa-name"
                  type="text"
                  required
                  maxLength={VALIDATION.CHANNEL_NAME_MAX}
                  value={waChannelName}
                  onChange={(e) => setWaChannelName(e.target.value)}
                  placeholder="Sajid Trading Official Channel"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm outline-none focus:border-[#128C4A]"
                />
              </div>
              <div>
                <label htmlFor="wa-url" className="block text-xs font-semibold text-[#182c24] mb-1">
                  WhatsApp Channel URL (HTTPS)
                </label>
                <input
                  id="wa-url"
                  type="url"
                  maxLength={VALIDATION.WHATSAPP_URL_MAX}
                  value={waChannelUrl}
                  onChange={(e) => setWaChannelUrl(e.target.value)}
                  placeholder="https://whatsapp.com/channel/0029Va..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm tabular-nums-mono outline-none focus:border-[#128C4A]"
                />
              </div>
              <div>
                <label htmlFor="wa-support" className="block text-xs font-semibold text-[#182c24] mb-1">
                  Optional Admin Support WhatsApp Link
                </label>
                <input
                  id="wa-support"
                  type="url"
                  maxLength={VALIDATION.WHATSAPP_URL_MAX}
                  value={waSupportUrl}
                  onChange={(e) => setWaSupportUrl(e.target.value)}
                  placeholder="https://wa.me/923001234567"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm tabular-nums-mono outline-none focus:border-[#128C4A]"
                />
              </div>
              <div>
                <label htmlFor="wa-desc" className="block text-xs font-semibold text-[#182c24] mb-1">
                  Short Channel Description
                </label>
                <input
                  id="wa-desc"
                  type="text"
                  maxLength={VALIDATION.CHANNEL_DESC_MAX}
                  value={waChannelDesc}
                  onChange={(e) => setWaChannelDesc(e.target.value)}
                  placeholder="Official announcements and platform notices."
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm outline-none focus:border-[#128C4A]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-[#617069]">
                Only verified WhatsApp domains are accepted (whatsapp.com, chat.whatsapp.com, wa.me).
              </p>
              <button
                type="submit"
                disabled={busyKey === 'save-whatsapp'}
                className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#1fa855] to-[#0f7a3a] hover:brightness-105 text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {busyKey === 'save-whatsapp' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                Save WhatsApp Settings
              </button>
            </div>
          </form>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateAnnouncement}
            className="lg:col-span-5 rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#0d2b20]">Publish Channel Notice</h2>
            <div>
              <label htmlFor="ann-title" className="block text-xs font-semibold text-[#182c24] mb-1">
                Headline
              </label>
              <input
                id="ann-title"
                type="text"
                required
                maxLength={VALIDATION.ANN_TITLE_MAX}
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g. Sandbox mode active — DEMO balances only"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm outline-none focus:border-[#0f3d2e]"
              />
            </div>
            <div>
              <label htmlFor="ann-cat" className="block text-xs font-semibold text-[#182c24] mb-1">
                Category
              </label>
              <select
                id="ann-cat"
                value={annCategory}
                onChange={(e) => setAnnCategory(e.target.value as AnnouncementCategory)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-xs outline-none focus:border-[#0f3d2e]"
              >
                <option value="compliance">Compliance</option>
                <option value="platform">Platform</option>
                <option value="security">Security</option>
                <option value="update">Update</option>
              </select>
            </div>
            <div>
              <label htmlFor="ann-body" className="block text-xs font-semibold text-[#182c24] mb-1">
                Message Body
              </label>
              <textarea
                id="ann-body"
                required
                rows={4}
                maxLength={VALIDATION.ANN_BODY_MAX}
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="Write a clear, transparent announcement for members..."
                className="w-full p-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm outline-none focus:border-[#0f3d2e]"
              />
            </div>
            <button
              type="submit"
              disabled={busyKey === 'create-ann'}
              className="w-full min-h-[46px] rounded-xl bg-[#0f3d2e] hover:bg-[#15523e] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {busyKey === 'create-ann' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              Publish Notice
            </button>
          </form>

          <div className="lg:col-span-7 rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#ebe3d1]">
              <h2 className="text-sm font-bold text-[#0d2b20]">
                All Notices ({announcements.length})
              </h2>
            </div>
            {announcements.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-[#617069]">
                No announcements published yet.
              </div>
            ) : (
              <ul className="divide-y divide-[#ebe3d1]">
                {announcements.map((a) => (
                  <li key={a.id} className="p-5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#182c24]">{a.title}</p>
                      <p className="text-xs text-[#54635c] mt-1 line-clamp-3">{a.body}</p>
                      <p className="text-[11px] text-[#6d7873] mt-1.5 capitalize">
                        {a.category} · {formatDateTime(a.createdAt)} ·{' '}
                        <span className={a.published ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                          {a.published ? 'Published' : 'Draft'}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void adminToggleAnnouncementPublished(a.id, !a.published).then(() =>
                            loadAllAdminData(),
                          )
                        }
                        className="min-h-[36px] px-3 rounded-lg border border-[#d6cbb3] text-xs font-semibold text-[#182c24] hover:bg-[#f2ece0] cursor-pointer"
                      >
                        {a.published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${a.title}`}
                        onClick={() =>
                          void adminDeleteAnnouncement(a.id).then(() => {
                            onNotify('Announcement removed.');
                            return loadAllAdminData();
                          })
                        }
                        className="min-h-[36px] min-w-[36px] rounded-lg text-rose-700 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          </div>
        </div>
      )}

      {/* TAB 5: Firebase Setup Reference */}
      {tab === 'setup' && (
        <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-4 text-sm text-[#394b43]">
          <h2 className="text-base font-bold text-[#0d2b20]">Connected Firebase Resources</h2>
          <dl className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#f5efe2]">
              <dt className="text-[#617069]">Project ID</dt>
              <dd className="mt-1 font-bold text-[#0d2b20] tabular-nums-mono">{FIREBASE_PROJECT_ID}</dd>
            </div>
            <div className="p-4 rounded-2xl bg-[#f5efe2]">
              <dt className="text-[#617069]">Firestore Database ID</dt>
              <dd className="mt-1 font-bold text-[#0d2b20] tabular-nums-mono truncate">
                {FIREBASE_DATABASE_ID}
              </dd>
            </div>
          </dl>
          <div className="space-y-2 text-xs leading-relaxed pt-2">
            <p className="font-bold text-[#0d2b20]">Enabling Email/Password Registration</p>
            <p>
              Google Sign-In is already provisioned and active. To also accept direct Email/Password
              sign-ups from the Registration tab, open Firebase Console &rarr; Authentication &rarr;
              Sign-in method &rarr; enable <strong>Email/Password</strong>. See{' '}
              <code className="tabular-nums-mono bg-[#efe8d8] px-1.5 py-0.5 rounded">README.md</code>{' '}
              for full deployment and rule review guidelines.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`}
                target="_blank"
                rel="noreferrer"
                className="min-h-[40px] px-4 rounded-xl bg-[#0f3d2e] text-white font-semibold inline-flex items-center gap-1.5"
              >
                Auth Providers Console
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIREBASE_DATABASE_ID}/data`}
                target="_blank"
                rel="noreferrer"
                className="min-h-[40px] px-4 rounded-xl border border-[#d6cbb3] bg-white text-[#0f3d2e] font-semibold inline-flex items-center gap-1.5"
              >
                Firestore Data Console
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Adjust DEMO Balances Modal */}
      {editingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="adjust-modal-title"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSaveBalanceAdjustment}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#fcfaf4] border border-[#dfd5be] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="adjust-modal-title" className="text-base font-bold text-[#0d2b20]">
                  Adjust DEMO Balance — {editingUser.username}
                </h3>
                <p className="text-xs text-[#617069] mt-0.5">
                  Logged automatically to Firestore transactions as DEMO.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#617069] hover:bg-[#eee7d6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="adj-today" className="block text-xs font-semibold text-[#182c24] mb-1">
                Today Balance (PKR DEMO)
              </label>
              <input
                id="adj-today"
                type="number"
                step="0.01"
                min={0}
                max={VALIDATION.BALANCE_MAX}
                required
                value={editToday}
                onChange={(e) => setEditToday(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm tabular-nums-mono outline-none focus:border-[#0f3d2e]"
              />
            </div>

            <div>
              <label htmlFor="adj-invested" className="block text-xs font-semibold text-[#182c24] mb-1">
                Invested Balance (PKR DEMO)
              </label>
              <input
                id="adj-invested"
                type="number"
                step="0.01"
                min={0}
                max={VALIDATION.BALANCE_MAX}
                required
                value={editInvested}
                onChange={(e) => setEditInvested(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm tabular-nums-mono outline-none focus:border-[#0f3d2e]"
              />
            </div>

            <div>
              <label htmlFor="adj-note" className="block text-xs font-semibold text-[#182c24] mb-1">
                Audit Note (required)
              </label>
              <input
                id="adj-note"
                type="text"
                required
                minLength={3}
                maxLength={VALIDATION.ADMIN_NOTE_MAX}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="e.g. Sandbox credit for QA test"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#d6cbb3] text-sm outline-none focus:border-[#0f3d2e]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="min-h-[44px] rounded-xl border border-[#d6cbb3] bg-white text-xs font-semibold text-[#182c24] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyKey === `adjust-${editingUser.uid}`}
                className="min-h-[44px] rounded-xl bg-[#0f3d2e] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {busyKey === `adjust-${editingUser.uid}` && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                Save DEMO Values
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
