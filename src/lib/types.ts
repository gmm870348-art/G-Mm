import type { Timestamp } from 'firebase/firestore';

export enum AppRoute {
  HOME = 'home',
  DEPOSIT = 'deposit',
  WITHDRAW = 'withdraw',
  TASK = 'task',
  DEPOSIT_HISTORY = 'deposit_history',
  WITHDRAW_HISTORY = 'withdraw_history',
  MY_PLAN = 'my_plan',
  MY_TEAM = 'my_team',
  COMMISSION = 'commission',
  TRANSACTIONS = 'transactions',
  FBR = 'fbr',
  APP = 'app',
  CHANNEL = 'channel',
  ADMIN = 'admin',
  PROFILE = 'profile',
}

export type FilerStatus = 'unrecorded' | 'filer' | 'non_filer';
export type DemoPlanId = 'none' | 'starter_demo' | 'standard_demo' | 'growth_demo';
export type TransactionType =
  | 'deposit_demo'
  | 'withdraw_demo'
  | 'plan_select'
  | 'task_log'
  | 'commission_demo'
  | 'admin_adjust_demo';
export type TransactionStatus =
  | 'pending_demo'
  | 'approved_demo'
  | 'rejected_demo'
  | 'cancelled_demo'
  | 'recorded_demo';
export type TaskCategory = 'onboarding' | 'compliance' | 'security' | 'sandbox';
export type AnnouncementCategory = 'compliance' | 'platform' | 'security' | 'update';

