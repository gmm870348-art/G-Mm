import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpFromLine,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Coins,
  Copy,
  FileCheck2,
  History,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { extractFriendlyErrorMessage } from '../../lib/firebase';
import {
  cancelOwnPendingRequest,
  submitDemoWalletRequest,
} from '../../lib/firestoreService';
import {
  AppRoute,
  formatDateTime,
  formatDemoPKR,
  VALIDATION,
  type DemoTransaction,
  type UserProfile,
} from '../../lib/types';
import { BrandLogo } from '../BrandLogo';

interface WalletRequestPageProps {
  mode: 'deposit' | 'withdraw';
  profile: UserProfile;
  transactions: DemoTransaction[];
  onNavigate: (route: AppRoute) => void;
  onNotify: (message: string) => void;
}

interface DemoDepositPresetCard {
  index: string;
  id: string;
  title: string;
  amount: number;
  validityLabel: string;
  dailyProfitLabel: string;
  totalProfitLabel: string;
  noteTemplate: string;
}

const DEMO_DEPOSIT_PRESETS: DemoDepositPresetCard[] = [
  {
    index: '#01',
    id: 'starter_demo_deposit',
    title: 'STARTER',
    amount: 150,
    validityLabel: '70 Days',
    dailyProfitLabel: 'PKR 0 (None)',
    totalProfitLabel: 'PKR 0 (None)',
    noteTemplate: 'Plan #01 – Starter DEMO preset (70 Days)',
  },
  {
    index: '#02',
    id: 'standard_demo_deposit',
    title: 'STANDARD',
    amount: 500,
    validityLabel: '70 Days',
    dailyProfitLabel: 'PKR 0 (None)',
    totalProfitLabel: 'PKR 0 (None)',
    noteTemplate: 'Plan #02 – Standard DEMO preset (70 Days)',
  },
  {
    index: '#03',
    id: 'premium_demo_deposit',
    title: 'PREMIUM',
    amount: 5000,
    validityLabel: '70 Days',
    dailyProfitLabel: 'PKR 0 (None)',
    totalProfitLabel: 'PKR 0 (None)',
    noteTemplate: 'Plan #03 – Premium DEMO preset (70 Days)',
  },
];

const PRESET_AMOUNTS = [150, 500, 1500, 5000, 10000];

const DEPOSIT_METHODS = ['Easypaisa (DEMO - No real transfer)'];

const WITHDRAW_METHODS = ['Easypaisa Payout (DEMO only)'];

interface DemoPaymentMethodOption {
  id: 'easypaisa';
  label: string;
  methodValue: string;
  subtitle: string;
  accountTitle: string;
  accountStatus: string;
  badgeNote: string;
}

const DEMO_PAYMENT_METHODS: DemoPaymentMethodOption[] = [
  {
    id: 'easypaisa',
    label: 'Easypaisa',
    methodValue: 'Easypaisa (DEMO - No real transfer)',
    subtitle: 'Sandbox method · Tap to continue (DEMO)',
    accountTitle: 'Sajid Trading Sandbox (DEMO)',
    accountStatus: 'Not Active (DEMO Mode)',
    badgeNote: 'No personal Easypaisa number is published in DEMO mode.',
  },
];

