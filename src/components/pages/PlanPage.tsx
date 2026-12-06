import { useState } from 'react';
import { Check, Info, Loader2 } from 'lucide-react';
import { extractFriendlyErrorMessage } from '../../lib/firebase';
import { selectDemoPlan } from '../../lib/firestoreService';
import {
  DEMO_PLANS,
  getPlanDisplayName,
  type DemoPlanDefinition,
  type UserProfile,
} from '../../lib/types';

interface PlanPageProps {
  profile: UserProfile;
  onNotify: (message: string) => void;
}

export function PlanPage({ profile, onNotify }: PlanPageProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelect = async (plan: DemoPlanDefinition) => {
    if (profile.demoPlanId === plan.id) return;
    setErrorMsg(null);
    setBusyId(plan.id);
    try {
      await selectDemoPlan({
        uid: profile.uid,
        username: profile.username,
        planId: plan.id,
        planName: plan.name,
      });
      onNotify(`Sandbox tier updated to ${plan.name} (PKR 0 DEMO).`);
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#52655d]">
          Current Tier · {getPlanDisplayName(profile.demoPlanId)}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">My Plan (Illustrative DEMO)</h1>
      </div>

      <div className="rounded-2xl bg-[#f1ebdc] border border-[#dfd5be] p-4 sm:p-5 flex items-start gap-3 text-xs sm:text-sm text-[#384a42] leading-relaxed">
        <Info className="w-5 h-5 text-[#0f3d2e] shrink-0 mt-0.5" />
        <p>
          These sandbox tiers are strictly free <strong>DEMO configurations</strong> used to test
          account tier labels and Firestore audit logging. No payments are collected, and no
          investment returns, yields, or profits are offered or guaranteed.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-5 items-stretch">
        {DEMO_PLANS.map((plan) => {
          const isSelected = profile.demoPlanId === plan.id;
          return (
            <article
              key={plan.id}
              className={`rounded-3xl p-6 flex flex-col justify-between transition-colors ${
                isSelected
                  ? 'bg-[#0f3d2e] text-white border border-[#0f3d2e] shadow-lg'
                  : 'bg-[#fcfaf4] text-[#182c24] border border-[#e3dac4]'
              }`}
            >
              <div>
                <p
                  className={`text-xs font-medium ${
                    isSelected ? 'text-[#f6e09c]' : 'text-[#52655d]'
                  }`}
                >
                  {plan.audience}
                </p>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight">{plan.name}</h2>
                <p
                  className={`mt-2 text-lg font-bold tabular-nums-mono ${
                    isSelected ? 'text-[#f6e09c]' : 'text-[#0f3d2e]'
                  }`}
                >
                  {plan.feeLabel}
                </p>
                <p
                  className={`mt-3 text-xs leading-relaxed ${
                    isSelected ? 'text-[#cfe3d9]' : 'text-[#53625b]'
                  }`}
                >
                  {plan.summary}
                </p>

                <dl
                  className={`mt-5 pt-5 border-t space-y-2.5 text-xs ${
                    isSelected ? 'border-white/15' : 'border-[#ebe3d1]'
                  }`}
                >
                  <div className="flex justify-between gap-2">
                    <dt className={isSelected ? 'text-[#b5d2c5]' : 'text-[#64706a]'}>Ledger</dt>
                    <dd className="font-medium text-right">{plan.limits.ledgerHistory}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className={isSelected ? 'text-[#b5d2c5]' : 'text-[#64706a]'}>Exports</dt>
                    <dd className="font-medium text-right">{plan.limits.csvExports}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className={isSelected ? 'text-[#b5d2c5]' : 'text-[#64706a]'}>Tasks</dt>
                    <dd className="font-medium text-right">{plan.limits.checklistAccess}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className={isSelected ? 'text-[#b5d2c5]' : 'text-[#64706a]'}>FBR Notes</dt>
                    <dd className="font-medium text-right">{plan.limits.complianceNotes}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className={isSelected ? 'text-[#b5d2c5]' : 'text-[#64706a]'}>Billing</dt>
                    <dd className="font-medium text-right">{plan.limits.paymentMode}</dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                disabled={isSelected || busyId !== null}
                onClick={() => void handleSelect(plan)}
                className={`mt-6 w-full min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-default ${
                  isSelected
                    ? 'bg-[#f2d27a] text-[#0b2b20]'
                    : 'bg-[#0f3d2e] text-white hover:bg-[#15523e] disabled:opacity-60'
                }`}
              >
                {busyId === plan.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isSelected ? (
                  <>
                    <Check className="w-4 h-4" />
                    Active Sandbox Tier
                  </>
                ) : (
                  'Select Demo Tier'
                )}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
