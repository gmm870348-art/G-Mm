import { useMemo, useState } from 'react';
import { Download, Loader2, Search, XCircle } from 'lucide-react';
import { extractFriendlyErrorMessage } from '../../lib/firebase';
import { cancelOwnPendingRequest } from '../../lib/firestoreService';
import {
  AppRoute,
  formatDateTime,
  formatDemoPKR,
  getTransactionStatusMeta,
  getTransactionTypeLabel,
  type DemoTransaction,
  type TransactionStatus,
} from '../../lib/types';

interface HistoryPageProps {
  scope: 'all' | 'deposit' | 'withdraw';
  transactions: DemoTransaction[];
  loading: boolean;
  onNavigate: (route: AppRoute) => void;
  onNotify: (message: string) => void;
}

type StatusFilter = 'all' | TransactionStatus;

const STATUS_TABS: Array<{ key: StatusFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'pending_demo', label: 'Pending' },
  { key: 'approved_demo', label: 'Approved' },
  { key: 'rejected_demo', label: 'Rejected' },
  { key: 'cancelled_demo', label: 'Cancelled' },
  { key: 'recorded_demo', label: 'Recorded' },
];

export function HistoryPage({
  scope,
  transactions,
  loading,
  onNavigate,
  onNotify,
}: HistoryPageProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const scopedTransactions = useMemo(() => {
    if (scope === 'deposit') {
      return transactions.filter((t) => t.type === 'deposit_demo');
    }
    if (scope === 'withdraw') {
      return transactions.filter((t) => t.type === 'withdraw_demo');
    }
    return transactions;
  }, [scope, transactions]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedTransactions.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        getTransactionTypeLabel(t.type).toLowerCase().includes(q) ||
        t.method.toLowerCase().includes(q) ||
        t.reference.toLowerCase().includes(q) ||
        t.adminNote.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [scopedTransactions, statusFilter, searchQuery]);

  const totals = useMemo(() => {
    let approved = 0;
    let pending = 0;
    for (const tx of scopedTransactions) {
      if (tx.status === 'approved_demo') approved += tx.amount;
      if (tx.status === 'pending_demo') pending += tx.amount;
    }
    return { approved, pending, count: scopedTransactions.length };
  }, [scopedTransactions]);

  const title =
    scope === 'deposit'
      ? 'Deposit History (DEMO)'
      : scope === 'withdraw'
        ? 'Withdraw History (DEMO)'
        : 'Transaction Ledger (DEMO)';

  const handleExportCsv = () => {
    const header = ['ID', 'Type', 'Amount (PKR DEMO)', 'Status', 'Method', 'Reference', 'Admin Note', 'Date', 'IsDemo'];
    const rows = filtered.map((t) => [
      t.id,
      getTransactionTypeLabel(t.type),
      t.amount.toFixed(2),
      getTransactionStatusMeta(t.status).label,
      t.method,
      t.reference,
      t.adminNote,
      formatDateTime(t.createdAt),
      'TRUE (DEMO)',
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sajid-trading-${scope}-demo-ledger.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('DEMO ledger CSV exported.');
  };

  const handleCancel = async (txId: string) => {
    setErrorMsg(null);
    setCancellingId(txId);
    try {
      await cancelOwnPendingRequest(txId);
      onNotify('Pending DEMO request cancelled.');
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#52655d]">
            DEMO Audit Trail · Zero Real-Money Confirmations
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">{title}</h1>
        </div>
        <div className="flex items-center gap-2.5">
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[42px] px-4 rounded-xl border border-[#d6cbb3] bg-[#fcfaf4] text-xs font-semibold text-[#182c24] hover:bg-[#f2ece0] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate(scope === 'withdraw' ? AppRoute.WITHDRAW : AppRoute.DEPOSIT)}
            className="min-h-[42px] px-4 rounded-xl bg-[#0f3d2e] text-white text-xs font-semibold hover:bg-[#15523e] whitespace-nowrap cursor-pointer"
          >
            New {scope === 'withdraw' ? 'Withdraw' : 'Deposit'} (DEMO)
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#fcfaf4] border border-[#e3dac4] p-4">
          <p className="text-xs text-[#617069]">Total Entries</p>
          <p className="mt-1 text-xl font-bold text-[#0d2b20] tabular-nums-mono">{totals.count}</p>
        </div>
        <div className="rounded-2xl bg-[#fcfaf4] border border-[#e3dac4] p-4">
          <p className="text-xs text-[#617069]">Pending Total (DEMO)</p>
          <p className="mt-1 text-xl font-bold text-amber-700 tabular-nums-mono">
            {formatDemoPKR(totals.pending)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#fcfaf4] border border-[#e3dac4] p-4">
          <p className="text-xs text-[#617069]">Approved Total (DEMO)</p>
          <p className="mt-1 text-xl font-bold text-emerald-700 tabular-nums-mono">
            {formatDemoPKR(totals.approved)}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#eee7d6] overflow-x-auto">
          {STATUS_TABS.filter((t) => (scope === 'all' ? true : t.key !== 'recorded_demo')).map(
            (tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  statusFilter === tab.key
                    ? 'bg-[#fcfaf4] text-[#0f3d2e] shadow-sm'
                    : 'text-[#54635c] hover:text-[#0d2b20]'
                }`}
              >
                {tab.label}
              </button>
            ),
          )}
        </div>

        <div className="relative md:w-72">
          <Search className="w-4 h-4 text-[#6d7873] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reference or channel..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#fcfaf4] border border-[#d6cbb3] text-sm text-[#182c24] placeholder:text-[#8a948f] focus:border-[#0f3d2e] outline-none"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Ledger Table (Desktop) / List (Mobile) */}
      <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
        {loading ? (
          <div className="divide-y divide-[#ebe3d1]">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-44 rounded bg-[#ebe3d1]" />
                  <div className="h-3 w-32 rounded bg-[#f1ebdc]" />
                </div>
                <div className="h-4 w-24 rounded bg-[#ebe3d1]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#182c24]">No matching DEMO entries</p>
            <p className="mt-1 text-xs text-[#617069]">
              {scopedTransactions.length === 0
                ? 'Entries you submit will appear here immediately with full DEMO status tracking.'
                : 'Try switching the status filter or clearing your search query.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5dcc7] text-xs font-semibold text-[#55655e] bg-[#f5efe2]">
                    <th className="px-6 py-3.5">Entry</th>
                    <th className="px-4 py-3.5">Channel / Note</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Timestamp</th>
                    <th className="px-6 py-3.5 text-right">Amount (DEMO)</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ebe3d1] text-sm">
                  {filtered.map((tx) => {
                    const meta = getTransactionStatusMeta(tx.status);
                    return (
                      <tr key={tx.id} className="hover:bg-[#f7f2e7]/65 transition-colors">
                        <td className="px-6 py-3.5 font-semibold text-[#182c24] whitespace-nowrap">
                          {getTransactionTypeLabel(tx.type)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#4b5b54] max-w-[260px]">
                          <p className="truncate font-medium text-[#24362e]">{tx.method}</p>
                          {tx.reference && <p className="truncate text-[#64706a]">{tx.reference}</p>}
                          {tx.adminNote && (
                            <p className="truncate text-[#0f3d2e] mt-0.5">Review: {tx.adminNote}</p>
                          )}
                        </td>
                        <td className={`px-4 py-3.5 text-xs font-semibold whitespace-nowrap ${meta.textClass}`}>
                          {meta.label}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#617069] tabular-nums-mono whitespace-nowrap">
                          {formatDateTime(tx.createdAt)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-semibold text-[#0d2b20] tabular-nums-mono whitespace-nowrap">
                          {tx.amount > 0 ? formatDemoPKR(tx.amount) : '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          {tx.status === 'pending_demo' ? (
                            <button
                              type="button"
                              disabled={cancellingId === tx.id}
                              onClick={() => void handleCancel(tx.id)}
                              className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {cancellingId === tx.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5" />
                              )}
                              Cancel
                            </button>
                          ) : (
                            <span className="text-xs text-[#9aa19d]">Final</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Rows */}
            <ul className="md:hidden divide-y divide-[#ebe3d1]">
              {filtered.map((tx) => {
                const meta = getTransactionStatusMeta(tx.status);
                return (
                  <li key={tx.id} className="px-4 py-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-[#182c24]">
                        {getTransactionTypeLabel(tx.type)}
                      </p>
                      <p className="text-sm font-bold text-[#0d2b20] tabular-nums-mono shrink-0">
                        {tx.amount > 0 ? formatDemoPKR(tx.amount) : 'Log only'}
                      </p>
                    </div>
                    <p className="text-xs text-[#54635c] flex flex-wrap items-center gap-x-1.5">
                      <span className={`font-semibold ${meta.textClass}`}>{meta.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tx.method}</span>
                    </p>
                    {tx.reference && <p className="text-xs text-[#617069]">Note: {tx.reference}</p>}
                    {tx.adminNote && (
                      <p className="text-xs text-[#0f3d2e]">Review: {tx.adminNote}</p>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#7a847f] tabular-nums-mono">
                        {formatDateTime(tx.createdAt)}
                      </span>
                      {tx.status === 'pending_demo' && (
                        <button
                          type="button"
                          disabled={cancellingId === tx.id}
                          onClick={() => void handleCancel(tx.id)}
                          className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