function EasypaisaBadgeIcon({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-2xl';
  const glyph = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  return (
    <span
      className={`${box} bg-white border border-[#dceee0] shadow-[0_2px_8px_-4px_rgba(15,61,46,0.18)] flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className={glyph} fill="none">
        {/* Stylized upper dark-slate 'e' loop */}
        <path
          d="M20 7.5C12.8 7.5 7.5 12.6 7.5 19.2C7.5 22.1 8.8 24.4 11.4 25.1C15.9 26.2 26.8 25.8 31.3 23.6C32.2 21.9 32.5 20.3 32.5 18.8C32.5 12.3 27.1 7.5 20 7.5ZM20 12.7C23.5 12.7 26.2 14.9 26.6 18.1H13.4C14 14.9 16.6 12.7 20 12.7Z"
          fill="#262B31"
        />
        {/* Emerald green lower crescent arc */}
        <path
          d="M9.4 25.4C11.9 30 16.1 32.5 21.1 32.5C26.1 32.5 30.2 30.2 32.4 26.2L27.5 23.7C26 26.2 23.7 27.5 20.9 27.5C17.6 27.5 14.8 25.9 13.3 23.2L9.4 25.4Z"
          fill="#16A34A"
        />
      </svg>
    </span>
  );
}

function DemoCoinEmblem({ idSuffix }: { idSuffix: string }) {
  const coinGoldId = `coinGold-${idSuffix}`;
  const coinRimId = `coinRim-${idSuffix}`;
  const basePineId = `basePine-${idSuffix}`;
  const leafGreenId = `leafGreen-${idSuffix}`;

  return (
    <svg
      viewBox="0 0 112 96"
      className="w-24 h-20 sm:w-28 sm:h-24 shrink-0 select-none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={coinGoldId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FCE49C" />
          <stop offset="48%" stopColor="#D9A72A" />
          <stop offset="100%" stopColor="#9A6B0E" />
        </linearGradient>
        <linearGradient id={coinRimId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="100%" stopColor="#B07A12" />
        </linearGradient>
        <linearGradient id={basePineId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#166534" />
          <stop offset="100%" stopColor="#08241b" />
        </linearGradient>
        <linearGradient id={leafGreenId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#14532D" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="56" cy="84" rx="44" ry="8" fill="#0f3d2e" fillOpacity="0.14" />

      {/* Pedestal base */}
      <ellipse cx="56" cy="79" rx="40" ry="8.5" fill={`url(#${coinGoldId})`} />
      <ellipse cx="56" cy="76" rx="38.5" ry="7.5" fill={`url(#${basePineId})`} />

      {/* Left coin stack */}
      <rect x="24" y="56" width="22" height="19" rx="3" fill={`url(#${coinGoldId})`} />
      <ellipse cx="35" cy="56" rx="11" ry="3.5" fill={`url(#${coinRimId})`} />
      <path d="M24 62C24 64 46 64 46 62M24 68C24 70 46 70 46 68" stroke="#8C5F0B" strokeWidth="1.2" />

      {/* Right tall coin stack */}
      <rect x="65" y="42" width="23" height="33" rx="3" fill={`url(#${coinGoldId})`} />
      <ellipse cx="76.5" cy="42" rx="11.5" ry="3.6" fill={`url(#${coinRimId})`} />
      <path
        d="M65 48C65 50 88 50 88 48M65 54C65 56 88 56 88 54M65 60C65 62 88 62 88 60M65 66C65 68 88 68 88 66"
        stroke="#8C5F0B"
        strokeWidth="1.2"
      />

      {/* Crisp geometric shield/check crest behind stack */}
      <path
        d="M36 44L52 29L61 36L82 17"
        stroke="#15803D"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M71 17H82V28"
        stroke="#15803D"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Center hero Rs coin */}
      <circle cx="52" cy="59" r="19" fill={`url(#${coinGoldId})`} stroke="#FFF2BE" strokeWidth="1.8" />
      <circle cx="52" cy="59" r="14.5" stroke="#8C5F0B" strokeWidth="1.2" fill="#E6B63A" />
      <text
        x="52"
        y="65"
        textAnchor="middle"
        fill="#4A2F02"
        fontSize="16"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        Rs
      </text>

      {/* Emerald accent leaves */}
      <path
        d="M69 73C69 63 79 57 88 58C87 68 79 75 69 73Z"
        fill={`url(#${leafGreenId})`}
      />
      <path
        d="M69 73C75 68 81 64 87 59"
        stroke="#DCFCE7"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WalletRequestPage({
  mode,
  profile,
  transactions,
  onNavigate,
  onNotify,
}: WalletRequestPageProps) {
  const isDeposit = mode === 'deposit';
  const methods = isDeposit ? DEPOSIT_METHODS : WITHDRAW_METHODS;
  const targetType = isDeposit ? 'deposit_demo' : 'withdraw_demo';
  const formRef = useRef<HTMLFormElement | null>(null);

  const [amountInput, setAmountInput] = useState('');
  const [method, setMethod] = useState(methods[0]);
  const [reference, setReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 2-step Payment Method -> Confirm modal when clicking a Demo Deposit Card CTA
  const [selectedPreset, setSelectedPreset] = useState<DemoDepositPresetCard | null>(null);
  const [modalStep, setModalStep] = useState<'method' | 'confirm'>('method');
  const [modalMethod, setModalMethod] = useState(DEPOSIT_METHODS[0]);
  const [modalNote, setModalNote] = useState('');
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Keep state synced cleanly when switching between Deposit and Withdraw tabs
  useEffect(() => {
    setMethod(isDeposit ? DEPOSIT_METHODS[0] : WITHDRAW_METHODS[0]);
    setAmountInput('');
    setReference('');
    setErrorMsg(null);
    setSuccessMsg(null);
    setSelectedPreset(null);
    setModalStep('method');
  }, [isDeposit]);

  const pendingItems = transactions.filter(
    (tx) => tx.type === targetType && tx.status === 'pending_demo',
  );

  const activeModalMethodInfo =
    DEMO_PAYMENT_METHODS.find((m) => m.methodValue === modalMethod) ?? DEMO_PAYMENT_METHODS[0];

  const handleOpenPresetModal = (
    card: DemoDepositPresetCard,
    initialStep: 'method' | 'confirm' = 'method',
    presetMethodValue?: string,
  ) => {
    setSelectedPreset(card);
    setModalStep(initialStep);
    setModalMethod(presetMethodValue ?? method ?? DEPOSIT_METHODS[0]);
    setModalNote(card.noteTemplate);
    setModalError(null);
  };

  const handleSelectOnPageMethod = (option: DemoPaymentMethodOption) => {
    setMethod(option.methodValue);
    setErrorMsg(null);
    setSuccessMsg(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleConfirmPresetDeposit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPreset) return;
    setModalError(null);
    setModalBusy(true);
    try {
      await submitDemoWalletRequest({
        uid: profile.uid,
        username: profile.username,
        type: 'deposit_demo',
        amount: selectedPreset.amount,
        method: modalMethod,
        reference: modalNote || selectedPreset.noteTemplate,
      });
      const msg = `${selectedPreset.title} (${formatDemoPKR(selectedPreset.amount)} DEMO) logged as Pending Demo Review. No real funds were moved.`;
      setSelectedPreset(null);
      setSuccessMsg(msg);
      onNotify(msg);
    } catch (err) {
      setModalError(extractFriendlyErrorMessage(err));
    } finally {
      setModalBusy(false);
    }
  };

  const handlePrefillCustomForm = (card: DemoDepositPresetCard) => {
    setAmountInput(String(card.amount));
    setReference(card.noteTemplate);
    setErrorMsg(null);
    setSuccessMsg(null);
    setSelectedPreset(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = Number(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setErrorMsg('Please enter a valid positive DEMO amount.');
      return;
    }
    if (parsed > VALIDATION.TX_AMOUNT_MAX) {
      setErrorMsg(`Maximum single DEMO request is ${formatDemoPKR(VALIDATION.TX_AMOUNT_MAX)}.`);
      return;
    }
    if (!isDeposit && parsed > profile.demoTodayBalance) {
      setErrorMsg(
        `DEMO withdrawal request cannot exceed your current DEMO Today Balance (${formatDemoPKR(profile.demoTodayBalance)}).`,
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitDemoWalletRequest({
        uid: profile.uid,
        username: profile.username,
        type: targetType,
        amount: parsed,
        method,
        reference,
      });
      setAmountInput('');
      setReference('');
      const msg = isDeposit
        ? 'DEMO deposit request logged as Pending Demo Review. No real funds were moved.'
        : 'DEMO withdrawal request logged as Pending Demo Review. No real payout is scheduled.';
      setSuccessMsg(msg);
      onNotify(msg);
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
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
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#52655d]">
            Sajid Trading · Sandbox Ledger · Real Payments Disabled
          </p>
          {isDeposit ? (
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0d2b20]">
              Our <span className="text-[#167a29]">Demo Deposit</span> Plans
            </h1>
          ) : (
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0d2b20]">
              Withdrawal Request (DEMO)
            </h1>
          )}
        </div>
        <button
          type="button"
          onClick={() =>
            onNavigate(isDeposit ? AppRoute.DEPOSIT_HISTORY : AppRoute.WITHDRAW_HISTORY)
          }
          className="self-start sm:self-auto min-h-[42px] px-4 rounded-xl border border-[#d6cbb3] bg-[#fcfaf4] text-xs font-semibold text-[#0f3d2e] hover:bg-[#f2ece0] transition-colors whitespace-nowrap cursor-pointer"
        >
          View {isDeposit ? 'Deposit' : 'Withdraw'} History
        </button>
      </div>

      {/* Prominent Transparent Financial Safety Notice */}
      <div className="rounded-2xl bg-amber-50 border border-amber-300/80 p-4 sm:p-5 flex items-start gap-3.5 text-amber-950">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm leading-relaxed">
          <p className="font-bold">Transparent Financial Safety Notice — DEMO Mode Only</p>
          <p className="text-amber-900">
            No licensed payment provider is connected yet.{' '}
            {isDeposit
              ? 'These cards and Easypaisa DEMO options are strictly free sandbox presets with PKR 0 expected profit and no guaranteed returns. Do not send real money to any personal number; submitting logs a Pending DEMO Deposit Request for administrator review.'
              : 'Real-money payouts (including Easypaisa live payouts) are not enabled. Submitting this form only records a Pending DEMO Withdrawal Request in Firestore and does not guarantee or initiate a real payout.'}
          </p>
        </div>
      </div>

      {/* Deposit Page: Soft-Mint Payment Methods (DEMO) Showcase Card */}
      {isDeposit && (
        <section
          aria-label="Demo payment methods"
          className="rounded-[28px] border border-[#bfe8c9] bg-gradient-to-b from-[#e6faec] via-[#f1fcf4] to-[#e9faee] p-5 sm:p-6 shadow-[0_12px_28px_-22px_rgba(16,94,35,0.45)] space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0d2b20]">
                Payment <span className="text-[#167a29]">Methods</span>{' '}
                <span className="text-xs font-bold uppercase tracking-wide text-[#466953] align-middle">
                  (DEMO)
                </span>
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-[#436152]">
                Choose a sandbox payment method for your DEMO request. Real transfers are disabled.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.DEPOSIT_HISTORY)}
              className="self-start sm:self-auto inline-flex items-center gap-2 min-h-[42px] px-4 rounded-full bg-white/95 border border-[#cde8d4] text-xs font-bold text-[#0f3d2e] hover:bg-white shadow-xs transition-colors cursor-pointer"
            >
              <History className="w-4 h-4 text-[#167a29]" />
              Deposit History
            </button>
          </div>

          {/* Clean 2-step indicator matching reference layout */}
          <div className="flex items-center justify-center sm:justify-start gap-2.5 pt-0.5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#a9dfb6] shadow-xs text-xs font-bold text-[#0d2b20]">
              <span className="w-5 h-5 rounded-full bg-[#167a29] text-white text-[11px] font-extrabold flex items-center justify-center">
                1
              </span>
              Payment
            </span>
            <span className="w-7 h-0.5 rounded-full bg-[#5cc276]" aria-hidden="true" />
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/75 border border-[#d6eadb] text-xs font-semibold text-[#5a7165]">
              <span className="w-5 h-5 rounded-full bg-[#e3ece6] text-[#4b6055] text-[11px] font-bold flex items-center justify-center">
                2
              </span>
              Confirm
            </span>
          </div>

          {/* Choose Your Payment Method highlight row + Easypaisa card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            <div className="lg:col-span-5 rounded-2xl bg-white/95 border border-[#e0efe4] p-4 flex items-center gap-3.5 shadow-[0_4px_14px_-10px_rgba(15,61,46,0.22)]">
              <span className="w-12 h-12 rounded-2xl bg-[#d6f8df] text-[#15803d] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#0d2b20] leading-snug">
                  Choose Your Payment Method
                </p>
                <p className="mt-0.5 text-xs text-[#546d60] leading-relaxed">
                  Tap a method below to select it or pick a DEMO plan card to open step 2.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              {DEMO_PAYMENT_METHODS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectOnPageMethod(option)}
                  className="w-full min-h-[78px] text-left rounded-2xl p-4 flex items-center justify-between gap-3 transition-all cursor-pointer border bg-white border-[#167a29] ring-2 ring-[#167a29]/15 shadow-[0_4px_14px_-10px_rgba(15,61,46,0.22)] hover:bg-[#f9fefa]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <EasypaisaBadgeIcon />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-base font-extrabold text-[#0d2b20]">
                          {option.label}
                        </span>
                        <span className="text-[10px] font-bold text-[#147024] bg-[#dcf5e2] px-1.5 py-0.5 rounded-md">
                          DEMO ONLY
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#556d60] flex items-center gap-1 truncate">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                        <span className="truncate">
                          Active sandbox method · Tap to enter DEMO amount
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="w-9 h-9 rounded-full bg-[#167a29] text-white flex items-center justify-center shrink-0">
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Deposit Page: Numbered Green & Gold Demo Preset Cards inspired by reference screenshot */}
      {isDeposit && (
        <section aria-label="Demo deposit preset cards" className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {DEMO_DEPOSIT_PRESETS.map((card) => (
            <article
              key={card.id}
              className="relative overflow-hidden rounded-[28px] border-2 border-[#2e8b3c]/50 bg-gradient-to-br from-[#dff6d3] via-[#f6fbf2] to-[#e9f6e1] p-5 sm:p-6 shadow-[0_14px_32px_-20px_rgba(16,94,35,0.45)] flex flex-col justify-between gap-5"
            >
              {/* Soft diagonal luminous sheen matching screenshot aesthetic */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/75 blur-2xl"
              />

              {/* Top Header Row: Logo + Sajid Trading + #01 Index */}
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <BrandLogo
                    size="md"
                    className="!ring-[#167a29]/45 !w-13 !h-13 bg-white shadow-sm"
                  />
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-extrabold leading-[1.1] tracking-tight">
                      <span className="text-[#0e6b24]">SAJID </span>
                      <span className="text-[#c28812]">TRADING</span>
                    </h2>
                    <p className="mt-1 text-[10px] sm:text-[11px] font-medium text-[#4a6353] tracking-wide">
                      DEMO PRESET · NO GUARANTEED RETURNS
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#20962f] to-[#0f6b1f] text-white text-xs font-extrabold tabular-nums-mono shadow-sm shrink-0">
                  {card.index}
                </span>
              </div>

              {/* Middle Split Row: Plan Name Banner + Gold Rs Coin SVG */}
              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-xs font-medium text-[#4d6456]">Plan Name (DEMO)</p>
                  <div className="inline-flex max-w-full items-center justify-center rounded-full bg-gradient-to-r from-[#239c2f] via-[#137c24] to-[#0a5418] px-5 py-3 shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),0_6px_14px_-6px_rgba(10,84,24,0.65)]">
                    <span className="text-sm sm:text-base font-extrabold text-white tracking-wide truncate">
                      {card.title}
                    </span>
                  </div>
                </div>
                <DemoCoinEmblem idSuffix={card.id} />
              </div>

              {/* 2x2 Clean Transparent Metrics Grid */}
              <div className="relative z-10 grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="rounded-2xl bg-white/95 p-3.5 shadow-[0_2px_10px_-4px_rgba(15,61,46,0.12)] flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[#dcf5d2] text-[#147024] flex items-center justify-center shrink-0">
                    <Coins className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#5e7165] truncate">Demo Amount</p>
                    <p className="text-sm sm:text-base font-extrabold text-[#0b2416] tabular-nums-mono truncate">
                      PKR {card.amount.toLocaleString('en-PK')}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/95 p-3.5 shadow-[0_2px_10px_-4px_rgba(15,61,46,0.12)] flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[#dcf5d2] text-[#147024] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#5e7165] truncate">Per Day Profit</p>
                    <p className="text-xs sm:text-sm font-bold text-[#0b2416] tabular-nums-mono truncate">
                      {card.dailyProfitLabel}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/95 p-3.5 shadow-[0_2px_10px_-4px_rgba(15,61,46,0.12)] flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[#dcf5d2] text-[#147024] flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#5e7165] truncate">Validity (DEMO)</p>
                    <p className="text-xs sm:text-sm font-bold text-[#0b2416] tabular-nums-mono truncate">
                      {card.validityLabel}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/95 p-3.5 shadow-[0_2px_10px_-4px_rgba(15,61,46,0.12)] flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[#dcf5d2] text-[#147024] flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#5e7165] truncate">Total Profit</p>
                    <p className="text-xs sm:text-sm font-bold text-[#0e6b24] tabular-nums-mono truncate">
                      {card.totalProfitLabel}
                    </p>
                  </div>
                </div>
              </div>

              {/* Full-Width Emerald Action Button with Arrow */}
              <button
                type="button"
                onClick={() => handleOpenPresetModal(card)}
                className="relative z-10 w-full min-h-[52px] px-6 rounded-full bg-gradient-to-r from-[#28a82e] via-[#137c22] to-[#0a5718] hover:brightness-105 active:scale-[0.985] text-white font-bold text-sm sm:text-base flex items-center justify-between shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),0_10px_22px_-10px_rgba(10,87,24,0.85)] transition-all cursor-pointer"
              >
                <span className="whitespace-nowrap">Request Demo Deposit</span>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </button>
            </article>
          ))}
        </section>
      )}

      {/* Custom Amount Form + Pending Requests Queue */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-5 sm:p-7 space-y-5"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#ebe3d1]">
            <div>
              <p className="text-xs text-[#617069]">
                {isDeposit ? 'Custom DEMO Deposit · Today Balance' : 'Current DEMO Today Balance'}
              </p>
              <p className="mt-0.5 text-2xl font-bold text-[#0f3d2e] tabular-nums-mono">
                {formatDemoPKR(profile.demoTodayBalance)}
              </p>
            </div>
            <span className="text-xs font-semibold text-[#85641a]">DEMO ONLY</span>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#182c24] mb-2">Quick DEMO amounts (PKR)</p>
            <div className="flex flex-wrap gap-2">
              {PRESET_AMOUNTS.map((preset) => {
                const active = Number(amountInput) === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAmountInput(String(preset));
                      setErrorMsg(null);
                    }}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold tabular-nums-mono border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0f3d2e] text-[#f6e09c] border-[#0f3d2e]'
                        : 'bg-white text-[#182c24] border-[#d6cbb3] hover:border-[#0f3d2e]/40'
                    }`}
                  >
                    {preset.toLocaleString()}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="demo-amount" className="block text-xs font-semibold text-[#182c24] mb-1.5">
              Custom DEMO Amount (PKR)
            </label>
            <input
              id="demo-amount"
              type="number"
              inputMode="decimal"
              min={1}
              max={VALIDATION.TX_AMOUNT_MAX}
              step="0.01"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="0.00"
              className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#d6cbb3] text-base font-semibold text-[#0d2b20] tabular-nums-mono placeholder:text-[#98a19c] focus:border-[#0f3d2e] focus:ring-2 focus:ring-[#0f3d2e]/15 outline-none"
            />
          </div>

          <div>
            <p className="block text-xs font-semibold text-[#182c24] mb-1.5">
              Payment Method (Sandbox Only)
            </p>
            <div className="w-full min-h-[54px] px-3.5 py-2.5 rounded-xl bg-white border border-[#bde3c7] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <EasypaisaBadgeIcon size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0d2b20] truncate">{method}</p>
                  <p className="text-[11px] text-[#556d60] truncate">
                    {isDeposit
                      ? 'Only Easypaisa (DEMO) is enabled · No real transfer'
                      : 'Only Easypaisa payout (DEMO) is enabled · No real payout'}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-[#147024] bg-[#dcf5e2] px-2 py-1 rounded-md shrink-0">
                DEMO
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="demo-ref" className="block text-xs font-semibold text-[#182c24] mb-1.5">
              Sandbox Note / Reference (optional)
            </label>
            <input
              id="demo-ref"
              type="text"
              maxLength={VALIDATION.REFERENCE_MAX}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. Testing deposit workflow"
              className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#d6cbb3] text-sm text-[#182c24] placeholder:text-[#8c9691] focus:border-[#0f3d2e] outline-none"
            />
            <p className="mt-1 text-[11px] text-[#6d7873]">
              Do not enter real bank account numbers, IBANs, or PINs in sandbox notes.
            </p>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full min-h-[48px] px-5 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer ${
              isDeposit
                ? 'bg-gradient-to-r from-[#22982d] via-[#147a23] to-[#0c5c19] hover:brightness-105'
                : 'bg-gradient-to-r from-amber-600 to-orange-600 hover:brightness-105'
            }`}
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isDeposit ? (
              <ArrowDownToLine className="w-4 h-4" />
            ) : (
              <ArrowUpFromLine className="w-4 h-4" />
            )}
            {isDeposit ? 'Submit DEMO Deposit Request' : 'Submit DEMO Withdrawal Request'}
          </button>
        </form>

        {/* Right Side: Pending Requests + Process Explanation */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#ebe3d1] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0d2b20]">
                Your Pending DEMO Requests ({pendingItems.length})
              </h2>
            </div>

            {pendingItems.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[#617069]">
                No pending {isDeposit ? 'deposit' : 'withdrawal'} requests right now.
              </div>
            ) : (
              <ul className="divide-y divide-[#ebe3d1]">
                {pendingItems.map((tx) => (
                  <li key={tx.id} className="px-5 py-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#0d2b20] tabular-nums-mono">
                          {formatDemoPKR(tx.amount)} DEMO
                        </p>
                        <p className="text-xs text-[#617069] mt-0.5">{tx.method}</p>
                      </div>
                      <span className="text-xs font-medium text-amber-700 whitespace-nowrap">
                        Pending review
                      </span>
                    </div>
                    {tx.reference && (
                      <p className="text-xs text-[#4b5b54]">Note: {tx.reference}</p>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#78827d] tabular-nums-mono">
                        {formatDateTime(tx.createdAt)}
                      </span>
                      <button
                        type="button"
                        disabled={cancellingId === tx.id}
                        onClick={() => void handleCancel(tx.id)}
                        className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {cancellingId === tx.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        Cancel
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-3xl bg-[#f1ebdc] border border-[#dfd5be] p-5 space-y-2.5 text-xs text-[#41534b] leading-relaxed">
            <p className="text-sm font-bold text-[#0d2b20]">How DEMO Review Works</p>
            <p>1. Your request is written to Firestore with isDemo: true and pending_demo status.</p>
            <p>2. Standard accounts cannot self-approve balances (enforced in Firestore rules).</p>
            <p>
              3. Only an authorized administrator in the Admin Console can approve or reject a DEMO
              request, updating your labeled DEMO balance atomically.
            </p>
          </div>
        </div>
      </div>

      {/* 2-Step Payment Method -> Confirm Dialog for Preset Demo Deposit Cards */}
      {selectedPreset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preset-modal-title"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-gradient-to-b from-[#e6faec] via-[#f2fcf5] to-[#f7fbf8] border border-[#bfe6c8] p-5 sm:p-6 space-y-4 shadow-2xl">
            {/* Top Bar */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() =>
                    modalStep === 'confirm' ? setModalStep('method') : setSelectedPreset(null)
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18442f] hover:text-[#0d2b20] mb-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {modalStep === 'confirm' ? 'Back to Payment Methods' : 'Back to Plans'}
                </button>
                <h3
                  id="preset-modal-title"
                  className="text-xl font-extrabold tracking-tight text-[#0d2b20]"
                >
                  {modalStep === 'method' ? (
                    <>
                      Payment <span className="text-[#167a29]">Methods</span>
                    </>
                  ) : (
                    <>
                      Confirm <span className="text-[#167a29]">DEMO Request</span>
                    </>
                  )}
                </h3>
                <p className="text-xs text-[#4b6758] mt-0.5 tabular-nums-mono">
                  {selectedPreset.index} {selectedPreset.title} · {formatDemoPKR(selectedPreset.amount)}{' '}
                  ({selectedPreset.validityLabel} DEMO)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPreset(null)}
                aria-label="Close payment dialog"
                className="w-10 h-10 -mr-1 -mt-1 rounded-xl flex items-center justify-center text-[#3f594c] hover:bg-white/80 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Top Quick Link: Deposit History */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedPreset(null);
                  onNavigate(AppRoute.DEPOSIT_HISTORY);
                }}
                className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-full bg-white/95 border border-[#cde8d4] text-xs font-bold text-[#0f3d2e] hover:bg-white shadow-xs transition-colors cursor-pointer"
              >
                <History className="w-3.5 h-3.5 text-[#167a29]" />
                Deposit History
              </button>
              <span className="text-[11px] font-bold text-[#147024] bg-[#dcf5e2] px-2.5 py-1 rounded-full">
                DEMO SANDBOX
              </span>
            </div>

            {/* 2-Step Indicator: ✓/1 Payment — 2 Confirm */}
            <div className="flex items-center justify-center gap-2.5 py-0.5">
              <button
                type="button"
                onClick={() => setModalStep('method')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  modalStep === 'method'
                    ? 'bg-white border-[#8ad69c] text-[#0d2b20] shadow-xs'
                    : 'bg-white/95 border-[#b8e5c3] text-[#355344]'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-[#167a29] text-white text-[11px] font-extrabold flex items-center justify-center">
                  {modalStep === 'confirm' ? <Check className="w-3.5 h-3.5" /> : '1'}
                </span>
                Payment
              </button>
              <span
                className={`w-8 h-0.5 rounded-full ${
                  modalStep === 'confirm' ? 'bg-[#167a29]' : 'bg-[#6dc783]'
                }`}
                aria-hidden="true"
              />
              <span
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  modalStep === 'confirm'
                    ? 'bg-white border-[#8ad69c] text-[#0d2b20] shadow-xs'
                    : 'bg-white/75 border-[#d6eadb] text-[#5c7266]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-extrabold flex items-center justify-center ${
                    modalStep === 'confirm'
                      ? 'bg-[#167a29] text-white'
                      : 'bg-[#e3ece6] text-[#4b6055]'
                  }`}
                >
                  2
                </span>
                Confirm
              </span>
            </div>

            {modalStep === 'method' ? (
              <div className="space-y-3">
                {/* Info Header Card */}
                <div className="rounded-2xl bg-white p-4 border border-[#dfeee3] flex items-center gap-3.5 shadow-xs">
                  <span className="w-11 h-11 rounded-2xl bg-[#d6f8df] text-[#15803d] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-[#0d2b20]">
                      Choose Your Payment Method
                    </p>
                    <p className="text-xs text-[#546d60] mt-0.5">
                      Tap Easypaisa (DEMO) to review sandbox confirmation details on the next step.
                    </p>
                  </div>
                </div>

                {/* Only Easypaisa (DEMO) Option */}
                <div className="space-y-2.5">
                  {DEMO_PAYMENT_METHODS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setModalMethod(option.methodValue);
                        setModalError(null);
                        setModalStep('confirm');
                      }}
                      className="w-full min-h-[76px] text-left rounded-2xl bg-white hover:bg-[#f9fefa] border border-[#dceee0] hover:border-[#167a29] p-4 flex items-center justify-between gap-3 shadow-xs transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <EasypaisaBadgeIcon />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-base font-extrabold text-[#0d2b20]">
                              {option.label}
                            </span>
                            <span className="text-[10px] font-bold text-[#147024] bg-[#dcf5e2] px-1.5 py-0.5 rounded-md">
                              DEMO
                            </span>
                          </div>
                          <p className="text-xs text-[#546d60] flex items-center gap-1 mt-0.5 truncate">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                            <span className="truncate">{option.subtitle}</span>
                          </p>
                        </div>
                      </div>
                      <span className="w-9 h-9 rounded-full bg-[#f0f5f2] group-hover:bg-[#167a29] group-hover:text-white text-[#2f4b3d] flex items-center justify-center shrink-0 transition-colors">
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
                  <strong>Sandbox Only:</strong> Live Easypaisa merchant checkout is not connected.
                  Do not send real funds to any personal account.
                </p>

                <button
                  type="button"
                  onClick={() => handlePrefillCustomForm(selectedPreset)}
                  className="w-full min-h-[40px] rounded-xl text-xs font-semibold text-[#0f3d2e] hover:bg-white/70 transition-colors cursor-pointer"
                >
                  Edit amount in custom form instead
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmPresetDeposit} className="space-y-3.5">
                {/* Amount Summary Bar */}
                <div className="rounded-2xl bg-white border border-[#dceee0] px-4 py-3.5 flex items-center justify-between gap-3 shadow-xs">
                  <div>
                    <p className="text-xs font-medium text-[#546d60]">Amount (DEMO only)</p>
                    <p className="text-[10px] text-[#6d8276]">Expected Profit: PKR 0 (None)</p>
                  </div>
                  <p className="text-xl font-extrabold text-[#147024] tabular-nums-mono">
                    PKR {selectedPreset.amount.toLocaleString('en-PK')}
                  </p>
                </div>

                {/* Account Number / Account Name Card (Disabled in DEMO — no real personal details) */}
                <div className="rounded-2xl bg-white border border-[#dceee0] p-4 divide-y divide-[#eaf3ec] shadow-xs">
                  <div className="pb-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#5c7266]">
                        Easypaisa Account Number
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-amber-900 truncate">
                        {activeModalMethodInfo.accountStatus}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled
                      title="Disabled in DEMO mode until an authorized payment gateway is connected"
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#0e7a2f]/40 text-white text-xs font-bold cursor-not-allowed shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </button>
                  </div>
                  <div className="pt-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#5c7266]">Account Name</p>
                      <p className="mt-0.5 text-sm font-bold text-[#0d2b20] truncate">
                        {activeModalMethodInfo.accountTitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled
                      title="Disabled in DEMO mode until an authorized payment gateway is connected"
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#0e7a2f]/40 text-white text-xs font-bold cursor-not-allowed shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </button>
                  </div>
                </div>

                {/* Strict Financial Safety Banner */}
                <p className="text-[11px] text-amber-950 bg-amber-50 border border-amber-300/80 rounded-xl p-3 leading-relaxed">
                  <strong>No Real Payments Accepted:</strong> Live personal wallet transfers are
                  disabled. Do not send real money or share real receipts until a licensed payment
                  provider and required compliance are configured.
                </p>

                {/* Reference & Disabled Screenshot Upload Card */}
                <div className="rounded-2xl bg-white border border-[#dceee0] p-4 space-y-4 shadow-xs">
                  <div>
                    <label
                      htmlFor="modal-note"
                      className="block text-xs font-extrabold text-[#0d2b20] mb-1.5"
                    >
                      Sandbox Test Reference / Note (DEMO — optional)
                    </label>
                    <textarea
                      id="modal-note"
                      rows={2}
                      maxLength={VALIDATION.REFERENCE_MAX}
                      value={modalNote}
                      onChange={(e) => setModalNote(e.target.value)}
                      placeholder="Sample test note only (do not enter real TRX IDs)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#f5fbf7] border border-[#cde3d2] text-xs text-[#182c24] outline-none focus:border-[#167a29] resize-none"
                    />
                    <p className="mt-1 text-[11px] text-[#5c7266]">
                      Do not enter real Easypaisa TRX IDs, phone numbers, CNICs, or PINs.
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-extrabold text-[#0d2b20] mb-1.5 flex items-center gap-1.5">
                      <span>Payment Screenshot</span>
                      <span className="text-[10px] font-semibold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                        Disabled in DEMO
                      </span>
                    </p>
                    <div className="rounded-xl border border-dashed border-[#c7ded0] bg-[#f7fbf8] p-2.5 flex items-center gap-3 opacity-75">
                      <span className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg bg-[#0e7a2f]/45 text-white text-xs font-bold shrink-0 cursor-not-allowed">
                        <Lock className="w-3.5 h-3.5" />
                        Disabled
                      </span>
                      <span className="text-[11px] text-[#5c7266] leading-snug">
                        Receipt upload requires a licensed live gateway.
                      </span>
                    </div>
                  </div>

                  {modalError && (
                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                      {modalError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={modalBusy}
                    className="w-full min-h-[50px] px-6 rounded-full bg-gradient-to-r from-[#28a82e] via-[#137c22] to-[#0a5718] hover:brightness-105 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),0_10px_22px_-10px_rgba(10,87,24,0.85)] disabled:opacity-60 cursor-pointer"
                  >
                    {modalBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Submit DEMO Request</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setModalStep('method')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18442f] hover:text-[#0d2b20] py-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Change payment method
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrefillCustomForm(selectedPreset)}
                    className="text-xs font-semibold text-[#147024] hover:underline py-1 cursor-pointer"
                  >
                    Edit amount
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
