import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Info, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { extractFriendlyErrorMessage } from '../../lib/firebase';
import { fetchSponsoredTeamLinks } from '../../lib/firestoreService';
import {
  formatDateTime,
  formatDemoPKR,
  formatShortDate,
  type DemoTransaction,
  type TeamLink,
  type UserProfile,
} from '../../lib/types';

interface TeamPageProps {
  profile: UserProfile;
  onNotify: (message: string) => void;
}

export function MyTeamPage({ profile, onNotify }: TeamPageProps) {
  const [members, setMembers] = useState<TeamLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadTeam = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchSponsoredTeamLinks(profile.inviteCode);
      setMembers(list);
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [profile.inviteCode]);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(profile.inviteCode);
      setCopied(true);
      onNotify('Personal invite code copied.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify(`Your invite code is ${profile.inviteCode}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#52655d]">
            Privacy-Safe Directory · Usernames Only (No PII)
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">My Team</h1>
        </div>
        <button
          type="button"
          onClick={() => void loadTeam()}
          className="self-start sm:self-auto min-h-[40px] px-3.5 rounded-xl border border-[#d6cbb3] bg-[#fcfaf4] text-xs font-semibold text-[#182c24] hover:bg-[#f2ece0] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Personal Invite Code Card */}
      <div className="rounded-3xl bg-[#0f3d2e] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-[#b5d2c5]">Your Personal Reference Code</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-widest text-[#f6e09c] tabular-nums-mono">
            {profile.inviteCode}
          </p>
          <p className="mt-2 text-xs text-[#cfe3d9]">
            {profile.referredByCode
              ? `Registered under sponsor code · ${profile.referredByCode}`
              : 'Registered independently · No sponsor code attached'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyCode()}
          className="min-h-[44px] px-5 rounded-xl bg-[#f2d27a] text-[#0b2b20] text-xs font-bold inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied' : 'Copy Code'}
        </button>
      </div>

      <div className="rounded-2xl bg-[#f1ebdc] border border-[#dfd5be] p-4 flex items-start gap-3 text-xs text-[#3f524a] leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-[#0f3d2e] shrink-0 mt-0.5" />
        <p>
          <strong>Transparent Policy:</strong> Team linking tracks optional directory connections
          for testing only. No multi-level referral payouts or deceptive commissions exist. Member
          emails, phone numbers, and balances are never shared with sponsors.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Linked Members Directory */}
      <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ebe3d1] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0d2b20]">
            Linked Members ({members.length})
          </h2>
          <span className="text-xs text-[#64706a]">Direct links only</span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            <div className="h-4 w-48 rounded bg-[#ebe3d1]" />
            <div className="h-4 w-36 rounded bg-[#f1ebdc]" />
          </div>
        ) : members.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Users className="w-8 h-8 text-[#9aa49f] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#182c24]">No linked team members yet</p>
            <p className="mt-1 text-xs text-[#617069] max-w-sm mx-auto">
              When another account optionally enters your code during sign-up, their display
              username and join date appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#ebe3d1]">
            {members.map((m) => (
              <li
                key={m.id}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-cyan-600/15 text-cyan-800 text-xs font-bold flex items-center justify-center shrink-0">
                    {(m.memberUsername[0] ?? 'M').toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#182c24] truncate">
                      {m.memberUsername}
                    </p>
                    <p className="text-xs text-[#64706a]">
                      Active demo link · Joined {formatShortDate(m.createdAt)}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium text-[#52655d] whitespace-nowrap">
                  Username only
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

interface CommissionPageProps {
  transactions: DemoTransaction[];
}

export function CommissionPage({ transactions }: CommissionPageProps) {
  const commissionEntries = transactions.filter((t) => t.type === 'commission_demo');
  const totalDemo = commissionEntries.reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#52655d]">
          No Deceptive Referral Payouts · Full Transparency
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">Commission Policy &amp; Log</h1>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6">
          <p className="text-xs text-[#617069]">Recorded Demo Commission Allocation</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0f3d2e] tabular-nums-mono">
            {formatDemoPKR(totalDemo)}
          </p>
          <p className="mt-1 text-xs text-[#6d7873]">DEMO label only · Non-withdrawable</p>
        </div>
        <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6">
          <p className="text-xs text-[#617069]">Active Real Commission Rate</p>
          <p className="mt-1.5 text-2xl font-bold text-[#182c24] tabular-nums-mono">0.00%</p>
          <p className="mt-1 text-xs text-[#6d7873]">Disabled pending legal &amp; regulatory review</p>
        </div>
      </div>

      <div className="rounded-2xl bg-[#f1ebdc] border border-[#dfd5be] p-5 flex items-start gap-3 text-xs sm:text-sm text-[#3c4e46] leading-relaxed">
        <Info className="w-5 h-5 text-[#0f3d2e] shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <p className="font-bold text-[#0d2b20]">Why real commissions are disabled</p>
          <p>
            To protect members from deceptive referral or pyramid mechanics, Sajid Trading does
            not calculate automatic multi-level referral earnings or promise commission percentages.
            Any future affiliate program would require published legal terms, clear merchant sales
            attribution, and full local regulatory compliance.
          </p>
        </div>
      </div>

      <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ebe3d1]">
          <h2 className="text-sm font-bold text-[#0d2b20]">
            Admin-Logged Demo Records ({commissionEntries.length})
          </h2>
        </div>
        {commissionEntries.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-[#617069]">
            No demo commission records exist on your account.
          </div>
        ) : (
          <ul className="divide-y divide-[#ebe3d1]">
            {commissionEntries.map((tx) => (
              <li key={tx.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#182c24]">{tx.reference || tx.method}</p>
                  <p className="text-xs text-[#617069] mt-0.5">
                    {tx.adminNote || 'DEMO audit entry'} · {formatDateTime(tx.createdAt)}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#0f3d2e] tabular-nums-mono">
                  {formatDemoPKR(tx.amount)} DEMO
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