export interface UserProfile {
  uid: string;
  username: string;
  mobile: string;
  email: string;
  inviteCode: string;
  referredByCode: string;
  taxReference: string;
  filerStatus: FilerStatus;
  demoTodayBalance: number;
  demoInvestedBalance: number;
  demoPlanId: DemoPlanId;
  termsAccepted: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AdminRoleRecord {
  uid: string;
  email: string;
  grantedBy: string;
  createdAt: Timestamp | null;
}

export interface DemoTransaction {
  id: string;
  userId: string;
  username: string;
  type: TransactionType;
  amount: number;
  currency: 'PKR';
  status: TransactionStatus;
  method: string;
  reference: string;
  adminNote: string;
  isDemo: true;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PlatformTask {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  pointsLabel: string;
  active: boolean;
  sortOrder: number;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TaskCompletion {
  id: string;
  userId: string;
  taskId: string;
  taskTitle: string;
  completedAt: Timestamp | null;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  published: boolean;
  authorName: string;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TeamLink {
  id: string;
  memberId: string;
  memberUsername: string;
  sponsorCode: string;
  status: 'active_demo';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ChannelSettings {
  channelName: string;
  channelDescription: string;
  whatsappChannelUrl: string;
  whatsappSupportUrl: string;
  updatedBy: string;
  updatedAt: Timestamp | null;
}

export const DEFAULT_WHATSAPP_CHANNEL_URL =
  'https://whatsapp.com/channel/0029Vb9G9n2LdQeeNyytta1d';

/**
 * Validation constants verbatim-synchronized with firebase-blueprint.json & firestore.rules.
 */
export const VALIDATION = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  USERNAME_MIN: 2,
  USERNAME_MAX: 40,
  USERNAME_PATTERN: /^[a-zA-Z0-9_ .'-]+$/,
  MOBILE_MIN: 7,
  MOBILE_MAX: 20,
  MOBILE_PATTERN: /^[0-9+() -]+$/,
  EMAIL_MIN: 5,
  EMAIL_MAX: 120,
  INVITE_CODE_MIN: 6,
  INVITE_CODE_MAX: 16,
  INVITE_CODE_PATTERN: /^[A-Z0-9]+$/,
  REFERRAL_CODE_PATTERN: /^[A-Z0-9]*$/,
  TAX_REF_MAX: 32,
  TAX_REF_PATTERN: /^[a-zA-Z0-9 -]*$/,
  TX_AMOUNT_MAX: 10_000_000,
  BALANCE_MAX: 100_000_000,
  METHOD_MIN: 2,
  METHOD_MAX: 50,
  REFERENCE_MAX: 80,
  ADMIN_NOTE_MAX: 200,
  TASK_TITLE_MIN: 3,
  TASK_TITLE_MAX: 80,
  TASK_DESC_MIN: 5,
  TASK_DESC_MAX: 280,
  TASK_POINTS_MAX: 40,
  ANN_TITLE_MIN: 3,
  ANN_TITLE_MAX: 100,
  ANN_BODY_MIN: 5,
  ANN_BODY_MAX: 600,
  ANN_AUTHOR_MAX: 50,
  CHANNEL_NAME_MIN: 2,
  CHANNEL_NAME_MAX: 80,
  CHANNEL_DESC_MAX: 280,
  WHATSAPP_URL_MAX: 240,
  WHATSAPP_URL_PATTERN:
    /^https:\/\/((www\.)?whatsapp\.com|chat\.whatsapp\.com|wa\.me)\/[a-zA-Z0-9_/?=&.%+-]+$/,
} as const;

export interface DemoPlanDefinition {
  id: Exclude<DemoPlanId, 'none'>;
  name: string;
  audience: string;
  feeLabel: string;
  summary: string;
  limits: {
    ledgerHistory: string;
    csvExports: string;
    checklistAccess: string;
    complianceNotes: string;
    paymentMode: string;
  };
}

export const DEMO_PLANS: DemoPlanDefinition[] = [
  {
    id: 'starter_demo',
    name: 'Plan #01 – Starter (DEMO)',
    audience: '70 Days · Sample PKR 150 DEMO',
    feeLabel: 'PKR 0 / Free DEMO',
    summary: 'Explore core account onboarding, demo balance viewing, and basic transaction logging with zero real cost or promised profit.',
    limits: {
      ledgerHistory: 'Up to 100 recent entries',
      csvExports: 'Standard CSV download',
      checklistAccess: 'All active onboarding steps',
      complianceNotes: 'Self-recorded NTN field',
      paymentMode: 'DEMO only (PKR 0 profit)',
    },
  },
  {
    id: 'standard_demo',
    name: 'Plan #02 – Standard (DEMO)',
    audience: '70 Days · Sample PKR 500 DEMO',
    feeLabel: 'PKR 0 / Free DEMO',
    summary: 'Simulates an intermediate tier label across profile headers and activity logs with zero cost and no guaranteed returns.',
    limits: {
      ledgerHistory: 'Full filterable demo ledger',
      csvExports: 'Filtered CSV export',
      checklistAccess: 'Onboarding + compliance steps',
      complianceNotes: 'NTN & filer status tracking',
      paymentMode: 'DEMO only (PKR 0 profit)',
    },
  },
  {
    id: 'growth_demo',
    name: 'Plan #03 – Premium (DEMO)',
    audience: '70 Days · Sample PKR 5,000 DEMO',
    feeLabel: 'PKR 0 / Free DEMO',
    summary: 'Illustrative top-tier account state for reviewing team links, channel announcements, and audit trails with no promised yields.',
    limits: {
      ledgerHistory: 'Full filterable demo ledger',
      csvExports: 'Complete ledger CSV export',
      checklistAccess: 'All active checklist categories',
      complianceNotes: 'NTN & FBR review checklist',
      paymentMode: 'DEMO only (PKR 0 profit)',
    },
  },
];

export function formatDemoPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `PKR ${safe.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(ts: Timestamp | null | undefined): string {
  if (!ts) return 'Just now';
  try {
    const date = ts.toDate();
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function formatShortDate(ts: Timestamp | null | undefined): string {
  if (!ts) return 'Today';
  try {
    return ts.toDate().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function generateInviteCode(uid: string): string {
  const cleaned = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const base = cleaned.slice(0, 6).padEnd(6, 'X');
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) % 1296;
  }
  const suffix = hash.toString(36).toUpperCase().padStart(2, '0');
  return `CR${base}${suffix}`.slice(0, 10);
}

export function getTransactionTypeLabel(type: TransactionType): string {
  switch (type) {
    case 'deposit_demo':
      return 'Deposit Request (DEMO)';
    case 'withdraw_demo':
      return 'Withdraw Request (DEMO)';
    case 'plan_select':
      return 'Sandbox Plan Updated';
    case 'task_log':
      return 'Checklist Task Logged';
    case 'commission_demo':
      return 'Demo Allocation Note';
    case 'admin_adjust_demo':
      return 'Admin DEMO Adjustment';
  }
}

export function getTransactionStatusMeta(status: TransactionStatus): {
  label: string;
  textClass: string;
} {
  switch (status) {
    case 'pending_demo':
      return { label: 'Pending Demo Review', textClass: 'text-amber-700' };
    case 'approved_demo':
      return { label: 'Approved (DEMO)', textClass: 'text-emerald-700' };
    case 'rejected_demo':
      return { label: 'Rejected (DEMO)', textClass: 'text-rose-700' };
    case 'cancelled_demo':
      return { label: 'Cancelled', textClass: 'text-slate-500' };
    case 'recorded_demo':
      return { label: 'Recorded (DEMO)', textClass: 'text-sky-700' };
  }
}

export function getPlanDisplayName(planId: DemoPlanId): string {
  if (planId === 'none') return 'No Sandbox Tier Selected';
  return DEMO_PLANS.find((p) => p.id === planId)?.name ?? 'Sandbox Tier';
}

export const ROUTE_TITLES: Record<AppRoute, string> = {
  [AppRoute.HOME]: 'Dashboard',
  [AppRoute.DEPOSIT]: 'Deposit (DEMO)',
  [AppRoute.WITHDRAW]: 'Withdraw (DEMO)',
  [AppRoute.TASK]: 'Checklist Tasks',
  [AppRoute.DEPOSIT_HISTORY]: 'Deposit History',
  [AppRoute.WITHDRAW_HISTORY]: 'Withdraw History',
  [AppRoute.MY_PLAN]: 'My Plan (DEMO)',
  [AppRoute.MY_TEAM]: 'My Team',
  [AppRoute.COMMISSION]: 'Commission Policy',
  [AppRoute.TRANSACTIONS]: 'Transactions',
  [AppRoute.FBR]: 'FBR Compliance',
  [AppRoute.APP]: 'App Install Guide',
  [AppRoute.CHANNEL]: 'Official Channel',
  [AppRoute.ADMIN]: 'Admin Console',
  [AppRoute.PROFILE]: 'Account Profile',
};

export function toMillis(ts: Timestamp | null | undefined): number {
  if (!ts) return Date.now();
  try {
    return ts.toMillis();
  } catch {
    return 0;
  }
}
